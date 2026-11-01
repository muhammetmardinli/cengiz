import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadDatabaseUrls } from "@cengiz/config";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor } from "better-auth/plugins";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { PgBoss, fromDrizzle } from "pg-boss";
import { Pool } from "pg";
import * as authSchema from "./generated-auth-schema";

const migrationUrl = loadDatabaseUrls().get("test", "migration");
const suffix = randomBytes(4).toString("hex");
const probeSchema = `ip03_probe_${suffix}`;
const bossSchema = `ip03_boss_${suffix}`;
const pool = new Pool({ connectionString: migrationUrl, max: 25, connectionTimeoutMillis: 5_000 });
const authPool = new Pool({ connectionString: migrationUrl, max: 5, options: `-c search_path=${probeSchema}`, connectionTimeoutMillis: 5_000 });
const db = drizzle({ client: pool });
const authDb = drizzle({ client: authPool, schema: authSchema });
const boss = new PgBoss({ connectionString: migrationUrl, schema: bossSchema });
const bossErrors: Error[] = [];
boss.on("error", (error) => { bossErrors.push(error); });

async function prepare() {
  await pool.query(`CREATE SCHEMA ${probeSchema}`);
  const client = await pool.connect();
  try {
    await client.query(`SET search_path TO ${probeSchema}`);
    const generated = readFileSync(fileURLToPath(new URL("./auth-drizzle/0000_ip03_auth.sql", import.meta.url)), "utf8")
      .replaceAll('REFERENCES "public"."user"', `REFERENCES "${probeSchema}"."user"`);
    for (const statement of generated.split("--> statement-breakpoint")) {
      if (statement.trim()) await client.query(statement);
    }
  } finally {
    client.release();
  }
  await pool.query(`CREATE TABLE ${probeSchema}.stock (id text PRIMARY KEY, remaining integer NOT NULL CHECK (remaining >= 0))`);
  await pool.query(`CREATE TABLE ${probeSchema}.coupon (id text PRIMARY KEY, remaining integer NOT NULL CHECK (remaining BETWEEN 0 AND 1))`);
  await pool.query(`CREATE TABLE ${probeSchema}.effects (event_key text PRIMARY KEY, amount integer NOT NULL)`);
  await pool.query(`INSERT INTO ${probeSchema}.stock VALUES ('last', 1)`);
  await pool.query(`INSERT INTO ${probeSchema}.coupon VALUES ('last', 1)`);
  await boss.start();
}

async function cleanup() {
  await boss.stop().catch(() => {});
  await authPool.end();
  await pool.query(`DROP SCHEMA IF EXISTS ${bossSchema} CASCADE`);
  await pool.query(`DROP SCHEMA IF EXISTS ${probeSchema} CASCADE`);
  const leftovers = await pool.query<{ count: string }>("SELECT count(*)::text AS count FROM pg_namespace WHERE nspname LIKE 'ip03_%'");
  assert.equal(leftovers.rows[0].count, "0", "IP-03 geçici şemaları temizlenmeli");
  await pool.end();
}

