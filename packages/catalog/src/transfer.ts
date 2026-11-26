import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, asc, eq, sql } from "drizzle-orm";
import { AccessError, createStaffService } from "@cengiz/auth";
import { auditEvents, catalogTransferItems, catalogTransferJobs, categories, createDatabaseClient, inventoryBalances, inventoryMovements, mediaAssets, productCategories, productMedia, productPaths, products, productVariants, stores, taxClasses, variantPrices } from "@cengiz/db";
import { fileReferenceSchema, type FileStorage } from "@cengiz/integrations";
import { combinations, parseMoney, productInputSchema } from "./contracts";
import { csvFormulaSafe, csvHeader, csvLine, csvTemplate, parseTransferCsv, type CsvGroup } from "./transfer-csv";

type Client = ReturnType<typeof createDatabaseClient>;
type Tx = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
class TransferError extends AccessError { constructor(code: string, status = 400) { super(code, status); } }
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const variantId = (productId: string, sku: string) => { const value = hash(`${productId}:${sku}`); return `${value.slice(0, 8)}-${value.slice(8, 12)}-4${value.slice(13, 16)}-8${value.slice(17, 20)}-${value.slice(20, 32)}`; };
const result = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });

export function createTransferService({ client, staff, storeId, baseURL, storage }: { client: Client; staff: ReturnType<typeof createStaffService>; storeId: string; baseURL: string; storage: FileStorage }) {
  async function list(headers: Headers) {
    await staff.requireStaff(headers, "products.read", storeId);
    const jobs = await client.db.select({ id: catalogTransferJobs.id, kind: catalogTransferJobs.kind, state: catalogTransferJobs.state, result: catalogTransferJobs.result, createdAt: catalogTransferJobs.createdAt }).from(catalogTransferJobs).where(eq(catalogTransferJobs.storeId, storeId)).orderBy(sql`${catalogTransferJobs.createdAt} DESC`).limit(20);
    return { items: jobs.map((job) => ({ ...job, createdAt: job.createdAt.toISOString() })) };
  }
  async function preview(headers: Headers, bytes: Uint8Array) {
    await staff.requireStaff(headers, "products.write", storeId);
    const parsed = parseTransferCsv(bytes);
    if (parsed.problems.length) return { fingerprint: parsed.fingerprint, rowCount: parsed.rowCount, groupCount: parsed.groups.length, problems: parsed.problems.slice(0, 100), sample: parsed.groups.slice(0, 10).map((group) => ({ key: group.key, title: group.title, variants: group.rows.length, action: group.productId ? "update" : "create" })) };
    for (const group of parsed.groups) {
      if (group.rows.length > 100) parsed.problems.push({ line: group.rows[0].line, field: "product_key", message: "Bir üründe en fazla 100 varyant olabilir." });
      const input = productInputSchema.safeParse({ title: group.title, slug: group.slug, description: group.description, brand: group.brand, tags: [], seoTitle: "", seoDescription: "", taxBasisPoints: group.vatBasisPoints, options: group.options, variants: group.rows.map((row) => ({ id: variantId(group.productId ?? "00000000-0000-4000-8000-000000000000", row.sku), sku: row.sku.toUpperCase(), barcode: row.barcode, values: JSON.parse(row.values_json || "[]"), active: true, priceMinor: parseMoney(row.price_try), compareAtMinor: null, weightGrams: null, lengthMm: null, widthMm: null, heightMm: null })) });
      if (!input.success) for (const issue of input.error.issues) parsed.problems.push({ line: group.rows[0].line, field: issue.path.join("."), message: issue.message });
      if (group.options.length && input.success && new Set(combinations(group.options).map((values) => JSON.stringify(values))).size !== group.rows.length) parsed.problems.push({ line: group.rows[0].line, field: "values_json", message: "Tüm seçenek birleşimleri bulunmalı." });
    }
    return { fingerprint: parsed.fingerprint, rowCount: parsed.rowCount, groupCount: parsed.groups.length, problems: parsed.problems.slice(0, 100), sample: parsed.groups.slice(0, 10).map((group) => ({ key: group.key, title: group.title, variants: group.rows.length, action: group.productId ? "update" : "create" })) };
  }

  async function applyGroup(tx: Tx, jobId: string, group: CsvGroup, actorId: string) {
    const [item] = await tx.select().from(catalogTransferItems).where(and(eq(catalogTransferItems.storeId, storeId), eq(catalogTransferItems.jobId, jobId), eq(catalogTransferItems.groupKey, group.key))).for("update");
    if (!item) throw new TransferError("JOB_ITEM_MISSING", 500);
    if (item.state === "complete") return "skipped";
    const productId = item.productId;
    const [current] = await tx.select().from(products).where(and(eq(products.storeId, storeId), eq(products.id, productId))).for("update");
    if (group.productId && !current) throw new TransferError("PRODUCT_NOT_FOUND", 404);
    if (!group.productId && current) throw new TransferError("PRODUCT_CONFLICT", 409);
    if (current?.status === "published") {
      const [cover] = group.mediaAssetId ? [{ id: group.mediaAssetId }] : await tx.select({ id: productMedia.id }).from(productMedia).innerJoin(mediaAssets, and(eq(mediaAssets.id, productMedia.assetId), eq(mediaAssets.storeId, storeId), eq(mediaAssets.status, "ready"))).where(and(eq(productMedia.storeId, storeId), eq(productMedia.productId, productId), eq(productMedia.role, "cover"))).limit(1);
      if (!group.description.trim() || !cover || group.rows.some((row) => BigInt(parseMoney(row.price_try)) === 0n)) throw new TransferError("PUBLICATION_BLOCKED", 409);
    }
    const [path] = await tx.select().from(productPaths).where(and(eq(productPaths.storeId, storeId), eq(productPaths.slug, group.slug)));
    if (path && path.productId !== productId) throw new TransferError("SLUG_TAKEN", 409);
    await tx.insert(taxClasses).values({ storeId, name: `KDV ${group.vatBasisPoints / 100}%`, basisPoints: group.vatBasisPoints }).onConflictDoNothing();
    const [tax] = await tx.select().from(taxClasses).where(and(eq(taxClasses.storeId, storeId), eq(taxClasses.basisPoints, group.vatBasisPoints)));
    const fields = { title: group.title, slug: group.slug, description: group.description, brand: group.brand, options: group.options, taxClassId: tax.id, updatedAt: new Date() };
    if (current) await tx.update(products).set({ ...fields, version: current.version + 1 }).where(and(eq(products.storeId, storeId), eq(products.id, productId)));
    else await tx.insert(products).values({ ...fields, id: productId, storeId });
    if (!path) await tx.insert(productPaths).values({ storeId, slug: group.slug, productId });
    const oldVariants = await tx.select().from(productVariants).where(and(eq(productVariants.storeId, storeId), eq(productVariants.productId, productId)));
    const incoming = new Set(group.rows.map((row) => row.sku.toUpperCase()));
    for (const old of oldVariants) if (!incoming.has(old.sku)) await tx.update(productVariants).set({ retired: true, active: false }).where(eq(productVariants.id, old.id));
    for (const row of group.rows) {
      const sku = row.sku.toUpperCase();
      const [owner] = await tx.select({ id: productVariants.id, productId: productVariants.productId }).from(productVariants).where(and(eq(productVariants.storeId, storeId), eq(productVariants.sku, sku)));
      if (owner && owner.productId !== productId) throw new TransferError("SKU_TAKEN", 409);
      const id = owner?.id ?? variantId(productId, sku);
      const values = JSON.parse(row.values_json || "[]") as string[];
      const unit = { sku, barcode: row.barcode, values, combinationKey: JSON.stringify(values), active: true, retired: false };
      if (owner) await tx.update(productVariants).set(unit).where(eq(productVariants.id, id));
      else await tx.insert(productVariants).values({ ...unit, id, productId, storeId });
      const amountMinor = BigInt(parseMoney(row.price_try));
      await tx.insert(variantPrices).values({ variantId: id, storeId, amountMinor }).onConflictDoUpdate({ target: variantPrices.variantId, set: { amountMinor, compareAtMinor: null } });
      const physical = Number(row.stock);
      await tx.insert(inventoryBalances).values({ storeId, variantId: id }).onConflictDoNothing();
      const [balance] = await tx.select().from(inventoryBalances).where(and(eq(inventoryBalances.storeId, storeId), eq(inventoryBalances.variantId, id))).for("update");
      if (physical < balance.reserved + balance.unsellable) throw new TransferError("INSUFFICIENT_STOCK", 409);
      if (physical !== balance.physical) {
        await tx.update(inventoryBalances).set({ physical, version: balance.version + 1, updatedAt: new Date() }).where(and(eq(inventoryBalances.storeId, storeId), eq(inventoryBalances.variantId, id)));
        await tx.insert(inventoryMovements).values({ storeId, variantId: id, kind: "count", quantity: physical, reason: `CSV aktarımı ${jobId}`, actorKind: "staff", actorRef: actorId, sourceRef: jobId, physicalBefore: balance.physical, physicalAfter: physical, unsellableBefore: balance.unsellable, unsellableAfter: balance.unsellable, reservedBefore: balance.reserved, reservedAfter: balance.reserved });
      }
    }
    if (group.categoryId) {
      const [category] = await tx.select({ id: categories.id }).from(categories).where(and(eq(categories.storeId, storeId), eq(categories.id, group.categoryId)));
      if (!category) throw new TransferError("CATEGORY_NOT_FOUND", 404);
      await tx.delete(productCategories).where(and(eq(productCategories.storeId, storeId), eq(productCategories.productId, productId)));
      await tx.insert(productCategories).values({ storeId, productId, categoryId: group.categoryId, primary: true });
    }
    if (group.mediaAssetId) {
      const [asset] = await tx.select({ id: mediaAssets.id }).from(mediaAssets).where(and(eq(mediaAssets.storeId, storeId), eq(mediaAssets.id, group.mediaAssetId), eq(mediaAssets.status, "ready")));
      if (!asset) throw new TransferError("MEDIA_NOT_READY", 404);
      await tx.update(productMedia).set({ role: "gallery" }).where(and(eq(productMedia.storeId, storeId), eq(productMedia.productId, productId), eq(productMedia.role, "cover")));
      await tx.insert(productMedia).values({ storeId, productId, assetId: asset.id, role: "cover", position: 0, altText: group.title }).onConflictDoUpdate({ target: [productMedia.productId, productMedia.assetId], set: { role: "cover", position: 0 } });
    }
    await tx.insert(auditEvents).values({ storeId, actorKind: "staff", actorRef: actorId, action: "catalog.csv_import", entityKind: "product", entityRef: productId, correlationId: jobId, summary: { rows: String(group.rows.length), key: group.key } });
    await tx.update(catalogTransferItems).set({ state: "complete", errorCode: null, updatedAt: new Date() }).where(and(eq(catalogTransferItems.storeId, storeId), eq(catalogTransferItems.jobId, jobId), eq(catalogTransferItems.groupKey, group.key)));
    return current ? "updated" : "created";
  }

  async function apply(headers: Headers, bytes: Uint8Array, fingerprint: string) {
    const actor = await staff.requireStaff(headers, "products.write", storeId);
    await staff.requireStaff(headers, "stock.adjust", storeId);
    await staff.limitOperation(`csv-import:${storeId}:${actor.userId}`, 120);
    const checked = await preview(headers, bytes);
    if (checked.fingerprint !== fingerprint) throw new TransferError("CSV_CHANGED");
    if (checked.problems.length) return { ...checked, applied: false };
    const parsed = parseTransferCsv(bytes);
    const [job] = await client.db.insert(catalogTransferJobs).values({ storeId, kind: "import", fingerprint }).onConflictDoNothing().returning();
    const existingJob = job ?? (await client.db.select().from(catalogTransferJobs).where(and(eq(catalogTransferJobs.storeId, storeId), eq(catalogTransferJobs.kind, "import"), eq(catalogTransferJobs.fingerprint, fingerprint))))[0];
    for (const group of parsed.groups) await client.db.insert(catalogTransferItems).values({ storeId, jobId: existingJob.id, groupKey: group.key, productId: group.productId ?? randomUUID(), firstLine: group.rows[0].line }).onConflictDoNothing();
    const pending = await client.db.select({ groupKey: catalogTransferItems.groupKey }).from(catalogTransferItems).where(and(eq(catalogTransferItems.storeId, storeId), eq(catalogTransferItems.jobId, existingJob.id), sql`${catalogTransferItems.state} <> 'complete'`)).orderBy(asc(catalogTransferItems.firstLine)).limit(25);
    const errors: { line: number; key: string; code: string }[] = [];
    for (const item of pending) {
      const group = parsed.groups.find((entry) => entry.key === item.groupKey)!;
      try { await client.db.transaction(async (tx) => { await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update"); await staff.requireStaff(headers, "products.write", storeId, tx); await staff.requireStaff(headers, "stock.adjust", storeId, tx); await applyGroup(tx, existingJob.id, group, actor.userId); }); }
      catch (error) { const code = error instanceof AccessError ? error.code : (error as { code?: string; cause?: { code?: string } }).cause?.code ?? "IMPORT_FAILED"; errors.push({ line: group.rows[0].line, key: group.key, code }); await client.db.update(catalogTransferItems).set({ state: "failed", errorCode: code, updatedAt: new Date() }).where(and(eq(catalogTransferItems.storeId, storeId), eq(catalogTransferItems.jobId, existingJob.id), eq(catalogTransferItems.groupKey, group.key))); }
    }
    const items = await client.db.select({ state: catalogTransferItems.state, errorCode: catalogTransferItems.errorCode, groupKey: catalogTransferItems.groupKey, firstLine: catalogTransferItems.firstLine }).from(catalogTransferItems).where(and(eq(catalogTransferItems.storeId, storeId), eq(catalogTransferItems.jobId, existingJob.id)));
    const complete = items.filter((item) => item.state === "complete").length; const failed = items.filter((item) => item.state === "failed").length;
    await client.db.update(catalogTransferJobs).set({ state: complete === items.length ? "complete" : failed ? "failed" : "running", result: { complete, failed, total: items.length }, updatedAt: new Date() }).where(eq(catalogTransferJobs.id, existingJob.id));
    return { applied: true, jobId: existingJob.id, total: items.length, complete, failed, pending: items.length - complete - failed, errors: [...errors, ...items.filter((item) => item.state === "failed" && !errors.some((error) => error.key === item.groupKey)).map((item) => ({ line: item.firstLine, key: item.groupKey, code: item.errorCode ?? "IMPORT_FAILED" }))] };
  }

  async function createExport(headers: Headers, status: "all" | "draft" | "published" | "archived" = "all") {
    const actor = await staff.requireStaff(headers, "products.export", storeId);
    await staff.limitOperation(`csv-export:${storeId}:${actor.userId}`, 10);
    const { rows, categoryRows, mediaRows } = await client.db.transaction(async (tx) => {
      const rows = await tx.select({ product: products, variant: productVariants, price: variantPrices.amountMinor, tax: taxClasses.basisPoints, stock: inventoryBalances.physical }).from(products).innerJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.storeId, storeId), eq(productVariants.retired, false))).innerJoin(variantPrices, and(eq(variantPrices.variantId, productVariants.id), eq(variantPrices.storeId, storeId))).innerJoin(taxClasses, and(eq(taxClasses.id, products.taxClassId), eq(taxClasses.storeId, storeId))).leftJoin(inventoryBalances, and(eq(inventoryBalances.variantId, productVariants.id), eq(inventoryBalances.storeId, storeId))).where(and(eq(products.storeId, storeId), status === "all" ? sql`true` : eq(products.status, status))).orderBy(asc(products.id), asc(productVariants.sku)).limit(10_001);
      if (rows.length > 10_000) throw new TransferError("EXPORT_TOO_LARGE", 413);
      const categoryRows = await tx.select({ productId: productCategories.productId, id: productCategories.categoryId }).from(productCategories).where(and(eq(productCategories.storeId, storeId), eq(productCategories.primary, true)));
      const mediaRows = await tx.select({ productId: productMedia.productId, id: productMedia.assetId }).from(productMedia).where(and(eq(productMedia.storeId, storeId), eq(productMedia.role, "cover")));
      return { rows, categoryRows, mediaRows };
    }, { isolationLevel: "repeatable read", accessMode: "read only" });
    const categoryByProduct = new Map(categoryRows.map((row) => [row.productId, row.id])); const mediaByProduct = new Map(mediaRows.map((row) => [row.productId, row.id]));
    const text = `\uFEFF${csvHeader}\r\n${rows.map(({ product, variant, price, tax, stock }) => csvLine(["1", product.id, product.id, csvFormulaSafe(variant.sku), csvFormulaSafe(product.title), csvFormulaSafe(product.slug), csvFormulaSafe(product.description), csvFormulaSafe(product.brand), `${price / 100n},${(price % 100n).toString().padStart(2, "0")}`, `${Math.floor(tax / 100)},${String(tax % 100).padStart(2, "0")}`, String(stock ?? 0), csvFormulaSafe(variant.barcode), csvFormulaSafe(JSON.stringify(product.options)), csvFormulaSafe(JSON.stringify(variant.values)), categoryByProduct.get(product.id) ?? "", mediaByProduct.get(product.id) ?? ""])).join("\r\n")}\r\n`;
    const bytes = Buffer.from(text, "utf8"); if (bytes.length > 10_000_000) throw new TransferError("EXPORT_TOO_LARGE", 413);
    const reference = await storage.put({ storeId, version: 1, visibility: "private", contentType: "text/csv", bytes });
    const token = randomBytes(24).toString("hex"); const expiresAt = new Date(Date.now() + 10 * 60_000);
    const [job] = await client.db.insert(catalogTransferJobs).values({ storeId, kind: "export", fingerprint: hash(randomUUID()), state: "complete", result: { rows: rows.length, status }, fileReference: reference, tokenHash: hash(token), expiresAt }).returning();
    await client.db.insert(auditEvents).values({ storeId, actorKind: "staff", actorRef: actor.userId, action: "catalog.csv_export", entityKind: "transfer", entityRef: job.id, correlationId: job.id, summary: { rows: String(rows.length) } });
    return { jobId: job.id, downloadUrl: `/api/catalog/transfers?download=${job.id}&token=${token}`, expiresAt: expiresAt.toISOString(), rows: rows.length };
  }

  async function download(headers: Headers, jobId: string, token: string) {
    await staff.requireStaff(headers, "products.export", storeId);
    const [job] = await client.db.select().from(catalogTransferJobs).where(and(eq(catalogTransferJobs.storeId, storeId), eq(catalogTransferJobs.id, jobId), eq(catalogTransferJobs.kind, "export")));
    if (!job || !job.tokenHash || hash(token) !== job.tokenHash || !job.expiresAt || job.expiresAt <= new Date() || !job.fileReference) throw new TransferError("DOWNLOAD_EXPIRED", 404);
    const bytes = await storage.read(fileReferenceSchema.parse(job.fileReference), { storeId, allowPrivate: true });
    return new Response(new Uint8Array(bytes), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="urunler-${job.id}.csv"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
  }

  async function handle(request: Request) {
    try {
      const url = new URL(request.url);
      if (request.method === "GET" && url.searchParams.has("download")) return await download(request.headers, url.searchParams.get("download") ?? "", url.searchParams.get("token") ?? "");
      if (request.method === "GET" && url.searchParams.get("template") === "1") { await staff.requireStaff(request.headers, "products.write", storeId); return new Response(csvTemplate, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=urun-sablonu-v1.csv", "cache-control": "no-store" } }); }
      if (request.method === "GET") return result(await list(request.headers));
      if (request.method !== "POST" || request.headers.get("origin") !== baseURL) throw new TransferError("ORIGIN_FORBIDDEN", 403);
      const contentType = request.headers.get("content-type") ?? "";
      if (contentType.startsWith("application/json")) { const body = await request.text(); if (body.length > 1000) throw new TransferError("INVALID_INPUT"); const command = JSON.parse(body) as { action?: string; status?: string }; if (command.action !== "export" || !["all", "draft", "published", "archived"].includes(command.status ?? "all")) throw new TransferError("INVALID_INPUT"); return result(await createExport(request.headers, (command.status ?? "all") as "all" | "draft" | "published" | "archived")); }
      if (!contentType.startsWith("multipart/form-data")) throw new TransferError("INVALID_INPUT");
      await staff.requireStaff(request.headers, "products.write", storeId);
      const reader = request.body?.getReader(); if (!reader) throw new TransferError("INVALID_INPUT");
      const chunks: Uint8Array[] = []; let length = 0;
      for (;;) { const part = await reader.read(); if (part.done) break; length += part.value.length; if (length > 5_100_000) { await reader.cancel(); throw new TransferError("CSV_SIZE", 413); } chunks.push(part.value); }
      const bounded = new Request(request.url, { method: "POST", headers: request.headers, body: Buffer.concat(chunks) });
      const form = await bounded.formData(); const file = form.get("file"); if (!(file instanceof File) || file.size > 5_000_000) throw new TransferError("CSV_SIZE", 413);
      const bytes = new Uint8Array(await file.arrayBuffer()); const action = String(form.get("action") ?? "");
      if (action === "preview") return result(await preview(request.headers, bytes));
      if (action === "apply") return result(await apply(request.headers, bytes, String(form.get("fingerprint") ?? "")));
      throw new TransferError("INVALID_INPUT");
    } catch (error) {
      if (error instanceof AccessError) return result({ error: error.code }, error.status);
      if (error instanceof Error && ["CSV_SIZE", "CSV_HEADER", "CSV_ROWS"].includes(error.message)) return result({ error: error.message }, 400);
      return result({ error: "INVALID_CSV" }, 400);
    }
  }
  return { handle, preview, apply, createExport, download, list };
}
