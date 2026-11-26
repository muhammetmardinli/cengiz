import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { createStaffService } from "@cengiz/auth";
import { account, auditEvents, catalogTransferItems, catalogTransferJobs, categories, createDatabaseClient, inventoryBalances, inventoryMovements, productCategories, productMedia, productPaths, products, productVariants, session, staffMembers, staffSessionAssurance, stores, taxClasses, user, variantPrices } from "@cengiz/db";
import type { FileReference, FileStorage } from "@cengiz/integrations";
import { createTransferService } from "../src/transfer";
import { csvColumns, csvHeader, csvLine, parseTransferCsv } from "../src/transfer-csv";

const origin = "http://127.0.0.1:3000";
function csvRow(group: string, sku: string, category = "") {
  const values = { version: "1", product_key: group, product_id: "", sku, title: `CSV ${group}`, slug: `csv-${group}`, description: "İçe aktarılan açıklama", brand: "", price_try: "120,50", vat_percent: "20", stock: "7", barcode: "", options_json: "[]", values_json: "[]", category_id: category, media_asset_id: "" };
  return csvLine(csvColumns.map((column) => values[column]));
}
test("IP-13 CSV preview, partial resume, stock idempotency and private export on PostgreSQL", { timeout: 120_000 }, async () => {
  const client = createDatabaseClient("test"), cleanup = createDatabaseClient("test", "migration");
  const [store] = await client.db.insert(stores).values({ code: `ip13-${randomUUID()}`, name: "CSV fixture" }).returning();
  const id = randomUUID(), email = `${id}@example.invalid`, password = randomBytes(20).toString("hex");
  const staff = createStaffService({ client, storeId: store.id, secret: randomBytes(32).toString("hex"), baseURL: origin, sendMail: async () => {} });
  const blobs = new Map<string, Buffer>();
  const storage: FileStorage = { id: "csv-test", async put(input) { const objectId = input.objectId ?? randomUUID(); const reference: FileReference = { storeId: input.storeId, objectId, version: input.version, visibility: input.visibility, contentType: input.contentType, bytes: input.bytes.length, checksum: createHash("sha256").update(input.bytes).digest("hex") }; blobs.set(objectId, input.bytes); return reference; }, async read(reference, access) { assert.equal(reference.storeId, access.storeId); assert.equal(access.allowPrivate, true); const blob = blobs.get(reference.objectId); assert.ok(blob); return blob; } };
  const service = createTransferService({ client, staff, storeId: store.id, baseURL: origin, storage });
  try {
    await client.db.insert(user).values({ id, email, name: "CSV owner", emailVerified: true });
    await client.db.insert(account).values({ id: randomUUID(), userId: id, accountId: id, providerId: "credential", password: await hashPassword(password) });
    await client.db.insert(staffMembers).values({ storeId: store.id, userId: id, role: "owner" });
    const signed = await staff.handleAuth(new Request(`${origin}/api/auth/sign-in/email`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ email, password }) })); assert.equal(signed.status, 200);
    const cookie = signed.headers.getSetCookie().map((part) => part.split(";")[0]).join("; ");
    const [active] = await client.db.select({ id: session.id }).from(session).where(eq(session.userId, id));
    await client.db.update(user).set({ twoFactorEnabled: true }).where(eq(user.id, id)); await client.db.insert(staffSessionAssurance).values({ sessionId: active.id, factor: "totp" });
    const headers = new Headers({ cookie, origin });
    const missingCategory = randomUUID();
    const bytes = new TextEncoder().encode(`${csvHeader}\r\n${csvRow("first", "CSV-FIRST")}\r\n${csvRow("second", "CSV-SECOND", missingCategory)}\r\n`);
    const prepared = await service.preview(headers, bytes); assert.equal(prepared.problems.length, 0); assert.equal(prepared.groupCount, 2);
    const first = await service.apply(headers, bytes, prepared.fingerprint); assert.equal(first.complete, 1); assert.equal(first.failed, 1);
    assert.equal((await client.db.select().from(products).where(eq(products.storeId, store.id))).length, 1);
    assert.equal((await client.db.select().from(inventoryMovements).where(eq(inventoryMovements.storeId, store.id))).length, 1);
    await client.db.insert(categories).values({ id: missingCategory, storeId: store.id, name: "CSV category", slug: "csv-category" });
    const resumed = await service.apply(headers, bytes, prepared.fingerprint); assert.equal(resumed.complete, 2); assert.equal(resumed.failed, 0);
    assert.equal((await client.db.select().from(products).where(eq(products.storeId, store.id))).length, 2);
    assert.equal((await client.db.select().from(inventoryMovements).where(eq(inventoryMovements.storeId, store.id))).length, 2);
    const repeated = await service.apply(headers, bytes, prepared.fingerprint); assert.equal(repeated.complete, 2);
    assert.equal((await client.db.select().from(inventoryMovements).where(eq(inventoryMovements.storeId, store.id))).length, 2);
    const balances = await client.db.select().from(inventoryBalances).where(eq(inventoryBalances.storeId, store.id)); assert.deepEqual(balances.map((row) => row.physical).sort(), [7, 7]);
    await assert.rejects(() => service.createExport(new Headers()));
    const exported = await service.createExport(headers); assert.equal(exported.rows, 2);
    const publishedOnly = await service.createExport(headers, "published"); assert.equal(publishedOnly.rows, 0);
    const invalid = await service.handle(new Request(`${origin}/api/catalog/transfers?download=${exported.jobId}&token=bad`, { headers })); assert.equal(invalid.status, 404);
    const downloaded = await service.handle(new Request(`${origin}${exported.downloadUrl}`, { headers })); assert.equal(downloaded.status, 200); assert.equal(downloaded.headers.get("cache-control"), "private, no-store");
    const exportedCsv = parseTransferCsv(new Uint8Array(await downloaded.arrayBuffer())); assert.equal(exportedCsv.groups.length, 2);
    const [job] = await client.db.select().from(catalogTransferJobs).where(eq(catalogTransferJobs.id, exported.jobId)); assert.equal(job.fileReference?.visibility, "private");
    await client.db.update(catalogTransferJobs).set({ expiresAt: new Date(0) }).where(eq(catalogTransferJobs.id, exported.jobId));
    assert.equal((await service.handle(new Request(`${origin}${exported.downloadUrl}`, { headers }))).status, 404);
  } finally {
    for (const table of [catalogTransferItems, catalogTransferJobs, productCategories, productMedia, inventoryMovements, inventoryBalances, variantPrices, productVariants, productPaths, products, taxClasses, categories, auditEvents, staffMembers]) await cleanup.db.delete(table).where(eq(table.storeId, store.id));
    await cleanup.db.delete(session).where(eq(session.userId, id)); await cleanup.db.delete(account).where(eq(account.userId, id)); await cleanup.db.delete(user).where(eq(user.id, id)); await cleanup.db.delete(stores).where(eq(stores.id, store.id)); await client.close(); await cleanup.close();
  }
});
