import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { createDatabaseClient, mediaAssets, mediaDerivatives, stores, productMedia, productVariants, products } from "@cengiz/db";
import { AccessError, createStaffService } from "@cengiz/auth";
import { type FileReference, type FileStorage } from "@cengiz/integrations";

const maxPixels = 40_000_000;
const imageType = z.enum(["image/jpeg", "image/png", "image/webp"]);
const altText = z.string().trim().max(250);
type Client = ReturnType<typeof createDatabaseClient>;
type Tx = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
type Executor = Client["db"] | Tx;
type AssetSource = FileReference;
export type MediaItem = {
  id: string;
  assetId: string;
  status: "processing" | "ready" | "error" | "detached";
  contentType: string;
  bytes: number;
  width: number | null;
  height: number | null;
  role: "cover" | "gallery";
  position: number;
  altText: string;
  variantId: string | null;
  derivatives: Record<string, { reference: FileReference; width: number; height: number }>;
  errorCode: string | null;
};

function publicAsset(row: typeof mediaAssets.$inferSelect, link: typeof productMedia.$inferSelect, derivatives: Array<typeof mediaDerivatives.$inferSelect>): MediaItem {
  return {
    id: link.id,
    assetId: row.id,
    status: row.status as MediaItem["status"],
    contentType: row.contentType,
    bytes: row.bytes,
    width: row.width,
    height: row.height,
    role: link.role as MediaItem["role"],
    position: link.position,
    altText: link.altText,
    variantId: link.variantId,
    derivatives: Object.fromEntries(derivatives.map((item) => [item.kind, { reference: item.reference as AssetSource, width: item.width, height: item.height }])),
    errorCode: row.errorCode,
  };
}

