import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).max(max);
const normalizedName = text(100).transform((value) => value.replace(/\s+/g, " ").toLocaleUpperCase("tr-TR"));
const postalCode = z.string().trim().regex(/^\d{5}$/, "Posta kodu 5 rakam olmalı.");

export const addressInputSchema = z.object({
  country: z.string().trim().toUpperCase().default("TR"),
  province: normalizedName,
  district: normalizedName,
  postalCode,
  neighborhood: normalizedName.optional(),
  addressLine1: text(300),
}).strict();
export type AddressInput = z.infer<typeof addressInputSchema>;

const provinceList = [
  "ADANA", "ADIYAMAN", "AFYONKARAHİSAR", "AĞRI", "AKSARAY", "AMASYA", "ANKARA", "ANTALYA", "ARDAHAN", "ARTVİN",
  "AYDIN", "BALIKESİR", "BARTIN", "BATMAN", "BAYBURT", "BİLECİK", "BİNGÖL", "BİTLİS", "BOLU", "BURDUR",
  "BURSA", "ÇANAKKALE", "ÇANKIRI", "ÇORUM", "DENİZLİ", "DİYARBAKIR", "DÜZCE", "EDİRNE", "ELAZIĞ", "ERZİNCAN",
  "ERZURUM", "ESKİŞEHİR", "GAZİANTEP", "GİRESUN", "GÜMÜŞHANE", "HAKKARİ", "HAKKÂRİ", "HATAY", "IĞDIR", "ISPARTA",
  "İSTANBUL", "İZMİR", "KAHRAMANMARAŞ", "KARABÜK", "KARAMAN", "KARS", "KASTAMONU", "KAYSERİ", "KİLİS", "KIRIKKALE",
  "KIRKLARELİ", "KIRŞEHİR", "KOCAELİ", "KONYA", "KÜTAHYA", "MALATYA", "MANİSA", "MARDİN", "MERSİN", "MUĞLA",
  "MUŞ", "NEVŞEHİR", "NİĞDE", "ORDU", "OSMANİYE", "RİZE", "SAKARYA", "SAMSUN", "SİİRT", "SİNOP",
  "SİVAS", "ŞANLIURFA", "ŞIRNAK", "TEKİRDAĞ", "TOKAT", "TRABZON", "TUNCELİ", "UŞAK", "VAN", "YALOVA",
  "YOZGAT", "ZONGULDAK",
] as const;
export const turkishProvinces = [...new Set(provinceList)];

const provinceName = z.string().trim().min(1).max(100).transform((value) => value.replace(/\s+/g, " ").toLocaleUpperCase("tr-TR"));
const districtName = z.string().trim().min(1).max(100).transform((value) => value.replace(/\s+/g, " ").toLocaleUpperCase("tr-TR"));
const postalRange = z.object({ from: postalCode, to: postalCode }).strict().superRefine((value, context) => {
  if (value.from > value.to) context.addIssue({ code: "custom", message: "Posta kodu aralığı ters olamaz.", path: ["to"] });
});

export const shippingEligibilityRulesSchema = z.object({
  version: z.number().int().positive(),
  allowedProvinces: z.array(provinceName).max(81).default([]),
  blockedProvinces: z.array(provinceName).max(81).default([]),
  allowedDistricts: z.record(provinceName, z.array(districtName).max(1_000)).default({}),
  blockedDistricts: z.record(provinceName, z.array(districtName).max(1_000)).default({}),
  allowedPostalRanges: z.array(postalRange).max(500).default([]),
  blockedPostalCodes: z.array(postalCode).max(10_000).default([]),
}).strict().superRefine((value, context) => {
  const allowed = new Set(value.allowedProvinces);
  if (allowed.size !== value.allowedProvinces.length) context.addIssue({ code: "custom", message: "Aynı il birden fazla yazılamaz.", path: ["allowedProvinces"] });
  if (value.allowedProvinces.some((province) => !turkishProvinces.includes(province as (typeof turkishProvinces)[number]))) context.addIssue({ code: "custom", message: "Desteklenmeyen il adı.", path: ["allowedProvinces"] });
  if (value.blockedProvinces.some((province) => !turkishProvinces.includes(province as (typeof turkishProvinces)[number]))) context.addIssue({ code: "custom", message: "Desteklenmeyen il adı.", path: ["blockedProvinces"] });
  const allowedDistrictProvinces = Object.keys(value.allowedDistricts);
  const blockedDistrictProvinces = Object.keys(value.blockedDistricts);
  for (const province of [...allowedDistrictProvinces, ...blockedDistrictProvinces]) {
    if (!turkishProvinces.includes(province as (typeof turkishProvinces)[number])) context.addIssue({ code: "custom", message: "İlçe kuralı desteklenmeyen ile bağlı.", path: ["allowedDistricts"] });
  }
  for (const province of allowedDistrictProvinces) {
    if (new Set(value.allowedDistricts[province]).size !== value.allowedDistricts[province].length) context.addIssue({ code: "custom", message: "Aynı ilçe birden fazla yazılamaz.", path: ["allowedDistricts", province] });
  }
});
export type ShippingEligibilityRules = z.infer<typeof shippingEligibilityRulesSchema>;

