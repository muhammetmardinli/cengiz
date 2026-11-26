import { eq } from "drizzle-orm";
import { staffRuntime } from "@cengiz/auth/runtime";
import { catalogRuntime } from "@cengiz/catalog/runtime";
import { serverEnvironment } from "@cengiz/config";
import { createDatabaseClient, stores } from "@cengiz/db";
import { createPromotionSettlementService } from "@cengiz/promotions/settlement";
import { createReturnService } from "./returns";

let instance: Promise<ReturnType<typeof createReturnService>> | undefined;
export function returnRuntime() {
  instance ??= (async () => {
    const env = serverEnvironment(); const client = createDatabaseClient("development");
    try {
      const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE!)); if (!store) throw new Error("STORE_NOT_CONFIGURED");
      const catalog = await catalogRuntime();
      return createReturnService({ client, staff: await staffRuntime(), storeId: store.id, inventory: catalog.inventory, promotions: createPromotionSettlementService({ client, storeId: store.id }) });
    } catch (error) { await client.close(); throw error; }
  })().catch((error: unknown) => { instance = undefined; throw error; }); return instance;
}
