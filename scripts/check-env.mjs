import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const templatePath = fileURLToPath(new URL("../.env.example", import.meta.url));
const template = Object.fromEntries(
  readFileSync(templatePath, "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const separator = line.indexOf("=");
      if (separator < 1) throw new Error(".env.example içinde geçersiz satır var");
      return [line.slice(0, separator), line.slice(separator + 1)];
    }),
);

const portText = process.env.PORT ?? template.PORT;
const port = Number(portText);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT 1 ile 65535 arasında tam sayı olmalı");
}

const originText = process.env.APP_ORIGIN ?? template.APP_ORIGIN;
let origin;
try {
  origin = new URL(originText);
} catch {
  throw new Error("APP_ORIGIN geçerli bir URL olmalı");
}
if (
  !["http:", "https:"].includes(origin.protocol) ||
  origin.username ||
  origin.password ||
  origin.pathname !== "/" ||
  origin.search ||
  origin.hash
) {
  throw new Error("APP_ORIGIN yalnız http(s) kök adresi olmalı");
}

console.log("Ortam şablonu ve PORT/APP_ORIGIN biçimi geçerli.");
