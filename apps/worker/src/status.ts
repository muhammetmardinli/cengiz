import { eq, sql } from "drizzle-orm";
import { createDatabaseClient, stores } from "@cengiz/db";
import { defaultQueueSchema, queueName } from "@cengiz/integrations";
import { integrationEnvironment } from "@cengiz/integrations/runtime";
const client = createDatabaseClient("development");
try {
  const env = integrationEnvironment();
  const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE));
  if (!store) throw new Error("Mağaza bulunamadı");
  const result = await client.db.execute(sql`SELECT event.id, event.correlation_id, event.status, event.attempts, event.last_error_code, job.state AS queue_state, job.retry_count, job.start_after, event.created_at, event.delivered_at FROM integration_outbox AS event LEFT JOIN ${sql.raw(`${defaultQueueSchema}.job`)} AS job ON job.id = event.id AND job.name = ${queueName} WHERE event.store_id = ${store.id} ORDER BY event.created_at DESC LIMIT 25`);
  console.log(JSON.stringify(result.rows, null, 2));
} finally { await client.close(); }
