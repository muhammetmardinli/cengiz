import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { and, eq, inArray, sql } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { createStaffService, type StaffRole } from "@cengiz/auth";
import { createDatabaseClient, stores, products, productPaths, productVariants, variantPrices, taxClasses, user, account, session, staffMembers, staffSessionAssurance, auditEvents, inventoryBalances, inventoryMovements } from "@cengiz/db";
import { createCatalogService } from "../src/service";
import type { ProductDetail, ProductInput, ProductList } from "../src/contracts";
const origin = "http://127.0.0.1:3000";
function fixtureProduct(sku: string): ProductInput { return { title: "Synthetic catalog product", slug: sku.toLowerCase(), description: "Synthetic description", brand: "Fixture", tags: [], seoTitle: "", seoDescription: "", taxBasisPoints: 2000, options: [], variants: [{ id: randomUUID(), sku, barcode: "", active: true, values: [], priceMinor: "123456", compareAtMinor: "150000", costMinor: "987654321", weightGrams: 100, lengthMm: null, widthMm: null, heightMm: null }] }; }
test("IP-09 catalog persistence and authorization on real PostgreSQL", { timeout: 180_000 }, async (t) => {
  const client = createDatabaseClient("test"); const cleanup = createDatabaseClient("test", "migration"); const ids: string[] = [];
  const [store, other] = await client.db.insert(stores).values([{ code: `ip09-${randomUUID()}`, name: "Catalog test" }, { code: `ip09-${randomUUID()}`, name: "Other test" }]).returning();
  const secret = randomBytes(32).toString("hex"); const staff = createStaffService({ client, storeId: store.id, secret, baseURL: origin, sendMail: async () => {} });
  const service = createCatalogService({ client, staff, storeId: store.id, baseURL: origin });
  async function actor(role: StaffRole, targetStore = store.id, assured = true) {
    const id = randomUUID(); ids.push(id); const password = randomBytes(20).toString("hex"); const email = `${id}@example.invalid`;
    await client.db.insert(user).values({ id, email, name: "Catalog fixture", emailVerified: true });
    await client.db.insert(account).values({ id: randomUUID(), userId: id, accountId: id, providerId: "credential", password: await hashPassword(password) });
    await client.db.insert(staffMembers).values({ storeId: targetStore, userId: id, role });
    const localStaff = createStaffService({ client, storeId: targetStore, secret, baseURL: origin, sendMail: async () => {} });
    const response = await localStaff.handleAuth(new Request(`${origin}/api/auth/sign-in/email`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ email, password }) })); assert.equal(response.status, 200);
    const cookie = response.headers.getSetCookie().map((part) => part.split(";")[0]).join("; ");
    if (assured) { // Trusted session fixture; actual TOTP remains covered by auth:test.
      await client.db.update(user).set({ twoFactorEnabled: true }).where(eq(user.id, id)); const [active] = await client.db.select().from(session).where(eq(session.userId, id)); await client.db.insert(staffSessionAssurance).values({ sessionId: active.id, factor: "totp" });
    }
    return new Headers({ cookie, origin, "content-type": "application/json" });
  }
  async function call<T = Record<string, unknown>>(headers: Headers, path = "", body?: object) {
    const response = await service.handle(new Request(`${origin}/api/catalog${path}`, { headers, method: body ? "POST" : "GET", body: body ? JSON.stringify(body) : undefined })); return { status: response.status, data: await response.json() as T };
  }
  try {
    const owner = await actor("owner"); const manager = await actor("manager"); const employee = await actor("employee"); const foreign = await actor("owner", other.id); const passwordOnly = await actor("owner", store.id, false);
    const id = randomUUID(); let product = fixtureProduct("IP09-ORIGINAL");
    await t.test("authentication, MFA, role, Origin and tenant gates reject access", async () => {
      assert.equal((await call(new Headers())).status, 401); assert.equal((await call(passwordOnly)).status, 403); assert.equal((await call(foreign)).status, 403);
      assert.equal((await call(employee, "", { action: "create", id, product })).status, 403);
      const wrongOrigin = new Headers(owner); wrongOrigin.set("origin", "https://example.invalid"); assert.equal((await call(wrongOrigin, "", { action: "create", id, product })).status, 403);
      const bulk={action:"bulk.preview",selection:{kind:"all"},operation:{kind:"status",value:"draft"}};
      for(const denied of [new Headers(),passwordOnly,employee,foreign,wrongOrigin])assert.ok([401,403].includes((await call(denied,"",bulk)).status));
      assert.equal((await call(owner, `/${randomUUID()}`)).status, 404);
    });
    await t.test("one sellable unit persists exact prices and cost is omitted for other roles", async () => {
      assert.equal((await call(owner, "", { action: "create", id, product })).status, 200);
      const own = await call<ProductDetail>(owner, `/${id}`); assert.equal(own.data.product.variants[0].priceMinor, "123456"); assert.equal(own.data.product.variants[0].costMinor, "987654321"); assert.equal(own.data.status, "draft");
      for (const headers of [manager, employee]) { const limited = await call<ProductDetail>(headers, `/${id}`); assert.equal(limited.status, 200); assert.ok(!("costMinor" in limited.data.product.variants[0])); assert.ok(!JSON.stringify(limited.data).includes("987654321")); }
      assert.equal((await call(owner, "", { action: "create", id, product })).status, 200);
      assert.equal((await call(owner, "", { action: "create", id: randomUUID(), product: { ...product, slug: "invalid-price", variants: [{ ...product.variants[0], id: randomUUID(), priceMinor: "-1" }] } })).status, 400);
    });
    await t.test("hidden costs cannot be injected and ordinary edits preserve existing cost", async () => {
      assert.equal((await call(manager, "", { action: "update", id, version: 1, product })).status, 403);
      const limited = (await call<ProductDetail>(manager, `/${id}`)).data.product; limited.title = "Updated by manager";
      assert.equal((await call(manager, "", { action: "update", id, version: 1, product: limited })).status, 200);
      const own = (await call<ProductDetail>(owner, `/${id}`)).data; assert.equal(own.version, 2); assert.equal(own.product.variants[0].costMinor, "987654321"); product = own.product;
    });
    await t.test("SKU conflicts include retired rows; store and record identity remain scoped", async () => {
      const conflict = fixtureProduct("IP09-ORIGINAL"); conflict.slug = "other-url";
      const result = await call(owner, "", { action: "create", id: randomUUID(), product: conflict }); assert.equal(result.status, 409); assert.equal(result.data.error, "SKU_TAKEN");
      const foreignProduct = fixtureProduct("OTHER-IDENTITY"); foreignProduct.variants[0].id = product.variants[0].id;
      assert.equal((await call(owner, "", { action: "create", id: randomUUID(), product: foreignProduct })).status, 409);
      const [count] = await client.db.select({ count: sql<number>`count(*)::int` }).from(products).where(eq(products.storeId, store.id)); assert.equal(count.count, 1);
    });
    await t.test("concurrent edits cannot overwrite each other and slug history stays reserved", async () => {
      const results = await Promise.all(["new-title-a", "new-title-b"].map((title) => call(owner, "", { action: "update", id, version: 2, product: { ...product, title, slug: "changed-slug" } })));
      assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
      const own = (await call<ProductDetail>(owner, `/${id}`)).data; assert.equal(own.version, 3); assert.ok(own.previousSlugs.includes("ip09-original")); product = own.product;
      const taken = fixtureProduct("OTHER-SKU"); taken.slug = "ip09-original"; assert.equal((await call(owner, "", { action: "create", id: randomUUID(), product: taken })).data.error, "SLUG_TAKEN");
    });
    await t.test("variant price range, disable, retire and search/filter results use persisted data", async () => {
      const originalVariantId = product.variants[0].id;
      product = { ...product, options: [{ name: "Size", values: ["S", "M"] }], variants: ["S", "M"].map((value, index) => ({ ...product.variants[0], id: randomUUID(), sku: `IP09-${value}`, values: [value], priceMinor: index ? "20000" : "10000", compareAtMinor: null })) };
      assert.equal((await call(owner, "", { action: "update", id, version: 3, product })).status, 200);
      const [retired] = await client.db.select().from(productVariants).where(eq(productVariants.id, originalVariantId)); assert.equal(retired.retired, true); assert.equal(retired.active, false);
      const result = await call<ProductList>(employee, "?q=IP09-M&size=25&sort=price_desc&min=12000&max=22000"); assert.equal(result.data.total, 1); assert.equal(result.data.items[0].minMinor, "10000"); assert.equal(result.data.items[0].maxMinor, "20000"); assert.equal(result.data.items[0].variantCount, 2);
      assert.equal((await call<ProductList>(owner, "?q=%25")).data.total, 0);
      const reuse = fixtureProduct("IP09-ORIGINAL"); reuse.slug = "retired-reuse"; assert.equal((await call(owner, "", { action: "create", id: randomUUID(), product: reuse })).data.error, "SKU_TAKEN");
    });
    await t.test("copy requires new SKUs, stays draft, and archive preserves units and prices", async () => {
      const copyId = randomUUID(); const copied = { ...product, slug: "copy-product", variants: product.variants.map((v) => ({ ...v, id: randomUUID(), sku: `${v.sku}-COPY` })) };
      assert.equal((await call(owner, "", { action: "create", id: copyId, product: copied, source: { id, version: 3 } })).status, 409);
      assert.equal((await call(owner, "", { action: "create", id: copyId, product: copied, source: { id, version: 4 } })).status, 200);
      assert.equal((await call<ProductDetail>(owner, `/${copyId}`)).data.status, "draft");
      // Synthetic ready-cover adapter tests the transition contract, not real IP-10 media processing.
      const withMedia = createCatalogService({ client, staff, storeId: store.id, baseURL: origin, media: { hasReadyCover: async (_tx, targetStore, targetProduct) => targetStore === store.id && targetProduct === copyId } });
      const published = await withMedia.handle(new Request(`${origin}/api/catalog`, { method: "POST", headers: owner, body: JSON.stringify({ action: "status", id: copyId, version: 1, status: "published" }) })); assert.equal(published.status, 200);
      assert.equal((await call<ProductDetail>(owner, `/${copyId}`)).data.status, "published");
      const invalidPublished = await withMedia.handle(new Request(`${origin}/api/catalog`, { method: "POST", headers: owner, body: JSON.stringify({ action: "update", id: copyId, version: 2, product: { ...copied, variants: copied.variants.map((v) => ({ ...v, active: false })) } }) })); assert.equal(invalidPublished.status, 409);
      assert.equal((await call(owner, "", { action: "status", id, version: 4, status: "published" })).data.error, "PUBLICATION_BLOCKED");
      assert.equal((await call(owner, "", { action: "status", id, version: 4, status: "archived" })).status, 200);
      const own = (await call<ProductDetail>(owner, `/${id}`)).data; assert.equal(own.status, "archived"); assert.equal(own.product.variants.length, 2); assert.equal(own.retiredCount, 1);
      assert.equal((await call(owner, "", { action: "status", id, version: 5, status: "draft" })).status, 200);
      const events = await client.db.select().from(auditEvents).where(eq(auditEvents.storeId, store.id)); assert.ok(events.some((e) => e.action === "catalog.duplicated")); assert.ok(!JSON.stringify(events).includes("987654321"));
    });
    await t.test("SKU creation races commit once and disabled units leave the price range", async () => {
      const results = await Promise.all(["race-a", "race-b"].map((slug) => call(owner, "", { action: "create", id: randomUUID(), product: { ...fixtureProduct("RACE-SKU"), slug } })));
      assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
      const disabled = { ...product, variants: product.variants.map((v, i) => ({ ...v, active: i === 0 })) };
      assert.equal((await call(owner, "", { action: "update", id, version: 6, product: disabled })).status, 200);
      const range = (await call<ProductList>(owner, "?q=IP09-M")).data.items[0]; assert.equal(range.minMinor, "10000"); assert.equal(range.maxMinor, "10000");
    });
    await t.test("server pagination returns 25 or 50 rows without loading the whole catalogue", async () => {
      const [tax] = await client.db.select().from(taxClasses).where(eq(taxClasses.storeId, store.id));
      const rows = Array.from({ length: 27 }, (_, i) => ({ id: randomUUID(), storeId: store.id, title: `Pagination fixture ${String(i).padStart(2, "0")}`, slug: `pagination-${i}`, taxClassId: tax.id }));
      // Bulk fixtures isolate list pagination from creation UI; no real catalogue data is used.
      await client.db.insert(products).values(rows);
      const first = (await call<ProductList>(employee, "?q=Pagination%20fixture&size=25&sort=name_asc")).data;
      const second = (await call<ProductList>(employee, "?q=Pagination%20fixture&size=25&sort=name_asc&page=2")).data;
      const large = (await call<ProductList>(employee, "?q=Pagination%20fixture&size=50&sort=name_asc")).data;
      assert.equal(first.total, 27); assert.equal(first.items.length, 25); assert.equal(second.items.length, 2); assert.equal(large.items.length, 27);
      assert.equal(new Set([...first.items, ...second.items].map((p) => p.id)).size, 27);
      assert.equal((await call(employee, "?size=1000")).status, 400);
    });
    await t.test("IP-36 initial stock is atomic/idempotent and all column directions sort on the server",async()=>{
      const stocked=fixtureProduct("IP36-STOCK-7");stocked.title="IP36 Stock high";const stockedId=randomUUID(),variantId=stocked.variants[0].id;
      const body={action:"create",id:stockedId,product:stocked,initialStock:{[variantId]:7}};
      assert.deepEqual((await Promise.all([call(owner,"",body),call(owner,"",body)])).map(r=>r.status),[200,200]);
      assert.equal((await client.db.select().from(inventoryBalances).where(eq(inventoryBalances.variantId,variantId)))[0].physical,7);
      assert.equal((await client.db.select().from(inventoryMovements).where(eq(inventoryMovements.variantId,variantId))).length,1);
      assert.equal((await call(owner,"",{...body,initialStock:{[variantId]:8}})).status,409);
      assert.equal((await call(owner,"",{...body,id:randomUUID(),initialStock:{[variantId]:-1}})).status,400);
      const low=fixtureProduct("IP36-STOCK-2");low.title="IP36 Stock low";assert.equal((await call(owner,"",{action:"create",id:randomUUID(),product:low,initialStock:{[low.variants[0].id]:2}})).status,200);
      for(const sort of ["name_asc","name_desc","status_asc","status_desc","price_asc","price_desc","stock_asc","stock_desc","updated_asc","updated_desc"]){assert.equal((await call(owner,"?q=IP36&sort="+sort)).status,200);}
      assert.equal((await call<ProductList>(owner,"?q=IP36&sort=stock_desc")).data.items[0].id,stockedId);
      assert.equal((await call<ProductList>(owner,"?q=IP36&sort=stock_asc")).data.items[0].availableTotal,"2");
      const broken=fixtureProduct("IP36-ROLLBACK");broken.options=[{name:"Beden",values:["S","M"]}];const firstId=randomUUID(),brokenId=randomUUID();broken.variants=[{...broken.variants[0],id:firstId,values:["S"]},{...broken.variants[0],id:product.variants[0].id,sku:"IP36-COLLISION",values:["M"]}];
      assert.equal((await call(owner,"",{action:"create",id:brokenId,product:broken,initialStock:{[firstId]:5}})).status,409);
      assert.equal((await client.db.select().from(products).where(eq(products.id,brokenId))).length,0);assert.equal((await client.db.select().from(inventoryBalances).where(eq(inventoryBalances.variantId,firstId))).length,0);assert.equal((await client.db.select().from(inventoryMovements).where(eq(inventoryMovements.variantId,firstId))).length,0);
    });
    await t.test("database prevents cross-store price links, negative money and application deletes", async () => {
      await assert.rejects(() => client.db.update(variantPrices).set({ amountMinor: -1n }).where(eq(variantPrices.variantId, product.variants[0].id)));
      await assert.rejects(() => client.db.update(variantPrices).set({ storeId: other.id }).where(eq(variantPrices.variantId, product.variants[0].id)));
      await assert.rejects(() => client.db.delete(products).where(eq(products.id, id)));
      await client.db.update(staffMembers).set({ status: "disabled" }).where(and(eq(staffMembers.storeId, store.id), eq(staffMembers.role, "manager"))); assert.equal((await call(manager)).status, 403);
    });
  } finally {
    const storeIds = [store.id, other.id];
    for (const table of [inventoryMovements, inventoryBalances, variantPrices, productVariants, productPaths, products, taxClasses, auditEvents, staffMembers]) await cleanup.db.delete(table).where(inArray(table.storeId, storeIds));
    if (ids.length) { await cleanup.db.delete(session).where(inArray(session.userId, ids)); await cleanup.db.delete(account).where(inArray(account.userId, ids)); await cleanup.db.delete(user).where(inArray(user.id, ids)); }
    await cleanup.db.delete(stores).where(inArray(stores.id, storeIds)); await client.close(); await cleanup.close();
  }
});
