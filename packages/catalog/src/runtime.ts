import { eq } from "drizzle-orm";
import { createDatabaseClient, stores } from "@cengiz/db";
import { serverEnvironment } from "@cengiz/config";
import { staffRuntime } from "@cengiz/auth/runtime";
import { integrationEnvironment } from "@cengiz/integrations/runtime";
import { localFileStorage } from "@cengiz/integrations";
import { createCatalogService } from "./service";
import { createMediaLibrary } from "./media-library";
import { createMediaService } from "./media";
import { createGroupingService } from "./grouping";
import { createInventoryService } from "./inventory";
import { createTransferService } from "./transfer";
import { createStorefrontCatalog } from "./storefront";
import { uploadStorefrontImage } from "./storefront-media";
let instance: Promise<ReturnType<typeof createCatalogService> & { library: ReturnType<typeof createMediaLibrary>; media: ReturnType<typeof createMediaService>; grouping: ReturnType<typeof createGroupingService>; inventory: ReturnType<typeof createInventoryService>; transfers: ReturnType<typeof createTransferService>; storefront: ReturnType<typeof createStorefrontCatalog>; uploadEditorial: (headers: Headers, file: File) => Promise<{ id: string }> }> | undefined;
export function catalogRuntime() {
  instance ??= (async () => {
    const env = serverEnvironment(); const client = createDatabaseClient("development");
    try {
      const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE!));
      if (!store) throw new Error("STORE_NOT_CONFIGURED");
      const staff = await staffRuntime();
      const storage = localFileStorage(integrationEnvironment().storageDirectory);
      const media = createMediaService({ client, staff, storeId: store.id, storage, baseURL: env.APP_ORIGIN! });
      const grouping = createGroupingService({ client, staff, storeId: store.id, baseURL: env.APP_ORIGIN! });
      const inventory = createInventoryService({ client, staff, storeId: store.id, baseURL: env.APP_ORIGIN! });
      const transfers = createTransferService({ client, staff, storeId: store.id, baseURL: env.APP_ORIGIN!, storage });
      return Object.assign(createCatalogService({ client, staff, storeId: store.id, baseURL: env.APP_ORIGIN!, media }), { library: createMediaLibrary({client,staff,storeId:store.id,storage,baseURL:env.APP_ORIGIN!}), media, grouping, inventory, transfers, uploadEditorial: async (headers: Headers, file: File) => { await staff.requireStaff(headers, "content.publish", store.id); return uploadStorefrontImage(client, storage, store.id, file); }, storefront: createStorefrontCatalog({ client, storeId: store.id, storage }) });
    } catch (error) { await client.close(); throw error; }
  })().catch((error: unknown) => { instance = undefined; throw error; });
  return instance;
}
