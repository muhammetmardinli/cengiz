import { z } from "zod";
import { allocateMinor, calculateQuote } from "@cengiz/commerce";

const money = z.string().regex(/^(0|[1-9]\d{0,11})$/);
export const promotionRule = z.object({
  effect: z.enum(["percent", "fixed", "shipping"]), category: z.enum(["product", "order", "shipping"]),
  value: z.number().int().min(0).max(1_000_000_000),
  scope: z.enum(["all", "products", "variants", "collections"]).default("all"), scopeIds: z.array(z.uuid()).max(100).default([]),
  excludeProductIds: z.array(z.uuid()).max(100).default([]), excludeVariantIds: z.array(z.uuid()).max(100).default([]),
  minSubtotalMinor: money.default("0"), minQuantity: z.number().int().min(1).max(100_000).default(1),
  audience: z.enum(["all", "member", "new-member", "assigned"]).default("all"),
  maxUses: z.number().int().min(1).max(1_000_000).nullable().default(null), perCustomerUses: z.number().int().min(1).max(100_000).nullable().default(null),
  budgetMinor: money.nullable().default(null), priority: z.number().int().min(-1000).max(1000).default(0),
  combineProductOrder: z.literal(false).default(false), combineShipping: z.boolean().default(true),
  refundRestoresUse: z.literal(false).default(false),
}).superRefine((rule, ctx) => {
  if (rule.category === "shipping" && rule.effect !== "shipping" || rule.category !== "shipping" && rule.effect === "shipping") ctx.addIssue({ code: "custom", message: "Kargo etkisi yalnız kargo kategorisinde kullanılır" });
  if (rule.effect === "percent" && rule.value > 10_000) ctx.addIssue({ code: "custom", message: "Yüzde 100'ü aşamaz" });
  if (rule.scope !== "all" && !rule.scopeIds.length) ctx.addIssue({ code: "custom", message: "Kapsam için seçim gerekli" });
  if (rule.audience === "assigned" && rule.perCustomerUses === null) ctx.addIssue({ code: "custom", message: "Kişisel kuponun müşteri limiti gerekli" });
});
export type PromotionRule = z.infer<typeof promotionRule>;
export type PromotionLine = { id: string; productId: string; variantId: string; collectionIds: string[]; quantity: number; unitMinor: bigint; taxBasisPoints: number };
export type PromotionContext = { customerId: string | null; verifiedMember: boolean; firstOrderEligible: boolean; assignedPromotionIds: readonly string[] };
export type Candidate = { id: string; code: string | null; rule: PromotionRule; kind: "code" | "automatic"; status: string; startsAt: Date; endsAt: Date | null; version: number; activeUses?: number; customerUses?: number; spentMinor?: bigint };
export type PromotionQuoteInput = { lines: readonly PromotionLine[]; shippingMinor: bigint; shippingTaxBasisPoints: number; context: PromotionContext; now: Date; code?: string; candidates: readonly Candidate[] };
export function promotionQuote(input: PromotionQuoteInput) {
  if (!input.lines.length || input.lines.length > 100 || input.shippingMinor < 0n) throw new RangeError("Geçersiz sepet");
  const byId = new Set(input.lines.map((line) => line.id)); if (byId.size !== input.lines.length) throw new RangeError("Tekrarlı satır");
  const reasons: { id: string; reason: string }[] = [];
  const eligible = input.candidates.flatMap((candidate) => {
    const rule = promotionRule.parse(candidate.rule);
    let reason = "";
    if (candidate.status !== "active") reason = "KAMPANYA_AKTIF_DEGIL";
    else if (input.now < candidate.startsAt) reason = "HENUZ_BASLAMADI";
    else if (candidate.endsAt && input.now >= candidate.endsAt) reason = "SURESI_BITTI";
    else if (candidate.kind === "code" && candidate.code !== input.code?.trim().toLocaleUpperCase("tr-TR")) reason = "KOD_GEREKLI";
    else if (candidate.kind === "automatic" && input.code) reason = "KOD_ONCELIKLI";
    else if (rule.audience !== "all" && !input.context.verifiedMember) reason = "UYELIK_GEREKLI";
    else if (rule.audience === "new-member" && !input.context.firstOrderEligible) reason = "YENI_MUSTERI_DEGIL";
    else if (rule.audience === "assigned" && (!input.context.customerId || !input.context.assignedPromotionIds.includes(candidate.id))) reason = "ATAMA_GEREKLI";
    else if (rule.perCustomerUses !== null && !input.context.customerId) reason = "MUSTERI_GEREKLI";
    else if (rule.maxUses !== null && (candidate.activeUses ?? 0) >= rule.maxUses) reason = "KULLANIM_SINIRI_DOLDU";
    else if (rule.perCustomerUses !== null && (candidate.customerUses ?? 0) >= rule.perCustomerUses) reason = "MUSTERI_SINIRI_DOLDU";
    const lines = input.lines.filter((line) => !rule.excludeProductIds.includes(line.productId) && !rule.excludeVariantIds.includes(line.variantId) && (rule.scope === "all" || rule.scope === "products" && rule.scopeIds.includes(line.productId) || rule.scope === "variants" && rule.scopeIds.includes(line.variantId) || rule.scope === "collections" && line.collectionIds.some((id) => rule.scopeIds.includes(id))));
    const subtotal = lines.reduce((sum, line) => sum + line.unitMinor * BigInt(line.quantity), 0n);
    const quantity = lines.reduce((sum, line) => sum + line.quantity, 0);
    if (!reason && (!lines.length || subtotal < BigInt(rule.minSubtotalMinor) || quantity < rule.minQuantity)) reason = "SEPET_KOSULU_SAGLANMADI";
    if (reason) { reasons.push({ id: candidate.id, reason }); return []; }
    const amount = rule.category === "shipping" ? (rule.value === 0 ? input.shippingMinor : input.shippingMinor < BigInt(rule.value) ? input.shippingMinor : BigInt(rule.value)) : rule.effect === "percent" ? (subtotal * BigInt(rule.value) * 2n + 10_000n) / 20_000n : subtotal < BigInt(rule.value) ? subtotal : BigInt(rule.value);
    if (rule.budgetMinor !== null && (candidate.spentMinor ?? 0n) + amount > BigInt(rule.budgetMinor)) { reasons.push({ id: candidate.id, reason: "BUTCE_SINIRI_DOLDU" }); return []; }
    if (amount === 0n) { reasons.push({ id: candidate.id, reason: "INDIRIM_YOK" }); return []; }
    return [{ candidate, rule, lines, amount }];
  }).sort((a, b) => b.rule.priority - a.rule.priority || (a.amount === b.amount ? a.candidate.id.localeCompare(b.candidate.id) : a.amount > b.amount ? -1 : 1));
  const selected: typeof eligible = [];
  for (const item of eligible) {
    const compatible = selected.every((other) => {
      if (item.rule.category === other.rule.category) return false;
      if (item.rule.category === "shipping" || other.rule.category === "shipping") return item.rule.combineShipping && other.rule.combineShipping;
      return item.rule.combineProductOrder && other.rule.combineProductOrder;
    });
    if (compatible) selected.push(item); else reasons.push({ id: item.candidate.id, reason: "BIRLESME_ENGELI" });
  }
  const discounts = new Map(input.lines.map((line) => [line.id, 0n])); let shippingDiscountMinor = 0n;
  for (const item of selected) {
    if (item.rule.category === "shipping") { shippingDiscountMinor = item.amount; continue; }
    const amounts = allocateMinor(item.amount, item.lines.map((line) => ({ id: line.id, weight: line.unitMinor * BigInt(line.quantity) })));
    for (const [id, amount] of amounts) discounts.set(id, (discounts.get(id) ?? 0n) + amount);
  }
  for (const line of input.lines) if ((discounts.get(line.id) ?? 0n) > line.unitMinor * BigInt(line.quantity)) throw new RangeError("Birleşik indirim ürün fiyatını aşamaz");
  const quote = calculateQuote({ currency: "TRY", taxMode: "inclusive", lines: input.lines.map((line) => ({ id: line.id, quantity: line.quantity, unitMinor: line.unitMinor, taxBasisPoints: line.taxBasisPoints })), discount: { kind: "line-amounts", amounts: discounts }, shippingMinor: input.shippingMinor, shippingTaxBasisPoints: input.shippingTaxBasisPoints, shippingDiscountMinor });
  return { quote, applied: selected.map((item) => ({ id: item.candidate.id, version: item.candidate.version, amountMinor: item.amount, category: item.rule.category })), reasons };
}
