import { and, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { PgBoss, fromDrizzle } from "pg-boss";
import { z } from "zod";
import { loadDatabaseUrls } from "@cengiz/config";
import { createDatabaseClient, integrationOutbox, stores, auditEvents } from "@cengiz/db";
import { defaultQueueSchema, queueName } from "@cengiz/integrations";
import { integrationEnvironment } from "@cengiz/integrations/runtime";
const id = z.uuid().parse(process.argv[2]);
const client = createDatabaseClient("development");
const boss = new PgBoss({ connectionString: loadDatabaseUrls().get("development", "application"), schema: defaultQueueSchema, migrate: false, createSchema: false, supervise: false, schedule: false, registerInstance: false });
try {
  const env = integrationEnvironment(); await boss.start();
  const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE));
  if (!store) throw new Error("Mağaza bulunamadı");
  await client.db.transaction(async (tx) => {
    const [event] = await tx.select().from(integrationOutbox).where(and(eq(integrationOutbox.id, id), eq(integrationOutbox.storeId, store.id))).for("update");
    if (!event || event.status !== "failed") throw new Error("Yalnız bu mağazanın başarısız yerel teslimi yeniden denenebilir");
    const job = await tx.execute(sql`SELECT id FROM cengiz_jobs.job WHERE id = ${id} AND name = ${queueName} AND state = 'failed' FOR UPDATE`);
    if (job.rows.length !== 1) throw new Error("Kuyruk işi başarısız durumda değil; yeniden deneme kaydedilmedi");
    await boss.retry(queueName, id, { db: fromDrizzle(tx, sql) });
    await tx.update(integrationOutbox).set({ status: "pending", lastErrorCode: null }).where(eq(integrationOutbox.id, id));
    await tx.insert(auditEvents).values({ storeId: store.id, actorKind: "system", action: "integration.retry_requested", entityKind: "integration", entityRef: id, correlationId: randomUUID() });
  });
  console.log("Yerel teslim için kontrollü yeniden deneme kaydedildi.");
} finally { await boss.stop(); await client.close(); }
