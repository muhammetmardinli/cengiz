import { eq } from "drizzle-orm";
import { createDatabaseClient, stores } from "@cengiz/db";
import { staffRuntime } from "@cengiz/auth/runtime";
import { integrationEnvironment } from "@cengiz/integrations/runtime";
import { localFileStorage } from "@cengiz/integrations";
import { createSettingsService } from "./service";
let instance: Promise<ReturnType<typeof createSettingsService>> | undefined;
export function settingsRuntime() {
  instance ??= (async () => {
    const env = integrationEnvironment(); const client = createDatabaseClient("development");
    try {
      const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE));
      if (!store) throw new Error("STORE_NOT_CONFIGURED");
      return createSettingsService({ client, staff: await staffRuntime(), storeId: store.id, baseURL: env.APP_ORIGIN, encryptionKey: env.INTEGRATION_ENCRYPTION_KEY, storage: localFileStorage(env.storageDirectory) });
    } catch (error) { await client.close(); throw error; }
  })().catch((error: unknown) => { instance = undefined; throw error; });
  return instance;
}
