import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateShippingQuote, checkAddressEligibility, normalizeAddress, validateEligibilityRules } from "../src/service";

const rules = {
  version: 3,
  allowedProvinces: ["İstanbul", "Ankara"],
  blockedProvinces: [],
  allowedDistricts: { İstanbul: ["Kadıköy", "Beşiktaş"] },
  blockedDistricts: { Ankara: ["Çankaya"] },
  allowedPostalRanges: [{ from: "34000", to: "34999" }, { from: "06000", to: "06999" }],
  blockedPostalCodes: ["34710"],
};

test("normalizes Turkish address fields without changing the address line semantics", () => {
  const result = normalizeAddress({ country: "tr", province: " istanbul ", district: " kadıköy ", postalCode: "34700", neighborhood: " Caferağa ", addressLine1: " Rıhtım Cd. No: 1 " });
  assert.equal(result.country, "TR");
  assert.equal(result.province, "İSTANBUL");
  assert.equal(result.district, "KADIKÖY");
  assert.equal(result.postalCode, "34700");
  assert.equal(result.addressLine1, "Rıhtım Cd. No: 1");
});

test("accepts supported address and returns the immutable rules version", () => {
  const result = checkAddressEligibility({ country: "TR", province: "İstanbul", district: "Kadıköy", postalCode: "34700", addressLine1: "Rıhtım Cd. No: 1" }, rules);
  assert.deepEqual({ eligible: result.eligible, code: result.code, rulesVersion: result.rulesVersion }, { eligible: true, code: "SUPPORTED", rulesVersion: 3 });
});

test("rejects blocked district and postal code before a shipping quote is made", () => {
  assert.equal(checkAddressEligibility({ country: "TR", province: "Ankara", district: "Çankaya", postalCode: "06000", addressLine1: "Atatürk Blv. No: 1" }, rules).code, "DISTRICT_BLOCKED");
  assert.equal(checkAddressEligibility({ country: "TR", province: "İstanbul", district: "Kadıköy", postalCode: "34710", addressLine1: "Rıhtım Cd. No: 1" }, rules).code, "POSTAL_CODE_BLOCKED");
});

test("rejects unsupported countries, provinces, ranges and malformed rules", () => {
  assert.equal(checkAddressEligibility({ country: "DE", province: "İstanbul", district: "Kadıköy", postalCode: "34700", addressLine1: "Rıhtım Cd. No: 1" }, rules).code, "COUNTRY_NOT_SUPPORTED");
  assert.equal(checkAddressEligibility({ country: "TR", province: "İzmir", district: "Konak", postalCode: "35000", addressLine1: "Kordon No: 1" }, rules).code, "PROVINCE_NOT_SUPPORTED");
  assert.throws(() => validateEligibilityRules({ ...rules, allowedPostalRanges: [{ from: "35000", to: "34000" }] }));
  assert.throws(() => normalizeAddress({ country: "TR", province: "İstanbul", district: "Kadıköy", postalCode: "3470", addressLine1: "Rıhtım Cd. No: 1" }));
});

const address = { country: "TR", province: "İstanbul", district: "Kadıköy", postalCode: "34700", addressLine1: "Rıhtım Cd. No: 1" };
const item = { variantId: "00000000-0000-4000-8000-000000000001", quantity: 2, weightGrams: 600, lengthMm: 300, widthMm: 200, heightMm: 150 };

test("calculates fixed shipping and applies the free threshold to the post-discount merchandise subtotal", () => {
  const result = calculateShippingQuote({
    address, eligibilityRules: { ...rules, allowedProvinces: [], allowedDistricts: {} },
    tariff: { version: 5, currency: "TRY", method: "fixed", baseFeeMinor: "7900", freeShippingThresholdMinor: "100000", weightTiers: [], desiTiers: [] },
    merchandiseSubtotalMinor: "99999", items: [item],
  });
  assert.deepEqual({ shippingMinor: result.shippingMinor, freeShipping: result.freeShipping, chargeBasis: result.chargeBasis, tariffVersion: result.tariffVersion }, { shippingMinor: "7900", freeShipping: false, chargeBasis: "fixed", tariffVersion: 5 });
  assert.equal(calculateShippingQuote({
    address, eligibilityRules: { ...rules, allowedProvinces: [], allowedDistricts: {} },
    tariff: { version: 5, currency: "TRY", method: "fixed", baseFeeMinor: "7900", freeShippingThresholdMinor: "100000", weightTiers: [], desiTiers: [] },
    merchandiseSubtotalMinor: "100000", items: [item],
  }).shippingMinor, "0");
});

test("uses quantity-aware weight, desi and billable metrics without floating-point money", () => {
  const common = { address, eligibilityRules: { ...rules, allowedProvinces: [], allowedDistricts: {} }, merchandiseSubtotalMinor: "1", items: [item] };
  const weight = calculateShippingQuote({ ...common, tariff: { version: 6, currency: "TRY", method: "weight", baseFeeMinor: "0", freeShippingThresholdMinor: null, weightTiers: [{ upTo: 1000, amountMinor: "5000" }, { upTo: 2000, amountMinor: "8000" }], desiTiers: [] } });
  assert.deepEqual({ actualWeightGrams: weight.actualWeightGrams, desi: weight.desi, shippingMinor: weight.shippingMinor }, { actualWeightGrams: 1200, desi: 6, shippingMinor: "8000" });
  const billable = calculateShippingQuote({ ...common, tariff: { version: 7, currency: "TRY", method: "billable", baseFeeMinor: "0", freeShippingThresholdMinor: null, weightTiers: [{ upTo: 6000, amountMinor: "9000" }], desiTiers: [] } });
  assert.equal(billable.billableWeightGrams, 6000);
  assert.equal(billable.shippingMinor, "9000");
});

test("rejects incomplete physical data and tariff gaps instead of undercharging", () => {
  const incompleteWeight = {
    address, eligibilityRules: { ...rules, allowedProvinces: [], allowedDistricts: {} },
    tariff: { version: 1, currency: "TRY", method: "weight", baseFeeMinor: "0", freeShippingThresholdMinor: null, weightTiers: [{ upTo: 500, amountMinor: "1000" }], desiTiers: [] },
    merchandiseSubtotalMinor: "1", items: [{ ...item, weightGrams: null }],
  };
  assert.throws(() => calculateShippingQuote(incompleteWeight), /ağırlığı gerekli/);
  const incompleteDesi = {
    address, eligibilityRules: { ...rules, allowedProvinces: [], allowedDistricts: {} },
    tariff: { version: 1, currency: "TRY", method: "desi", baseFeeMinor: "0", freeShippingThresholdMinor: null, weightTiers: [], desiTiers: [{ upTo: 2, amountMinor: "1000" }] },
    merchandiseSubtotalMinor: "1", items: [item],
  };
  assert.throws(() => calculateShippingQuote(incompleteDesi), /Desi için tanımlı tarife kademesi yok/);
});
