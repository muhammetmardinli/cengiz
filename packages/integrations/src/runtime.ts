import { join } from "node:path";
import { z } from "zod";
import { projectRoot, serverEnvironment } from "@cengiz/config";
export function integrationEnvironment() {
  const result = z.object({ INTEGRATION_ENCRYPTION_KEY: z.string().regex(/^[a-f0-9]{64}$/), INTEGRATIONS_MODE: z.enum(["local", "remote"]), APP_ORIGIN: z.url(), STORE_CODE: z.string().min(1) }).safeParse(serverEnvironment());
  if (!result.success) throw new Error("Entegrasyon ortamı geçersiz; npm run worker:setup çalıştırın");
  if (result.data.INTEGRATIONS_MODE === "local" && !["127.0.0.1", "localhost"].includes(new URL(result.data.APP_ORIGIN).hostname)) throw new Error("Yerel adaptörler yalnız yerel uygulama adresiyle kullanılabilir");
  return { ...result.data, mailboxDirectory: join(projectRoot(), "local-data/mailbox"), storageDirectory: join(projectRoot(), "local-data/storage") };
}
