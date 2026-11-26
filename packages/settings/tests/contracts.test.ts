import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { allowedOriginSchema, connectionCommandSchema, initialStoreSettings, publicStoreSettings, storeSettingsSchema } from "@cengiz/config/store";
import { maxLogoBytes, normalizeLogo } from "../src/service";
test("settings validate origins, fixed commerce context and public/private separation", () => {
  const settings = initialStoreSettings("Mağaza", "http://127.0.0.1:3000");
  assert.equal(allowedOriginSchema.parse("https://SHOP.example.com/"), "https://shop.example.com");
  for (const value of ["http://shop.example.com", "https://*.example.com", "https://user:secret@example.com", "https://example.com/path", "https://example.com/?key=private"]) assert.equal(allowedOriginSchema.safeParse(value).success, false);
  assert.equal(storeSettingsSchema.safeParse({ ...settings, currency: "USD" }).success, false);
  assert.equal(storeSettingsSchema.safeParse({ ...settings, modules: ["reports", "reports"] }).success, false);
  assert.equal(storeSettingsSchema.safeParse({ ...settings, secret: "unexpected" }).success, false);
  assert.equal(storeSettingsSchema.safeParse({ ...settings, shipping: { ...settings.shipping, tariff: { ...settings.shipping.tariff, method: "unknown" } } }).success, false);
  assert.equal(storeSettingsSchema.safeParse({ ...settings, shipping: { ...settings.shipping, tariff: { ...settings.shipping.tariff, method: "weight", weightTiers: [] } } }).success, false);
  const projection = publicStoreSettings({ ...settings, company: { legalName: "Private", taxNumber: "1234567890", taxOffice: "Private", address: "Private" }, contact: { email: "private@example.invalid", phone: "" } });
  for (const key of ["company", "contact", "allowedOrigins"]) assert.ok(!(key in projection));
  assert.ok(!JSON.stringify(projection).includes("Private"));
});
test("connection commands reject unsupported providers, modes and ambiguous secret removal", () => {
  const base = { action: "connection.update", kind: "email", provider: "resend", mode: "test", version: 0, clearCredentials: false, config: { sender: "sender@example.invalid" }, credentials: { apiKey: "synthetic-key" } };
  assert.equal(connectionCommandSchema.safeParse(base).success, true);
  assert.equal(connectionCommandSchema.safeParse({ ...base, clearCredentials: true }).success, false);
  assert.equal(connectionCommandSchema.safeParse({ ...base, provider: "local-mailbox" }).success, false);
  assert.equal(connectionCommandSchema.safeParse({ ...base, provider: "unknown" }).success, false);
  assert.equal(connectionCommandSchema.safeParse({ ...base, connected: true }).success, false);
  assert.equal(connectionCommandSchema.safeParse({ ...base, credentials: { token: "unexpected" } }).success, false);
});
test("SMTP connection command accepts cPanel mailbox settings", () => {
  const smtp = {
    action: "connection.update",
    kind: "email",
    provider: "smtp",
    mode: "live",
    version: 0,
    clearCredentials: false,
    config: { sender: "bildirim@batmanlife.com", host: "batmanlife.com", port: "465", username: "bildirim@batmanlife.com" },
    credentials: { password: "synthetic-password" },
  };
  assert.equal(connectionCommandSchema.safeParse(smtp).success, true);
  assert.equal(connectionCommandSchema.safeParse({ ...smtp, config: { ...smtp.config, port: "999" } }).success, false);
  assert.equal(connectionCommandSchema.safeParse({ ...smtp, config: { ...smtp.config, host: "" } }).success, false);
});
test("logo pipeline verifies actual images, limits pixels and removes metadata", async () => {
  const source = await sharp({ create: { width: 600, height: 300, channels: 3, background: "#2463a0" } }).jpeg().withMetadata({ exif: { IFD0: { Artist: "Synthetic fixture" } } }).toBuffer();
  assert.ok((await sharp(source).metadata()).exif);
  const output = await normalizeLogo(source); const metadata = await sharp(output).metadata();
  assert.equal(metadata.format, "png"); assert.equal(metadata.width, 256); assert.equal(metadata.height, 128); assert.equal(metadata.exif, undefined);
  await assert.rejects(normalizeLogo(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')), /LOGO_INVALID/);
  await assert.rejects(normalizeLogo(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0])), /LOGO_INVALID/);
  await assert.rejects(normalizeLogo(Buffer.alloc(maxLogoBytes + 1)), /LOGO_TOO_LARGE/);
  const tooManyPixels = await sharp({ create: { width: 2500, height: 2500, channels: 3, background: "#fff" } }).png().toBuffer();
  await assert.rejects(normalizeLogo(tooManyPixels), /LOGO_INVALID/);
});
