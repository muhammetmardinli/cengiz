import { createDatabaseClient } from "@cengiz/db";
import { loadDatabaseUrls } from "@cengiz/config";
import { localMailbox } from "@cengiz/integrations";
import { startIntegrationWorker } from "../src/worker";

const client = createDatabaseClient("test");
await startIntegrationWorker({ client, connectionString: loadDatabaseUrls().get("test", "application"), encryptionKey: process.env.IP06_KEY!, schema: process.env.IP06_SCHEMA!, mail: localMailbox(process.env.IP06_MAILBOX!), pollingSeconds: 1, superviseSeconds: 1, heartbeatRefreshSeconds: 2,
  logger: () => {}, afterDelivery: async () => { process.send?.({ delivered: true }); await new Promise(() => {}); },
});
process.send?.({ ready: true });
