import { randomBytes } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { parse } from "dotenv";
const path = new URL("../.env.local", import.meta.url);
const values = parse(readFileSync(path, "utf8"));
for (const [key, value] of Object.entries({ INTEGRATION_ENCRYPTION_KEY: randomBytes(32).toString("hex"), INTEGRATIONS_MODE: "local" })) {
  if (!values[key]) appendFileSync(path, `\n${key}=${value}\n`);
}
console.log("Yerel entegrasyon ortamı hazır; anahtar korunan .env.local içinde.");
