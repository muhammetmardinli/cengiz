import { eq } from "drizzle-orm";
import { createDatabaseClient, stores } from "@cengiz/db";
import { serverEnvironment } from "@cengiz/config";
import { staffRuntime } from "@cengiz/auth/runtime";
import { createPromotionService } from "./service";
let instance: Promise<ReturnType<typeof createPromotionService>> | undefined;
export function promotionRuntime() {
  instance ??= (async () => {
    const env = serverEnvironment(); const client = createDatabaseClient("development");
    try { const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE!)); if (!store) throw new Error("STORE_NOT_CONFIGURED"); return createPromotionService({ client, staff: await staffRuntime(), storeId: store.id, baseURL: env.APP_ORIGIN! }); }
    catch (error) { await client.close(); throw error; }
  })().catch((error: unknown) => { instance = undefined; throw error; });
  return instance;
}
