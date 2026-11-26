import {and,eq,sql,type SQL} from "drizzle-orm";
import {createDatabaseClient,products,categories,collections} from "@cengiz/db";
import {compileRules} from "./grouping-query";
import {ruleGroupSchema} from "./grouping-contracts";
import type {ListQuery} from "./contracts";
type Client=ReturnType<typeof createDatabaseClient>;
type Tx=Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
export async function productScope(db:Client["db"]|Tx,storeId:string,query:ListQuery){
    // Keep correlated references qualified: Drizzle unqualifies direct selected Column chunks.
    const outerId = sql`"products"."id"`;
    const priceWhere = sql`v.product_id = ${outerId} AND v.store_id = ${storeId} AND v.retired = false AND v.active = true`;
    const minPrice = sql<string | null>`(SELECT min(p.amount_minor)::text FROM product_variants v JOIN variant_prices p ON p.variant_id = v.id AND p.store_id = v.store_id WHERE ${priceWhere})`;
    const maxPrice = sql<string | null>`(SELECT max(p.amount_minor)::text FROM product_variants v JOIN variant_prices p ON p.variant_id = v.id AND p.store_id = v.store_id WHERE ${priceWhere})`;
    const filters: SQL[] = [eq(products.storeId, storeId)];
    if (query.status !== "all") filters.push(eq(products.status, query.status));
    if (query.categoryId) {
      const [category] = await db.select({ id: categories.id }).from(categories).where(and(eq(categories.storeId, storeId), eq(categories.id, query.categoryId)));
      if (!category) return { where: sql`false`, minPrice, maxPrice, availableStock: sql`0` };
      filters.push(sql`EXISTS (WITH RECURSIVE children(id) AS (SELECT id FROM categories WHERE store_id = ${storeId} AND id = ${query.categoryId} UNION ALL SELECT c.id FROM categories c JOIN children d ON c.parent_id = d.id WHERE c.store_id = ${storeId}) SELECT 1 FROM product_categories pc JOIN children x ON x.id = pc.category_id WHERE pc.store_id = ${storeId} AND pc.product_id = ${outerId})`);
    }
    if (query.collectionId) {
      const [entry] = await db.select().from(collections).where(and(eq(collections.storeId, storeId), eq(collections.id, query.collectionId)));
      if (!entry) return { where: sql`false`, minPrice, maxPrice, availableStock: sql`0` };
      filters.push(entry.type === "manual" ? sql`EXISTS (SELECT 1 FROM collection_items ci WHERE ci.store_id = ${storeId} AND ci.collection_id = ${query.collectionId} AND ci.product_id = ${outerId})` : compileRules(ruleGroupSchema.parse(entry.rules)));
    }
    if (query.q) { const term = `%${query.q.replace(/[\\%_]/g, (value) => `\\${value}`)}%`; filters.push(sql`(${products.title} ILIKE ${term} OR ${products.brand} ILIKE ${term} OR EXISTS (SELECT 1 FROM product_variants v WHERE v.store_id = ${storeId} AND v.product_id = ${products.id} AND v.retired = false AND (v.sku ILIKE ${term} OR v.barcode ILIKE ${term})))`); }
    if (query.min) filters.push(sql`(${maxPrice})::bigint >= ${query.min}::bigint`);
    if (query.max) filters.push(sql`(${minPrice})::bigint <= ${query.max}::bigint`);
    const availableStock=sql`(SELECT coalesce(sum(b.physical-b.unsellable-b.reserved),0) FROM product_variants v LEFT JOIN inventory_balances b ON b.store_id=v.store_id AND b.variant_id=v.id WHERE v.store_id=${storeId} AND v.product_id=${outerId} AND NOT v.retired AND v.active)`;
    if(query.brand) filters.push(sql`${products.brand} ILIKE ${"%"+query.brand.replace(/[\\%_]/g,v=>"\\"+v)+"%"}`);
    if(query.tag) filters.push(sql`EXISTS(SELECT 1 FROM jsonb_array_elements_text(${products.tags}) tag WHERE lower(tag)=lower(${query.tag}))`);
    if(query.stock!=="all") filters.push(query.stock==="available"?sql`${availableStock}>0`:sql`${availableStock}<=0`);
    return {where:and(...filters)!,minPrice,maxPrice,availableStock};
}
