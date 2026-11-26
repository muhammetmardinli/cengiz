import { addressInputSchema, shippingEligibilityRulesSchema, shippingQuoteInputSchema, shippingTariffSchema, type AddressEligibility, type AddressInput, type ShippingEligibilityRules, type ShippingQuote, type ShippingQuoteInput, turkishProvinces } from "./contracts";

import { findDistrict } from "./locations";

function inRange(postalCode: string, range: { from: string; to: string }) {
  return postalCode >= range.from && postalCode <= range.to;
}

function normalizeRuleMap(map: Record<string, string[]>) {
  return Object.fromEntries(Object.entries(map).map(([province, districts]) => [
    province.replace(/\s+/g, " ").toLocaleUpperCase("tr-TR"),
    districts.map((district) => district.replace(/\s+/g, " ").toLocaleUpperCase("tr-TR")),
  ]));
}

export function normalizeAddress(input: unknown): AddressInput {
  return addressInputSchema.parse(input);
}

export function validateEligibilityRules(input: unknown): ShippingEligibilityRules {
  return shippingEligibilityRulesSchema.parse(input);
}

export function checkAddressEligibility(input: unknown, rulesInput: unknown): AddressEligibility {
  const address = normalizeAddress(input);
  const rules = validateEligibilityRules(rulesInput);
  const allowedDistricts = normalizeRuleMap(rules.allowedDistricts);
  const blockedDistricts = normalizeRuleMap(rules.blockedDistricts);
  const fail = (code: AddressEligibility["code"]): AddressEligibility => ({ eligible: false, code, address, rulesVersion: rules.version });

  if (address.country !== "TR") return fail("COUNTRY_NOT_SUPPORTED");
  if (!turkishProvinces.includes(address.province as (typeof turkishProvinces)[number])) return fail("PROVINCE_NOT_SUPPORTED");
  if (!findDistrict(address.province, address.district)) return fail("DISTRICT_NOT_SUPPORTED");
  if (rules.allowedProvinces.length > 0 && !rules.allowedProvinces.includes(address.province)) return fail("PROVINCE_NOT_SUPPORTED");
  if (rules.blockedProvinces.includes(address.province)) return fail("PROVINCE_BLOCKED");
  if (allowedDistricts[address.province] && !allowedDistricts[address.province].includes(address.district)) return fail("DISTRICT_NOT_SUPPORTED");
  if (blockedDistricts[address.province]?.includes(address.district)) return fail("DISTRICT_BLOCKED");
  if (rules.allowedPostalRanges.length > 0 && !rules.allowedPostalRanges.some((range) => inRange(address.postalCode, range))) return fail("POSTAL_CODE_NOT_SUPPORTED");
  if (rules.blockedPostalCodes.includes(address.postalCode)) return fail("POSTAL_CODE_BLOCKED");
  return { eligible: true, code: "SUPPORTED", address, rulesVersion: rules.version };
}

function minor(value: string) {
  return BigInt(value);
}

function tierAmount(tiers: { upTo: number; amountMinor: string }[], value: number, label: string) {
  const tier = tiers.find((candidate) => value <= candidate.upTo);
  if (!tier) throw new RangeError(`${label} için tanımlı tarife kademesi yok.`);
  return minor(tier.amountMinor);
}

function packageMetrics(items: ShippingQuoteInput["items"]) {
  let actualWeightGrams = 0;
  let volumeMm3 = 0n;
  for (const item of items) {
    if (item.weightGrams === null) throw new RangeError("Ağırlık tarifesi için tüm ürünlerin ağırlığı gerekli.");
    actualWeightGrams += item.weightGrams * item.quantity;
    const dimensions = [item.lengthMm, item.widthMm, item.heightMm];
    if (dimensions.some((value) => value === null)) throw new RangeError("Desi tarifesi için tüm ürünlerin ölçüleri gerekli.");
    volumeMm3 += BigInt(dimensions[0]!) * BigInt(dimensions[1]!) * BigInt(dimensions[2]!) * BigInt(item.quantity);
  }
  const desi = Math.max(1, Number((volumeMm3 + 3_000_000n - 1n) / 3_000_000n));
  const billableWeightGrams = Math.max(actualWeightGrams, desi * 1_000);
  return { actualWeightGrams, desi, billableWeightGrams };
}

export function calculateShippingQuote(input: unknown): ShippingQuote {
  const parsed = shippingQuoteInputSchema.parse(input);
  const eligibility = checkAddressEligibility(parsed.address, parsed.eligibilityRules);
  if (!eligibility.eligible) throw new RangeError(`Adres uygun değil: ${eligibility.code}`);
  const tariff = shippingTariffSchema.parse(parsed.tariff);
  const metrics = packageMetrics(parsed.items);
  const chargeValue = tariff.method === "weight" ? metrics.actualWeightGrams : tariff.method === "desi" ? metrics.desi : tariff.method === "billable" ? metrics.billableWeightGrams : 0;
  const tierAmountValue = tariff.method === "weight" ? tierAmount(tariff.weightTiers, chargeValue, "Ağırlık") : tariff.method === "desi" ? tierAmount(tariff.desiTiers, chargeValue, "Desi") : tariff.method === "billable" ? tierAmount(tariff.weightTiers, chargeValue, "Hesaplanabilir ağırlık") : minor(tariff.baseFeeMinor);
  const calculated = tariff.method === "fixed" ? minor(tariff.baseFeeMinor) : tierAmountValue;
  const freeShipping = tariff.freeShippingThresholdMinor !== null && minor(parsed.merchandiseSubtotalMinor) >= minor(tariff.freeShippingThresholdMinor);
  return {
    eligible: true,
    currency: "TRY",
    shippingMinor: freeShipping ? "0" : calculated.toString(),
    freeShipping,
    chargeBasis: tariff.method,
    ...metrics,
    eligibilityRulesVersion: eligibility.rulesVersion,
    tariffVersion: tariff.version,
  };
}
