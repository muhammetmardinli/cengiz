import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import sharp from "sharp";
import { createStaffService } from "@cengiz/auth";
import type { FileReference, FileStorage } from "@cengiz/integrations";
import { account, auditEvents, createDatabaseClient, inventoryBalances, inventoryMovements, inventoryReservationItems, inventoryReservations, mediaAssets, mediaDerivatives, productMedia, productVariants, products, session, staffMembers, staffSessionAssurance, stores, taxClasses, user } from "@cengiz/db";
import { createInventoryService, StockError } from "../src/inventory";
import { createMediaService } from "../src/media";
import { createCatalogService } from "../src/service";
const origin = "http://127.0.0.1:3000";
test("IP-12 physical stock, reservations and late settlement on real PostgreSQL", { timeout: 180_000 }, async (t) => {
  const client = createDatabaseClient("test"), cleanup = createDatabaseClient("test", "migration");
  const [store, other] = await client.db.insert(stores).values([{ code: `ip12-${randomUUID()}`, name: "Inventory fixture" }, { code: `ip12-${randomUUID()}`, name: "Other fixture" }]).returning();
  const taxId = randomUUID(); const accountId = randomUUID(); const email = `${accountId}@example.invalid`, password = randomBytes(20).toString("hex");
  const ids = Array.from({ length: 3 }, () => ({ productId: randomUUID(), variantId: randomUUID() }));
  const staff = createStaffService({ client, storeId: store.id, secret: randomBytes(32).toString("hex"), baseURL: origin, sendMail: async () => {} });
  const stock = createInventoryService({ client, staff, storeId: store.id, baseURL: origin });
  try {
    await client.db.insert(taxClasses).values({ id: taxId, storeId: store.id, name: "Fixture tax", basisPoints: 2000 });
    await client.db.insert(products).values(ids.map(({ productId }, i) => ({ id: productId, storeId: store.id, title: `Stock ${i}`, slug: `stock-${i}`, taxClassId: taxId, status: "published" })));
    await client.db.insert(productVariants).values(ids.map(({ productId, variantId }, i) => ({ id: variantId, storeId: store.id, productId, sku: `STOCK-${i}`, values: [], combinationKey: "[]" })));
    await client.db.insert(user).values({ id: accountId, email, name: "Inventory owner", emailVerified: true });
    await client.db.insert(account).values({ id: randomUUID(), userId: accountId, accountId, providerId: "credential", password: await hashPassword(password) });
    await client.db.insert(staffMembers).values({ storeId: store.id, userId: accountId, role: "owner" });
    const signed = await staff.handleAuth(new Request(`${origin}/api/auth/sign-in/email`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ email, password }) })); assert.equal(signed.status, 200);
    const cookie = signed.headers.getSetCookie().map((part) => part.split(";")[0]).join("; ");
    const [active] = await client.db.select({ id: session.id }).from(session).where(eq(session.userId, accountId));
    await client.db.update(user).set({ twoFactorEnabled: true }).where(eq(user.id, accountId)); await client.db.insert(staffSessionAssurance).values({ sessionId: active.id, factor: "totp" });
    const headers = new Headers({ cookie, origin, "content-type": "application/json" });
    async function post(body: object, custom = headers) { const response = await stock.handle(new Request(`${origin}/api/inventory`, { method: "POST", headers: custom, body: JSON.stringify(body) })); return { status: response.status, data: await response.json() as { error?: string; version?: number } }; }
    async function adjust(variantId: string, kind: string, quantity: number, expectedVersion: number) { return post({ action: "stock.adjust", variantId, kind, quantity, expectedVersion, reason: "Fixture stock adjustment" }); }
    const expiry = () => new Date(Date.now() + 35 * 60_000);
    await t.test("admin requires MFA, role and Origin; physical-minus-unsellable-minus-reserved is exact", async () => {
      assert.equal((await stock.handle(new Request(`${origin}/api/inventory`))).status, 401);
      const foreignOrigin = new Headers(headers); foreignOrigin.set("origin", "https://example.invalid");
      assert.equal((await post({ action: "stock.threshold", variantId: ids[0].variantId, expectedVersion: 1, quantity: 3 }, foreignOrigin)).status, 403);
      assert.equal((await adjust(ids[0].variantId, "add", 20, 1)).status, 200);
      assert.equal((await adjust(ids[0].variantId, "quarantine", 2, 2)).status, 200);
      assert.equal((await post({ action: "stock.threshold", variantId: ids[0].variantId, expectedVersion: 3, quantity: 4 })).status, 200);
      const held = { reservationId: randomUUID(), sourceRef: `payment:${randomUUID()}`, expiresAt: expiry(), items: [{ variantId: ids[0].variantId, quantity: 3 }] };
      assert.equal((await stock.reserve(held)).status, "active"); assert.equal((await stock.reserve(held)).status, "active");
      await assert.rejects(() => stock.reserve({ ...held, items: [{ variantId: ids[0].variantId, quantity: 4 }] }), (e) => e instanceof StockError && e.code === "RESERVATION_CONFLICT");
      const row = (await stock.list(headers, { q: "STOCK-0" })).items[0]; assert.deepEqual([row.physical, row.unsellable, row.reserved, row.available, row.lowThreshold], [20, 2, 3, 15, 4]);
      assert.equal((await adjust(ids[0].variantId, "count", 4, row.version)).data.error, "INSUFFICIENT_STOCK");
      assert.equal((await stock.release(held.reservationId)).status, "released"); assert.equal((await stock.release(held.reservationId)).status, "released");
      assert.equal((await stock.list(headers, { q: "STOCK-0" })).items[0].available, 18);
      assert.equal((await adjust(ids[0].variantId, "count", 10, row.version)).data.error, "STALE_COMMAND");
      assert.equal((await adjust(ids[0].variantId, "count", 10, row.version + 1)).status, 200);
      assert.equal((await stock.list(headers, { q: "STOCK-0" })).items[0].available, 8);
      assert.equal((await stock.history(headers, ids[0].variantId)).some((movement) => movement.kind === "reserve"), true);
      await assert.rejects(() => client.db.insert(inventoryBalances).values({ storeId: other.id, variantId: ids[0].variantId }));
    });
    await t.test("stock one allows at most one of twenty concurrent reservations", async () => {
      assert.equal((await adjust(ids[1].variantId, "add", 1, 1)).status, 200);
      const attempts = await Promise.allSettled(Array.from({ length: 20 }, () => stock.reserve({ reservationId: randomUUID(), sourceRef: `payment:${randomUUID()}`, expiresAt: expiry(), items: [{ variantId: ids[1].variantId, quantity: 1 }] })));
      const won = attempts.filter((entry): entry is PromiseFulfilledResult<{ id: string; status: string }> => entry.status === "fulfilled");
      assert.equal(won.length, 1); assert.equal(attempts.length - won.length, 19);
      assert.equal((await stock.list(headers, { q: "STOCK-1" })).items[0].available, 0);
      assert.equal((await stock.release(won[0].value.id)).status, "released");
    });
    await t.test("multi-variant order is stable, expiry is idempotent and late payment enters review", async () => {
      assert.equal((await adjust(ids[2].variantId, "add", 1, 1)).status, 200);
      const a = { reservationId: randomUUID(), sourceRef: `payment:${randomUUID()}`, expiresAt: expiry(), items: [{ variantId: ids[1].variantId, quantity: 1 }, { variantId: ids[2].variantId, quantity: 1 }] };
      const b = { reservationId: randomUUID(), sourceRef: `payment:${randomUUID()}`, expiresAt: expiry(), items: [...a.items].reverse() };
      const outcomes = await Promise.allSettled([stock.reserve(a), stock.reserve(b)]);
      const winner = outcomes.find((entry): entry is PromiseFulfilledResult<{ id: string; status: string }> => entry.status === "fulfilled"); assert.ok(winner);
      assert.equal(outcomes.filter((entry) => entry.status === "fulfilled").length, 1);
      assert.equal((await stock.release(winner.value.id)).status, "released");
      const timed = { reservationId: randomUUID(), sourceRef: `payment:${randomUUID()}`, expiresAt: expiry(), items: [{ variantId: ids[1].variantId, quantity: 1 }] };
      await stock.reserve(timed); await stock.expireDue(new Date(Date.now() + 36 * 60_000));
      assert.equal((await stock.release(timed.reservationId)).status, "expired");
      const lateAvailable = { reservationId: randomUUID(), sourceRef: `payment:${randomUUID()}`, expiresAt: expiry(), items: [{ variantId: ids[2].variantId, quantity: 1 }] };
      await stock.reserve(lateAvailable); await stock.expireDue(new Date(Date.now() + 36 * 60_000));
      assert.equal((await stock.settle(lateAvailable.reservationId)).status, "committed");
      assert.equal((await stock.list(headers, { q: "STOCK-2" })).items[0].physical, 0);
      const second = { reservationId: randomUUID(), sourceRef: `payment:${randomUUID()}`, expiresAt: expiry(), items: [{ variantId: ids[1].variantId, quantity: 1 }] };
      await stock.reserve(second); assert.equal((await stock.settle(second.reservationId)).status, "committed"); assert.equal((await stock.settle(second.reservationId)).status, "committed");
      const late = await stock.settle(timed.reservationId); assert.deepEqual([late.status, late.needsRefundReview], ["review", true]);
      assert.equal((await stock.list(headers, { q: "STOCK-1" })).items[0].physical, 0);
      assert.equal((await stock.history(headers, ids[1].variantId)).some((movement) => movement.kind === "review"), true);
      const accepted = { variantId: ids[1].variantId, quantity: 1, sourceRef: `return:${randomUUID()}`, sellable: false, reason: "Physical return inspected" };
      assert.deepEqual(await stock.acceptReturn(accepted), { applied: true }); assert.deepEqual(await stock.acceptReturn(accepted), { applied: false });
      await assert.rejects(() => stock.acceptReturn({ ...accepted, quantity: 2 }), (e) => e instanceof StockError && e.code === "RETURN_CONFLICT");
      const returned = (await stock.list(headers, { q: "STOCK-1" })).items[0]; assert.deepEqual([returned.physical, returned.unsellable, returned.available], [1, 1, 0]);
    });
    await t.test("movement ledger is append-only for the application role", async () => {
      const [movement] = await client.db.select({ id: inventoryMovements.id }).from(inventoryMovements).where(eq(inventoryMovements.storeId, store.id)).limit(1); assert.ok(movement);
      await assert.rejects(() => client.db.update(inventoryMovements).set({ reason: "tampered" }).where(eq(inventoryMovements.id, movement.id)));
      await assert.rejects(() => client.db.delete(inventoryMovements).where(eq(inventoryMovements.id, movement.id)));
    });
    await t.test("ready cover appears in product list and thumbnail bytes require a staff session", async () => {
      const blobs = new Map<string, Buffer>();
      const storage: FileStorage = { id: "fixture-memory", async put(input) { const objectId = input.objectId ?? randomUUID(); const reference: FileReference = { storeId: input.storeId, objectId, version: input.version, visibility: input.visibility, contentType: input.contentType, bytes: input.bytes.length, checksum: createHash("sha256").update(input.bytes).digest("hex") }; blobs.set(`${objectId}:${input.version}`, input.bytes); return reference; }, async read(reference, access) { assert.equal(reference.storeId, access.storeId); const bytes = blobs.get(`${reference.objectId}:${reference.version}`); assert.ok(bytes); return bytes; } };
      const media = createMediaService({ client, staff, storeId: store.id, storage }); const catalog = createCatalogService({ client, staff, storeId: store.id, baseURL: origin, media });
      const png = await sharp({ create: { width: 16, height: 16, channels: 3, background: "#335577" } }).png().toBuffer();
      const item = await media.upload(headers, { productId: ids[0].productId, file: png, contentType: "image/png", altText: "Fixture image" });
      const updated = await media.updateLink(headers, { productId: ids[0].productId, mediaId: item.id, altText: "Updated fixture image" }); assert.equal(updated[0].assetId, item.assetId); assert.equal(updated[0].altText, "Updated fixture image");
      const product = (await catalog.list(headers, { q: "STOCK-0" })).items[0]; assert.equal(product.coverAssetId, item.assetId); assert.equal(product.availableTotal, "8");
      const thumb = await media.handle(new Request(`${origin}/api/media?assetId=${item.assetId}`, { headers })); assert.equal(thumb.status, 200); assert.equal(thumb.headers.get("content-type"), "image/webp"); assert.equal(Buffer.from(await thumb.arrayBuffer()).subarray(0, 4).toString(), "RIFF");
      assert.equal((await media.handle(new Request(`${origin}/api/media?assetId=${item.assetId}`))).status, 401);
      await media.detach(headers, ids[0].productId, item.id);
      assert.equal((await catalog.list(headers, { q: "STOCK-0" })).items[0].coverAssetId, null);
      assert.equal((await media.handle(new Request(`${origin}/api/media?assetId=${item.assetId}`, { headers }))).status, 404);
    });
  } finally {
    for (const table of [inventoryMovements, inventoryReservationItems, inventoryReservations, inventoryBalances, productMedia, mediaDerivatives, mediaAssets, productVariants, products, taxClasses, auditEvents, staffMembers]) await cleanup.db.delete(table).where(inArray(table.storeId, [store.id, other.id]));
    await cleanup.db.delete(session).where(eq(session.userId, accountId)); await cleanup.db.delete(account).where(eq(account.userId, accountId)); await cleanup.db.delete(user).where(eq(user.id, accountId)); await cleanup.db.delete(stores).where(inArray(stores.id, [store.id, other.id])); await client.close(); await cleanup.close();
  }
});
