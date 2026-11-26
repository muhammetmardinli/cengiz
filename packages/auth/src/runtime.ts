import { createHash, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { serverEnvironment } from "@cengiz/config";
import { createDatabaseClient, stores } from "@cengiz/db";
import { createStaffService } from "./service";
import { createPublisher } from "@cengiz/integrations";
import { integrationEnvironment } from "@cengiz/integrations/runtime";

let instance: Promise<ReturnType<typeof createStaffService>> | undefined;
let runtimeClient: ReturnType<typeof createDatabaseClient> | undefined;
let publisher: Awaited<ReturnType<typeof createPublisher>> | undefined;
export function staffRuntime() {
  instance ??= (async () => {
    const parsed = z.object({ AUTH_SECRET: z.string().regex(/^[a-f0-9]{64}$/), APP_ORIGIN: z.url(), STORE_CODE: z.string().min(1), AUTH_MAIL_MODE: z.enum(["local-capture", "smtp"]) }).safeParse(serverEnvironment());
    if (!parsed.success) throw new Error("Kimlik ortamı geçersiz; npm run auth:init çalıştırın");
    const env = parsed.data;
    runtimeClient = createDatabaseClient("development");
    const [store] = await runtimeClient.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE));
    if (!store) throw new Error("Yapılandırılmış mağaza bulunamadı");
    const client = runtimeClient;
    const queue = await createPublisher({ client, encryptionKey: integrationEnvironment().INTEGRATION_ENCRYPTION_KEY });
    publisher = queue;
    return createStaffService({ client, storeId: store.id, secret: env.AUTH_SECRET, baseURL: env.APP_ORIGIN,
      queueMail: (tx, message, context) => queue.enqueueMail(tx, { ...context, message }),
      sendMail: async (message) => { await client.db.transaction((tx) => queue.enqueueMail(tx, { storeId: store.id, correlationId: randomUUID(), idempotencyKey: `auth:${createHash("sha256").update(message.url).digest("hex")}`, message })); },
    });
  })().catch(async (error: unknown) => { await publisher?.close().catch(() => {}); await runtimeClient?.close().catch(() => {}); publisher = undefined; runtimeClient = undefined; instance = undefined; throw error; });
  return instance;
}
export async function closeStaffRuntime() { await publisher?.close(); await runtimeClient?.close(); publisher = undefined; instance = undefined; runtimeClient = undefined; }
