import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { createDatabaseClient, stores } from "@cengiz/db";
import { createPublisher } from "@cengiz/integrations";
import { integrationEnvironment } from "@cengiz/integrations/runtime";
const client = createDatabaseClient("development");
try {
  const env = integrationEnvironment();
  const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE));
  if (!store) throw new Error("Mağaza bulunamadı");
  const publisher = await createPublisher({ client, encryptionKey: env.INTEGRATION_ENCRYPTION_KEY });
  try {
    const id = await client.db.transaction((tx) => publisher.enqueueMail(tx, { storeId: store.id, correlationId: randomUUID(), idempotencyKey: "local-probe-v1", message: { kind: "probe", to: "local-probe@example.invalid", name: "Sentetik yerel kontrol", url: `${env.APP_ORIGIN}/api/health` } }));
    console.log(`Sentetik yerel iş kaydı: ${id}`);
  } finally { await publisher.close(); }
} finally { await client.close(); }
