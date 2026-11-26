import { eq } from "drizzle-orm";
import { staffRuntime } from "@cengiz/auth/runtime";
import { createDatabaseClient, stores } from "@cengiz/db";
import { integrationEnvironment } from "@cengiz/integrations/runtime";
import { localFileStorage } from "@cengiz/integrations";
import { createFinanceService } from "./finance";

let instance: Promise<ReturnType<typeof createFinanceService>> | undefined;
export function financeRuntime() {
  instance ??= (async () => {
    const env = integrationEnvironment(); const client = createDatabaseClient("development");
    try { const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE)); if (!store) throw new Error("STORE_NOT_CONFIGURED"); return createFinanceService({ client, staff: await staffRuntime(), storeId: store.id, baseURL: env.APP_ORIGIN, storage: localFileStorage(env.storageDirectory) }); }
    catch (error) { await client.close(); throw error; }
  })().catch((error: unknown) => { instance = undefined; throw error; }); return instance;
}
