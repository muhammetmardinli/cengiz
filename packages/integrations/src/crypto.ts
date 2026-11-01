import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import type { EncryptedEnvelope } from "@cengiz/db";
import { IntegrationError } from "./contracts";

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  return `{${Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(",")}}`;
}
function keyBytes(key: string) {
  if (!/^[a-f0-9]{64}$/.test(key)) throw new IntegrationError("INVALID_PAYLOAD");
  return Buffer.from(key, "hex");
}
export function payloadSignature(key: string, value: unknown) { return createHmac("sha256", keyBytes(key)).update(canonicalJson(value)).digest("hex"); }
export function encryptPayload(key: string, context: string, value: unknown): EncryptedEnvelope {
  const iv = randomBytes(12); const cipher = createCipheriv("aes-256-gcm", keyBytes(key), iv);
  cipher.setAAD(Buffer.from(context));
  const ciphertext = Buffer.concat([cipher.update(canonicalJson(value), "utf8"), cipher.final()]);
  return { version: 1, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), ciphertext: ciphertext.toString("base64") };
}
export function decryptPayload(key: string, context: string, envelope: EncryptedEnvelope): unknown {
  try {
    if (envelope.version !== 1 || envelope.ciphertext.length > 32_768) throw new Error();
    const decipher = createDecipheriv("aes-256-gcm", keyBytes(key), Buffer.from(envelope.iv, "base64"));
    decipher.setAAD(Buffer.from(context)); decipher.setAuthTag(Buffer.from(envelope.tag, "base64"));
    return JSON.parse(Buffer.concat([decipher.update(Buffer.from(envelope.ciphertext, "base64")), decipher.final()]).toString("utf8"));
  } catch { throw new IntegrationError("INVALID_PAYLOAD"); }
}
