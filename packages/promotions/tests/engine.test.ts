import assert from "node:assert/strict";
import { test } from "node:test";
import { promotionQuote, promotionRule, type Candidate, type PromotionLine } from "../src/engine";
const date = new Date("2026-11-02T10:00:00Z");
const ids = ["00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002"];
const lines: PromotionLine[] = ids.map((id, index) => ({ id, productId: id, variantId: id, collectionIds: [], quantity: 1, unitMinor: index ? 101n : 100n, taxBasisPoints: 2000 }));
const base = { lines, shippingMinor: 30n, shippingTaxBasisPoints: 2000, now: date, context: { customerId: null, verifiedMember: false, firstOrderEligible: false, assignedPromotionIds: [] } };
function candidate(id: string, overrides: Record<string, unknown> = {}): Candidate { return { id, kind: "automatic", status: "active", code: null, startsAt: new Date("2026-11-02T09:00:00Z"), endsAt: new Date("2026-11-02T11:00:00Z"), version: 1, rule: promotionRule.parse({ effect: "fixed", category: "order", value: 1, ...overrides }) }; }
test("fixed discount distributes one kuruş deterministically and quote remains immutable", () => {
  const promo = candidate(ids[0]); const quote = promotionQuote({ ...base, candidates: [promo] });
  assert.deepEqual(quote.quote.lines.map((line) => line.discountMinor), [0n, 1n]);
  assert.equal(quote.quote.payableMinor, 230n); assert.equal(quote.applied[0].amountMinor, 1n);
  assert.deepEqual(promotionQuote({ ...base, lines: [...lines].reverse(), candidates: [promo] }).quote.lines.map((line) => line.discountMinor), [1n, 0n]);
});
test("time is inclusive at start and exclusive at end; code and member are checked", () => {
  const coupon = { ...candidate(ids[0], { audience: "new-member" }), kind: "code" as const, code: "MERHABA" };
  assert.equal(promotionQuote({ ...base, now: coupon.startsAt, code: "MERHABA", candidates: [coupon] }).reasons[0].reason, "UYELIK_GEREKLI");
  assert.equal(promotionQuote({ ...base, now: coupon.endsAt!, code: "MERHABA", candidates: [coupon] }).reasons[0].reason, "SURESI_BITTI");
  assert.equal(promotionQuote({ ...base, code: "YANLIS", candidates: [coupon] }).reasons[0].reason, "KOD_GEREKLI");
  const member = { customerId: ids[1], verifiedMember: true, firstOrderEligible: true, assignedPromotionIds: [] };
  assert.equal(promotionQuote({ ...base, code: "MERHABA", context: member, candidates: [coupon] }).applied.length, 1);
});
test("product/collection scope, exclusions and combining policy are enforced", () => {
  const product = candidate(ids[0], { effect: "percent", category: "product", value: 1000, scope: "products", scopeIds: [ids[0]], excludeVariantIds: [ids[1]] });
  const order = candidate(ids[1], { effect: "fixed", category: "order", value: 20 });
  const single = promotionQuote({ ...base, candidates: [product, order] }); assert.equal(single.applied.length, 1); assert.equal(single.applied[0].id, ids[1]);
  const shipping = candidate("00000000-0000-4000-8000-000000000003", { effect: "shipping", category: "shipping", value: 0 });
  const combined = promotionQuote({ ...base, candidates: [order, shipping] }); assert.equal(combined.applied.length, 2); assert.equal(combined.quote.shippingDiscountMinor, 30n);
  const excluded = candidate(ids[0], { scope: "collections", scopeIds: [ids[1]] });
  assert.equal(promotionQuote({ ...base, candidates: [excluded] }).reasons[0].reason, "SEPET_KOSULU_SAGLANMADI");
});
test("budget and per-customer limits fail closed in preview", () => {
  const limited = { ...candidate(ids[0], { value: 20, budgetMinor: "25", perCustomerUses: 1 }), spentMinor: 10n, customerUses: 0 };
  const member = { customerId: ids[1], verifiedMember: true, firstOrderEligible: false, assignedPromotionIds: [] };
  assert.equal(promotionQuote({ ...base, context: member, candidates: [limited] }).reasons[0].reason, "BUTCE_SINIRI_DOLDU");
  assert.equal(promotionQuote({ ...base, context: member, candidates: [{ ...limited, spentMinor: 0n, customerUses: 1 }] }).reasons[0].reason, "MUSTERI_SINIRI_DOLDU");
  assert.equal(promotionQuote({ ...base, candidates: [limited] }).reasons[0].reason, "MUSTERI_GEREKLI");
});
