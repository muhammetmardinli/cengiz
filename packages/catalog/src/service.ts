import { createHash, randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { AccessError, createStaffService } from "@cengiz/auth";
import { createDatabaseClient, stores, products, productPaths, productVariants, variantPrices, taxClasses, auditEvents, inventoryBalances, inventoryMovements } from "@cengiz/db";
import {productScope} from "./product-query";
import {createBulkProducts} from "./bulk";
import { listQuerySchema, productCommandSchema, type ProductDetail, type ProductInput, type ProductList, type ProductStatus } from "./contracts";
type Client = ReturnType<typeof createDatabaseClient>;
type Tx = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
type Executor = Client["db"] | Tx;
/** Trusted server adapter; ready means a persisted, processed cover owned by this product/store. */
export type CatalogMediaGateway = { hasReadyCover(db: Executor, storeId: string, productId: string): Promise<boolean> };
class CatalogError extends AccessError { constructor(code: string, status = 400, public fields: Record<string, string> = {}) { super(code, status); } }
export function createCatalogService({ client, staff, storeId, baseURL, media }: { client: Client; staff: ReturnType<typeof createStaffService>; storeId: string; baseURL: string; media?: CatalogMediaGateway }) {
  const scoped = (id: string) => and(eq(products.storeId, storeId), eq(products.id, id));
  async function record(db: Executor, id: string) { const [row] = await db.select().from(products).where(scoped(id)); if (!row) throw new CatalogError("PRODUCT_NOT_FOUND", 404); return row; }
  async function detail(headers: Headers, id: string): Promise<ProductDetail> {
    z.uuid().parse(id); const actor = await staff.requireStaff(headers, "products.read");
    // One repeatable snapshot prevents a product header from being paired with newer variant prices.
    return client.db.transaction(async (tx) => {
      const row = await record(tx, id); const [tax] = await tx.select().from(taxClasses).where(and(eq(taxClasses.storeId, storeId), eq(taxClasses.id, row.taxClassId)));
      const variants = await tx.select({ variant: productVariants, physical: sql<number>`coalesce(ib.physical,0)`, available: sql<number>`coalesce(ib.physical-ib.unsellable-ib.reserved,0)`, amount: variantPrices.amountMinor, compare: variantPrices.compareAtMinor, ...(actor.permissions.has("cost.read") ? { cost: variantPrices.costMinor } : {}) }).from(productVariants).innerJoin(variantPrices, and(eq(variantPrices.variantId, productVariants.id), eq(variantPrices.storeId, storeId))).leftJoin(sql`inventory_balances ib`,sql`ib.store_id=${storeId} AND ib.variant_id=${productVariants.id}`).where(and(eq(productVariants.storeId, storeId), eq(productVariants.productId, id))).orderBy(productVariants.sku);
      const product: ProductInput = { title: row.title, slug: row.slug, description: row.description, brand: row.brand, tags: row.tags, seoTitle: row.seoTitle, seoDescription: row.seoDescription, options: row.options, storefront: row.storefront as ProductInput["storefront"], taxBasisPoints: tax.basisPoints, variants: variants.filter((v) => !v.variant.retired).map(({ variant: v, amount, compare, ...privateFields }) => ({ id: v.id, sku: v.sku, barcode: v.barcode, values: v.values, active: v.active, weightGrams: v.weightGrams, lengthMm: v.lengthMm, widthMm: v.widthMm, heightMm: v.heightMm, priceMinor: amount.toString(), compareAtMinor: compare?.toString() ?? null, ...(actor.permissions.has("cost.read") ? { costMinor: privateFields.cost?.toString() ?? null } : {}) })) };
      const paths = await tx.select({ slug: productPaths.slug }).from(productPaths).where(and(eq(productPaths.storeId, storeId), eq(productPaths.productId, id), ne(productPaths.slug, row.slug)));
      return { id, version: row.version, status: row.status as ProductStatus, updatedAt: row.updatedAt.toISOString(), product, previousSlugs: paths.map((p) => p.slug), publicationIssues: publicationIssues(product, await media?.hasReadyCover(tx, storeId, id) ?? false), integrations: { media: media ? "connected" : "not_connected", stock: "connected", categories: "connected" }, stock: Object.fromEntries(variants.filter(v=>!v.variant.retired).map(v=>[v.variant.id,{physical:v.physical,available:v.available}])), retiredCount: variants.filter((v) => v.variant.retired).length };
    }, { isolationLevel: "repeatable read", accessMode: "read only" });
  }
  function publicationIssues(product: Pick<ProductInput, "description"> & { variants: Pick<ProductInput["variants"][number], "active" | "priceMinor">[] }, readyCover: boolean) {
    const issues = readyCover ? [] : [media ? "Ürüne bağlı hazır kapak görseli gerekli." : "Hazır kapak görseli gerekli. Görsel yükleme bir sonraki iş paketinde bağlanacak."];
    if (!product.variants.some((v) => v.active)) issues.push("En az bir etkin satılabilir birim gerekli.");
    if (product.variants.some((v) => v.active && BigInt(v.priceMinor) === 0n)) issues.push("Etkin satırların satış fiyatı sıfırdan büyük olmalı.");
    if (!product.description) issues.push("Ürün açıklaması gerekli.");
    return issues;
  }
  async function list(headers: Headers, input: unknown): Promise<ProductList> {
    await staff.requireStaff(headers, "products.read"); const query = listQuerySchema.parse(input);
    const {where,minPrice,maxPrice,availableStock}=await productScope(client.db,storeId,query);
    const outerId=sql`"products"."id"`;
    const sorts={updated_desc:desc(products.updatedAt),updated_asc:asc(products.updatedAt),name_asc:asc(products.title),name_desc:desc(products.title),status_asc:asc(products.status),status_desc:desc(products.status),price_asc:sql`(${minPrice})::bigint ASC NULLS LAST`,price_desc:sql`(${minPrice})::bigint DESC NULLS LAST`,stock_asc:sql`${availableStock} ASC`,stock_desc:sql`${availableStock} DESC`};
    const sort = sorts[query.sort];
    return client.db.transaction(async (tx) => {
      const [count] = await tx.select({ count: sql<number>`count(*)::int` }).from(products).where(where);
      const rows = await tx.select({ id: products.id, title: products.title, slug: products.slug, status: products.status, version: products.version, updatedAt: products.updatedAt, minMinor: minPrice, maxMinor: maxPrice, variantCount: sql<number>`(SELECT count(*)::int FROM product_variants v WHERE v.product_id = ${outerId} AND v.store_id = ${storeId} AND v.retired = false)`, sku: sql<string | null>`(SELECT min(v.sku) FROM product_variants v WHERE v.product_id = ${outerId} AND v.store_id = ${storeId} AND v.retired = false HAVING count(*) = 1)`, coverAssetId: sql<string | null>`(SELECT pm.asset_id::text FROM product_media pm JOIN media_assets ma ON ma.id = pm.asset_id AND ma.store_id = pm.store_id WHERE pm.store_id = ${storeId} AND pm.product_id = ${outerId} AND pm.role = 'cover' AND ma.status = 'ready' LIMIT 1)`, availableTotal: sql<string>`(SELECT coalesce(sum(b.physical - b.unsellable - b.reserved), 0)::text FROM product_variants v LEFT JOIN inventory_balances b ON b.store_id = v.store_id AND b.variant_id = v.id WHERE v.store_id = ${storeId} AND v.product_id = ${outerId} AND v.retired = false AND v.active = true)` }).from(products).where(where).orderBy(sort, asc(products.id)).limit(Number(query.size)).offset((query.page - 1) * Number(query.size));
      return { items: rows.map((row) => ({ ...row, status: row.status as ProductStatus, updatedAt: row.updatedAt.toISOString() })), total: count.count, query };
    }, { isolationLevel: "repeatable read", accessMode: "read only" });
  }
  async function mutate(headers: Headers, body: unknown) {
    const command = productCommandSchema.parse(body);
    return client.db.transaction(async (tx) => {
      // The same lock used by staff changes makes permission revocation and writes serialize.
      await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update");
      const actor = await staff.requireStaff(headers, "products.write", storeId, tx);
      const creationHash = command.action === "create" ? createHash("sha256").update(JSON.stringify({ product: command.product, source: command.source ?? null, stock: Object.entries(command.initialStock).sort(([a], [b]) => a.localeCompare(b)) })).digest("hex") : null;
      if (command.action === "create") {
        if (!actor.permissions.has("cost.read") && command.product.variants.some(v => v.costMinor !== undefined)) throw new CatalogError("COST_FORBIDDEN", 403);
        if (Object.values(command.initialStock).some(n => n > 0) && !actor.permissions.has("stock.adjust")) throw new CatalogError("PERMISSION_DENIED", 403);
        const [created] = await tx.select().from(products).where(scoped(command.id));
        if (created) { if (created.creationHash !== creationHash) throw new CatalogError("RECORD_CONFLICT", 409); return { id: created.id, version: created.version }; }
      }
      const current = command.action === "create" ? null : await record(tx, command.id);
      if (current && command.action !== "create" && current.version !== command.version) throw new CatalogError("STALE_COMMAND", 409);
      if (command.action === "create" && command.source) { const source = await record(tx, command.source.id); if (source.version !== command.source.version) throw new CatalogError("STALE_COMMAND", 409); }
      if (command.action === "status") {
        if (command.status === "published") {
          const units = await tx.select({ active: productVariants.active, amount: variantPrices.amountMinor }).from(productVariants).innerJoin(variantPrices, eq(variantPrices.variantId, productVariants.id)).where(and(eq(productVariants.storeId, storeId), eq(productVariants.productId, command.id), eq(productVariants.retired, false)));
          const issues = publicationIssues({ description: current!.description, variants: units.map((unit) => ({ active: unit.active, priceMinor: unit.amount.toString() })) }, await media?.hasReadyCover(tx, storeId, command.id) ?? false);
          if (issues.length) throw new CatalogError("PUBLICATION_BLOCKED", 409, Object.fromEntries(issues.map((issue, i) => [`publication.${i}`, issue])));
        }
        await tx.update(products).set({ status: command.status, firstPublishedAt: current!.firstPublishedAt ?? (command.status === "published" ? new Date() : null), version: current!.version + 1, updatedAt: new Date() }).where(scoped(command.id));
      } else {
        const input = command.product;
        if (current?.status === "published") {
          const issues = publicationIssues(input, await media?.hasReadyCover(tx, storeId, command.id) ?? false);
          if (issues.length) throw new CatalogError("PUBLICATION_BLOCKED", 409, Object.fromEntries(issues.map((issue, i) => [`publication.${i}`, issue])));
        }
        if (!actor.permissions.has("cost.read") && input.variants.some((v) => v.costMinor !== undefined)) throw new CatalogError("COST_FORBIDDEN", 403);
        const existing = current ? await tx.select().from(productVariants).where(and(eq(productVariants.storeId, storeId), eq(productVariants.productId, command.id))) : [];
        const [path] = await tx.select().from(productPaths).where(and(eq(productPaths.storeId, storeId), eq(productPaths.slug, input.slug)));
        if (path && path.productId !== command.id) throw new CatalogError("SLUG_TAKEN", 409, { slug: "Bu URL başka bir üründe veya geçmiş URL kaydında kullanılıyor." });
        const skuOwners = await tx.select({ id: productVariants.id, sku: productVariants.sku }).from(productVariants).where(and(eq(productVariants.storeId, storeId), inArray(productVariants.sku, input.variants.map((v) => v.sku))));
        const errors: Record<string, string> = {};
        input.variants.forEach((v, index) => {
          const previous = existing.find((row) => row.id === v.id);
          if (previous?.retired) errors[`variants.${index}.sku`] = "Kaldırılmış satırın kimliği yeniden kullanılamaz; yeni satır oluşturun.";
          if (skuOwners.some((row) => row.sku === v.sku && row.id !== v.id)) errors[`variants.${index}.sku`] = "Bu SKU başka bir satırda kullanılıyor; kaldırılmış SKU'lar da korunur.";
        });
        if (Object.keys(errors).length) throw new CatalogError("SKU_TAKEN", 409, errors);
        await tx.insert(taxClasses).values({ storeId, name: `KDV ${input.taxBasisPoints / 100}%`, basisPoints: input.taxBasisPoints }).onConflictDoNothing();
        const [tax] = await tx.select().from(taxClasses).where(and(eq(taxClasses.storeId, storeId), eq(taxClasses.basisPoints, input.taxBasisPoints)));
        const values = { storefront: input.storefront ?? current?.storefront ?? { departments: ["kadin"], fabric: "", fit: "", care: "", sizeGuide: "" }, title: input.title, slug: input.slug, description: input.description, brand: input.brand, tags: input.tags, seoTitle: input.seoTitle, seoDescription: input.seoDescription, options: input.options, taxClassId: tax.id, updatedAt: new Date() };
        if (current) await tx.update(products).set({ ...values, version: current.version + 1 }).where(scoped(command.id));
        else await tx.insert(products).values({ ...values, id: command.id, storeId, creationHash });
        if (!path) await tx.insert(productPaths).values({ storeId, slug: input.slug, productId: command.id });
        if (existing.length) await tx.update(productVariants).set({ retired: true, active: false }).where(and(eq(productVariants.storeId, storeId), eq(productVariants.productId, command.id)));
        for (const v of input.variants) {
          const previous = existing.find((row) => row.id === v.id);
          const fields = { sku: v.sku, barcode: v.barcode, values: v.values, combinationKey: JSON.stringify(v.values), active: v.active, retired: false, weightGrams: v.weightGrams, lengthMm: v.lengthMm, widthMm: v.widthMm, heightMm: v.heightMm };
          if (previous) await tx.update(productVariants).set(fields).where(and(eq(productVariants.id, v.id), eq(productVariants.storeId, storeId), eq(productVariants.productId, command.id)));
          else await tx.insert(productVariants).values({ ...fields, id: v.id, storeId, productId: command.id });
          const price = { amountMinor: BigInt(v.priceMinor), compareAtMinor: v.compareAtMinor === null ? null : BigInt(v.compareAtMinor), ...(v.costMinor !== undefined ? { costMinor: v.costMinor === null ? null : BigInt(v.costMinor) } : {}) };
          await tx.insert(variantPrices).values({ variantId: v.id, storeId, ...price }).onConflictDoUpdate({ target: variantPrices.variantId, set: price });
          if (command.action === "create" && Object.hasOwn(command.initialStock, v.id)) {
            const quantity = command.initialStock[v.id];
            await tx.insert(inventoryBalances).values({ storeId, variantId: v.id, physical: quantity });
            if (quantity > 0) await tx.insert(inventoryMovements).values({ storeId, variantId: v.id, kind: "count", quantity, reason: "İlk ürün stok girişi", actorKind: "staff", actorRef: actor.userId, sourceRef: `initial:${command.id}:${v.id}`, physicalBefore: 0, physicalAfter: quantity, unsellableBefore: 0, unsellableAfter: 0, reservedBefore: 0, reservedAfter: 0 });
          }
        }
      }
      await tx.insert(auditEvents).values({ storeId, actorKind: "staff", actorRef: actor.userId, action: command.action === "create" && command.source ? "catalog.duplicated" : `catalog.${command.action}`, entityKind: "product", entityRef: command.id, correlationId: randomUUID(), summary: { version: String((current?.version ?? 0) + 1), ...(command.action === "status" ? { status: command.status } : { variants: String(command.product.variants.length) }) } });
      return { id: command.id, version: (current?.version ?? 0) + 1 };
    });
  }
  const bulk=createBulkProducts({client,staff,storeId,media});
  async function handle(request: Request) {
    const response = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store", "x-request-id": randomUUID() } });
    try {
      const url = new URL(request.url); const path = url.pathname.replace(/^\/api\/catalog\/?/, "");
      if (request.method === "GET") return response(path ? await detail(request.headers, path) : await list(request.headers, Object.fromEntries(url.searchParams)));
      if (request.method !== "POST" || path) throw new CatalogError("ENDPOINT_NOT_AVAILABLE", 404);
      if (request.headers.get("origin") !== baseURL) throw new CatalogError("ORIGIN_FORBIDDEN", 403);
      const actor = await staff.requireStaff(request.headers, "products.write"); await staff.limitOperation(`catalog:${storeId}:${actor.userId}`, 60);
      if (!request.headers.get("content-type")?.startsWith("application/json")) throw new CatalogError("INVALID_INPUT");
      const reader = request.body?.getReader(); if (!reader) throw new CatalogError("INVALID_INPUT"); const chunks: Uint8Array[] = []; let length = 0;
      for (;;) { const part = await reader.read(); if (part.done) break; length += part.value.length; if (length > 500_000) { await reader.cancel(); throw new CatalogError("REQUEST_TOO_LARGE", 413); } chunks.push(part.value); }
      let body: unknown; try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { throw new CatalogError("INVALID_INPUT"); }
      return response(await (body&&typeof body==="object"&&"action" in body&&String(body.action).startsWith("bulk.")?bulk.run(request.headers,body):mutate(request.headers, body)));
    } catch (error) {
      if (error instanceof CatalogError) return response({ error: error.code, fields: error.fields }, error.status);
      if (error instanceof AccessError) return response({ error: error.code }, error.status);
      if (error instanceof z.ZodError) return response({ error: "INVALID_INPUT", fields: Object.fromEntries(error.issues.map((issue) => [issue.path.join(".").replace(/^product\./, ""), issue.message])) }, 400);
      const pg = error as { code?: string; cause?: { code?: string } }; if ((pg.cause?.code ?? pg.code) === "23505") return response({ error: "RECORD_CONFLICT" }, 409);
      return response({ error: "INTERNAL_ERROR" }, 500);
    }
  }
  return { handle, detail, list };
}
