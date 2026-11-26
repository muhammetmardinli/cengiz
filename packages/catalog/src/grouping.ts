import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { AccessError, createStaffService } from "@cengiz/auth";
import { createDatabaseClient, stores, products, categories, categoryPaths, productCategories, collections, collectionPaths, collectionItems, mediaAssets, auditEvents } from "@cengiz/db";
import { assignmentCommandSchema, categoryCommandSchema, collectionCommandSchema, publicQuerySchema, type CategoryCommand, type CollectionCommand } from "./grouping-contracts";
import { queryCatalogue } from "./grouping-query";
type Client = ReturnType<typeof createDatabaseClient>;
type Tx = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
class GroupError extends AccessError { constructor(code: string, status = 400) { super(code, status); } }
export function createGroupingService({ client, staff, storeId, baseURL }: { client: Client; staff: ReturnType<typeof createStaffService>; storeId: string; baseURL: string }) {
  const groupRows = async () => {
    const rows = await client.db.select().from(categories).where(eq(categories.storeId, storeId)).orderBy(asc(categories.position), asc(categories.name), asc(categories.id));
    const [counts, paths] = await Promise.all([
      client.db.select({ categoryId: productCategories.categoryId, count: sql<number>`count(*)::int` }).from(productCategories).where(eq(productCategories.storeId, storeId)).groupBy(productCategories.categoryId),
      client.db.select().from(categoryPaths).where(eq(categoryPaths.storeId, storeId)),
    ]);
    return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(), productCount: counts.find((c) => c.categoryId === row.id)?.count ?? 0, previousSlugs: paths.filter((p) => p.categoryId === row.id && p.slug !== row.slug).map((p) => p.slug) }));
  };
  async function collectionRows() {
    const rows = await client.db.select().from(collections).where(eq(collections.storeId, storeId)).orderBy(asc(collections.position), asc(collections.name), asc(collections.id));
    const items = await client.db.select({ item: collectionItems, title: products.title, status: products.status }).from(collectionItems).innerJoin(products, and(eq(products.id, collectionItems.productId), eq(products.storeId, storeId))).where(eq(collectionItems.storeId, storeId)).orderBy(asc(collectionItems.position));
    const paths = await client.db.select().from(collectionPaths).where(eq(collectionPaths.storeId, storeId));
    return rows.map((row) => ({ ...row, rules: row.rules, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(), evaluatedAt: row.evaluatedAt?.toISOString() ?? null, productIds: items.filter(({ item }) => item.collectionId === row.id).map(({ item }) => item.productId), manualProducts: items.filter(({ item }) => item.collectionId === row.id).map(({ item, title, status }) => ({ id: item.productId, title, status })), previousSlugs: paths.filter((p) => p.collectionId === row.id && p.slug !== row.slug).map((p) => p.slug) }));
  }
  async function imageChoices() {
    const rows = await client.db.select({ id: mediaAssets.id, title: mediaAssets.fileName, status: mediaAssets.status }).from(mediaAssets).where(and(eq(mediaAssets.storeId, storeId), eq(mediaAssets.status, "ready"), sql`${mediaAssets.deletedAt} IS NULL`)).orderBy(asc(mediaAssets.fileName), asc(mediaAssets.id)).limit(500);
    return rows;
  }
  async function assign(tx: Tx, command: z.infer<typeof assignmentCommandSchema>) {
    const [product] = await tx.select({ version: products.version }).from(products).where(and(eq(products.storeId, storeId), eq(products.id, command.productId)));
    if (!product) throw new GroupError("PRODUCT_NOT_FOUND", 404);
    if (product.version !== command.productVersion) throw new GroupError("STALE_COMMAND", 409);
    const rows = command.categoryIds.length ? await tx.select({ id: categories.id }).from(categories).where(and(eq(categories.storeId, storeId), inArray(categories.id, command.categoryIds))) : [];
    if (rows.length !== command.categoryIds.length) throw new GroupError("CATEGORY_NOT_FOUND", 404);
    await tx.delete(productCategories).where(and(eq(productCategories.storeId, storeId), eq(productCategories.productId, command.productId)));
    if (command.categoryIds.length) await tx.insert(productCategories).values(command.categoryIds.map((id) => ({ storeId, productId: command.productId, categoryId: id, primary: id === command.primaryId })));
    await tx.update(products).set({ version: product.version + 1, updatedAt: new Date() }).where(and(eq(products.storeId, storeId), eq(products.id, command.productId)));
    return { version: product.version + 1 };
  }
  async function validateCover(tx:Tx,id:string|null,alt:string,home:boolean,status:string,kind:"category"|"collection") {
    if(home&&status==="published"&&(!id||!alt.trim()))throw new GroupError("HOME_COVER_REQUIRED",409);
    if(!id)return;
    const [asset]=await tx.select().from(mediaAssets).where(and(eq(mediaAssets.storeId,storeId),eq(mediaAssets.id,id),eq(mediaAssets.status,"ready"),sql`${mediaAssets.deletedAt} IS NULL`)).for("update");
    if(!asset)throw new GroupError("MEDIA_NOT_READY",409);
    if(home&&status==="published"&&((asset.width??0)<(kind==="category"?450:800)||(asset.height??0)<(kind==="category"?600:450)))throw new GroupError("HOME_COVER_TOO_SMALL",409);
  }
  async function saveCategory(tx: Tx, command: CategoryCommand) {
    const [current] = await tx.select().from(categories).where(and(eq(categories.storeId, storeId), eq(categories.id, command.id)));
    if ((current?.version ?? 0) !== command.expectedVersion) throw new GroupError("STALE_COMMAND", 409);
    if (command.parentId === command.id) throw new GroupError("CATEGORY_CYCLE", 409);
    if (command.parentId) {
      const [parent] = await tx.select().from(categories).where(and(eq(categories.storeId, storeId), eq(categories.id, command.parentId)));
      if (!parent) throw new GroupError("CATEGORY_NOT_FOUND", 404);
      const descendants = await tx.execute(sql`WITH RECURSIVE children(id) AS (SELECT id FROM categories WHERE store_id = ${storeId} AND parent_id = ${command.id} UNION ALL SELECT c.id FROM categories c JOIN children d ON c.parent_id = d.id WHERE c.store_id = ${storeId}) SELECT id FROM children`);
      if (descendants.rows.some((row) => row.id === command.parentId)) throw new GroupError("CATEGORY_CYCLE", 409);
      const publishedChildren = await tx.execute(sql`WITH RECURSIVE children(id) AS (SELECT id FROM categories WHERE store_id = ${storeId} AND parent_id = ${command.id} UNION ALL SELECT c.id FROM categories c JOIN children d ON c.parent_id = d.id WHERE c.store_id = ${storeId}) SELECT 1 FROM categories c JOIN children d ON c.id = d.id WHERE c.status = 'published' LIMIT 1`);
      if (command.status === "published" || publishedChildren.rows.length) {
        const unpublishedAncestor = await tx.execute(sql`WITH RECURSIVE parents(id, parent_id, status) AS (SELECT id, parent_id, status FROM categories WHERE store_id = ${storeId} AND id = ${command.parentId} UNION ALL SELECT c.id, c.parent_id, c.status FROM categories c JOIN parents p ON c.id = p.parent_id WHERE c.store_id = ${storeId}) SELECT 1 FROM parents WHERE status <> 'published' LIMIT 1`);
        if (unpublishedAncestor.rows.length) throw new GroupError("PARENT_NOT_PUBLISHED", 409);
      }
    }
    if (command.status !== "published" && current?.status === "published") {
      const descendants = await tx.execute(sql`WITH RECURSIVE children(id) AS (SELECT id FROM categories WHERE store_id = ${storeId} AND parent_id = ${command.id} UNION ALL SELECT c.id FROM categories c JOIN children d ON c.parent_id = d.id WHERE c.store_id = ${storeId}) SELECT c.id FROM categories c JOIN children d ON c.id = d.id WHERE c.status = 'published' LIMIT 1`);
      if (descendants.rows.length) throw new GroupError("PUBLISHED_CHILD_EXISTS", 409);
    }
    if (command.imageAssetId) {
      const [asset] = await tx.select({ id: mediaAssets.id }).from(mediaAssets).where(and(eq(mediaAssets.storeId, storeId), eq(mediaAssets.id, command.imageAssetId), eq(mediaAssets.status, "ready")));
      if (!asset) throw new GroupError("MEDIA_NOT_READY", 409);
    }
    const [path] = await tx.select().from(categoryPaths).where(and(eq(categoryPaths.storeId, storeId), eq(categoryPaths.slug, command.slug)));
    if (path && path.categoryId !== command.id) throw new GroupError("SLUG_TAKEN", 409);
    await validateCover(tx, command.imageAssetId, command.imageAlt, command.homeVisible ?? current?.homeVisible ?? false, command.status, "category");
    const values = { homeVisible:command.homeVisible ?? current?.homeVisible ?? false, imageFocalX:command.imageFocalX ?? current?.imageFocalX ?? 50, imageFocalY:command.imageFocalY ?? current?.imageFocalY ?? 50, departments: command.departments ?? current?.departments ?? ["kadin"], pageMode: command.pageMode ?? current?.pageMode ?? "list", menuVisible: command.menuVisible ?? current?.menuVisible ?? false, name: command.name, slug: command.slug, parentId: command.parentId, description: command.description, seoTitle: command.seoTitle, seoDescription: command.seoDescription, imageAssetId: command.imageAssetId, imageAlt: command.imageAlt, status: command.status, position: command.position, updatedAt: new Date() };
    if (current) await tx.update(categories).set({ ...values, version: current.version + 1 }).where(and(eq(categories.storeId, storeId), eq(categories.id, command.id)));
    else await tx.insert(categories).values({ id: command.id, storeId, ...values });
    if (!path) await tx.insert(categoryPaths).values({ storeId, slug: command.slug, categoryId: command.id });
    return { version: (current?.version ?? 0) + 1 };
  }
  async function saveCollection(tx: Tx, command: CollectionCommand) {
    const [current] = await tx.select().from(collections).where(and(eq(collections.storeId, storeId), eq(collections.id, command.id)));
    if ((current?.version ?? 0) !== command.expectedVersion) throw new GroupError("STALE_COMMAND", 409);
    const [path] = await tx.select().from(collectionPaths).where(and(eq(collectionPaths.storeId, storeId), eq(collectionPaths.slug, command.slug)));
    if (path && path.collectionId !== command.id) throw new GroupError("SLUG_TAKEN", 409);
    if (command.kind === "manual" && command.productIds.length) {
      const [result] = await tx.select({ count: sql<number>`count(*)::int` }).from(products).where(and(eq(products.storeId, storeId), inArray(products.id, command.productIds)));
      if (result.count !== command.productIds.length) throw new GroupError("PRODUCT_NOT_FOUND", 404);
    }
    await validateCover(tx, command.imageAssetId===undefined?current?.imageAssetId??null:command.imageAssetId, command.imageAlt ?? current?.imageAlt ?? "", command.homeVisible ?? current?.homeVisible ?? false, command.status, "collection");
    const values = { imageAssetId:command.imageAssetId===undefined?current?.imageAssetId??null:command.imageAssetId, imageAlt:command.imageAlt??current?.imageAlt??"", homeVisible:command.homeVisible??current?.homeVisible??false, menuVisible:command.menuVisible??current?.menuVisible??false, departments:command.departments??current?.departments??["kadin"], position:command.position??current?.position??0, imageFocalX:command.imageFocalX??current?.imageFocalX??50, imageFocalY:command.imageFocalY??current?.imageFocalY??50, name: command.name, slug: command.slug, description: command.description, seoTitle: command.seoTitle, seoDescription: command.seoDescription, type: command.kind, rules: command.rules, status: command.status, evaluatedAt: null, updatedAt: new Date() };
    if (current) await tx.update(collections).set({ ...values, version: current.version + 1 }).where(and(eq(collections.storeId, storeId), eq(collections.id, command.id)));
    else await tx.insert(collections).values({ id: command.id, storeId, ...values });
    if (!path) await tx.insert(collectionPaths).values({ storeId, slug: command.slug, collectionId: command.id });
    await tx.delete(collectionItems).where(and(eq(collectionItems.storeId, storeId), eq(collectionItems.collectionId, command.id)));
    if (command.kind === "manual" && command.productIds.length) await tx.insert(collectionItems).values(command.productIds.map((id, position) => ({ storeId, collectionId: command.id, productId: id, position })));
    return { version: (current?.version ?? 0) + 1 };
  }
  async function preview(headers: Headers, id: string) {
    await staff.requireStaff(headers, "products.read", storeId);
    const [entry] = await client.db.select({ id: collections.id, version: collections.version, type: collections.type }).from(collections).where(and(eq(collections.storeId, storeId), eq(collections.id, id)));
    if (!entry) throw new GroupError("COLLECTION_NOT_FOUND", 404);
    const result = await queryCatalogue(client.db, storeId, { collectionId: id, size: 25, sort: "newest" }, { forceCollection: id });
    await client.db.update(collections).set({ evaluatedAt: new Date(result.evaluatedAt) }).where(and(eq(collections.storeId, storeId), eq(collections.id, id), eq(collections.version, entry.version)));
    return { ...result, statusesShown: true, kind: entry.type };
  }
  async function handle(request: Request) {
    const respond = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
    try {
      const url = new URL(request.url); const path = url.pathname.replace(/^\/api\/grouping\/?/, "");
      if (request.method === "GET") {
        await staff.requireStaff(request.headers, "products.read", storeId);
        if (path === "categories") return respond({ items: await groupRows() });
        if (path === "collections") return respond({ items: await collectionRows() });
        if (path === "media") return respond({ items: await imageChoices() });
        if (path === "product-categories") { const productId = z.uuid().parse(url.searchParams.get("productId")); const rows = await client.db.select({ categoryId: productCategories.categoryId, primary: productCategories.primary }).from(productCategories).where(and(eq(productCategories.storeId, storeId), eq(productCategories.productId, productId))); return respond({ items: rows }); }
        if (path === "preview") return respond(await preview(request.headers, z.uuid().parse(url.searchParams.get("id"))));
        throw new GroupError("ENDPOINT_NOT_AVAILABLE", 404);
      }
      if (request.method !== "POST" || (path && path !== "preview")) throw new GroupError("ENDPOINT_NOT_AVAILABLE", 404);
      if (request.headers.get("origin") !== baseURL) throw new GroupError("ORIGIN_FORBIDDEN", 403);
      const actor = await staff.requireStaff(request.headers, "products.write", storeId);
      await staff.limitOperation(`grouping:${storeId}:${actor.userId}`, 60);
      if (!request.headers.get("content-type")?.startsWith("application/json")) throw new GroupError("INVALID_INPUT");
      const reader = request.body?.getReader(); if (!reader) throw new GroupError("INVALID_INPUT"); const chunks: Uint8Array[] = []; let length = 0;
      for (;;) { const part = await reader.read(); if (part.done) break; length += part.value.length; if (length > 250_000) { await reader.cancel(); throw new GroupError("REQUEST_TOO_LARGE", 413); } chunks.push(part.value); }
      let input: unknown; try { input = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { throw new GroupError("INVALID_INPUT"); }
      const command = z.union([categoryCommandSchema, collectionCommandSchema, assignmentCommandSchema]).parse(input);
      if (path === "preview") {
        if (command.action !== "collection.save") throw new GroupError("INVALID_INPUT");
        return respond({ ...await queryCatalogue(client.db, storeId, { size: 25, sort: "newest" }, { draftCollection: command }), statusesShown: true, kind: command.kind });
      }
      const result = await client.db.transaction(async (tx) => {
        await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update");
        const actor = await staff.requireStaff(request.headers, "products.write", storeId, tx);
        const output = command.action === "category.save" ? await saveCategory(tx, command) : command.action === "collection.save" ? await saveCollection(tx, command) : await assign(tx, command);
        await tx.insert(auditEvents).values({ storeId, actorKind: "staff", actorRef: actor.userId, action: command.action, entityKind: command.action === "category.assign" ? "product" : command.action === "category.save" ? "category" : "collection", entityRef: command.action === "category.assign" ? command.productId : command.id, correlationId: randomUUID(), summary: { version: String(output.version) } });
        return output;
      });
      return respond(result);
    } catch (error) {
      if (error instanceof GroupError || error instanceof AccessError) return respond({ error: error.code }, error.status);
      if (error instanceof z.ZodError) return respond({ error: "INVALID_INPUT", fields: Object.fromEntries(error.issues.map((item) => [item.path.join("."), item.message])) }, 400);
      const pg = error as { code?: string; cause?: { code?: string } }; if ((pg.cause?.code ?? pg.code) === "23505") return respond({ error: "RECORD_CONFLICT" }, 409);
      return respond({ error: "INTERNAL_ERROR" }, 500);
    }
  }
  return { handle, categories: groupRows, collections: collectionRows, preview, publicCatalogue: (input: unknown) => queryCatalogue(client.db, storeId, publicQuerySchema.parse(input), { publicOnly: true }) };
}
