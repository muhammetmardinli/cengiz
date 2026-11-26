import { and, eq } from "drizzle-orm";
import { isDeepStrictEqual } from "node:util";
import { serverEnvironment } from "@cengiz/config";
import { initialStoreSettings, publicStoreSettings, storeSettingsSchema } from "@cengiz/config/store";
import { createDatabaseClient, stores, storeConfigVersions, storefrontConfigs, storefrontRevisions, auditEvents } from "@cengiz/db";
import { emptyStorefront, storefrontDocumentSchema } from "@cengiz/content/storefront-contracts";

// Explicit, versioned store configuration; never republishes unrelated draft edits.
const env = serverEnvironment();
if (!env.STORE_CODE || !env.APP_ORIGIN) throw Error("STORE_CODE ve APP_ORIGIN gerekli.");
const phone = process.env.BATMANLIFE_PHONE;
const whatsapp = process.env.BATMANLIFE_WHATSAPP;
if (!phone || !whatsapp) throw Error("BATMANLIFE_PHONE ve BATMANLIFE_WHATSAPP gerekli.");
const apply = process.argv.includes("--apply");
const client = createDatabaseClient("development");
const brand = (document: unknown) => storefrontDocumentSchema.parse({
  ...storefrontDocumentSchema.parse(document),
  whatsapp,
  seoTitle: "BatmanLife | Kadın ve Erkek Giyim",
  seoDescription: "BatmanLife kadın ve erkek giyim koleksiyonlarını keşfedin. Günlük stilinize eşlik eden parçalar ve yeni gelenler.",
});

try {
  await client.db.transaction(async tx => {
    const [store] = await tx.select().from(stores).where(eq(stores.code, env.STORE_CODE!)).for("update");
    if (!store) throw Error("Yapılandırılacak mağaza bulunamadı; önce mağaza kurulumu gerekli.");
    const [config] = await tx.select().from(storeConfigVersions).where(and(eq(storeConfigVersions.storeId, store.id), eq(storeConfigVersions.version, store.configVersion)));
    const publicValues = { ...config?.publicSettings }; delete publicValues.schemaVersion;
    const current = config?.publicSettings.schemaVersion === 1
      ? storeSettingsSchema.parse({ ...initialStoreSettings(store.name, env.APP_ORIGIN!), ...publicValues, ...config.privateSettings, name: store.name })
      : initialStoreSettings(store.name, env.APP_ORIGIN!);
    const settings = storeSettingsSchema.parse({ ...current, name: "BatmanLife", contact: { ...current.contact, phone } });
    const [theme] = await tx.select().from(storefrontConfigs).where(eq(storefrontConfigs.storeId, store.id));
    const [published] = theme?.publishedVersion
      ? await tx.select().from(storefrontRevisions).where(and(eq(storefrontRevisions.storeId, store.id), eq(storefrontRevisions.version, theme.publishedVersion))) : [];
    if (theme?.publishedVersion && !published) throw Error("Yayın sürümü bulunamadı.");
    const draft = brand(theme?.draft ?? emptyStorefront());
    const document = brand(published?.document ?? emptyStorefront());
    const settingsChanged = !isDeepStrictEqual(current, settings);
    const themeChanged = !isDeepStrictEqual(theme?.draft, draft) || !isDeepStrictEqual(published?.document, document);
    console.log(JSON.stringify({ mode: apply ? "apply" : "preview", storeCode: store.code, name: settings.name, phoneConfigured: Boolean(settings.contact.phone), whatsappConfigured: Boolean(whatsapp), settingsChanged, themeChanged }));
    if (!apply) return;
    if (settingsChanged) {
      const version = store.configVersion + 1;
      await tx.insert(storeConfigVersions).values({ storeId: store.id, version, publicSettings: publicStoreSettings(settings), privateSettings: { company: settings.company, contact: settings.contact, allowedOrigins: settings.allowedOrigins, shipping: settings.shipping } });
      await tx.update(stores).set({ name: settings.name, configVersion: version }).where(eq(stores.id, store.id));
    }
    if (themeChanged) {
      const version = (theme?.version ?? 0) + 1;
      await tx.insert(storefrontRevisions).values({ storeId: store.id, version, document, publishedBy: "system:batmanlife-setup" });
      await tx.insert(storefrontConfigs).values({ storeId: store.id, version, draft, publishedVersion: version }).onConflictDoUpdate({ target: storefrontConfigs.storeId, set: { version, draft, publishedVersion: version, updatedAt: new Date() } });
    }
    if (settingsChanged || themeChanged) await tx.insert(auditEvents).values({ storeId: store.id, actorKind: "system", action: "store.batmanlife_configured", entityKind: "settings", entityRef: store.id, summary: { name: "BatmanLife", previousSettingsVersion: String(store.configVersion), previousPublishedVersion: String(theme?.publishedVersion ?? 0), draftPreserved: "true" } });
  });
} finally { await client.close(); }
