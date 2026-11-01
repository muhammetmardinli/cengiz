import assert from "node:assert/strict";
import { test } from "node:test";
import { allocateMinor, calculateQuote, encodeMinor, parseMinor, refundableMinor } from "../src/money";

test("KDV dahil ürün indirimi ve kargo toplamı intent örneğiyle eşleşir", () => {
  const quote = calculateQuote({
    currency: "TRY", taxMode: "inclusive",
    lines: [{ id: "a", quantity: 2, unitMinor: 12_000n, taxBasisPoints: 2_000 }],
    discount: { kind: "product-percent", lineId: "a", basisPoints: 1_000 },
    shippingMinor: 3_000n, shippingTaxBasisPoints: 2_000,
  });
  assert.equal(quote.lines[0].discountMinor, 2_400n);
  assert.equal(quote.lines[0].payableMinor, 21_600n);
  assert.equal(quote.lines[0].taxMinor, 3_600n);
  assert.equal(quote.shippingTaxMinor, 500n);
  assert.equal(quote.payableMinor, 24_600n);
  assert.equal(refundableMinor(quote.lines[0], [0]), 10_800n);
});

test("en büyük kalan eşitlikte sabit kimliği seçer ve toplamı korur", () => {
  const allocation = allocateMinor(1n, [
    { id: "b", weight: 1n }, { id: "a", weight: 1n }, { id: "c", weight: 1n },
  ]);
  assert.equal(allocation.get("a"), 1n);
  assert.equal(allocation.get("b"), 0n);
  assert.equal(allocation.get("c"), 0n);
  assert.equal([...allocation.values()].reduce((sum, value) => sum + value, 0n), 1n);
});

test("karışık vergi sınıfında sabit sepet indirimi satırlara dağıtılır", () => {
  const quote = calculateQuote({
    currency: "TRY", taxMode: "inclusive",
    lines: [
      { id: "a", quantity: 1, unitMinor: 12_000n, taxBasisPoints: 2_000 },
      { id: "b", quantity: 1, unitMinor: 10_800n, taxBasisPoints: 1_000 },
    ],
    discount: { kind: "order-fixed", amountMinor: 100n },
    shippingMinor: 0n, shippingTaxBasisPoints: 0,
  });
  assert.deepEqual(quote.lines.map((line) => line.discountMinor), [53n, 47n]);
  assert.deepEqual(quote.lines.map((line) => line.taxMinor), [1_991n, 978n]);
  assert.equal(quote.payableMinor, 22_700n);
});

test("kısmi iade kaydedilen kuruş dağılımından hesaplanır", () => {
  const quote = calculateQuote({
    currency: "TRY", taxMode: "inclusive",
    lines: [{ id: "a", quantity: 2, unitMinor: 100n, taxBasisPoints: 0 }],
    discount: { kind: "order-fixed", amountMinor: 1n },
    shippingMinor: 0n, shippingTaxBasisPoints: 0,
  });
  assert.deepEqual(quote.lines[0].refundableUnitsMinor, [100n, 99n]);
  assert.equal(refundableMinor(quote.lines[0], [0]), 100n);
  assert.equal(refundableMinor(quote.lines[0], [1]), 99n);
  assert.throws(() => refundableMinor(quote.lines[0], [0, 0]), RangeError);
});

test("KDV hariç fiyat ve kargoda vergi bir kez eklenir", () => {
  const quote = calculateQuote({
    currency: "TRY", taxMode: "exclusive",
    lines: [{ id: "a", quantity: 1, unitMinor: 10_000n, taxBasisPoints: 2_000 }],
    discount: { kind: "none" },
    shippingMinor: 1_000n, shippingTaxBasisPoints: 1_000,
  });
  assert.equal(quote.lines[0].payableMinor, 12_000n);
  assert.equal(quote.shippingTaxMinor, 100n);
  assert.equal(quote.payableMinor, 13_100n);
});

test("API küçük birimi string taşır; güvenli JS sayı aralığını aşabilir", () => {
  const value = 9_007_199_254_740_993n;
  assert.equal(parseMinor(encodeMinor(value)), value);
  assert.throws(() => parseMinor("1.5"), RangeError);
  assert.throws(() => allocateMinor(2n, [{ id: "x", weight: 1n }, { id: "x", weight: 1n }]), RangeError);
});
