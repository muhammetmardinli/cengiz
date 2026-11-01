import { loadDatabaseUrls } from "@cengiz/config";
import { createDatabaseClient } from "@cengiz/db";
import { createSafeLogger, localMailbox } from "@cengiz/integrations";
import { integrationEnvironment } from "@cengiz/integrations/runtime";
import { startIntegrationWorker } from "./worker";

const log = createSafeLogger();
const client = createDatabaseClient("development");
try {
  const env = integrationEnvironment();
  const worker = await startIntegrationWorker({ client, connectionString: loadDatabaseUrls().get("development", "application"), encryptionKey: env.INTEGRATION_ENCRYPTION_KEY, mail: localMailbox(env.mailboxDirectory), logger: log });
  let stopping = false;
  const stop = async () => { if (stopping) return; stopping = true; await worker.stop(); await client.close(); };
  process.once("SIGINT", () => { void stop().catch(() => { process.exitCode = 1; }); });
  process.once("SIGTERM", () => { void stop().catch(() => { process.exitCode = 1; }); });
} catch { log("worker.error", { errorCode: "WORKER_START_FAILED" }); await client.close(); process.exitCode = 1; }
