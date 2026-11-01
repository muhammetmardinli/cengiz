import { join } from "node:path";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { projectRoot, serverEnvironment } from "@cengiz/config";
import { createDatabaseClient, stores } from "@cengiz/db";
import { createStaffService } from "./service";
import { localMailCapture } from "./mail";

let instance: Promise<ReturnType<typeof createStaffService>> | undefined;
let runtimeClient: ReturnType<typeof createDatabaseClient> | undefined;
export function staffRuntime() {
  instance ??= (async () => {
    const parsed = z.object({ AUTH_SECRET: z.string().regex(/^[a-f0-9]{64}$/), APP_ORIGIN: z.url(), STORE_CODE: z.string().min(1), AUTH_MAIL_MODE: z.literal("local-capture") }).safeParse(serverEnvironment());
    if (!parsed.success) throw new Error("Kimlik ortamı geçersiz; npm run auth:init çalıştırın");
    const env = parsed.data;
    if (!["127.0.0.1", "localhost"].includes(new URL(env.APP_ORIGIN).hostname)) throw new Error("Yerel posta yakalayıcısı yalnız yerel adreste çalışır; gerçek gönderici IP-06'da bağlanacak");
    runtimeClient = createDatabaseClient("development");
    const [store] = await runtimeClient.db.select({ id: stores.id }).from(stores).where(eq(stores.code, env.STORE_CODE));
    if (!store) throw new Error("Yapılandırılmış mağaza bulunamadı");
    return createStaffService({ client: runtimeClient, storeId: store.id, secret: env.AUTH_SECRET, baseURL: env.APP_ORIGIN, sendMail: localMailCapture(join(projectRoot(), "local-data/auth-mail")) });
  })();
  return instance;
}
export async function closeStaffRuntime() { await runtimeClient?.close(); instance = undefined; runtimeClient = undefined; }
