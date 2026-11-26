import { z } from "zod";
import { shippingEligibilityRulesSchema, shippingTariffSchema, type ShippingEligibilityRules, type ShippingTariff } from "@cengiz/shipping/contracts";
export const optionalModules = ["promotions", "content", "reports", "support"] as const;
export type StoreModule = typeof optionalModules[number];
const shortText = (max: number) => z.string().trim().max(max);
const optionalEmail = z.union([z.literal(""), z.email().max(254)]);
export const allowedOriginSchema = z.url().max(255).refine((value) => {
  const url = new URL(value);
  return !url.username && !url.password && !url.hostname.includes("*") && url.pathname === "/" && !url.search && !url.hash && (url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)));
}, "Yalnız HTTPS kök adresi veya yerel HTTP adresi kullanılabilir").transform((value) => new URL(value).origin);
export const storeSettingsSchema = z.object({
  name: z.string().trim().min(1).max(200), logoId: z.uuid().nullable(),
  currency: z.literal("TRY"), locale: z.literal("tr-TR"), timeZone: z.literal("Europe/Istanbul"),
  modules: z.array(z.enum(optionalModules)).max(4).refine((values) => new Set(values).size === values.length),
  allowedOrigins: z.array(allowedOriginSchema).min(1).max(10).refine((values) => new Set(values).size === values.length),
  company: z.object({ legalName: shortText(200), taxNumber: z.string().regex(/^(?:\d{10,11})?$/), taxOffice: shortText(100), address: shortText(1000) }).strict(),
  contact: z.object({ email: optionalEmail, phone: shortText(32).refine((value) => !value || /^[+()\d\s-]{5,32}$/.test(value)) }).strict(),
  shipping: z.object({ eligibilityRules: shippingEligibilityRulesSchema, tariff: shippingTariffSchema }).strict(),
}).strict();
export type StoreSettings = z.infer<typeof storeSettingsSchema>;
export const settingsCommandSchema = z.object({ action: z.literal("settings.update"), version: z.number().int().positive(), settings: storeSettingsSchema }).strict();
export type SettingsCommand = z.infer<typeof settingsCommandSchema>;
const baseConnection = { action: z.literal("connection.update"), version: z.number().int().min(0), clearCredentials: z.boolean() };
const credential = z.string().max(2048).optional();
export const connectionCommandSchema = z.discriminatedUnion("kind", [
  z.object({ ...baseConnection, kind: z.literal("email"), provider: z.enum(["local-mailbox", "resend", "smtp"]), mode: z.enum(["local", "test", "live"]), config: z.object({ sender: optionalEmail, host: z.string().trim().max(253).optional(), port: z.enum(["", "25", "465", "587"]).optional(), username: z.string().trim().max(254).optional() }).strict(), credentials: z.object({ apiKey: credential, password: credential }).strict() }).strict(),
  z.object({ ...baseConnection, kind: z.literal("payment"), provider: z.enum(["not-configured", "paytr"]), mode: z.enum(["test", "live"]), config: z.object({ merchantId: z.string().regex(/^\d{0,32}$/) }).strict(), credentials: z.object({ merchantKey: credential, merchantSalt: credential }).strict() }).strict(),
  z.object({ ...baseConnection, kind: z.literal("shipping"), provider: z.enum(["not-configured", "manual"]), mode: z.literal("local"), config: z.object({ carrier: shortText(100) }).strict(), credentials: z.object({}).strict() }).strict(),
]).superRefine((command, context) => {
  if (command.kind === "email" && (command.provider === "local-mailbox") !== (command.mode === "local")) context.addIssue({ code: "custom", message: "Sağlayıcı ve ortam eşleşmiyor", path: ["mode"] });
  if (command.kind === "email" && command.provider === "smtp") {
    if (!command.config.sender) context.addIssue({ code: "custom", message: "Gönderen adresi gerekli", path: ["config", "sender"] });
    if (!command.config.host) context.addIssue({ code: "custom", message: "SMTP sunucusu gerekli", path: ["config", "host"] });
    if (!command.config.port) context.addIssue({ code: "custom", message: "SMTP portu gerekli", path: ["config", "port"] });
    if (!command.config.username) context.addIssue({ code: "custom", message: "SMTP kullanıcı adı gerekli", path: ["config", "username"] });
  }
  if (command.clearCredentials && Object.values(command.credentials).some((value) => !!value)) context.addIssue({ code: "custom", message: "Silme ve yeni anahtar aynı anda kullanılamaz", path: ["credentials"] });
  if ((command.provider === "local-mailbox" || command.provider === "not-configured") && Object.values(command.credentials).some(Boolean)) context.addIssue({ code: "custom", message: "Bu sağlayıcı için anahtar girilmez", path: ["credentials"] });
});
export type ConnectionCommand = z.infer<typeof connectionCommandSchema>;
export const revokeMemberSessionsSchema = z.object({ action: z.literal("member.sessions.revoke"), memberId: z.uuid(), version: z.number().int().positive() }).strict();
export const defaultShippingSettings: { eligibilityRules: ShippingEligibilityRules; tariff: ShippingTariff } = {
  eligibilityRules: { version: 1, allowedProvinces: [], blockedProvinces: [], allowedDistricts: {}, blockedDistricts: {}, allowedPostalRanges: [], blockedPostalCodes: [] },
  tariff: { version: 1, currency: "TRY", method: "fixed", baseFeeMinor: "0", freeShippingThresholdMinor: null, weightTiers: [], desiTiers: [], desiDivisorMm3: 3_000_000 },
};
export function initialStoreSettings(name: string, origin: string): StoreSettings {
  return storeSettingsSchema.parse({ name, logoId: null, currency: "TRY", locale: "tr-TR", timeZone: "Europe/Istanbul", modules: [...optionalModules], allowedOrigins: [origin], company: { legalName: "", taxNumber: "", taxOffice: "", address: "" }, contact: { email: "", phone: "" }, shipping: defaultShippingSettings });
}
export function publicStoreSettings(settings: StoreSettings) {
  return { schemaVersion: 1, name: settings.name, logoId: settings.logoId, currency: settings.currency, locale: settings.locale, timeZone: settings.timeZone, modules: settings.modules };
}
