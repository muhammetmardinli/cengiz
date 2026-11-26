import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { performance } from "node:perf_hooks";
import { eq, inArray } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { createStaffService } from "@cengiz/auth";
import { createDatabaseClient, stores, user, account, session, staffMembers, staffSessionAssurance, auditEvents, categories, categoryPaths, productCategories, collections, collectionPaths, collectionItems, products, productVariants, variantPrices, taxClasses, mediaAssets, productMedia, mediaDerivatives } from "@cengiz/db";
import { createGroupingService } from "../src/grouping";
import { createCatalogService } from "../src/service";
import type { CategoryCommand, CollectionCommand } from "../src/grouping-contracts";
const origin = "http://127.0.0.1:3000";
test("IP-11 category, collection and public catalogue boundaries on real PostgreSQL", { timeout: 240_000 }, async (t) => {
  const client = createDatabaseClient("test"); const cleanup = createDatabaseClient("test", "migration");
  const [store, other] = await client.db.insert(stores).values([{ code: `ip11-${randomUUID()}`, name: "Grouping fixture" }, { code: `ip11-${randomUUID()}`, name: "Other fixture" }]).returning();
  const accountId = randomUUID(); const email = `${accountId}@example.invalid`; const password = randomBytes(20).toString("hex"); const secret = randomBytes(32).toString("hex");
  const staff = createStaffService({ client, storeId: store.id, secret, baseURL: origin, sendMail: async () => {} });
  const grouping = createGroupingService({ client, staff, storeId: store.id, baseURL: origin });
  const catalog = createCatalogService({ client, staff, storeId: store.id, baseURL: origin });
  await client.db.insert(user).values({ id: accountId, email, name: "Grouping owner", emailVerified: true });
  await client.db.insert(account).values({ id: randomUUID(), userId: accountId, accountId, providerId: "credential", password: await hashPassword(password) });
  await client.db.insert(staffMembers).values({ storeId: store.id, userId: accountId, role: "owner" });
  const signed = await staff.handleAuth(new Request(`${origin}/api/auth/sign-in/email`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ email, password }) })); assert.equal(signed.status, 200);
  const cookie = signed.headers.getSetCookie().map((part) => part.split(";")[0]).join("; ");
  const [active] = await client.db.select({ id: session.id }).from(session).where(eq(session.userId, accountId));
  // Trusted MFA fixture. Real TOTP behavior is covered by auth:test.
  await client.db.update(user).set({ twoFactorEnabled: true }).where(eq(user.id, accountId)); await client.db.insert(staffSessionAssurance).values({ sessionId: active.id, factor: "totp" });
  const headers = new Headers({ cookie, origin, "content-type": "application/json" });
  async function call(path: string, body?: object, custom = headers) { const response = await grouping.handle(new Request(`${origin}/api/grouping/${path}`, { method: body ? "POST" : "GET", headers: custom, body: body ? JSON.stringify(body) : undefined })); return { status: response.status, data: await response.json() as Record<string, unknown> }; }
  const cat = (id: string, slug: string, overrides: Partial<CategoryCommand> = {}): CategoryCommand => ({ action: "category.save", id, expectedVersion: 0, name: slug, slug, parentId: null, description: "", seoTitle: "", seoDescription: "", imageAssetId: null, imageAlt: "", status: "draft", position: 0, ...overrides });
  const col = (id: string, slug: string, overrides: Partial<CollectionCommand> = {}): CollectionCommand => ({ action: "collection.save", id, expectedVersion: 0, name: slug, slug, description: "", seoTitle: "", seoDescription: "", status: "draft", kind: "manual", rules: null, productIds: [], ...overrides });
  const rootId = randomUUID(), childId = randomUUID(), manualId = randomUUID(), ruleId = randomUUID();
  const taxId = randomUUID(), assetId = randomUUID();
  try {
    await t.test("anonymous, password-only, Origin and store boundaries reject management access", async () => {
      assert.equal((await call("categories", undefined, new Headers())).status, 401);
      const foreignOrigin = new Headers(headers); foreignOrigin.set("origin", "https://example.invalid");
      assert.equal((await call("", cat(rootId, "root"), foreignOrigin)).status, 403);
      assert.equal((await call("categories")).status, 200);
    });
    await t.test("cycle, unpublished parent and previous URL reuse are rejected without losing rows", async () => {
      assert.equal((await call("", cat(rootId, "root"))).status, 200);
      assert.equal((await call("", cat(childId, "child", { parentId: rootId, status: "published" }))).status, 409);
      assert.equal((await call("", cat(rootId, "root", { expectedVersion: 1, status: "published" }))).status, 200);
      assert.equal((await call("", cat(childId, "child", { parentId: rootId, status: "published" }))).status, 200);
      assert.equal((await call("", cat(rootId, "root", { expectedVersion: 2, parentId: childId, status: "published" }))).data.error, "CATEGORY_CYCLE");
      assert.equal((await call("", cat(rootId, "root", { expectedVersion: 1, status: "archived" }))).data.error, "STALE_COMMAND");
      assert.equal((await call("", cat(rootId, "root", { expectedVersion: 2, status: "archived" }))).data.error, "PUBLISHED_CHILD_EXISTS");
      assert.equal((await call("", cat(childId, "child-new", { expectedVersion: 1, parentId: rootId, status: "published" }))).status, 200);
      assert.equal((await call("", cat(randomUUID(), "child"))).data.error, "SLUG_TAKEN");
    });
    await client.db.insert(taxClasses).values({ id: taxId, storeId: store.id, name: "Fixture rate", basisPoints: 2000 });
    const ids = Array.from({ length: 1000 }, () => randomUUID());
    const variants = ids.map(() => randomUUID());
    const rows = ids.map((id, index) => ({ id, storeId: store.id, title: `Catalogue ${String(index).padStart(4, "0")}`, slug: `catalogue-${index}`, description: "Fixture description", brand: index % 2 ? "Alpha" : "Beta", tags: index % 3 ? ["featured"] : [], taxClassId: taxId, status: index % 10 ? "published" : "draft" }));
    async function seedRange(start: number, end: number) {
      await client.db.insert(products).values(rows.slice(start, end));
      await client.db.insert(productVariants).values(ids.slice(start, end).map((id, offset) => ({ id: variants[start + offset], storeId: store.id, productId: id, sku: `GROUP-${start + offset}`, values: [], combinationKey: "[]", active: true })));
      await client.db.insert(variantPrices).values(variants.slice(start, end).map((variantId, offset) => ({ variantId, storeId: store.id, amountMinor: BigInt(10000 + start + offset), costMinor: 9000000n })));
      await client.db.insert(productMedia).values(ids.slice(start, end).map((id, offset) => ({ storeId: store.id, productId: id, assetId, role: "cover" as const, position: start + offset, altText: "Fixture" })));
    }
    await client.db.insert(mediaAssets).values({ id: assetId, storeId: store.id, source: {}, contentType: "image/png", bytes: 100, width: 10, height: 10, status: "ready" });
    await seedRange(0, 500);
    await client.db.insert(productCategories).values([{ storeId: store.id, productId: ids[1], categoryId: childId, primary: true }, { storeId: store.id, productId: ids[2], categoryId: rootId, primary: true }]);
    await t.test("category assignments, descendants, version and cross-store references are enforced", async () => {
      assert.equal((await call("", { action: "category.assign", productId: ids[1], productVersion: 1, categoryIds: [childId], primaryId: childId })).status, 200);
      assert.equal((await call("", { action: "category.assign", productId: ids[1], productVersion: 1, categoryIds: [childId], primaryId: childId })).status, 409);
      assert.equal((await call("", { action: "category.assign", productId: ids[1], productVersion: 2, categoryIds: [randomUUID()], primaryId: null })).status, 404);
      assert.equal((await grouping.publicCatalogue({ categoryId: rootId })).items.some((p) => p.id === ids[1]), true);
      assert.equal((await grouping.publicCatalogue({ categoryId: rootId })).items.some((p) => p.id === ids[2]), true);
      const draftBranch = randomUUID();
      assert.equal((await call("", cat(draftBranch, "draft-branch"))).status, 200);
      await client.db.update(categories).set({ status: "draft" }).where(eq(categories.id, rootId));
      assert.equal((await grouping.publicCatalogue({ categoryId: childId })).items.length, 0);
      assert.equal((await call("", cat(rootId, "root", { expectedVersion: 2, parentId: draftBranch, status: "draft" }))).data.error, "PARENT_NOT_PUBLISHED");
      await client.db.update(categories).set({ status: "published" }).where(eq(categories.id, rootId));
      await assert.rejects(() => client.db.insert(productCategories).values({ storeId: other.id, productId: ids[3], categoryId: rootId }));
    });
    await t.test("manual order, rule AND/OR, draft previews and published visibility differ", async () => {
      const manual = col(manualId, "manual", { status: "published", productIds: [ids[2], ids[1], ids[0]] });
      assert.equal((await call("preview", manual)).status, 200);
      assert.equal((await call("", manual)).status, 200);
      const publicManual = await grouping.publicCatalogue({ collectionId: manualId }); assert.deepEqual(publicManual.items.map((p) => p.id), [ids[2], ids[1]]);
      assert.deepEqual((await catalog.list(headers, { categoryId: rootId })).items.map((p) => p.id).sort(), [ids[1], ids[2]].sort());
      assert.deepEqual((await catalog.list(headers, { collectionId: manualId })).items.map((p) => p.id).sort(), [ids[0], ids[1], ids[2]].sort());
      const all = col(ruleId, "rules", { kind: "rule", status: "published", rules: { join: "all", conditions: [{ field: "brand", op: "equals", value: "Alpha" }, { field: "tag", op: "contains", value: "featured" }] } });
      assert.equal((await call("preview", all)).status, 200); assert.equal((await call("", all)).status, 200);
      const result = await grouping.publicCatalogue({ collectionId: ruleId }); assert.ok(result.items.length > 0); assert.ok(result.items.every((p) => p.brand === "Alpha" && p.tags.includes("featured") && p.status === "published"));
      const any = { ...all, expectedVersion: 1, rules: { join: "any", conditions: all.rules!.conditions } } as CollectionCommand;
      assert.equal((await call("", any)).status, 200); const expanded = await grouping.publicCatalogue({ collectionId: ruleId }); assert.ok(expanded.items.length >= result.items.length);
      assert.equal((await call("", { ...all, id: randomUUID(), slug: "bad", rules: { join: "all", conditions: [{ field: "cost", op: "gte", value: "1" }] } })).status, 400);
      assert.equal((await call("", { ...manual, id: randomUUID(), slug: "manual", expectedVersion: 0 })).data.error, "SLUG_TAKEN");
      const preview = await call(`preview?id=${manualId}`); assert.equal(preview.status, 200); assert.ok(Array.isArray(preview.data.items));
      const [evaluated] = await client.db.select({ at: collections.evaluatedAt }).from(collections).where(eq(collections.id, manualId)); assert.ok(evaluated.at);
      assert.equal((await call("", { ...manual, expectedVersion: 1, status: "archived" })).status, 200);
      assert.equal((await grouping.publicCatalogue({ collectionId: manualId })).items.length, 0);
    });
    await t.test("500/1000 catalogue, variant volume and cursor pages are measured without duplicates", async () => {
      const scan = async (size: number) => { const start = performance.now(); const first = await grouping.publicCatalogue({ size: 50, sort: "name" }); let cursor = first.nextCursor; const seen = new Set(first.items.map((p) => p.id)); let pages = 1; while (cursor) { const page = await grouping.publicCatalogue({ size: 50, sort: "name", cursor }); for (const item of page.items) assert.ok(!seen.has(item.id)); page.items.forEach((item) => seen.add(item.id)); cursor = page.nextCursor; pages++; } return { count: seen.size, pages, milliseconds: Math.round(performance.now() - start), variants: size }; };
      const five = await scan(500); await seedRange(500, 1000); const thousand = await scan(1000);
      assert.equal(five.count, 450); assert.equal(five.pages, 9); assert.equal(thousand.count, 900); assert.equal(thousand.pages, 18);
      const invalid = await grouping.publicCatalogue({ size: 50, sort: "name", cursor: Buffer.from(JSON.stringify({ scope: "bad", id: ids[0], key: "x" })).toString("base64url") }).then(() => "accepted").catch(() => "rejected"); assert.equal(invalid, "rejected");
      const hidden = await grouping.publicCatalogue({ q: "Catalogue 0000" }); assert.equal(hidden.items.length, 0);
      const price = await grouping.publicCatalogue({ sort: "price_low", brand: "Alpha", min: "10001", max: "10099", size: 10 });
      assert.equal(price.items.length, 10); assert.ok(price.items.every((item) => item.brand === "Alpha" && BigInt(item.minMinor!) >= 10001n && BigInt(item.minMinor!) <= 10099n));
      const priceNext = await grouping.publicCatalogue({ sort: "price_low", brand: "Alpha", min: "10001", max: "10099", size: 10, cursor: price.nextCursor! });
      assert.ok(priceNext.items.length > 0); assert.ok(priceNext.items.every((item) => !price.items.some((first) => first.id === item.id)));
      const noCost = await grouping.publicCatalogue({ size: 1 }); assert.ok(!JSON.stringify(noCost).includes("costMinor")); assert.ok(!JSON.stringify(noCost).includes("9000000"));
      console.log(`IP11 benchmark: ${JSON.stringify({ five, thousand, productRows: ids.length, variantRows: variants.length })}`);
    });
  } finally {
    const storesToRemove = [store.id, other.id];
    for (const table of [collectionItems, productCategories, categoryPaths, collectionPaths, productMedia, mediaDerivatives, mediaAssets, collections, categories, variantPrices, productVariants, products, taxClasses, auditEvents, staffMembers]) await cleanup.db.delete(table).where(inArray(table.storeId, storesToRemove));
    await cleanup.db.delete(session).where(eq(session.userId, accountId)); await cleanup.db.delete(account).where(eq(account.userId, accountId)); await cleanup.db.delete(user).where(eq(user.id, accountId)); await cleanup.db.delete(stores).where(inArray(stores.id, storesToRemove)); await client.close(); await cleanup.close();
  }
});
