import { eq } from "drizzle-orm";
import { createDatabaseClient, storeConfigVersions, stores } from "./index";

const client = createDatabaseClient("development");

try {
  await client.db.transaction(async (tx) => {
    await tx.insert(stores).values({ code: "demo-local", name: "Sentetik Mağaza" }).onConflictDoNothing();
    const [store] = await tx.select({ id: stores.id }).from(stores).where(eq(stores.code, "demo-local"));
    if (!store) throw new Error("Sentetik mağaza okunamadı");
    await tx.insert(storeConfigVersions).values({
      storeId: store.id,
      version: 1,
      publicSettings: { locale: "tr-TR", currency: "TRY" },
    }).onConflictDoNothing();
  });
  console.log("Sentetik geliştirme mağazası hazır; mevcut kayıtlar değiştirilmedi.");
} finally {
  await client.close();
}
