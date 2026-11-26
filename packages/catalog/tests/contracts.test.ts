import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { combinations, listQuerySchema, moneyInput, parseMoney, productInputSchema, type ProductInput } from "../src/contracts";
export function fixtureProduct(sku = "IP09-ONE"): ProductInput { return { title: "Test product", slug: "test-product", description: "Test description", brand: "", tags: [], seoTitle: "", seoDescription: "", taxBasisPoints: 2000, options: [], variants: [{ id: randomUUID(), sku, barcode: "", active: true, values: [], priceMinor: "123456", compareAtMinor: "150000", costMinor: "34567", weightGrams: 100, lengthMm: null, widthMm: null, heightMm: null }] }; }
test("localized money is exact and ambiguous, negative or oversized input is rejected", () => {
  assert.equal(parseMoney("1.234,56"), "123456"); assert.equal(parseMoney("1234,5"), "123450"); assert.equal(parseMoney("0,01"), "1"); assert.equal(parseMoney("9.999.999.999,99"), "999999999999"); assert.equal(moneyInput("123456"), "1234,56");
  for (const value of ["", "-1", "12.34", "1,234", "1e3", "Infinity", "1,2,3", "10.000.000.000,00", "01"]) assert.throws(() => parseMoney(value));
});
test("bounded combinations, SKU normalization and price relationships are enforced", () => {
  assert.deepEqual(combinations([]), [[]]); assert.equal(combinations([{ name: "Color", values: ["Red", "Blue"] }, { name: "Size", values: ["S", "M"] }]).length, 4);
  assert.throws(() => combinations([{ name: "A", values: Array.from({ length: 20 }, (_, i) => String(i)) }, { name: "B", values: Array.from({ length: 20 }, (_, i) => String(i)) }]));
  const product = fixtureProduct("lower-sku"); assert.equal(productInputSchema.parse(product).variants[0].sku, "LOWER-SKU");
  assert.equal(productInputSchema.safeParse({ ...product, variants: [product.variants[0], { ...product.variants[0], id: randomUUID() }] }).success, false);
  assert.equal(productInputSchema.safeParse({ ...product, variants: [{ ...product.variants[0], compareAtMinor: "100" }] }).success, false);
  assert.equal(productInputSchema.safeParse({ ...product, variants: [{ ...product.variants[0], priceMinor: "-1" }] }).success, false);
  assert.equal(listQuerySchema.safeParse({ min: "100", max: "50" }).success, false); assert.equal(listQuerySchema.safeParse({ size: "1000" }).success, false);
});
