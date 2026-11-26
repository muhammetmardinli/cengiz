import { eq } from 'drizzle-orm';
import { serverEnvironment } from '@cengiz/config';
import { createDatabaseClient, stores } from '@cengiz/db';
import { staffRuntime } from '@cengiz/auth/runtime';
import { createOrderAdminService } from './order';
import { checkoutRuntime } from './runtime';
import { createFulfillmentService } from './fulfillment';

let instance: Promise<ReturnType<typeof createOrderAdminService>> | undefined;
export function orderRuntime() {
  instance ??= (async () => {
    const env = serverEnvironment(); const client = createDatabaseClient('development');
    try {
      const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE!));
      if (!store) throw new Error('STORE_NOT_CONFIGURED');
      const staff = await staffRuntime();
      return createOrderAdminService({ client, staff, checkout: await checkoutRuntime(), fulfillment: createFulfillmentService({ client, staff, storeId: store.id }), storeId: store.id, baseURL: env.APP_ORIGIN! });
    } catch (error) { await client.close(); throw error; }
  })().catch((error: unknown) => { instance = undefined; throw error; });
  return instance;
}