export type EligibilityReasonCode =
  | "SUPPORTED"
  | "COUNTRY_NOT_SUPPORTED"
  | "PROVINCE_NOT_SUPPORTED"
  | "PROVINCE_BLOCKED"
  | "DISTRICT_NOT_SUPPORTED"
  | "DISTRICT_BLOCKED"
  | "POSTAL_CODE_NOT_SUPPORTED"
  | "POSTAL_CODE_BLOCKED";
export type AddressEligibility = {
  eligible: boolean;
  code: EligibilityReasonCode;
  address: AddressInput;
  rulesVersion: number;
};

const moneyMinor = z.string().regex(/^(0|[1-9]\d*)$/, "Tutar kuruş cinsinden pozitif bir tam sayı olmalı.");
const nonNegativeInteger = z.number().int().min(0);
const positiveInteger = z.number().int().positive();
const tariffTier = z.object({
  upTo: positiveInteger,
  amountMinor: moneyMinor,
}).strict();

export const shippingTariffSchema = z.object({
  version: z.number().int().positive(),
  currency: z.literal("TRY"),
  method: z.enum(["fixed", "weight", "desi", "billable"]),
  baseFeeMinor: moneyMinor,
  freeShippingThresholdMinor: moneyMinor.nullable(),
  weightTiers: z.array(tariffTier.extend({ upTo: positiveInteger })).max(100).default([]),
  desiTiers: z.array(tariffTier.extend({ upTo: positiveInteger })).max(100).default([]),
  desiDivisorMm3: z.literal(3_000_000).default(3_000_000),
}).strict().superRefine((value, context) => {
  const checkTiers = (tiers: { upTo: number; amountMinor: string }[], path: string[]) => {
    for (let index = 1; index < tiers.length; index += 1) {
      if (tiers[index - 1].upTo >= tiers[index].upTo) context.addIssue({ code: "custom", message: "Tarife kademeleri artan sırada olmalı.", path });
    }
  };
  checkTiers(value.weightTiers, ["weightTiers"]);
  checkTiers(value.desiTiers, ["desiTiers"]);
  if ((value.method === "weight" || value.method === "billable") && value.weightTiers.length === 0) context.addIssue({ code: "custom", message: "Ağırlık tarifesi en az bir kademe içermeli.", path: ["weightTiers"] });
  if (value.method === "desi" && value.desiTiers.length === 0) context.addIssue({ code: "custom", message: "Desi tarifesi en az bir kademe içermeli.", path: ["desiTiers"] });
});
export type ShippingTariff = z.infer<typeof shippingTariffSchema>;

export const shippingItemSchema = z.object({
  variantId: z.string().uuid(),
  quantity: positiveInteger,
  weightGrams: nonNegativeInteger.nullable(),
  lengthMm: nonNegativeInteger.nullable(),
  widthMm: nonNegativeInteger.nullable(),
  heightMm: nonNegativeInteger.nullable(),
}).strict();
export type ShippingItem = z.infer<typeof shippingItemSchema>;

export const shippingQuoteInputSchema = z.object({
  address: addressInputSchema,
  eligibilityRules: shippingEligibilityRulesSchema,
  tariff: shippingTariffSchema,
  merchandiseSubtotalMinor: moneyMinor,
  items: z.array(shippingItemSchema).min(1).max(1_000),
}).strict();
export type ShippingQuoteInput = z.infer<typeof shippingQuoteInputSchema>;

export type ShippingChargeBasis = "fixed" | "weight" | "desi" | "billable";
export type ShippingQuote = {
  eligible: true;
  currency: "TRY";
  shippingMinor: string;
  freeShipping: boolean;
  chargeBasis: ShippingChargeBasis;
  actualWeightGrams: number;
  desi: number;
  billableWeightGrams: number;
  eligibilityRulesVersion: number;
  tariffVersion: number;
};
