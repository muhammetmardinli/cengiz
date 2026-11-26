import { stdin, stdout } from "node:process";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { serverEnvironment } from "@cengiz/config";
import { createDatabaseClient, stores, storeConnections } from "@cengiz/db";
import { encryptPayload } from "@cengiz/integrations";

function argument(name: string) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function readSecret(prompt: string) {
  return new Promise<string>((resolve, reject) => {
    stdout.write(prompt);
    const chunks: Buffer[] = [];
    const onData = (raw: Buffer | string) => {
      const chunk = Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
      if (chunk[0] === 3) {
        stdin.setRawMode?.(false);
        stdout.write("\n");
        reject(new Error("Cancelled"));
        return;
      }
      if (chunk[0] === 13 || chunk[0] === 10) {
        stdin.setRawMode?.(false);
        stdin.pause();
        stdout.write("\n");
        resolve(Buffer.concat(chunks).toString("utf8"));
        return;
      }
      if (chunk[0] === 127 || chunk[0] === 8) {
        chunks.pop();
        return;
      }
      chunks.push(Buffer.from(chunk));
    };
    stdin.resume();
    stdin.setRawMode?.(true);
    stdin.on("data", onData);
  });
}

const env = serverEnvironment();
const encryptionKey = z.object({ INTEGRATION_ENCRYPTION_KEY: z.string().regex(/^[a-f0-9]{64}$/), STORE_CODE: z.string().min(1) }).parse(env);
const host = argument("host") ?? "batmanlife.com";
const port = z.enum(["25", "465", "587"]).parse(argument("port") ?? "465");
const username = argument("username") ?? "bildirim@batmanlife.com";
const sender = z.email().max(254).parse(argument("sender") ?? "bildirim@batmanlife.com");
const password = await readSecret("SMTP posta kutusu parolası: ");
if (!password || password.length > 2048) throw new Error("SMTP parolası geçersiz");

const client = createDatabaseClient("development");
try {
  const [store] = await client.db.select({ id: stores.id }).from(stores).where(eq(stores.code, encryptionKey.STORE_CODE));
  if (!store) throw new Error("Mağaza bulunamadı");
  const [current] = await client.db.select({ version: storeConnections.version }).from(storeConnections).where(and(eq(storeConnections.storeId, store.id), eq(storeConnections.kind, "email")));
  const version = (current?.version ?? 0) + 1;
  const publicConfig = { sender, host, port, username };
  const secretEnvelope = encryptPayload(encryptionKey.INTEGRATION_ENCRYPTION_KEY, `${store.id}:connection:email:${version}`, { password });
  await client.db.insert(storeConnections).values({ storeId: store.id, kind: "email", version, provider: "smtp", mode: "live", publicConfig, secretEnvelope }).onConflictDoUpdate({
    target: [storeConnections.storeId, storeConnections.kind],
    set: { version, provider: "smtp", mode: "live", publicConfig, secretEnvelope, updatedAt: new Date() },
  });
  console.log("SMTP ayarı şifreli olarak kaydedildi.");
} finally {
  await client.close();
}
