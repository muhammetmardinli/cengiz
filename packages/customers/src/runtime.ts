import { createHash, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { serverEnvironment } from "@cengiz/config";
import { createDatabaseClient, stores } from "@cengiz/db";
import { staffRuntime } from "@cengiz/auth/runtime";
import { createPublisher } from "@cengiz/integrations";
import { integrationEnvironment } from "@cengiz/integrations/runtime";
import { createCustomerService } from "./service";
let instance: Promise<ReturnType<typeof createCustomerService>> | undefined;
export function customerRuntime() {
  instance ??= (async () => {
    const env = z.object({ AUTH_SECRET: z.string().regex(/^[a-f0-9]{64}$/), APP_ORIGIN: z.url(), STORE_CODE: z.string().min(1), AUTH_MAIL_MODE: z.enum(["local-capture", "smtp"]), GOOGLE_CLIENT_ID: z.string().optional(), GOOGLE_CLIENT_SECRET: z.string().optional() }).parse(serverEnvironment());
    if (!!env.GOOGLE_CLIENT_ID !== !!env.GOOGLE_CLIENT_SECRET) throw new Error("GOOGLE_CREDENTIALS_INCOMPLETE");
    const client = createDatabaseClient("development");
    try {
      const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE)); if (!store) throw new Error("STORE_NOT_CONFIGURED");
      const queue = await createPublisher({ client, encryptionKey: integrationEnvironment().INTEGRATION_ENCRYPTION_KEY });
      return createCustomerService({ client, staff: await staffRuntime(), storeId: store.id, secret: env.AUTH_SECRET, baseURL: env.APP_ORIGIN,
        ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } } : {}),
        sendMail: async (message) => { await client.db.transaction((tx) => queue.enqueueMail(tx, { storeId: store.id, correlationId: randomUUID(), idempotencyKey: `customer:${createHash("sha256").update(message.url).digest("hex")}`, message })); },
      });
    } catch (error) { await client.close(); throw error; }
  })().catch((error: unknown) => { instance = undefined; throw error; });
  return instance;
}
