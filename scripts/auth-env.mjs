import { randomBytes } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { parse } from "dotenv";

const path = new URL("../.env.local", import.meta.url);
const values = parse(readFileSync(path, "utf8"));
const defaults = {
  AUTH_SECRET: randomBytes(32).toString("hex"),
  APP_ORIGIN: "http://127.0.0.1:3000",
  STORE_CODE: "demo-local",
  AUTH_MAIL_MODE: "local-capture",
};
for (const [key, value] of Object.entries(defaults)) {
  if (!values[key]) appendFileSync(path, `\n${key}=${value}\n`);
}
console.log("Kimlik ortamı hazır; gizli değerler yalnız korunan .env.local içinde.");
