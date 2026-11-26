import { eq } from "drizzle-orm";
import { z } from "zod";
import { serverEnvironment } from "@cengiz/config";
import { createDatabaseClient, stores } from "@cengiz/db";
import { createInventoryService } from "@cengiz/catalog/inventory";
import { createPromotionSettlementService } from "@cengiz/promotions/settlement";
import { createPaymentService } from "./payment";

let instance: Promise<ReturnType<typeof createPaymentService>> | undefined;
export function paymentRuntime() {
  instance ??= (async () => {
    const env = z.object({ APP_ORIGIN: z.url(), STORE_CODE: z.string().min(1), INTEGRATION_ENCRYPTION_KEY: z.string().regex(/^[a-f0-9]{64}$/) }).parse(serverEnvironment()); const client = createDatabaseClient("development");
    try {
      const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE!)); if (!store) throw new Error("STORE_NOT_CONFIGURED");
      const inventory = createInventoryService({ client, storeId: store.id }); const promotions = createPromotionSettlementService({ client, storeId: store.id });
      return createPaymentService({ client, storeId: store.id, baseURL: env.APP_ORIGIN, encryptionKey: env.INTEGRATION_ENCRYPTION_KEY, settlements: { settleStock: (id) => inventory.settle(id), releaseStock: (id) => inventory.release(id), settlePromotions: (sourceRef, kind, reason) => promotions.settle(sourceRef, kind, reason) } });
    } catch (error) { await client.close(); throw error; }
  })().catch((error: unknown) => { instance = undefined; throw error; });
  return instance;
}
