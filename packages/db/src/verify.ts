import assert from "node:assert/strict";
import { loadDatabaseUrls } from "@cengiz/config";
import { Client } from "pg";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const urls = loadDatabaseUrls();
const journal = JSON.parse(readFileSync(fileURLToPath(new URL("../drizzle/meta/_journal.json", import.meta.url)), "utf8")) as { entries: unknown[] };

async function query<T extends Record<string, unknown>>(target: "development" | "test", role: "application" | "migration", sql: string) {
  const client = new Client({ connectionString: urls.get(target, role), connectionTimeoutMillis: 5_000 });
  await client.connect();
  try {
    return (await client.query<T>(sql)).rows;
  } finally {
    await client.end();
  }
}

const devStores = await query<{ count: string }>("development", "application", "SELECT count(*)::text AS count FROM stores WHERE code = 'demo-local'");
const testStores = await query<{ count: string }>("test", "application", "SELECT count(*)::text AS count FROM stores WHERE code = 'demo-local'");
assert.equal(devStores[0].count, "1");
assert.equal(testStores[0].count, "0");

for (const target of ["development", "test"] as const) {
  const migrations = await query<{ count: string }>(target, "migration", "SELECT count(*)::text AS count FROM drizzle.__drizzle_migrations");
  assert.equal(migrations[0].count, String(journal.entries.length));

  const identity = await query<{ name: string; address: string; superuser: boolean }>(
    target,
    "application",
    "SELECT current_user AS name, host(inet_server_addr()) AS address, rolsuper AS superuser FROM pg_roles WHERE rolname = current_user",
  );
  assert.equal(identity[0].name, "cengiz_app");
  assert.equal(identity[0].address, "127.0.0.1");
  assert.equal(identity[0].superuser, false);
}

const badUrl = new URL(urls.get("development", "application"));
badUrl.password = "incorrect-password";
const denied = new Client({ connectionString: badUrl.toString(), connectionTimeoutMillis: 5_000 });
try {
  await assert.rejects(denied.connect(), (error: unknown) => (error as { code?: string }).code === "28P01");
} finally {
  await denied.end().catch(() => {});
}

console.log("Geliştirme/test ayrımı, tek seed, güncel migration, yerel bağlantı, rol ve parola reddi doğrulandı.");
