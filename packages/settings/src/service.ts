import { randomUUID } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import sharp from "sharp";
import { AccessError, createStaffService } from "@cengiz/auth";
import { createDatabaseClient, stores, storeConfigVersions, storeConnections, storeLogos, auditEvents, integrationOutbox, integrationEffects } from "@cengiz/db";
import { connectionCommandSchema, defaultShippingSettings, initialStoreSettings, publicStoreSettings, settingsCommandSchema, storeSettingsSchema } from "@cengiz/config/store";
import { decryptPayload, encryptPayload, fileReferenceSchema, type FileStorage } from "@cengiz/integrations";
import type { SettingsSnapshot, ChecklistItem, ConnectionView, SystemView } from "./contracts";
type Client = ReturnType<typeof createDatabaseClient>;
type Tx = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
type Executor = Client["db"] | Tx;
export const maxLogoBytes = 1_048_576;

export async function normalizeLogo(bytes: Buffer) {
  if (!bytes.length || bytes.length > maxLogoBytes) throw new AccessError("LOGO_TOO_LARGE", 413);
  const supported = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) || (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) || (bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP");
  if (!supported) throw new AccessError("LOGO_INVALID", 400);
  try {
    const image = sharp(bytes, { limitInputPixels: 4_194_304, failOn: "warning" }); const metadata = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(metadata.format ?? "") || (metadata.pages ?? 1) > 1 || !metadata.width || !metadata.height) throw new Error();
    return await image.rotate().resize({ width: 256, height: 256, fit: "inside", withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer();
  } catch { throw new AccessError("LOGO_INVALID", 400); }
}
export function createSettingsService(options: { client: Client; staff: ReturnType<typeof createStaffService>; storeId: string; baseURL: string; encryptionKey: string; storage: FileStorage }) {
  const { client, staff, storeId, baseURL, encryptionKey, storage } = options;
  const lock = (tx: Tx) => tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update");
  const audit = (db: Executor, actorRef: string | null, action: string, entityRef: string, correlationId: string, summary: Record<string, string> = {}, outcome = "success") => db.insert(auditEvents).values({ storeId, actorKind: actorRef ? "staff" : "system", actorRef, action, entityKind: "settings", entityRef, correlationId, summary, outcome });
  async function snapshot(db: Executor = client.db): Promise<SettingsSnapshot> {
    const [record] = await db.select({ store: stores, public: storeConfigVersions.publicSettings, private: storeConfigVersions.privateSettings }).from(stores).leftJoin(storeConfigVersions, and(eq(storeConfigVersions.storeId, stores.id), eq(storeConfigVersions.version, stores.configVersion))).where(eq(stores.id, storeId));
    if (!record) throw new AccessError("RESOURCE_FORBIDDEN");
    const publicValues = { ...(record.public ?? {}) }; delete publicValues.schemaVersion;
    const settings = record.public?.schemaVersion === 1 ? storeSettingsSchema.parse({ ...publicValues, ...record.private, shipping: record.private?.shipping ?? defaultShippingSettings, name: record.store.name }) : initialStoreSettings(record.store.name, baseURL);
    const connections = await db.select().from(storeConnections).where(eq(storeConnections.storeId, storeId));
    const shippingConnection = connections.find((item) => item.kind === "shipping"); const manualShipping = shippingConnection?.provider === "manual" && !!shippingConnection.publicConfig.carrier;
    const checklist: ChecklistItem[] = [
      { id: "company", label: "İşletme ve iletişim bilgileri", complete: !!(settings.company.legalName && settings.company.taxNumber && settings.company.address && settings.contact.email), detail: "Firma, vergi, adres ve iletişim alanları doldurulmalı; kimlik/vergi doğrulaması yapıldığı anlamına gelmez.", href: "/yonetim/ayarlar" },
      { id: "payment", label: "Ödeme doğrulaması", complete: false, detail: "Sağlayıcı test ödemesi, bildirim ve iade akışları henüz doğrulanmadı.", href: "/yonetim/ayarlar/baglantilar" },
      { id: "email", label: "Gerçek e-posta teslimi", complete: false, detail: "Şu an yalnız yerel posta kutusu kullanılıyor; gerçek gönderici doğrulanmadı.", href: "/yonetim/ayarlar/baglantilar" },
      { id: "shipping", label: "Kargo ve gönderim yöntemi", complete: manualShipping, detail: manualShipping ? "Manuel paket, gönderi ve operatör takip girişi açık; otomatik etiket ve taşıyıcı takibi desteklenmiyor." : "Manuel veya doğrulanmış taşıyıcı yöntemi yapılandırılmalı.", href: "/yonetim/ayarlar/baglantilar" },
      { id: "legal", label: "Yayımlanmış yasal içerikler", complete: false, detail: "Sözleşme sürümleri ve yayın kayıtları henüz oluşturulmadı.", href: "/yonetim/icerik" },
      { id: "publication", label: "Alan adı ve yayın kontrolü", complete: false, detail: "Müşteri mağazası, barındırma, TLS ve kurtarma doğrulaması tamamlanmadı.", href: "/yonetim/ayarlar/sistem" },
    ];
    return { version: record.store.configVersion, settings, checklist, readyToPublish: false };
  }
  async function saveSettings(headers: Headers, input: unknown, correlationId: string) {
    const { command, reauthToken } = z.object({ command: settingsCommandSchema, reauthToken: z.string().min(40).max(100) }).strict().parse(input);
    if (!command.settings.allowedOrigins.includes(new URL(baseURL).origin)) throw new AccessError("CURRENT_ORIGIN_REQUIRED", 400);
    return client.db.transaction(async (tx) => {
      await lock(tx); const current = await snapshot(tx);
      if (current.version !== command.version) throw new AccessError("STALE_COMMAND", 409);
      if (command.settings.logoId) {
        const [logo] = await tx.select({ id: storeLogos.id }).from(storeLogos).where(and(eq(storeLogos.id, command.settings.logoId), eq(storeLogos.storeId, storeId)));
        if (!logo) throw new AccessError("RESOURCE_FORBIDDEN");
      }
      const actor = await staff.authorizeCritical(tx, headers, command, reauthToken, "providers.manage");
      const version = current.version + 1; const settings = command.settings;
      await tx.insert(storeConfigVersions).values({ storeId, version, publicSettings: publicStoreSettings(settings), privateSettings: { company: settings.company, contact: settings.contact, allowedOrigins: settings.allowedOrigins, shipping: settings.shipping } });
      await tx.update(stores).set({ name: settings.name, configVersion: version }).where(eq(stores.id, storeId));
      const fields = Object.keys(settings).filter((key) => JSON.stringify(settings[key as keyof typeof settings]) !== JSON.stringify(current.settings[key as keyof typeof settings])).join(",");
      await audit(tx, actor.userId, "settings.updated", storeId, correlationId, { fields, previousVersion: String(current.version), version: String(version) });
      return { saved: true, version };
    });
  }
  async function connections(): Promise<ConnectionView[]> {
    const records = await client.db.select().from(storeConnections).where(eq(storeConnections.storeId, storeId));
    return (["email", "payment", "shipping"] as const).map((kind) => {
      const record = records.find((entry) => entry.kind === kind);
      const provider = record?.provider ?? (kind === "email" ? "local-mailbox" : "not-configured");
      const requiredKeys = kind === "email" ? provider === "smtp" ? ["password"] : provider === "resend" ? ["apiKey"] : [] : kind === "payment" ? ["merchantKey", "merchantSalt"] : [];
      const secrets = record?.secretEnvelope ? z.record(z.string(), z.string()).parse(decryptPayload(encryptionKey, `${storeId}:connection:${kind}:${record.version}`, record.secretEnvelope)) : {};
      const hasCredentials = requiredKeys.length > 0 && requiredKeys.every((key) => !!secrets[key]);
      const local = provider === "local-mailbox";
      const smtp = kind === "email" && provider === "smtp" && record?.mode !== "local" && !!record?.publicConfig.host && !!record.publicConfig.port && !!record.publicConfig.username && !!record.publicConfig.sender && hasCredentials;
      const manual = kind === "shipping" && provider === "manual" && !!record?.publicConfig.carrier;
      const paytrTest = kind === "payment" && provider === "paytr" && record?.mode === "test" && !!record.publicConfig.merchantId && hasCredentials;
      return { kind, provider, mode: record?.mode ?? (kind === "payment" ? "test" : "local"), version: record?.version ?? 0, config: record?.publicConfig ?? (kind === "email" ? { sender: "" } : kind === "payment" ? { merchantId: "" } : { carrier: "" }), hasCredentials, secretFields: Object.fromEntries(requiredKeys.map((key) => [key, !!secrets[key]])), updatedAt: record?.updatedAt.toISOString() ?? null, status: local ? "local" : record ? "saved_unverified" : "incomplete", lastCheckedAt: null, activeAdapter: kind === "email" ? smtp ? "smtp" : "local-mailbox" : manual ? "manual" : paytrTest ? "paytr-test-ready" : "not-configured", capabilities: kind === "email" ? [{ label: "Yerel yakalama", state: "local_only" }, { label: "SMTP uzak teslim", state: smtp ? "not_checked" : "not_supported" }, { label: "Gönderici doğrulama", state: "not_checked" }] : kind === "payment" ? ["Test ödemesi", "Ödeme bildirimi", "Para iadesi", "Mutabakat"].map((label) => ({ label, state: "not_checked" as const })) : [{ label: "Manuel gönderi kaydı", state: "local_only" as const }, { label: "Etiket", state: "not_supported" as const }, { label: "Takip bağlantısı (operatör girişi)", state: "local_only" as const }] };
    });
  }
  async function saveConnection(headers: Headers, input: unknown, correlationId: string) {
    const { command, reauthToken } = z.object({ command: connectionCommandSchema, reauthToken: z.string().min(40).max(100) }).strict().parse(input);
    return client.db.transaction(async (tx) => {
      await lock(tx); const [current] = await tx.select().from(storeConnections).where(and(eq(storeConnections.storeId, storeId), eq(storeConnections.kind, command.kind)));
      if ((current?.version ?? 0) !== command.version) throw new AccessError("STALE_COMMAND", 409);
      const actor = await staff.authorizeCritical(tx, headers, command, reauthToken, "providers.manage");
      let secrets: Record<string, string> = {};
      if (!command.clearCredentials && current?.provider === command.provider && current.secretEnvelope) secrets = z.record(z.string(), z.string()).parse(decryptPayload(encryptionKey, `${storeId}:connection:${command.kind}:${current.version}`, current.secretEnvelope));
      for (const [key, value] of Object.entries(command.credentials)) if (value) secrets[key] = value;
      if (command.provider === "not-configured" || command.provider === "local-mailbox") secrets = {};
      const version = command.version + 1;
      const secretEnvelope = Object.keys(secrets).length ? encryptPayload(encryptionKey, `${storeId}:connection:${command.kind}:${version}`, secrets) : null;
      await tx.insert(storeConnections).values({ storeId, kind: command.kind, version, provider: command.provider, mode: command.mode, publicConfig: command.config, secretEnvelope }).onConflictDoUpdate({ target: [storeConnections.storeId, storeConnections.kind], set: { version, provider: command.provider, mode: command.mode, publicConfig: command.config, secretEnvelope, updatedAt: new Date() } });
      await audit(tx, actor.userId, "settings.connection_updated", command.kind, correlationId, { kind: command.kind, provider: command.provider, mode: command.mode, version: String(version), credentialsChanged: String(command.clearCredentials || Object.values(command.credentials).some(Boolean) || (!!current?.secretEnvelope && current.provider !== command.provider)) });
      return { saved: true, version, verified: false };
    });
  }
  async function uploadLogo(request: Request, correlationId: string) {
    const actor = await staff.requireStaff(request.headers, "providers.manage");
    await staff.limitOperation(`logo:${storeId}:${actor.userId}`, 5);
    if (!["image/png", "image/jpeg", "image/webp"].includes(request.headers.get("content-type") ?? "")) throw new AccessError("LOGO_INVALID", 400);
    const reader = request.body?.getReader(); if (!reader) throw new AccessError("LOGO_INVALID", 400);
    const chunks: Uint8Array[] = []; let length = 0;
    for (;;) { const part = await reader.read(); if (part.done) break; length += part.value.length; if (length > maxLogoBytes) { await reader.cancel(); throw new AccessError("LOGO_TOO_LARGE", 413); } chunks.push(part.value); }
    const bytes = await normalizeLogo(Buffer.concat(chunks)); const id = randomUUID();
    const reference = await storage.put({ storeId, objectId: id, version: 1, visibility: "public", contentType: "image/png", bytes });
    await client.db.transaction(async (tx) => { await staff.requireStaff(request.headers, "providers.manage", storeId, tx); await tx.insert(storeLogos).values({ id, storeId, reference }); await audit(tx, actor.userId, "settings.logo_uploaded", id, correlationId); });
    return { id, bytes: bytes.length, previewUrl: `/api/settings/logo/${id}` };
  }
  async function readLogo(request: Request, id: string) {
    z.uuid().parse(id); const actor = await staff.requireStaff(request.headers);
    const [logo] = await client.db.select().from(storeLogos).where(and(eq(storeLogos.id, id), eq(storeLogos.storeId, storeId)));
    if (!logo || (!actor.permissions.has("providers.manage") && (await snapshot()).settings.logoId !== id)) throw new AccessError("RESOURCE_FORBIDDEN");
    const reference = fileReferenceSchema.parse(logo.reference); const bytes = await storage.read(reference, { storeId, allowPrivate: false });
    return new Response(new Uint8Array(bytes), { headers: { "content-type": "image/png", "cache-control": "private, no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
  }
  async function status(): Promise<SystemView> {
    const started = performance.now(); await client.db.execute(sql`SELECT 1`); const latencyMs = Math.round((performance.now() - started) * 10) / 10;
    const counts = await client.db.select({ status: integrationOutbox.status, count: sql<number>`count(*)::int` }).from(integrationOutbox).where(eq(integrationOutbox.storeId, storeId)).groupBy(integrationOutbox.status);
    const [delivery] = await client.db.select({ at: integrationEffects.completedAt }).from(integrationEffects).innerJoin(integrationOutbox, eq(integrationOutbox.id, integrationEffects.eventId)).where(and(eq(integrationOutbox.storeId, storeId), eq(integrationEffects.providerId, "local-mailbox"))).orderBy(desc(integrationEffects.completedAt)).limit(1);
    const beat = await client.pool.query<{ at: Date | null }>("SELECT max(heartbeat_on) AS at FROM cengiz_jobs.instance WHERE stopped_on IS NULL AND supervise = true").then((result) => result.rows[0]?.at?.toISOString() ?? null).catch(() => null);
    return { checkedAt: new Date().toISOString(), database: { observed: true, latencyMs }, workerHeartbeatAt: beat, jobs: { pending: counts.filter((row) => ["pending", "processing"].includes(row.status)).reduce((sum, row) => sum + row.count, 0), failed: counts.find((row) => row.status === "failed")?.count ?? 0, review: counts.find((row) => row.status === "review")?.count ?? 0 }, lastLocalDeliveryAt: delivery?.at.toISOString() ?? null, backup: "not_measured", restore: "not_measured", mediaCapacity: "not_measured" };
  }
  const response = (value: unknown, status = 200, id = randomUUID()) => Response.json(value, { status, headers: { "cache-control": "no-store", "referrer-policy": "no-referrer", "x-request-id": id } });
  async function handle(request: Request): Promise<Response> {
    const id = randomUUID();
    try {
      const path = new URL(request.url).pathname.replace(/^\/api\/settings\/?/, "");
      if (request.method === "POST" && request.headers.get("origin") !== baseURL) throw new AccessError("ORIGIN_FORBIDDEN");
      if (request.method === "GET" && path.startsWith("logo/")) return await readLogo(request, path.slice(5));
      await staff.requireStaff(request.headers, "providers.manage");
      if (request.method === "GET") {
        if (!path) return response(await snapshot(), 200, id);
        if (path === "connections") return response(await connections(), 200, id);
        if (path === "status") return response(await status(), 200, id);
      }
      if (request.method === "POST") {
        if (path === "logo") return response(await uploadLogo(request, id), 201, id);
        if (!request.headers.get("content-type")?.startsWith("application/json")) throw new AccessError("JSON_REQUIRED", 415);
        const reader = request.body?.getReader(); const chunks: Uint8Array[] = []; let length = 0;
        if (!reader) throw new AccessError("INVALID_INPUT", 400);
        for (;;) { const part = await reader.read(); if (part.done) break; length += part.value.length; if (length > 16_384) { await reader.cancel(); throw new AccessError("REQUEST_TOO_LARGE", 413); } chunks.push(part.value); }
        let body: unknown; try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { throw new AccessError("INVALID_INPUT", 400); }
        if (!path) return response(await saveSettings(request.headers, body, id), 200, id);
        if (path === "connections") return response(await saveConnection(request.headers, body, id), 200, id);
      }
      throw new AccessError("ENDPOINT_NOT_AVAILABLE", 404);
    } catch (error) {
      const code = error instanceof AccessError ? error.code : error instanceof z.ZodError ? "INVALID_INPUT" : "INTERNAL_ERROR";
      await audit(client.db, null, "settings.request_rejected", storeId, id, { code }, "denied").catch(() => {});
      return response({ error: code }, error instanceof AccessError ? error.status : error instanceof z.ZodError ? 400 : 500, id);
    }
  }
  return { handle, async read(headers: Headers) { await staff.requireStaff(headers, "providers.manage"); return snapshot(); } };
}
