import { z } from "zod";
import { minorSchema } from "./contracts";
const short = (max: number) => z.string().trim().max(max);
const slug = short(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const status = z.enum(["draft", "published", "archived"]);
export const ruleConditionSchema = z.discriminatedUnion("field", [
  z.object({ field: z.literal("brand"), op: z.literal("equals"), value: short(100).min(1) }).strict(),
  z.object({ field: z.literal("tag"), op: z.literal("contains"), value: short(40).min(1) }).strict(),
  z.object({ field: z.literal("title"), op: z.literal("contains"), value: short(100).min(1) }).strict(),
  z.object({ field: z.literal("price_min"), op: z.literal("gte"), value: minorSchema }).strict(),
  z.object({ field: z.literal("price_max"), op: z.literal("lte"), value: minorSchema }).strict(),
]);
export const ruleGroupSchema = z.object({ join: z.enum(["all", "any"]), conditions: z.array(ruleConditionSchema).min(1).max(6) }).strict();
export type RuleGroup = z.infer<typeof ruleGroupSchema>;
const base = { id: z.uuid(), expectedVersion: z.number().int().min(0) };
const visualFields = { homeVisible:z.boolean().optional(), imageFocalX:z.number().int().min(0).max(100).optional(), imageFocalY:z.number().int().min(0).max(100).optional() };
const storefrontCategory = { departments: z.array(z.enum(["kadin","erkek"])).min(1).max(2).refine(v=>new Set(v).size===v.length).optional(), pageMode: z.enum(["hub","list"]).optional(), menuVisible: z.boolean().optional() };
export const categoryCommandSchema = z.object({ ...base, ...storefrontCategory, ...visualFields, action: z.literal("category.save"), name: short(160).min(1), slug, parentId: z.uuid().nullable(), description: short(10_000), seoTitle: short(70), seoDescription: short(160), imageAssetId: z.uuid().nullable(), imageAlt: short(250), status, position: z.number().int().min(0).max(1_000_000) }).strict();
export type CategoryCommand = z.infer<typeof categoryCommandSchema>;
export const assignmentCommandSchema = z.object({ action: z.literal("category.assign"), productId: z.uuid(), productVersion: z.number().int().positive(), categoryIds: z.array(z.uuid()).max(30).refine((ids) => new Set(ids).size === ids.length), primaryId: z.uuid().nullable() }).strict().refine((v) => v.primaryId === null || v.categoryIds.includes(v.primaryId));
export type AssignmentCommand = z.infer<typeof assignmentCommandSchema>;
export const collectionCommandSchema = z.object({ ...base, ...visualFields, departments:storefrontCategory.departments, menuVisible:z.boolean().optional(), position:z.number().int().min(0).max(1000000).optional(), imageAssetId:z.uuid().nullable().optional(), imageAlt:short(250).optional(), action: z.literal("collection.save"), name: short(160).min(1), slug, description: short(10_000), seoTitle: short(70), seoDescription: short(160), status, kind: z.enum(["manual", "rule"]), rules: ruleGroupSchema.nullable(), productIds: z.array(z.uuid()).max(5_000).refine((ids) => new Set(ids).size === ids.length) }).strict().superRefine((v, ctx) => {
  if (v.kind === "manual" && (v.rules || !v.productIds)) ctx.addIssue({ code: "custom", path: ["rules"], message: "Elle seçilen koleksiyonda kural bulunamaz." });
  if (v.kind === "rule" && (!v.rules || v.productIds.length)) ctx.addIssue({ code: "custom", path: ["rules"], message: "Kurallı koleksiyonda koşul gerekir; elle ürün seçilemez." });
});
export type CollectionCommand = z.infer<typeof collectionCommandSchema>;
export const publicQuerySchema = z.object({ categoryId: z.uuid().optional(), collectionId: z.uuid().optional(), q: short(100).default(""), brand: short(100).optional(), tag: short(40).optional(), min: minorSchema.optional(), max: minorSchema.optional(), sort: z.enum(["newest", "name", "price_low", "price_high"]).default("newest"), size: z.coerce.number().int().min(1).max(50).default(25), cursor: z.string().max(500).optional() }).strict().refine((v) => !v.min || !v.max || BigInt(v.min) <= BigInt(v.max));
export type PublicQuery = z.infer<typeof publicQuerySchema>;
export type GroupStatus = z.infer<typeof status>;
