import { PgBoss } from "pg-boss";
import { loadDatabaseUrls } from "@cengiz/config";
import { createDatabaseClient } from "@cengiz/db";
import { defaultQueueSchema, queueName, queuePolicy } from "@cengiz/integrations";

const target = process.argv.includes("--test") ? "test" : "development";
const boss = new PgBoss({ connectionString: loadDatabaseUrls().get(target, "migration"), schema: defaultQueueSchema, supervise: false, schedule: false, registerInstance: false });
const client = createDatabaseClient(target, "migration");
try {
  await boss.start();
  await boss.createQueue(queueName, { ...queuePolicy, partition: false });
  await boss.updateQueue(queueName, queuePolicy);
  await client.pool.query(`GRANT USAGE ON SCHEMA ${defaultQueueSchema} TO cengiz_app`);
  await client.pool.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA ${defaultQueueSchema} TO cengiz_app`);
  await client.pool.query(`GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA ${defaultQueueSchema} TO cengiz_app`);
  console.log(`${target}: pg-boss şeması ve yerel entegrasyon kuyruğu hazır.`);
} finally { await boss.stop(); await client.close(); }
