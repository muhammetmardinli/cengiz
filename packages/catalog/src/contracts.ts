import { z } from "zod";
import { clothingSchema } from "./storefront-contracts";
export const maxVariants = 100;
export const minorSchema = z.string().regex(/^(0|[1-9]\d{0,11})$/, "Tutar negatif olmayan, en fazla 12 basamaklı kuruş olmalı.");
export function parseMoney(value: string): string {
  const clean = value.trim();
  if (!/^(?:0|[1-9]\d*|[1-9]\d{0,2}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(clean)) throw new Error("Tutarı 1234,56 veya 1.234,56 biçiminde girin.");
  const [whole, fraction = ""] = clean.replaceAll(".", "").split(",");
  return minorSchema.parse((BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"))).toString());
}
export function moneyInput(minor: string | null | undefined) { if (minor == null) return ""; const amount = BigInt(minor); return `${amount / 100n},${(amount % 100n).toString().padStart(2, "0")}`; }
const text = (max: number) => z.string().trim().max(max);
export const optionSchema = z.object({ name: text(40).min(1), values: z.array(text(40).min(1)).min(1).max(20).refine((values) => new Set(values.map((v) => v.toLocaleLowerCase("tr"))).size === values.length, "Seçenek değerleri tekrarlanamaz.") }).strict();
export const optionsSchema = z.array(optionSchema).max(3).refine((options) => new Set(options.map((o) => o.name.toLocaleLowerCase("tr"))).size === options.length, "Seçenek adları tekrarlanamaz.").refine((options) => options.reduce((count, option) => count * option.values.length, 1) <= maxVariants, "En fazla 100 birleşim oluşturabilirsiniz.");
export function combinations(options: z.infer<typeof optionsSchema>): string[][] { optionsSchema.parse(options); return options.reduce<string[][]>((rows, option) => rows.flatMap((row) => option.values.map((value) => [...row, value])), [[]]); }
export const variantSchema = z.object({
  id: z.uuid(), sku: text(64).min(1).regex(/^[A-Za-z0-9][A-Za-z0-9._/-]*$/, "SKU yalnız harf, rakam, nokta, tire, alt çizgi ve / içerebilir.").transform((v) => v.toUpperCase()),
  values: z.array(text(40).min(1)).max(3), barcode: text(64).regex(/^[A-Za-z0-9-]*$/, "Barkod harf/rakam ve tire içerebilir."), active: z.boolean(),
  priceMinor: minorSchema, compareAtMinor: minorSchema.nullable(), costMinor: minorSchema.nullable().optional(),
  weightGrams: z.number().int().min(0).max(1_000_000).nullable(), lengthMm: z.number().int().min(0).max(100_000).nullable(), widthMm: z.number().int().min(0).max(100_000).nullable(), heightMm: z.number().int().min(0).max(100_000).nullable(),
}).strict().refine((variant) => variant.compareAtMinor === null || BigInt(variant.compareAtMinor) > BigInt(variant.priceMinor), { path: ["compareAtMinor"], message: "Karşılaştırma fiyatı satış fiyatından yüksek olmalı." });
export const productInputSchema = z.object({
  storefront: clothingSchema.optional(),
  title: text(200).min(1, "Ürün adı gerekli."), slug: text(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "URL parçasında küçük İngilizce harf, rakam ve tire kullanın."),
  description: text(10_000), brand: text(100), tags: z.array(text(40).min(1)).max(20).refine((v) => new Set(v).size === v.length), seoTitle: text(70), seoDescription: text(160),
  taxBasisPoints: z.number().int().min(0).max(10_000), options: optionsSchema, variants: z.array(variantSchema).min(1).max(maxVariants),
}).strict().superRefine((product, ctx) => {
  const allowed = new Set(combinations(product.options).map((row) => JSON.stringify(row))); const keys = new Set<string>(); const skus = new Set<string>(); const ids = new Set<string>();
  product.variants.forEach((variant, index) => {
    const key = JSON.stringify(variant.values);
    if (!allowed.has(key) || keys.has(key)) ctx.addIssue({ code: "custom", path: ["variants", index, "values"], message: "Birleşim seçeneklerle eşleşmeli ve benzersiz olmalı." });
    if (skus.has(variant.sku)) ctx.addIssue({ code: "custom", path: ["variants", index, "sku"], message: "Aynı SKU iki satırda kullanılamaz." });
    if (ids.has(variant.id)) ctx.addIssue({ code: "custom", path: ["variants", index, "id"], message: "Satır kimliği tekrarlanamaz." });
    keys.add(key); skus.add(variant.sku); ids.add(variant.id);
  });
  if (!product.options.length && product.variants.length !== 1) ctx.addIssue({ code: "custom", path: ["variants"], message: "Seçeneksiz ürün tek satılabilir birim olmalı." });
});
export type ProductInput = z.infer<typeof productInputSchema>;
export type VariantInput = ProductInput["variants"][number];
export const productCommandSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), id: z.uuid(), product: productInputSchema, initialStock: z.record(z.uuid(), z.number().int().min(0).max(1_000_000_000)).default({}), source: z.object({ id: z.uuid(), version: z.number().int().positive() }).strict().optional() }).strict().refine(v => Object.keys(v.initialStock).every(id => v.product.variants.some(row => row.id === id)), { path: ["initialStock"], message: "İlk stok yalnız bu üründeki varyantlara girilebilir." }),
  z.object({ action: z.literal("update"), id: z.uuid(), version: z.number().int().positive(), product: productInputSchema }).strict(),
  z.object({ action: z.literal("status"), id: z.uuid(), version: z.number().int().positive(), status: z.enum(["draft", "published", "archived"]) }).strict(),
]);
export const listQuerySchema = z.object({ brand:text(100).default(""),tag:text(40).default(""),stock:z.enum(["all","available","out"]).default("all"),q: text(100).default(""), status: z.enum(["all", "draft", "published", "archived"]).default("all"), page: z.coerce.number().int().min(1).max(100_000).default(1), size: z.enum(["25", "50"]).default("25"), sort: z.enum(["updated_desc", "updated_asc", "name_asc", "name_desc", "status_asc", "status_desc", "price_asc", "price_desc", "stock_asc", "stock_desc"]).default("updated_desc"), min: minorSchema.optional(), max: minorSchema.optional(), categoryId: z.uuid().optional(), collectionId: z.uuid().optional() }).strict().refine((value) => !value.min || !value.max || BigInt(value.min) <= BigInt(value.max), "Alt fiyat üst fiyattan büyük olamaz.");
export type ListQuery = z.infer<typeof listQuerySchema>;
export const bulkSelectionSchema=z.discriminatedUnion("kind",[
  z.object({kind:z.literal("ids"),items:z.array(z.object({id:z.uuid(),version:z.number().int().positive()}).strict()).min(1).max(5000).refine(v=>new Set(v.map(i=>i.id)).size===v.length)}).strict(),
  z.object({kind:z.literal("filtered"),query:listQuerySchema,excludeIds:z.array(z.uuid()).max(5000).default([])}).strict(),
  z.object({kind:z.literal("all"),excludeIds:z.array(z.uuid()).max(5000).default([])}).strict(),
]);
export const bulkOperationSchema=z.discriminatedUnion("kind",[
  z.object({kind:z.literal("status"),value:z.enum(["draft","published","archived"])}).strict(),
  z.object({kind:z.literal("category"),id:z.uuid(),mode:z.enum(["add","remove"])}).strict(),
  z.object({kind:z.literal("collection"),id:z.uuid(),mode:z.enum(["add","remove"])}).strict(),
  z.object({kind:z.literal("tag"),value:text(40).min(1),mode:z.enum(["add","remove"])}).strict(),
]);
export const bulkCommandSchema=z.discriminatedUnion("action",[
  z.object({action:z.literal("bulk.preview"),selection:bulkSelectionSchema,operation:bulkOperationSchema}).strict(),
  z.object({action:z.literal("bulk.commit"),id:z.uuid(),token:z.string().regex(/^[a-f0-9]{64}$/)}).strict(),
]);
export type BulkSelection=z.infer<typeof bulkSelectionSchema>;
export type BulkOperation=z.infer<typeof bulkOperationSchema>;
export type BulkPreview={id:string;token:string;total:number;affected:number;unchanged:number;blocked:number;expiresAt:string;sample:{id:string;title:string}[];issues:{id:string;title:string;message:string}[]};
export type ProductStatus = "draft" | "published" | "archived";
export type ProductDetail = { id: string; version: number; status: ProductStatus; updatedAt: string; product: ProductInput; previousSlugs: string[]; publicationIssues: string[]; integrations: { media: "not_connected" | "connected"; stock: "not_connected" | "connected"; categories: "not_connected" | "connected" }; stock?: Record<string, { physical: number; available: number }>; retiredCount: number };
export type ProductRow = { id: string; title: string; slug: string; status: ProductStatus; version: number; updatedAt: string; variantCount: number; sku: string | null; minMinor: string | null; maxMinor: string | null; coverAssetId: string | null; availableTotal: string };
export type ProductList = { items: ProductRow[]; total: number; query: ListQuery };
export const statusLabels: Record<ProductStatus, string> = { draft: "Taslak", published: "Yayında", archived: "Arşiv" };
