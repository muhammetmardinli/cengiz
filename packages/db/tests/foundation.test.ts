import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { eq } from "drizzle-orm";
import { createDatabaseClient, stores } from "../src/index";

const development = createDatabaseClient("development");
const testing = createDatabaseClient("test");

after(async () => {
  await Promise.all([development.close(), testing.close()]);
});

test("geliştirme ve test farklı veritabanında uygulama rolüyle çalışır", async () => {
  const [devIdentity, testIdentity] = await Promise.all([
    development.pool.query("SELECT current_database() AS database, current_user AS role"),
    testing.pool.query("SELECT current_database() AS database, current_user AS role"),
  ]);
  assert.equal(devIdentity.rows[0].database, "cengiz_dev");
  assert.equal(testIdentity.rows[0].database, "cengiz_test");
  assert.equal(devIdentity.rows[0].role, "cengiz_app");
  assert.equal(testIdentity.rows[0].role, "cengiz_app");
});

test("transaction hata durumunda mağaza eklemesini geri alır", async () => {
  const code = `rollback-${randomUUID()}`;
  await assert.rejects(
    testing.db.transaction(async (tx) => {
      await tx.insert(stores).values({ code, name: "Geri alınacak test" });
      throw new Error("beklenen geri alma");
    }),
    /beklenen geri alma/,
  );
  const rows = await testing.db.select({ id: stores.id }).from(stores).where(eq(stores.code, code));
  assert.equal(rows.length, 0);
});

test("benzersiz mağaza kodu ve pozitif yapılandırma sürümü DB tarafından korunur", async () => {
  const code = `unique-${randomUUID()}`;
  const client = await testing.pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("INSERT INTO stores (code, name) VALUES ($1, $2)", [code, "Test"]);
    await assert.rejects(
      client.query("INSERT INTO stores (code, name) VALUES ($1, $2)", [code, "Tekrar"]),
      (error: unknown) => (error as { code?: string }).code === "23505",
    );
    await client.query("ROLLBACK");

    await assert.rejects(
      client.query("INSERT INTO stores (code, name, config_version) VALUES ($1, $2, 0)", [code, "Geçersiz"]),
      (error: unknown) => (error as { code?: string }).code === "23514",
    );
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
  const rows = await testing.db.select({ id: stores.id }).from(stores).where(eq(stores.code, code));
  assert.equal(rows.length, 0);
});

test("test mağazası geliştirme veritabanında görünmez", async () => {
  const code = `isolation-${randomUUID()}`;
  try {
    await testing.db.insert(stores).values({ code, name: "Yalıtım testi" });
    const devRows = await development.db.select({ id: stores.id }).from(stores).where(eq(stores.code, code));
    assert.equal(devRows.length, 0);
  } finally {
    await testing.db.delete(stores).where(eq(stores.code, code));
  }
});

test("uygulama rolü denetim olayını güncelleyemez", async () => {
  const code = `audit-${randomUUID()}`;
  const client = await testing.pool.connect();
  try {
    await client.query("BEGIN");
    const store = await client.query<{ id: string }>(
      "INSERT INTO stores (code, name) VALUES ($1, $2) RETURNING id",
      [code, "Denetim testi"],
    );
    const event = await client.query<{ id: string }>(
      "INSERT INTO audit_events (store_id, actor_kind, action, entity_kind) VALUES ($1, $2, $3, $4) RETURNING id",
      [store.rows[0].id, "system", "test.created", "store"],
    );
    await assert.rejects(
      client.query("UPDATE audit_events SET action = $1 WHERE id = $2", ["test.changed", event.rows[0].id]),
      (error: unknown) => (error as { code?: string }).code === "42501",
    );
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
});
