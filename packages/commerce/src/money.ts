export type Currency = "TRY";
export type TaxMode = "inclusive" | "exclusive";

export type QuoteLine = {
  id: string;
  quantity: number;
  unitMinor: bigint;
  taxBasisPoints: number;
};

export type Discount =
  | { kind: "none" }
  | { kind: "product-percent"; lineId: string; basisPoints: number }
  | { kind: "order-fixed"; amountMinor: bigint }
  | { kind: "line-amounts"; amounts: ReadonlyMap<string, bigint> };

export type CalculatedLine = {
  id: string;
  quantity: number;
  grossMinor: bigint;
  discountMinor: bigint;
  payableMinor: bigint;
  taxMinor: bigint;
  refundableUnitsMinor: bigint[];
};

function assertNonNegative(value: bigint, name: string) {
  if (value < 0n) throw new RangeError(`${name} negatif olamaz`);
}

function roundHalfUp(numerator: bigint, denominator: bigint) {
  if (denominator <= 0n || numerator < 0n) throw new RangeError("Geçersiz yuvarlama girdisi");
  return (numerator * 2n + denominator) / (denominator * 2n);
}

/** Kuruşları ağırlığa göre dağıtır; eşit kalanlarda sabit kimlik sırası kullanır. */
export function allocateMinor(total: bigint, weights: readonly { id: string; weight: bigint }[]) {
  assertNonNegative(total, "Toplam");
  if (weights.length === 0) {
    if (total === 0n) return new Map<string, bigint>();
    throw new RangeError("Dağıtım satırı yok");
  }
  if (new Set(weights.map((item) => item.id)).size !== weights.length) throw new RangeError("Tekrarlı satır kimliği");
  for (const item of weights) assertNonNegative(item.weight, "Ağırlık");
  const weightTotal = weights.reduce((sum, item) => sum + item.weight, 0n);
  if (weightTotal === 0n) {
    if (total !== 0n) throw new RangeError("Sıfır ağırlığa pozitif tutar dağıtılamaz");
    return new Map(weights.map((item) => [item.id, 0n]));
  }
  const parts = weights.map((item) => {
    const product = total * item.weight;
    return { id: item.id, value: product / weightTotal, remainder: product % weightTotal };
  });
  let remaining = total - parts.reduce((sum, item) => sum + item.value, 0n);
  parts.sort((left, right) => {
    if (left.remainder !== right.remainder) return left.remainder > right.remainder ? -1 : 1;
    if (left.id === right.id) return 0;
    return left.id < right.id ? -1 : 1;
  });
  for (const part of parts) {
    if (remaining === 0n) break;
    part.value += 1n;
    remaining -= 1n;
  }
  return new Map(parts.map((item) => [item.id, item.value]));
}

function taxFromPayable(payableMinor: bigint, basisPoints: number, mode: TaxMode) {
  if (!Number.isInteger(basisPoints) || basisPoints < 0 || basisPoints > 10_000) {
    throw new RangeError("Vergi oranı 0–10000 baz puan olmalı");
  }
  const rate = BigInt(basisPoints);
  return mode === "inclusive"
    ? roundHalfUp(payableMinor * rate, 10_000n + rate)
    : roundHalfUp(payableMinor * rate, 10_000n);
}

