import { createHash } from "node:crypto";
import { and, asc, desc, eq, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { createDatabaseClient, categories, collections, products } from "@cengiz/db";
import { publicQuerySchema, ruleGroupSchema, type PublicQuery, type RuleGroup, type CollectionCommand } from "./grouping-contracts";
type Client = ReturnType<typeof createDatabaseClient>;
type Tx = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
export type Executor = Client["db"] | Tx;
const outerId = sql`"products"."id"`;
const minPrice = sql<bigint | null>`(SELECT min(vp.amount_minor) FROM product_variants pv JOIN variant_prices vp ON vp.variant_id = pv.id AND vp.store_id = pv.store_id WHERE pv.store_id = "products"."store_id" AND pv.product_id = ${outerId} AND pv.retired = false AND pv.active = true)`;
const maxPrice = sql<bigint | null>`(SELECT max(vp.amount_minor) FROM product_variants pv JOIN variant_prices vp ON vp.variant_id = pv.id AND vp.store_id = pv.store_id WHERE pv.store_id = "products"."store_id" AND pv.product_id = ${outerId} AND pv.retired = false AND pv.active = true)`;
export function compileRules(group: RuleGroup): SQL {
  const parsed = ruleGroupSchema.parse(group);
  const conditions = parsed.conditions.map((rule): SQL => {
    if (rule.field === "brand") return sql`lower(${products.brand}) = lower(${rule.value})`;
    if (rule.field === "tag") return sql`${products.tags} ? ${rule.value}`;
    if (rule.field === "title") return sql`${products.title} ILIKE ${`%${rule.value.replace(/[\\%_]/g, (value) => `\\${value}`)}%`}`;
    if (rule.field === "price_min") return sql`${minPrice} >= ${rule.value}::bigint`;
    return sql`${maxPrice} <= ${rule.value}::bigint`;
  });
  return parsed.join === "all" ? and(...conditions)! : sql`(${sql.join(conditions, sql` OR `)})`;
}
const cursorSchema = z.object({ scope: z.string().length(16), id: z.uuid(), key: z.string().max(250) }).strict();
function scope(query: PublicQuery) { return createHash("sha256").update(JSON.stringify({ ...query, cursor: undefined })).digest("hex").slice(0, 16); }
function parseCursor(value: string | undefined, query: PublicQuery) {
  if (!value) return null;
  try { const parsed = cursorSchema.parse(JSON.parse(Buffer.from(value, "base64url").toString("utf8"))); if (parsed.scope !== scope(query)) throw new Error(); return parsed; }
  catch { throw new Error("CURSOR_INVALID"); }
}
export type CatalogueItem = { id: string; title: string; slug: string; brand: string; tags: string[]; status: string; updatedAt: string; minMinor: string | null; maxMinor: string | null; coverAssetId: string | null };
export async function queryCatalogue(db: Executor, storeId: string, input: unknown, options: { publicOnly?: boolean; forceCollection?: string; draftCollection?: CollectionCommand } = {}) {
  const query = publicQuerySchema.parse(input); const cursor = parseCursor(query.cursor, query);
  const filters: SQL[] = [eq(products.storeId, storeId)];
  if (options.publicOnly) filters.push(eq(products.status, "published"), sql`${minPrice} > 0`, sql`EXISTS (SELECT 1 FROM product_media pm JOIN media_assets ma ON ma.id = pm.asset_id AND ma.store_id = pm.store_id WHERE pm.store_id = ${storeId} AND pm.product_id = ${outerId} AND pm.role = 'cover' AND ma.status = 'ready')`);
  if (query.q) { const pattern = `%${query.q.replace(/[\\%_]/g, (v) => `\\${v}`)}%`; filters.push(sql`(${products.title} ILIKE ${pattern} OR ${products.brand} ILIKE ${pattern})`); }
  if (query.brand) filters.push(sql`lower(${products.brand}) = lower(${query.brand})`);
  if (query.tag) filters.push(sql`${products.tags} ? ${query.tag}`);
  if (query.min) filters.push(sql`${maxPrice} >= ${query.min}::bigint`);
  if (query.max) filters.push(sql`${minPrice} <= ${query.max}::bigint`);
  if (query.categoryId) {
    const [category] = await db.select({ id: categories.id, status: categories.status }).from(categories).where(and(eq(categories.id, query.categoryId), eq(categories.storeId, storeId)));
    if (!category || (options.publicOnly && category.status !== "published")) return { items: [] as CatalogueItem[], nextCursor: null, evaluatedAt: new Date().toISOString() };
    if (options.publicOnly) {
      const ancestors = await db.execute(sql`WITH RECURSIVE parents(id, parent_id, status) AS (SELECT id, parent_id, status FROM categories WHERE store_id = ${storeId} AND id = ${query.categoryId} UNION ALL SELECT c.id, c.parent_id, c.status FROM categories c JOIN parents p ON c.id = p.parent_id WHERE c.store_id = ${storeId}) SELECT 1 FROM parents WHERE status <> 'published' LIMIT 1`);
      if (ancestors.rows.length) return { items: [] as CatalogueItem[], nextCursor: null, evaluatedAt: new Date().toISOString() };
    }
    filters.push(sql`EXISTS (WITH RECURSIVE descendants(id) AS (SELECT id FROM categories WHERE store_id = ${storeId} AND id = ${query.categoryId} ${options.publicOnly ? sql`AND status = 'published'` : sql``} UNION ALL SELECT c.id FROM categories c JOIN descendants d ON c.parent_id = d.id WHERE c.store_id = ${storeId} ${options.publicOnly ? sql`AND c.status = 'published'` : sql``}) SELECT 1 FROM product_categories pc JOIN descendants d ON d.id = pc.category_id WHERE pc.store_id = ${storeId} AND pc.product_id = ${outerId})`);
  }
  const collectionId = options.draftCollection?.id ?? options.forceCollection ?? query.collectionId;
  let manual = false;
  if (collectionId) {
    const [saved] = options.draftCollection ? [undefined] : await db.select().from(collections).where(and(eq(collections.storeId, storeId), eq(collections.id, collectionId)));
    const entry = options.draftCollection ? { type: options.draftCollection.kind, rules: options.draftCollection.rules, status: options.draftCollection.status } : saved;
    if (!entry || (options.publicOnly && entry.status !== "published")) return { items: [] as CatalogueItem[], nextCursor: null, evaluatedAt: new Date().toISOString() };
    if (entry.type === "manual") { manual = true; filters.push(options.draftCollection ? options.draftCollection.productIds.length ? sql`${outerId} IN (${sql.join(options.draftCollection.productIds.map((id) => sql`${id}::uuid`), sql`, `)})` : sql`false` : sql`EXISTS (SELECT 1 FROM collection_items ci WHERE ci.store_id = ${storeId} AND ci.collection_id = ${collectionId} AND ci.product_id = ${outerId})`); }
    else filters.push(compileRules(ruleGroupSchema.parse(entry.rules)));
  }
  const manualOrder = options.draftCollection && options.draftCollection.kind === "manual" ? sql<number>`array_position(${sql`ARRAY[${sql.join(options.draftCollection.productIds.map((id) => sql`${id}::uuid`), sql`, `)}]`}::uuid[], ${outerId})` : sql<number>`(SELECT ci.position FROM collection_items ci WHERE ci.store_id = ${storeId} AND ci.collection_id = ${collectionId ?? ""} AND ci.product_id = ${outerId})`;
  const nameOrder = sql<string>`lower(${products.title})`;
  const key = query.sort === "name" ? nameOrder : query.sort === "price_low" ? minPrice : query.sort === "price_high" ? maxPrice : manual ? manualOrder : products.updatedAt;
  const direction = query.sort === "newest" && !manual || query.sort === "price_high" ? "desc" : "asc";
  if (cursor) {
    const value = query.sort.startsWith("price") || manual && query.sort === "newest" ? sql`${cursor.key}::bigint` : query.sort === "newest" ? sql`${cursor.key}::timestamptz` : sql`${cursor.key}`;
    filters.push(direction === "asc" ? sql`(${key} > ${value} OR (${key} = ${value} AND ${outerId} > ${cursor.id}::uuid))` : sql`(${key} < ${value} OR (${key} = ${value} AND ${outerId} > ${cursor.id}::uuid))`);
  }
  const cover = sql<string | null>`(SELECT pm.asset_id::text FROM product_media pm JOIN media_assets ma ON ma.id = pm.asset_id AND ma.store_id = pm.store_id WHERE pm.store_id = ${storeId} AND pm.product_id = ${outerId} AND pm.role = 'cover' AND ma.status = 'ready' LIMIT 1)`;
  const rows = await db.select({ id: products.id, title: products.title, slug: products.slug, brand: products.brand, tags: products.tags, status: products.status, updatedAt: products.updatedAt, minMinor: sql<string | null>`(${minPrice})::text`, maxMinor: sql<string | null>`(${maxPrice})::text`, coverAssetId: cover, key: sql<string>`(${key})::text` }).from(products).where(and(...filters)).orderBy(direction === "asc" ? asc(key) : desc(key), asc(products.id)).limit(query.size + 1);
  const items: CatalogueItem[] = rows.slice(0, query.size).map((row) => ({ id: row.id, title: row.title, slug: row.slug, brand: row.brand, tags: row.tags, status: row.status, updatedAt: row.updatedAt.toISOString(), minMinor: row.minMinor, maxMinor: row.maxMinor, coverAssetId: row.coverAssetId }));
  const last = rows[query.size - 1];
  const nextCursor = rows.length > query.size && last ? Buffer.from(JSON.stringify({ scope: scope(query), key: last.key, id: last.id })).toString("base64url") : null;
  return { items, nextCursor, evaluatedAt: new Date().toISOString() };
}
