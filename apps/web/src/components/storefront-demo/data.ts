/** IP-26 only: synthetic presentation data, never submitted to commerce services. */
export const BASE = "/magaza-tasarim";
export const href = (route = "") => BASE + (route ? "/" + route : "");
export const money = (cents: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(cents / 100);
export type Product = { id: string; name: string; type: string; category: string; image: string; color: string; hex: string; price: number; sizes: string[]; soldOut: string[]; department: "kadin" | "erkek"; description: string };
export const products: Product[] = [
  { id: "dugmeli-triko-hirka", name: "Düğmeli triko hırka", type: "Rahat kalıp · Triko", category: "triko", image: "cardigan", color: "Ekru", hex: "#e7dfce", price: 129990, sizes: ["XS", "S", "M", "L", "XL"], soldOut: ["XL"], department: "kadin", description: "Düğmeli ön yüzü ve rahat kesimiyle katmanlı kombinlere eşlik eden bir triko. Görseldeki ekru tonu ve dokulu örgüsüyle sade bir günlük parça." },
  { id: "cizgili-triko-kazak", name: "Çizgili triko kazak", type: "Rahat kalıp · Triko", category: "triko", image: "stripe", color: "Ekru / kahve", hex: "#d5c8af", price: 119990, sizes: ["XS", "S", "M", "L", "XL"], soldOut: [], department: "kadin", description: "Ekru ve koyu kahve çizgiler, rahat bir kesimde bir araya geliyor. Açık renk pantolonlarla veya denim parçalarla eşleştirilebilecek günlük bir tasarım." },
  { id: "genis-paca-pantolon", name: "Geniş paça pantolon", type: "Yüksek bel · Geniş paça", category: "alt-giyim", image: "trousers", color: "Kahve", hex: "#594134", price: 149990, sizes: ["34", "36", "38", "40", "42"], soldOut: ["34"], department: "kadin", description: "Akıcı bir siluet, yüksek bel ve geniş paça. Günlük üstlerle veya gömleklerle bir araya gelen kahverengi pantolon." },
  { id: "fitilli-midi-elbise", name: "Fitilli midi elbise", type: "Uzun kollu · Midi boy", category: "elbise", image: "dress", color: "Koyu kahve", hex: "#3d2b24", price: 179990, sizes: ["XS", "S", "M", "L", "XL"], soldOut: ["XS"], department: "kadin", description: "Uzun kollu, yuvarlak yakalı, fitilli dokulu midi elbise. Koyu kahve tonu ve yalın kesimiyle tek parçalı bir görünüm." },
  { id: "biyeli-pijama-takimi", name: "Biyeli pijama takımı", type: "2 parça · Ev giyimi", category: "ev-giyimi", image: "pajamas", color: "Gül kurusu", hex: "#c29791", price: 139990, sizes: ["S", "M", "L", "XL"], soldOut: [], department: "kadin", description: "Uzun kollu düğmeli üst ve düz paça alt. Açık renk biye detaylarıyla tamamlanan iki parçalı ev giyimi seti." },
  { id: "rahat-kesim-gomlek", name: "Rahat kesim gömlek", type: "Uzun kollu · Gömlek", category: "ust-giyim", image: "blouse", color: "Kırık beyaz", hex: "#f0ece3", price: 99990, sizes: ["XS", "S", "M", "L", "XL"], soldOut: [], department: "kadin", description: "Düğmeli önü, uzun kolları ve rahat kesimiyle gardırobun sade parçalarından. Kırık beyaz tonuyla farklı alt giyim seçeneklerine uyum sağlar." },
  { id: "erkek-bisiklet-yaka-kazak", name: "Bisiklet yaka triko kazak", type: "Rahat kalıp · Erkek", category: "triko", image: "men", color: "Vizon", hex: "#a19582", price: 129990, sizes: ["S", "M", "L", "XL", "XXL"], soldOut: ["XXL"], department: "erkek", description: "Bisiklet yaka ve rahat kesim. Vizon tonuyla günlük kombinler için yalın bir triko seçeneği." },
];
export const categories = [
  { id: "triko", name: "Triko", image: "cardigan", text: "Yumuşak dokular, sade katmanlar" },
  { id: "elbise", name: "Elbiseler", image: "dress", text: "Tek parçada tamamlanan görünüm" },
  { id: "alt-giyim", name: "Alt giyim", image: "trousers", text: "Her güne eşlik eden kesimler" },
  { id: "ev-giyimi", name: "Ev giyimi", image: "pajamas", text: "Günün en rahat anları" },
];
export type CartLine = { productId: string; size: string; quantity: number };
export type CartAction = { type: "add"; productId: string; size: string } | { type: "quantity"; productId: string; size: string; quantity: number } | { type: "clear" };
export function cartReducer(lines: CartLine[], action: CartAction): CartLine[] {
  if (action.type === "clear") return [];
  const p = products.find(p => p.id === action.productId);
  if (!p || !p.sizes.includes(action.size) || p.soldOut.includes(action.size)) return lines;
  const index = lines.findIndex(l => l.productId === action.productId && l.size === action.size);
  const quantity = action.type === "add" ? (lines[index]?.quantity ?? 0) + 1 : action.quantity;
  if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 5) return lines;
  if (quantity === 0) return lines.filter((_, i) => i !== index);
  if (index < 0) return [...lines, { productId: p.id, size: action.size, quantity }];
  return lines.map((l, i) => i === index ? { ...l, quantity } : l);
}
export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0);
export const cartTotal = (lines: CartLine[]) => lines.reduce((n, l) => n + (products.find(p => p.id === l.productId)?.price ?? 0) * l.quantity, 0);
export type Filters = { sizes: string[]; categories: string[]; colors: string[]; max: number; stock: boolean };
export const emptyFilters: Filters = { sizes: [], categories: [], colors: [], max: 0, stock: false };
export function filterProducts(items: Product[], f: Filters) {
  return items.filter(p => (!f.sizes.length || f.sizes.some(s => p.sizes.includes(s) && !p.soldOut.includes(s))) && (!f.categories.length || f.categories.includes(p.category)) && (!f.colors.length || f.colors.includes(p.color)) && (!f.max || p.price <= f.max * 100) && (!f.stock || p.sizes.some(s => !p.soldOut.includes(s))));
}
