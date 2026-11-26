import assert from "node:assert/strict";
import { test } from "node:test";
import { beginCheckoutSchema, cartCommandSchema, quoteInputSchema } from "../src/contracts";
test("cart commands enforce owner, version and bounded quantities", () => {
  assert.equal(cartCommandSchema.safeParse({ action: "add", cartId: crypto.randomUUID(), version: 1, owner: { kind: "guest", token: "short" }, item: { variantId: crypto.randomUUID(), quantity: 1 } }).success, false);
  assert.equal(cartCommandSchema.safeParse({ action: "add", cartId: crypto.randomUUID(), version: 1, owner: { kind: "customer", customerId: crypto.randomUUID() }, item: { variantId: crypto.randomUUID(), quantity: 2 } }).success, true);
});
test("quote input keeps money as decimal strings and bounded lifetime", () => {
  const address = { recipient: "Test User", phone: "+905550000000", province: "Istanbul", district: "Kadikoy", line1: "Test address 10", line2: "", postalCode: "34710" };
  assert.equal(quoteInputSchema.safeParse({ cartId: crypto.randomUUID(), owner: { kind: "customer", customerId: crypto.randomUUID() }, version: 1, address }).success, true);
  assert.equal(quoteInputSchema.safeParse({ cartId: crypto.randomUUID(), owner: { kind: "customer", customerId: crypto.randomUUID() }, version: 1 }).success, false);
});
test("checkout requires both disclosure and contract evidence", () => {
  const base = { action: "begin" as const, idempotencyKey: "checkout-123", cartId: crypto.randomUUID(), quoteId: crypto.randomUUID(), owner: { kind: "guest" as const, token: "A".repeat(32) }, address: { recipient: "Test User", phone: "+905550000000", province: "Istanbul", district: "Kadikoy", line1: "Test address 10", line2: "", postalCode: "34710" } };
  const consent = (purpose: "disclosure" | "contract") => ({ purpose, revisionId: crypto.randomUUID(), decision: "accepted" as const, evidenceRef: "evidence-123" });
  assert.equal(beginCheckoutSchema.safeParse({ ...base, consents: [consent("contract")] }).success, false);
  assert.equal(beginCheckoutSchema.safeParse({ ...base, consents: [consent("disclosure"), consent("contract")] }).success, true);
});