function totpCode(uri: string) {
  const secret = new URL(uri).searchParams.get("secret");
  if (!secret) throw new Error("TOTP URI içinde secret yok");
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const letter of secret.toUpperCase().replaceAll("=", "")) {
    const digit = alphabet.indexOf(letter);
    if (digit < 0) throw new Error("Geçersiz TOTP secret");
    value = (value << 5) | digit;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return ((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, "0");
}

async function waitUntil(predicate: () => Promise<boolean>, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("İş beklenen sürede tamamlanmadı");
}

test("IP-03 gerçek PostgreSQL uyumluluk ve yarış denemeleri", async (t) => {
  try {
    await prepare();

    await t.test("Better Auth + Drizzle + PG ile TOTP etkinleşir ve doğrulanır", async () => {
      const auth = betterAuth({
        appName: "Cengiz IP-03",
        baseURL: "http://127.0.0.1:3000",
        secret: randomBytes(32).toString("hex"),
        database: drizzleAdapter(authDb, { provider: "pg", schema: authSchema }),
        emailAndPassword: { enabled: true },
        plugins: [twoFactor({ issuer: "Cengiz IP-03" })],
      });
      let cookie = "";
      const post = async (path: string, body: object) => {
        const response = await auth.handler(new Request(`http://127.0.0.1:3000/api/auth${path}`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: "http://127.0.0.1:3000", ...(cookie ? { cookie } : {}) },
          body: JSON.stringify(body),
        }));
        const setCookie = response.headers.getSetCookie().map((part) => part.split(";")[0]);
        if (setCookie.length) cookie = setCookie.join("; ");
        const data = await response.json() as Record<string, unknown>;
        assert.equal(response.status, 200, JSON.stringify(data));
        return data;
      };
      const password = randomBytes(18).toString("hex");
      const email = `ip03-${randomUUID()}@example.invalid`;
      await post("/sign-up/email", { name: "Deneme", email, password });
      assert.ok(cookie.includes("better-auth.session_token"));
      const enabled = await post("/two-factor/enable", { password });
      assert.equal(typeof enabled.totpURI, "string");
      await post("/two-factor/verify-totp", { code: totpCode(enabled.totpURI as string) });
      const row = await authPool.query<{ two_factor_enabled: boolean }>('SELECT two_factor_enabled FROM "user" WHERE email = $1', [email]);
      assert.equal(row.rows[0].two_factor_enabled, true);
    });

    await t.test("stok 1 için 20 eşzamanlı koşullu tahsiste tek kazanan vardır", async () => {
      const outcomes = await Promise.all(Array.from({ length: 20 }, () => pool.query(
        `UPDATE ${probeSchema}.stock SET remaining = remaining - 1 WHERE id = 'last' AND remaining > 0 RETURNING remaining`,
      )));
      assert.equal(outcomes.filter((outcome) => outcome.rowCount === 1).length, 1);
      const state = await pool.query<{ remaining: number }>(`SELECT remaining FROM ${probeSchema}.stock WHERE id = 'last'`);
      assert.equal(state.rows[0].remaining, 0);
    });

    await t.test("kupon hakkı 1 için 20 yarış, başarısız ödeme çözümü ve tekrar yarış", async () => {
      const race = () => Promise.all(Array.from({ length: 20 }, () => pool.query(
        `UPDATE ${probeSchema}.coupon SET remaining = remaining - 1 WHERE id = 'last' AND remaining > 0 RETURNING remaining`,
      )));
      assert.equal((await race()).filter((outcome) => outcome.rowCount === 1).length, 1);
      await pool.query(`UPDATE ${probeSchema}.coupon SET remaining = remaining + 1 WHERE id = 'last' AND remaining = 0`);
      assert.equal((await race()).filter((outcome) => outcome.rowCount === 1).length, 1);
      const state = await pool.query<{ remaining: number }>(`SELECT remaining FROM ${probeSchema}.coupon WHERE id = 'last'`);
      assert.equal(state.rows[0].remaining, 0);
    });

    await t.test("aynı olay 20 kez gelse de tek veritabanı etkisi oluşur", async () => {
      const outcomes = await Promise.all(Array.from({ length: 20 }, () => pool.query(
        `INSERT INTO ${probeSchema}.effects (event_key, amount) VALUES ('repeated', 100) ON CONFLICT DO NOTHING RETURNING event_key`,
      )));
      assert.equal(outcomes.filter((outcome) => outcome.rowCount === 1).length, 1);
      const state = await pool.query<{ count: string }>(`SELECT count(*)::text AS count FROM ${probeSchema}.effects WHERE event_key = 'repeated'`);
      assert.equal(state.rows[0].count, "1");
    });

    await t.test("Drizzle transaction içinde pg-boss işi commit/rollback ile birlikte hareket eder", async () => {
      const queue = `ip03_queue_${suffix}`;
      await boss.createQueue(queue);
      await assert.rejects(db.transaction(async (tx) => {
        await tx.execute(sql.raw(`INSERT INTO ${probeSchema}.effects (event_key, amount) VALUES ('rollback-send', 1)`));
        await boss.send(queue, { kind: "rollback" }, { db: fromDrizzle(tx, sql) });
        throw new Error("rollback expected");
      }), /rollback expected/);
      const effect = await pool.query<{ count: string }>(`SELECT count(*)::text AS count FROM ${probeSchema}.effects WHERE event_key = 'rollback-send'`);
      assert.equal(effect.rows[0].count, "0");
      const count = await pool.query<{ count: string }>(`SELECT count(*)::text AS count FROM ${bossSchema}.job WHERE name = $1`, [queue]);
      assert.equal(count.rows[0].count, "0");

      await db.transaction(async (tx) => {
        await tx.execute(sql.raw(`INSERT INTO ${probeSchema}.effects (event_key, amount) VALUES ('commit-send', 1)`));
        await boss.send(queue, { kind: "commit" }, { db: fromDrizzle(tx, sql) });
      });
      const committed = await pool.query<{ count: string }>(`SELECT count(*)::text AS count FROM ${bossSchema}.job WHERE name = $1`, [queue]);
      assert.equal(committed.rows[0].count, "1");
    });

    await t.test("transactional worker ilk hatada etkiyi geri alır, tekrarında bir kez yazar", async () => {
      const queue = `ip03_worker_${suffix}`;
      await boss.createQueue(queue);
      let attempts = 0;
      const workerId = await boss.work(queue, { transactional: true, pollingIntervalSeconds: 1 }, async (_jobs, tx) => {
        attempts += 1;
        await tx.executeSql(`INSERT INTO ${probeSchema}.effects (event_key, amount) VALUES ($1, $2)`, ["worker-once", 1]);
        if (attempts === 1) throw new Error("sentetik worker hatası");
      });
      const jobId = await boss.send(queue, { kind: "worker" }, { retryLimit: 1, retryDelay: 1 });
      assert.ok(jobId);
      await waitUntil(async () => attempts >= 1);
      const first = await pool.query<{ count: string }>(`SELECT count(*)::text AS count FROM ${probeSchema}.effects WHERE event_key = 'worker-once'`);
      assert.equal(first.rows[0].count, "0");
      await waitUntil(async () => (await boss.getJobById(queue, jobId))?.state === "completed", 20_000);
      await boss.offWork(workerId);
      assert.equal(attempts, 2);
      const final = await pool.query<{ count: string }>(`SELECT count(*)::text AS count FROM ${probeSchema}.effects WHERE event_key = 'worker-once'`);
      assert.equal(final.rows[0].count, "1");
      assert.equal(bossErrors.length, 0);
    });
  } finally {
    await cleanup();
  }
});
