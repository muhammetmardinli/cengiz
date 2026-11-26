import assert from "node:assert/strict";
import { fork, type ChildProcess } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { PgBoss } from "pg-boss";
import { loadDatabaseUrls, projectRoot } from "@cengiz/config";
import { createDatabaseClient, stores, integrationOutbox, integrationEffects, staffInvitations, taxClasses, products, productVariants, inventoryBalances, inventoryReservations, inventoryReservationItems, inventoryMovements, promotions, promotionReservations, promotionUsageEvents } from "@cengiz/db";
import { createStaffService } from "@cengiz/auth";
import { createInventoryService } from "@cengiz/catalog/inventory";
import { createPublisher, localMailbox, IntegrationError, queueName, queuePolicy, type MailProvider } from "@cengiz/integrations";
import { startIntegrationWorker } from "../src/worker";

async function until<T>(read: () => Promise<T>, accept: (value: T) => boolean, timeout = 45_000): Promise<T> {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) { const value = await read(); if (accept(value)) return value; await new Promise((done) => setTimeout(done, 200)); }
  throw new Error("Integration test timed out");
}

test("IP-06 real PostgreSQL transaction, retry and process-death guarantees", { timeout: 180_000 }, async (t) => {
  const client = createDatabaseClient("test"); const migration = createDatabaseClient("test", "migration");
  const schema = `ip06_${randomBytes(8).toString("hex")}`; const key = randomBytes(32).toString("hex");
  const installer = new PgBoss({ connectionString: loadDatabaseUrls().get("test", "migration"), schema, supervise: false, schedule: false, registerInstance: false });
  const parent = resolve(projectRoot(), "local-data/integration-tests"); await mkdir(parent, { recursive: true });
  const directory = await mkdtemp(join(parent, "worker-")); const mailboxDirectory = join(directory, "mail");
  let publisher: Awaited<ReturnType<typeof createPublisher>> | undefined;
  let worker: Awaited<ReturnType<typeof startIntegrationWorker>> | undefined; let child: ChildProcess | undefined;
  const [store] = await client.db.insert(stores).values({ code: schema, name: "Synthetic IP06" }).returning();
  const stockTaxId = randomUUID(), stockProductId = randomUUID(), stockVariantId = randomUUID();
  const message = { kind: "probe" as const, to: "queue@example.invalid", name: "Synthetic", url: "http://127.0.0.1:3000/#synthetic-private-token" };
  const enqueue = (dedupe = randomUUID()) => client.db.transaction((tx) => publisher!.enqueueMail(tx, { storeId: store.id, correlationId: randomUUID(), idempotencyKey: dedupe, message }));
  const event = async (id: string) => (await client.db.select().from(integrationOutbox).where(eq(integrationOutbox.id, id)))[0];
  const start = (mail: MailProvider = localMailbox(mailboxDirectory)) => startIntegrationWorker({ client, encryptionKey: key, connectionString: loadDatabaseUrls().get("test", "application"), schema, mail, pollingSeconds: 1, superviseSeconds: 1, heartbeatRefreshSeconds: 2, logger: () => {} });
  try {
    await installer.start(); await installer.createQueue(queueName, { ...queuePolicy, partition: false, retryLimit: 1, retryDelay: 1, heartbeatSeconds: 10, expireInSeconds: 60 });
    await migration.pool.query(`GRANT USAGE ON SCHEMA ${schema} TO cengiz_app`);
    await migration.pool.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA ${schema} TO cengiz_app`);
    await migration.pool.query(`GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA ${schema} TO cengiz_app`);
    publisher = await createPublisher({ client, encryptionKey: key, schema, logger: () => {} });
    await t.test("domain, encrypted outbox and queue roll back together; app cannot install schema", async () => {
      const code = `rollback-${randomUUID()}`; const id = randomUUID();
      await assert.rejects(client.db.transaction(async (tx) => {
        const [temporary] = await tx.insert(stores).values({ code, name: "Rollback" }).returning();
        await publisher!.enqueueMail(tx, { storeId: temporary.id, correlationId: id, idempotencyKey: id, message });
        throw new Error("rollback");
      }), /rollback/);
      assert.equal((await client.db.select().from(stores).where(eq(stores.code, code))).length, 0);
      const jobs = await client.pool.query(`SELECT count(*)::int AS count FROM ${schema}.job WHERE data->>'correlationId'=$1`, [id]);
      assert.equal(jobs.rows[0].count, 0);
      await assert.rejects(client.pool.query(`CREATE TABLE ${schema}.forbidden (id int)`), (error: unknown) => (error as { code: string }).code === "42501");
      const failing = createStaffService({ client, storeId: store.id, secret: randomBytes(32).toString("hex"), baseURL: "http://127.0.0.1:3000", sendMail: async () => {}, queueMail: async (tx, mail, context) => { await publisher!.enqueueMail(tx, { ...context, message: mail }); throw new Error("queue-rollback"); } });
      await assert.rejects(failing.bootstrapOwner({ email: "rollback@example.invalid", name: "Rollback" }), /queue-rollback/);
      assert.equal((await client.db.select().from(staffInvitations).where(eq(staffInvitations.storeId, store.id))).length, 0);
      assert.equal((await client.pool.query(`SELECT count(*)::int AS count FROM ${schema}.job`)).rows[0].count, 0);
    });
    await t.test("20 concurrent identical commands enqueue one effect; conflicting payload fails", async () => {
      const dedupe = randomUUID(); const ids = await Promise.all(Array.from({ length: 20 }, () => enqueue(dedupe)));
      assert.equal(new Set(ids).size, 1);
      await assert.rejects(client.db.transaction((tx) => publisher!.enqueueMail(tx, { storeId: store.id, correlationId: randomUUID(), idempotencyKey: dedupe, message: { ...message, name: "Conflict" } })), /IDEMPOTENCY_CONFLICT/);
      const data = await client.pool.query(`SELECT data FROM ${schema}.job WHERE id=$1`, [ids[0]]);
      assert.ok(!JSON.stringify(data.rows).includes("synthetic-private-token"));
      worker = await start(); await until(() => event(ids[0]), (row) => row.status === "delivered");
      assert.equal((await client.db.select().from(integrationEffects).where(eq(integrationEffects.eventId, ids[0]))).length, 1);
      await worker.stop(); worker = undefined;
    });
    await t.test("IP-12 worker startup releases an expired reservation after restart", async () => {
      await client.db.insert(taxClasses).values({ id: stockTaxId, storeId: store.id, name: "Stock fixture", basisPoints: 2000 });
      await client.db.insert(products).values({ id: stockProductId, storeId: store.id, title: "Worker stock", slug: "worker-stock", status: "published", taxClassId: stockTaxId });
      await client.db.insert(productVariants).values({ id: stockVariantId, storeId: store.id, productId: stockProductId, sku: "WORKER-STOCK", values: [], combinationKey: "[]" });
      await client.db.insert(inventoryBalances).values({ storeId: store.id, variantId: stockVariantId, physical: 1 });
      const stock = createInventoryService({ client, storeId: store.id }); const reservationId = randomUUID();
      await stock.reserve({ reservationId, sourceRef: `payment:${randomUUID()}`, expiresAt: new Date(Date.now() + 35 * 60_000), items: [{ variantId: stockVariantId, quantity: 1 }] });
      await client.db.update(inventoryReservations).set({ expiresAt: new Date(Date.now() - 60_000) }).where(eq(inventoryReservations.id, reservationId));
      worker = await start();
      await until(async () => (await client.db.select({ status: inventoryReservations.status }).from(inventoryReservations).where(eq(inventoryReservations.id, reservationId)))[0].status, (status) => status === "expired", 15_000);
      const [balance] = await client.db.select().from(inventoryBalances).where(eq(inventoryBalances.variantId, stockVariantId)); assert.equal(balance.reserved, 0); assert.equal(balance.physical, 1);
      await worker.stop(); worker = undefined;
    });
    await t.test("IP-16 worker startup expires one coupon hold exactly once", async () => {
      const [campaign] = await client.db.insert(promotions).values({ storeId: store.id, name: "Expired fixture", kind: "automatic", status: "active", rule: {}, startsAt: new Date(Date.now() - 60_000) }).returning();
      const [hold] = await client.db.insert(promotionReservations).values({ storeId: store.id, promotionId: campaign.id, sourceRef: `checkout:${randomUUID()}`, ruleVersion: 1, snapshot: {}, discountMinor: 100n, expiresAt: new Date(Date.now() - 1000) }).returning();
      worker = await start();
      await until(async () => (await client.db.select({ status: promotionReservations.status }).from(promotionReservations).where(eq(promotionReservations.id, hold.id)))[0].status, (status) => status === "expired", 15_000);
      await worker.stop(); worker = undefined;
      worker = await start(); await new Promise((done) => setTimeout(done, 100));
      assert.equal((await client.db.select().from(promotionUsageEvents).where(eq(promotionUsageEvents.reservationId, hold.id))).filter((event) => event.kind === "expired").length, 1);
      await worker.stop(); worker = undefined;
    });
    await t.test("actual invitation persists during mailbox outage, bounded retries then controlled recovery", async () => {
      const service = createStaffService({ client, storeId: store.id, secret: randomBytes(32).toString("hex"), baseURL: "http://127.0.0.1:3000", sendMail: async () => { throw new Error("direct mail forbidden"); }, queueMail: (tx, mail, context) => publisher!.enqueueMail(tx, { ...context, message: mail }) });
      const invitation = await service.bootstrapOwner({ email: `ip06-${randomUUID()}@example.invalid`, name: "Synthetic" });
      assert.equal(invitation.delivery, "queued");
      const rows = await client.db.select().from(integrationOutbox).where(eq(integrationOutbox.storeId, store.id));
      const pending = rows.find((row) => row.status === "pending")!; assert.ok(pending);
      const unavailable: MailProvider = { id: "local-mailbox", mode: "local-capture", idempotency: "local-key", deliver: async () => { throw new IntegrationError("MAILBOX_UNAVAILABLE", true); } };
      worker = await start(unavailable); const failed = await until(() => event(pending.id), (row) => row.status === "failed");
      assert.equal(failed.attempts, 2); assert.equal(failed.lastErrorCode, "MAILBOX_UNAVAILABLE");
      assert.equal((await client.db.select().from(staffInvitations).where(eq(staffInvitations.id, invitation.id))).length, 1);
      await until(async () => (await client.pool.query(`SELECT state FROM ${schema}.job WHERE id=$1`, [pending.id])).rows[0].state, (state) => state === "failed");
      await worker.stop(); worker = undefined;
      await installer.retry(queueName, pending.id);
      await client.db.update(integrationOutbox).set({ status: "pending" }).where(eq(integrationOutbox.id, pending.id));
      worker = await start(); await until(() => event(pending.id), (row) => row.status === "delivered");
      await worker.stop(); worker = undefined;
    });
    await t.test("unreadable encrypted request enters review without automatic redelivery", async () => {
      const id = await enqueue();
      await client.pool.query("UPDATE integration_requests SET envelope=jsonb_set(envelope, '{tag}', to_jsonb('invalid'::text)) WHERE id=(SELECT request_id FROM integration_outbox WHERE id=$1)", [id]);
      worker = await start(); const reviewed = await until(() => event(id), (row) => row.status === "review");
      assert.equal(reviewed.lastErrorCode, "INVALID_PAYLOAD"); assert.equal(reviewed.attempts, 1);
      assert.equal((await client.pool.query(`SELECT state FROM ${schema}.job WHERE id=$1`, [id])).rows[0].state, "cancelled");
      assert.equal((await client.db.select().from(integrationEffects).where(eq(integrationEffects.eventId, id))).length, 0);
      await worker.stop(); worker = undefined;
    });
    await t.test("heartbeat keeps a long attempt alive; forced process death reclaims without duplicate delivery", async () => {
      const id = await enqueue();
      let delivered = false; let childFailure = "";
      child = fork(fileURLToPath(new URL("./crash-child.ts", import.meta.url)), [], { execArgv: ["--import", "tsx"], stdio: ["ignore", "pipe", "pipe", "ipc"], env: { ...process.env, IP06_KEY: key, IP06_SCHEMA: schema, IP06_MAILBOX: mailboxDirectory } });
      child.on("message", (data) => { if ((data as { delivered?: boolean }).delivered) delivered = true; });
      child.stderr?.on("data", () => { childFailure = "Child process reported an error"; });
      await until(async () => delivered, Boolean);
      await new Promise((done) => setTimeout(done, 12_000));
      const active = (await client.pool.query(`SELECT state,retry_count,extract(epoch FROM (heartbeat_on-started_on)) AS refreshed FROM ${schema}.job WHERE id=$1`, [id])).rows[0];
      assert.equal(active.state, "active"); assert.equal(active.retry_count, 0); assert.ok(Number(active.refreshed) >= 8); assert.equal(childFailure, "");
      const exited = new Promise<void>((done) => child!.once("exit", () => done())); child.kill("SIGKILL"); await exited; child = undefined;
      worker = await start(); const completed = await until(() => event(id), (row) => row.status === "delivered", 65_000);
      assert.equal(completed.attempts, 2);
      assert.equal((await client.db.select().from(integrationEffects).where(eq(integrationEffects.eventId, id))).length, 1);
      assert.equal((await readdir(mailboxDirectory)).filter((name) => name.startsWith(id)).length, 2);
      await worker.stop(); worker = undefined;
    });
    await t.test("stale attempt cannot complete a reclaimed job", async () => {
      const id = await enqueue();
      const first = (await installer.fetch(queueName, { includeMetadata: true }))[0]; assert.equal(first.id, id);
      await installer.fail(queueName, { id, retryCount: first.retryCount }, new IntegrationError("MAILBOX_UNAVAILABLE", true));
      await client.pool.query(`UPDATE ${schema}.job SET start_after=now() WHERE id=$1`, [id]);
      const second = (await installer.fetch(queueName, { includeMetadata: true }))[0]; assert.ok(second.retryCount > first.retryCount);
      await installer.complete(queueName, { id, retryCount: first.retryCount });
      assert.equal((await client.pool.query(`SELECT state FROM ${schema}.job WHERE id=$1`, [id])).rows[0].state, "active");
      await installer.cancel(queueName, { id, retryCount: second.retryCount });
      await client.db.update(integrationOutbox).set({ status: "review" }).where(eq(integrationOutbox.id, id));
    });
  } finally {
    if (child) { const exited = new Promise<void>((done) => child!.once("exit", () => done())); child.kill("SIGKILL"); await exited; }
    await worker?.stop(); await publisher?.close(); await installer.stop();
    assert.match(schema, /^ip06_[a-f0-9]{16}$/); await migration.pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await migration.db.execute(sql`DELETE FROM integration_effects WHERE event_id IN (SELECT id FROM integration_outbox WHERE store_id=${store.id})`);
    await migration.db.execute(sql`DELETE FROM integration_outbox WHERE store_id=${store.id}`);
    await migration.db.execute(sql`DELETE FROM integration_requests WHERE store_id=${store.id}`);
    for (const table of [promotionUsageEvents, promotionReservations, promotions, inventoryMovements, inventoryReservationItems, inventoryReservations, inventoryBalances, productVariants, products, taxClasses]) await migration.db.delete(table).where(eq(table.storeId, store.id));
    await migration.db.execute(sql`DELETE FROM audit_events WHERE store_id=${store.id}`);
    await migration.db.delete(staffInvitations).where(eq(staffInvitations.storeId, store.id));
    await migration.db.delete(stores).where(eq(stores.id, store.id));
    await client.close(); await migration.close();
    assert.equal(dirname(resolve(directory)), parent); await rm(directory, { recursive: true, force: true });
  }
});