export function createMediaService(options: { client: Client; staff: ReturnType<typeof createStaffService>; storeId: string; storage: FileStorage; baseURL?: string }) {
  const scopedProduct = (productId: string) => and(eq(products.storeId, options.storeId), eq(products.id, productId));

  async function assertProduct(db: Executor, productId: string) {
    const [product] = await db.select({ id: products.id }).from(products).where(scopedProduct(productId));
    if (!product) throw new Error("PRODUCT_NOT_FOUND");
  }

  async function list(headers: Headers, productId: string) {
    await options.staff.requireStaff(headers, "products.read", options.storeId);
    return options.client.db.transaction(async (tx) => {
      await assertProduct(tx, productId);
      const links = await tx.select({ link: productMedia, asset: mediaAssets }).from(productMedia).innerJoin(mediaAssets, and(eq(mediaAssets.id, productMedia.assetId), eq(mediaAssets.storeId, options.storeId))).where(and(eq(productMedia.storeId, options.storeId), eq(productMedia.productId, productId))).orderBy(asc(productMedia.position), asc(productMedia.id));
      const ids = links.map(({ asset }) => asset.id);
      const derivatives = ids.length ? await tx.select().from(mediaDerivatives).where(and(eq(mediaDerivatives.storeId, options.storeId), inArray(mediaDerivatives.assetId, ids))) : [];
      return links.map(({ link, asset }) => publicAsset(asset, link, derivatives.filter((item) => item.assetId === asset.id)));
    }, { isolationLevel: "repeatable read", accessMode: "read only" });
  }

  async function upload(headers: Headers, input: { productId: string; file: Buffer; contentType: string; fileName?:string; altText?: string; variantId?: string | null }) {
    await options.staff.requireStaff(headers, "products.write", options.storeId);
    const type = imageType.parse(input.contentType);
    if (!input.file.length || input.file.length > 10_000_000) throw new Error("FILE_TOO_LARGE");
    const metadata = await sharp(input.file, { limitInputPixels: maxPixels }).metadata();
    if (!metadata.width || !metadata.height || metadata.width > 10000 || metadata.height > 10000 || metadata.width * metadata.height > maxPixels || (metadata.pages ?? 1) > 1) throw new Error("PIXELS_TOO_LARGE");
    if (metadata.format !== type.replace("image/", "")) throw new Error("INVALID_PAYLOAD");
    const parsedAlt = altText.parse(input.altText ?? "");
    z.uuid().parse(input.productId);
    await assertProduct(options.client.db, input.productId);
    if (input.variantId) {
      z.uuid().parse(input.variantId);
      const [variant] = await options.client.db.select({ id: productVariants.id }).from(productVariants).where(and(eq(productVariants.id, input.variantId), eq(productVariants.storeId, options.storeId), eq(productVariants.productId, input.productId), eq(productVariants.retired, false)));
      if (!variant) throw new Error("VARIANT_NOT_FOUND");
    }
    const assetId = randomUUID();
    const source = await options.storage.put({ storeId: options.storeId, objectId: assetId, version: 1, visibility: "public", contentType: type, bytes: input.file });
    const now = new Date();
    await options.client.db.insert(mediaAssets).values({ id: assetId, storeId: options.storeId, source, contentType: type, bytes: input.file.length, width: metadata.autoOrient?.width??metadata.width, height: metadata.autoOrient?.height??metadata.height, fileName:(input.fileName??"").replace(/[\\/\u0000-\u001f]/g,"_").slice(0,250), altText:parsedAlt, status: "processing", createdAt: now, updatedAt: now });
    try {
      const derivatives: Array<typeof mediaDerivatives.$inferInsert> = [];
      for (const [kind, width] of [["small", 320], ["medium", 640], ["large", 1200] as const] as const) {
        const output = await sharp(input.file, { limitInputPixels: maxPixels }).rotate().resize({ width, height: width, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
        const reference = await options.storage.put({ storeId: options.storeId, objectId: assetId, version: kind === "small" ? 2 : kind === "medium" ? 3 : 4, visibility: "public", contentType: "image/webp", bytes: output.data });
        derivatives.push({ storeId: options.storeId, assetId, kind, reference, width: output.info.width, height: output.info.height });
      }
      const link = await options.client.db.transaction(async (tx) => {
        await tx.select({id:stores.id}).from(stores).where(eq(stores.id,options.storeId)).for("update");
        const [imageCount]=await tx.select({n:sql<number>`count(*)::int`}).from(productMedia).where(and(eq(productMedia.storeId,options.storeId),eq(productMedia.productId,input.productId)));if(imageCount.n>=20)throw new Error("IMAGE_LIMIT");
        await assertProduct(tx, input.productId);
        if (input.variantId) {
          const [variant] = await tx.select({ id: productVariants.id }).from(productVariants).where(and(eq(productVariants.id, input.variantId), eq(productVariants.storeId, options.storeId), eq(productVariants.productId, input.productId), eq(productVariants.retired, false)));
          if (!variant) throw new Error("VARIANT_NOT_FOUND");
        }
        const [last] = await tx.select({ position: productMedia.position }).from(productMedia).where(and(eq(productMedia.storeId, options.storeId), eq(productMedia.productId, input.productId))).orderBy(sql`${productMedia.position} DESC`).limit(1);
        await tx.insert(mediaDerivatives).values(derivatives);
        await tx.update(mediaAssets).set({ status: "ready", updatedAt: new Date() }).where(and(eq(mediaAssets.id, assetId), eq(mediaAssets.storeId, options.storeId)));
        const [created] = await tx.insert(productMedia).values({ storeId: options.storeId, productId: input.productId, assetId, variantId: input.variantId ?? null, role: last ? "gallery" : "cover", position: (last?.position ?? -1) + 1, altText: parsedAlt }).returning();
        return created;
      });
      return (await list(headers, input.productId)).find((item) => item.id === link.id)!;
    } catch (error) {
      await options.client.db.update(mediaAssets).set({ status: "error", errorCode: error instanceof Error ? error.message.slice(0, 64) : "PROCESSING_FAILED", updatedAt: new Date() }).where(and(eq(mediaAssets.id, assetId), eq(mediaAssets.storeId, options.storeId)));
      throw error;
    }
  }

  async function updateLink(headers: Headers, input: { productId: string; mediaId: string; role?: "cover" | "gallery"; position?: number; altText?: string; variantId?: string | null }) {
    await options.staff.requireStaff(headers, "products.write", options.storeId);
    if (input.position !== undefined && (!Number.isInteger(input.position) || input.position < 0)) throw new Error("INVALID_POSITION");
    await options.client.db.transaction(async (tx) => {
      const [link] = await tx.select().from(productMedia).where(and(eq(productMedia.id, input.mediaId), eq(productMedia.storeId, options.storeId), eq(productMedia.productId, input.productId))).for("update");
      if (!link) throw new Error("MEDIA_NOT_FOUND");
      if (input.variantId) {
        const [variant] = await tx.select({ id: productVariants.id }).from(productVariants).where(and(eq(productVariants.id, input.variantId), eq(productVariants.storeId, options.storeId), eq(productVariants.productId, input.productId), eq(productVariants.retired, false)));
        if (!variant) throw new Error("VARIANT_NOT_FOUND");
      }
      if (input.role === "cover") await tx.update(productMedia).set({ role: "gallery" }).where(and(eq(productMedia.productId, input.productId), eq(productMedia.storeId, options.storeId), eq(productMedia.role, "cover")));
      if (input.position !== undefined && input.position !== link.position) {
        const [target] = await tx.select({ id: productMedia.id, position: productMedia.position }).from(productMedia).where(and(eq(productMedia.productId, input.productId), eq(productMedia.storeId, options.storeId), eq(productMedia.position, input.position))).limit(1);
        if (target) await tx.update(productMedia).set({ position: link.position }).where(eq(productMedia.id, target.id));
      }
      await tx.update(productMedia).set({ role: input.role ?? link.role, position: input.position ?? link.position, altText: input.altText === undefined ? link.altText : altText.parse(input.altText), variantId: input.variantId === undefined ? link.variantId : input.variantId }).where(eq(productMedia.id, input.mediaId));
    });
    return list(headers, input.productId);
  }

  async function detach(headers: Headers, productId: string, mediaId: string) {
    await options.staff.requireStaff(headers, "products.write", options.storeId);
    await options.client.db.transaction(async (tx) => {
      const [link] = await tx.select().from(productMedia).where(and(eq(productMedia.id, mediaId), eq(productMedia.productId, productId), eq(productMedia.storeId, options.storeId))).for("update");
      if (!link) throw new Error("MEDIA_NOT_FOUND");
      await tx.delete(productMedia).where(eq(productMedia.id, mediaId));
      const [remaining] = await tx.select({ id: productMedia.id }).from(productMedia).where(and(eq(productMedia.productId, productId), eq(productMedia.storeId, options.storeId))).orderBy(asc(productMedia.position)).limit(1);
      if (remaining) await tx.update(productMedia).set({ role: "cover" }).where(eq(productMedia.id, remaining.id));
      // Shared library files remain ready after their product link is removed.

    });
    return list(headers, productId);
  }

  async function hasReadyCover(db: Executor, storeId: string, productId: string) {
    const [cover] = await db.select({ id: mediaAssets.id }).from(productMedia).innerJoin(mediaAssets, and(eq(mediaAssets.id, productMedia.assetId), eq(mediaAssets.storeId, storeId))).where(and(eq(productMedia.storeId, storeId), eq(productMedia.productId, productId), eq(productMedia.role, "cover"), eq(mediaAssets.status, "ready"))).limit(1);
    return Boolean(cover);
  }

  async function thumbnail(headers: Headers, assetId: string) {
    await options.staff.requireStaff(headers, "products.read", options.storeId);
    z.uuid().parse(assetId);
    const [row] = await options.client.db.select({ reference: mediaDerivatives.reference }).from(mediaDerivatives)
      .innerJoin(mediaAssets, and(eq(mediaAssets.id, mediaDerivatives.assetId), eq(mediaAssets.storeId, options.storeId)))
      .innerJoin(productMedia, and(eq(productMedia.assetId, mediaAssets.id), eq(productMedia.storeId, options.storeId)))
      .where(and(eq(mediaDerivatives.storeId, options.storeId), eq(mediaDerivatives.assetId, assetId), eq(mediaDerivatives.kind, "small"), eq(mediaAssets.status, "ready"))).limit(1);
    if (!row) throw new Error("MEDIA_NOT_FOUND");
    const bytes = await options.storage.read(row.reference as FileReference, { storeId: options.storeId, allowPrivate: false });
    return new Response(new Uint8Array(bytes), { headers: { "content-type": "image/webp", "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
  }

  async function handle(request: Request) {
    const url = new URL(request.url);
    let productId = url.searchParams.get("productId") ?? "";
    try {
      const mutating = ["POST", "PATCH", "DELETE"].includes(request.method);
      await options.staff.requireStaff(request.headers, mutating ? "products.write" : "products.read", options.storeId);
      if (mutating) {
        if (request.headers.get("origin") !== new URL(options.baseURL ?? request.url).origin) throw new AccessError("ORIGIN_FORBIDDEN", 403);
        const actor = await options.staff.requireStaff(request.headers, "products.write", options.storeId);
        await options.staff.limitOperation(`media-write:${options.storeId}:${actor.userId}`, 20);
      }
      async function boundedBody(limit: number) {
        const declared = request.headers.get("content-length");
        if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > limit)) throw new AccessError("FILE_TOO_LARGE", 413);
        const reader = request.body?.getReader();
        if (!reader) throw new AccessError("INVALID_INPUT", 400);
        const chunks: Uint8Array[] = []; let size = 0;
        for (;;) { const part = await reader.read(); if (part.done) break; size += part.value.length; if (size > limit) { await reader.cancel(); throw new AccessError("FILE_TOO_LARGE", 413); } chunks.push(part.value); }
        return Buffer.concat(chunks);
      }
      if (request.method === "GET" && url.searchParams.has("assetId")) return await thumbnail(request.headers, url.searchParams.get("assetId") ?? "");
      if (request.method === "POST") {
        const bytes = await boundedBody(10_100_000);
        const form = await new Request(request.url, { method: "POST", headers: request.headers, body: bytes }).formData();
        productId ||= String(form.get("productId") ?? "");
        if (!productId) return Response.json({ error: "PRODUCT_NOT_FOUND" }, { status: 404 });
        const file = form.get("file");
        if (!(file instanceof File)) return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
        const item = await upload(request.headers, { productId, file: Buffer.from(await file.arrayBuffer()), contentType: file.type, fileName:file.name, altText: String(form.get("altText") ?? ""), variantId: form.get("variantId") ? String(form.get("variantId")) : null });
        return Response.json(item, { status: 201 });
      }
      if (!productId) return Response.json({ error: "PRODUCT_NOT_FOUND" }, { status: 404 });
      if (request.method === "GET") return Response.json({ items: await list(request.headers, productId) }, { headers: { "cache-control": "no-store" } });
      if (request.method === "DELETE") {
        const mediaId = url.searchParams.get("mediaId") ?? "";
        return Response.json({ items: await detach(request.headers, productId, mediaId) });
      }
      if (request.method === "PATCH") {
        const body = z.object({ mediaId: z.uuid(), role: z.enum(["cover", "gallery"]).optional(), position: z.number().int().min(0).max(10000).optional(), altText: altText.optional(), variantId: z.uuid().nullable().optional() }).strict().parse(JSON.parse((await boundedBody(8192)).toString("utf8")));
        return Response.json({ items: await updateLink(request.headers, { ...body, productId }) });
      }
      return Response.json({ error: "ENDPOINT_NOT_AVAILABLE" }, { status: 404 });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const allowed = ["PRODUCT_NOT_FOUND", "VARIANT_NOT_FOUND", "MEDIA_NOT_FOUND", "FILE_TOO_LARGE", "PIXELS_TOO_LARGE", "INVALID_PAYLOAD", "INVALID_POSITION", "IMAGE_LIMIT"];
      const code = error instanceof AccessError ? error.code : allowed.includes(message) ? message : "INVALID_IMAGE";
      const status = error instanceof AccessError ? error.status : code.endsWith("NOT_FOUND") ? 404 : code === "FILE_TOO_LARGE" ? 413 : 400;
      return Response.json({ error: code }, { status, headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
    }
  }

  return { list, upload, updateLink, detach, hasReadyCover, thumbnail, handle };
}
