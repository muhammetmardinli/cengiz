import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { IntegrationError } from "./contracts";

const merchantOrderIdSchema = z.string().regex(/^[A-Za-z0-9]{1,64}$/);
const minorSchema = z.string().regex(/^(0|[1-9]\d*)$/);
const plainText = (max: number) => z.string().trim().min(1).max(max);
const safeUrl = z.url().max(2_048).refine((value) => {
  const url = new URL(value);
  return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
});
export const paytrCredentialsSchema = z.object({ merchantId: z.string().regex(/^\d{1,32}$/), merchantKey: z.string().min(1).max(2_048), merchantSalt: z.string().min(1).max(2_048) }).strict();
export type PaytrCredentials = z.infer<typeof paytrCredentialsSchema>;
export const paytrSessionInputSchema = z.object({
  merchantOrderId: merchantOrderIdSchema, userIp: z.union([z.ipv4(), z.ipv6()]), email: z.email().max(100).refine((value) => /^[\x00-\x7F]+$/.test(value)), paymentAmountMinor: minorSchema,
  basket: z.array(z.tuple([plainText(200), z.string().regex(/^\d+\.\d{2}$/), z.number().int().positive()])).min(1).max(1_000),
  userName: plainText(60), userAddress: plainText(400), userPhone: plainText(20), okUrl: safeUrl, failUrl: safeUrl,
  testMode: z.boolean(), timeoutMinutes: z.number().int().min(1).max(60).default(15), noInstallment: z.boolean().default(false), maxInstallment: z.number().int().min(0).max(12).default(0), language: z.enum(["tr", "en"]).default("tr"),
}).strict();
export type PaytrSessionInput = z.infer<typeof paytrSessionInputSchema>;
export const paytrCallbackSchema = z.object({
  merchant_oid: merchantOrderIdSchema, status: z.enum(["success", "failed"]), total_amount: minorSchema, hash: z.string().min(1).max(512),
  payment_amount: minorSchema, currency: z.string().trim().max(8), payment_type: z.enum(["card", "eft"]), test_mode: z.enum(["0", "1"]).optional(), failed_reason_code: z.string().trim().max(64).optional(), failed_reason_msg: z.string().trim().max(500).optional(),
}).strict();
export type PaytrCallback = z.infer<typeof paytrCallbackSchema>;

function hmacBase64(key: string, value: string) { return createHmac("sha256", key).update(value, "utf8").digest("base64"); }
export function paytrSessionToken(credentials: PaytrCredentials, input: PaytrSessionInput, encodedBasket: string) {
  const parsedCredentials = paytrCredentialsSchema.parse(credentials); const parsed = paytrSessionInputSchema.parse(input);
  const noInstallment = parsed.noInstallment ? "1" : "0"; const testMode = parsed.testMode ? "1" : "0"; const currency = "TL";
  const signed = `${parsedCredentials.merchantId}${parsed.userIp}${parsed.merchantOrderId}${parsed.email}${parsed.paymentAmountMinor}${encodedBasket}${noInstallment}${parsed.maxInstallment}${currency}${testMode}${parsedCredentials.merchantSalt}`;
  return hmacBase64(parsedCredentials.merchantKey, signed);
}
export function paytrCallbackToken(credentials: PaytrCredentials, callback: Pick<PaytrCallback, "merchant_oid" | "status" | "total_amount">) {
  const parsedCredentials = paytrCredentialsSchema.parse(credentials);
  return hmacBase64(parsedCredentials.merchantKey, `${callback.merchant_oid}${parsedCredentials.merchantSalt}${callback.status}${callback.total_amount}`);
}
export function verifyPaytrCallback(credentials: PaytrCredentials, callback: PaytrCallback) {
  const parsed = paytrCallbackSchema.parse(callback); const expected = Buffer.from(paytrCallbackToken(credentials, parsed)); const actual = Buffer.from(parsed.hash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export function paytrCallbackDedupe(callback: PaytrCallback) {
  return createHash("sha256").update(`paytr:${callback.merchant_oid}`).digest("hex");
}

export function createPaytrIframeAdapter(credentials: PaytrCredentials, fetcher: typeof fetch = fetch) {
  const parsedCredentials = paytrCredentialsSchema.parse(credentials);
  return {
    id: "paytr" as const,
    async createSession(raw: PaytrSessionInput) {
      const input = paytrSessionInputSchema.parse(raw); const basket = Buffer.from(JSON.stringify(input.basket), "utf8").toString("base64");
      const form = new URLSearchParams({ merchant_id: parsedCredentials.merchantId, user_ip: input.userIp, merchant_oid: input.merchantOrderId, email: input.email, payment_amount: input.paymentAmountMinor, paytr_token: paytrSessionToken(parsedCredentials, input, basket), user_basket: basket, debug_on: input.testMode ? "1" : "0", no_installment: input.noInstallment ? "1" : "0", max_installment: String(input.maxInstallment), user_name: input.userName, user_address: input.userAddress, user_phone: input.userPhone, merchant_ok_url: input.okUrl, merchant_fail_url: input.failUrl, timeout_limit: String(input.timeoutMinutes), currency: "TL", test_mode: input.testMode ? "1" : "0", lang: input.language });
      let response: Response;
      try { response = await fetcher("https://www.paytr.com/odeme/api/get-token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" }, body: form, signal: AbortSignal.timeout(20_000), redirect: "error" }); }
      catch { throw new IntegrationError("UNEXPECTED_FAILURE", true); }
      if (!response.ok) throw new IntegrationError("UNEXPECTED_FAILURE", response.status >= 500);
      const body = z.union([z.object({ status: z.literal("success"), token: z.string().min(20).max(1_024) }), z.object({ status: z.literal("failed"), reason: z.string().max(1_000) })]).safeParse(await response.json().catch(() => null));
      if (!body.success) throw new IntegrationError("INVALID_PAYLOAD");
      if (body.data.status === "failed") return { state: "failed" as const, reason: body.data.reason };
      return { state: "confirmed" as const, token: body.data.token, iframeUrl: `https://www.paytr.com/odeme/guvenli/${encodeURIComponent(body.data.token)}` };
    },
    verifyCallback(callback: PaytrCallback) { return verifyPaytrCallback(parsedCredentials, callback); },
  };
}