export function calculateQuote(input: {
  currency: Currency;
  taxMode: TaxMode;
  lines: readonly QuoteLine[];
  discount: Discount;
  shippingMinor: bigint;
  shippingTaxBasisPoints: number;
  shippingDiscountMinor?: bigint;
}) {
  if (input.currency !== "TRY") throw new RangeError("V1 yalnız TRY destekler");
  assertNonNegative(input.shippingMinor, "Kargo");
  if (input.lines.length === 0) throw new RangeError("Sepette satır olmalı");
  if (new Set(input.lines.map((line) => line.id)).size !== input.lines.length) throw new RangeError("Tekrarlı satır kimliği");
  const gross = input.lines.map((line) => {
    if (!Number.isSafeInteger(line.quantity) || line.quantity <= 0) throw new RangeError("Adet pozitif tam sayı olmalı");
    assertNonNegative(line.unitMinor, "Birim fiyat");
    taxFromPayable(0n, line.taxBasisPoints, input.taxMode);
    return { ...line, grossMinor: line.unitMinor * BigInt(line.quantity) };
  });
  let discountByLine = new Map(gross.map((line) => [line.id, 0n]));
  const discount = input.discount;
  if (discount.kind === "product-percent") {
    const target = gross.find((line) => line.id === discount.lineId);
    if (!target) throw new RangeError("İndirim satırı bulunamadı");
    if (!Number.isInteger(discount.basisPoints) || discount.basisPoints < 0 || discount.basisPoints > 10_000) {
      throw new RangeError("İndirim oranı 0–10000 baz puan olmalı");
    }
    discountByLine.set(target.id, roundHalfUp(target.grossMinor * BigInt(discount.basisPoints), 10_000n));
  } else if (discount.kind === "order-fixed") {
    const total = gross.reduce((sum, line) => sum + line.grossMinor, 0n);
    if (discount.amountMinor > total) throw new RangeError("İndirim ürün toplamını aşamaz");
    discountByLine = allocateMinor(discount.amountMinor, gross.map((line) => ({ id: line.id, weight: line.grossMinor })));
  } else if (discount.kind === "line-amounts") {
    for (const [id, amount] of discount.amounts) {
      const target = gross.find((line) => line.id === id);
      if (!target || amount < 0n || amount > target.grossMinor) throw new RangeError("Geçersiz satır indirimi");
    }
    discountByLine = new Map(gross.map((line) => [line.id, discount.amounts.get(line.id) ?? 0n]));
  }
  const lines: CalculatedLine[] = gross.map((line) => {
    const discountMinor = discountByLine.get(line.id) ?? 0n;
    const discountedMinor = line.grossMinor - discountMinor;
    const taxMinor = taxFromPayable(discountedMinor, line.taxBasisPoints, input.taxMode);
    const payableMinor = input.taxMode === "inclusive" ? discountedMinor : discountedMinor + taxMinor;
    const refundable = allocateMinor(payableMinor, Array.from({ length: line.quantity }, (_, index) => ({ id: String(index).padStart(10, "0"), weight: 1n })));
    return {
      id: line.id,
      quantity: line.quantity,
      grossMinor: line.grossMinor,
      discountMinor,
      payableMinor,
      taxMinor,
      refundableUnitsMinor: [...refundable.values()],
    };
  });
  const shippingDiscountMinor = input.shippingDiscountMinor ?? 0n;
  if (shippingDiscountMinor < 0n || shippingDiscountMinor > input.shippingMinor) throw new RangeError("Geçersiz kargo indirimi");
  const shippingPayableMinor = input.shippingMinor - shippingDiscountMinor;
  const shippingTaxMinor = taxFromPayable(shippingPayableMinor, input.shippingTaxBasisPoints, input.taxMode);
  const lineTotalMinor = lines.reduce((sum, line) => sum + line.payableMinor, 0n);
  const payableMinor = input.taxMode === "inclusive"
    ? lineTotalMinor + shippingPayableMinor
    : lineTotalMinor + shippingPayableMinor + shippingTaxMinor;
  return { currency: input.currency, taxMode: input.taxMode, lines, shippingMinor: input.shippingMinor, shippingDiscountMinor, shippingTaxMinor, payableMinor };
}

export function refundableMinor(line: CalculatedLine, unitIndices: readonly number[]) {
  if (new Set(unitIndices).size !== unitIndices.length) throw new RangeError("Aynı adet iki kez iade edilemez");
  return unitIndices.reduce((sum, index) => {
    if (!Number.isInteger(index) || index < 0 || index >= line.quantity) throw new RangeError("Geçersiz adet indeksi");
    return sum + line.refundableUnitsMinor[index];
  }, 0n);
}

export function encodeMinor(value: bigint) {
  return value.toString();
}

export function parseMinor(value: string) {
  if (!/^(0|[1-9]\d*)$/.test(value)) throw new RangeError("Küçük birim yalnız pozitif tam sayı dizesi olabilir");
  return BigInt(value);
}
