export const formatCount = (value: number | bigint) => new Intl.NumberFormat("tr-TR").format(value);
/** Gösterim yalnız; ticari tutar hesabı yapmaz ve büyük kuruş değerlerini Number'a çevirmez. */
export function formatTry(minor: string) {
  if (!/^-?\d+$/.test(minor)) throw new Error("INVALID_MONEY");
  const value = BigInt(minor); const absolute = value < 0n ? -value : value;
  return `${value < 0n ? "−" : ""}₺${formatCount(absolute / 100n)},${(absolute % 100n).toString().padStart(2, "0")}`;
}
