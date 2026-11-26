import assert from "node:assert/strict";
import { test } from "node:test";
import { createPaytrIframeAdapter, paytrCallbackToken, paytrSessionToken, verifyPaytrCallback, type PaytrSessionInput } from "../src/paytr";

const credentials = { merchantId: "123456", merchantKey: "test-merchant-key", merchantSalt: "test-merchant-salt" };
const input: PaytrSessionInput = { merchantOrderId: "CNGZABC123", userIp: "203.0.113.10", email: "test@example.com", paymentAmountMinor: "12990", basket: [["Test urunu", "129.90", 1]], userName: "Test User", userAddress: "Test address", userPhone: "+905550000000", okUrl: "https://example.com/payment/ok", failUrl: "https://example.com/payment/fail", testMode: true, timeoutMinutes: 15, noInstallment: false, maxInstallment: 0, language: "tr" };

test("PayTR session and callback hashes follow the documented concatenation order", () => {
  const basket = Buffer.from(JSON.stringify(input.basket)).toString("base64");
  assert.equal(paytrSessionToken(credentials, input, basket), "RSUlRAy7umisL6xkhgLGBx456XJowdGpBKpXpTJe+Nc=");
  const callback = { merchant_oid: input.merchantOrderId, status: "success" as const, total_amount: "12990", hash: "", payment_amount: "12990", currency: "TL", payment_type: "card" as const, test_mode: "1" as const };
  callback.hash = paytrCallbackToken(credentials, callback);
  assert.equal(verifyPaytrCallback(credentials, callback), true);
  assert.equal(verifyPaytrCallback(credentials, { ...callback, total_amount: "12991" }), false);
});

test("PayTR adapter sends only the documented server-side form and handles token result", async () => {
  let sent: URLSearchParams | undefined;
  const adapter = createPaytrIframeAdapter(credentials, async (_url, init) => { sent = init?.body as URLSearchParams; return Response.json({ status: "success", token: "a".repeat(40) }); });
  const result = await adapter.createSession(input);
  assert.equal(result.state, "confirmed"); assert.equal(sent?.get("merchant_key"), null); assert.equal(sent?.get("merchant_salt"), null);
  assert.equal(sent?.get("merchant_oid"), input.merchantOrderId); assert.equal(sent?.get("test_mode"), "1"); assert.ok(sent?.get("paytr_token"));
});
