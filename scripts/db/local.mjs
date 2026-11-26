import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, appendFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const stateDir = join(rootDir, "local-data");
const dataDir = join(stateDir, "postgres");
const envPath = join(rootDir, ".env.local");
const logPath = join(stateDir, "postgres.log");
const port = 5432;
const command = process.argv[2] ?? "status";
const requireConfig = createRequire(join(rootDir, "packages/config/package.json"));
const requireDb = createRequire(join(rootDir, "packages/db/package.json"));
const { parse } = requireConfig("dotenv");
const { Client } = requireDb("pg");

const candidates = [
  process.env.PG_BIN,
  "C:\\Program Files (x86)\\PostgreSQL\\17\\bin",
  "C:\\Program Files\\PostgreSQL\\17\\bin",
].filter(Boolean);
const pgBin = candidates.find((candidate) => existsSync(join(candidate, "pg_ctl.exe")));
if (!pgBin) throw new Error("PostgreSQL 17 ikilileri bulunamadı; PG_BIN tanımlayın");

function pgTool(name, args, options = {}) {
  return spawnSync(join(pgBin, `${name}.exe`), args, {
    encoding: "utf8",
    windowsHide: true,
    ...options,
  });
}

function mustRun(name, args, options) {
  const result = pgTool(name, args, options);
  if (result.error || result.status !== 0) {
    const details = (result.stderr || result.stdout || result.error?.message || "bilinmeyen hata").trim();
    throw new Error(`${name} başarısız: ${details}`);
  }
  return (result.stdout || "").trim();
}

function restrictWindowsAcl(target, directory) {
  if (process.platform !== "win32") return;
  const identity = spawnSync("whoami.exe", ["/user", "/fo", "csv", "/nh"], { encoding: "utf8", windowsHide: true });
  const sid = identity.stdout?.match(/S-1-\d+(?:-\d+)+/)?.[0];
  if (identity.status !== 0 || !sid) throw new Error("Geçerli Windows kullanıcı SID'si belirlenemedi");
  const permission = directory ? ":(OI)(CI)F" : ":F";
  const result = spawnSync("icacls.exe", [
    target,
    "/inheritance:r",
    "/grant:r",
    `*${sid}${permission}`,
    `*S-1-5-18${permission}`,
    `*S-1-5-32-544${permission}`,
  ], { encoding: "utf8", windowsHide: true });
  if (result.status !== 0) throw new Error(`Windows dosya izinleri daraltılamadı: ${target}`);
}

function readLocalEnv() {
  if (!existsSync(envPath)) throw new Error(".env.local yok; önce npm run db:init çalıştırın");
  const values = parse(readFileSync(envPath, "utf8"));
  for (const key of ["PG_ADMIN_URL", "DATABASE_URL", "TEST_DATABASE_URL", "MIGRATION_DATABASE_URL", "TEST_MIGRATION_DATABASE_URL"]) {
    if (!values[key]) throw new Error(`.env.local içinde ${key} eksik`);
  }
  const expected = {
    PG_ADMIN_URL: ["cengiz_admin", "postgres"],
    DATABASE_URL: ["cengiz_app", "cengiz_dev"],
    TEST_DATABASE_URL: ["cengiz_app", "cengiz_test"],
    MIGRATION_DATABASE_URL: ["cengiz_migrator", "cengiz_dev"],
    TEST_MIGRATION_DATABASE_URL: ["cengiz_migrator", "cengiz_test"],
  };
  for (const [key, [user, database]] of Object.entries(expected)) {
    const url = new URL(values[key]);
    if (
      url.protocol !== "postgresql:" ||
      url.hostname !== "127.0.0.1" ||
      url.port !== String(port) ||
      url.username !== user ||
      url.pathname !== `/${database}` ||
      url.search !== "" ||
      url.hash !== "" ||
      !/^[a-f0-9]{64}$/.test(url.password)
    ) {
      throw new Error(`Yerel ${key} beklenen proje rolü/adresiyle eşleşmiyor`);
    }
  }
  return values;
}

function clusterExists() {
  return existsSync(join(dataDir, "PG_VERSION"));
}

function isRunning() {
  return clusterExists() && pgTool("pg_ctl", ["-D", dataDir, "status"]).status === 0;
}

function start() {
  if (!clusterExists()) throw new Error("Proje PostgreSQL kümesi yok; önce npm run db:init çalıştırın");
  if (readFileSync(join(dataDir, "PG_VERSION"), "utf8").trim() !== "17") {
    throw new Error("Proje veri kümesi PostgreSQL 17 ile uyumlu değil");
  }
  if (!isRunning()) {
    mustRun("pg_ctl", ["-D", dataDir, "-l", logPath, "-w", "start"], { stdio: "ignore" });
  }
  const ready = pgTool("pg_isready", ["-h", "127.0.0.1", "-p", String(port)]);
  if (ready.status !== 0) throw new Error("Proje PostgreSQL kümesi 127.0.0.1:5432 üzerinde hazır değil");
  console.log("Proje PostgreSQL kümesi 127.0.0.1:5432 üzerinde hazır.");
}

function stop() {
  if (!clusterExists()) throw new Error("Proje PostgreSQL kümesi yok");
  if (isRunning()) {
    mustRun("pg_ctl", ["-D", dataDir, "-m", "fast", "-w", "stop"], { stdio: "ignore" });
  }
  console.log("Proje PostgreSQL kümesi durduruldu.");
}

function status() {
  if (!clusterExists()) {
    console.log("Proje PostgreSQL kümesi henüz kurulmadı.");
    return;
  }
  console.log(isRunning() ? "Proje PostgreSQL kümesi çalışıyor." : "Proje PostgreSQL kümesi kapalı.");
}

function createLocalEnv() {
  if (existsSync(envPath)) {
    restrictWindowsAcl(envPath, false);
    return readLocalEnv();
  }
  const adminPassword = randomBytes(32).toString("hex");
  const migratorPassword = randomBytes(32).toString("hex");
  const appPassword = randomBytes(32).toString("hex");
  const host = `127.0.0.1:${port}`;
  const values = {
    PG_ADMIN_URL: `postgresql://cengiz_admin:${adminPassword}@${host}/postgres`,
    MIGRATION_DATABASE_URL: `postgresql://cengiz_migrator:${migratorPassword}@${host}/cengiz_dev`,
    TEST_MIGRATION_DATABASE_URL: `postgresql://cengiz_migrator:${migratorPassword}@${host}/cengiz_test`,
    DATABASE_URL: `postgresql://cengiz_app:${appPassword}@${host}/cengiz_dev`,
    TEST_DATABASE_URL: `postgresql://cengiz_app:${appPassword}@${host}/cengiz_test`,
  };
  writeFileSync(envPath, Object.entries(values).map(([key, value]) => `${key}=${value}`).join("\n") + "\n", {
    flag: "wx",
    mode: 0o600,
  });
  restrictWindowsAcl(envPath, false);
  return values;
}

async function withClient(connectionString, action) {
  const client = new Client({ connectionString, connectionTimeoutMillis: 5_000 });
  await client.connect();
  try {
    return await action(client);
  } finally {
    await client.end();
  }
}

async function ensureRole(admin, name, password) {
  const result = await admin.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [name]);
  if (result.rowCount === 0) {
    await admin.query(`CREATE ROLE ${name} LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION`);
  }
}

async function ensureDatabase(admin, name) {
  const result = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
  if (result.rowCount === 0) {
    await admin.query(`CREATE DATABASE ${name} OWNER cengiz_migrator ENCODING 'UTF8' TEMPLATE template0`);
  }
  await admin.query(`REVOKE CONNECT ON DATABASE ${name} FROM PUBLIC`);
  await admin.query(`GRANT CONNECT ON DATABASE ${name} TO cengiz_migrator, cengiz_app`);
}

async function init() {
  if (!clusterExists() && existsSync(dataDir)) {
    throw new Error("Yerel veri dizini var fakat PG_VERSION yok; mevcut dosyalar korunuyor, elle inceleyin");
  }
  mkdirSync(stateDir, { recursive: true });
  restrictWindowsAcl(stateDir, true);
  const values = createLocalEnv();
  if (!clusterExists()) {
    const passwordFile = join(stateDir, `init-password-${randomBytes(8).toString("hex")}`);
    const adminPassword = new URL(values.PG_ADMIN_URL).password;
    writeFileSync(passwordFile, `${adminPassword}\n`, { flag: "wx", mode: 0o600 });
    try {
      mustRun("initdb", ["-D", dataDir, "-U", "cengiz_admin", "-A", "scram-sha-256", "--pwfile", passwordFile, "--locale=C", "--encoding=UTF8", "--no-instructions"]);
    } finally {
      rmSync(passwordFile, { force: true });
    }
    appendFileSync(join(dataDir, "postgresql.conf"), "\nlisten_addresses = '127.0.0.1'\nport = 5432\n");
  }
  start();

  await withClient(values.PG_ADMIN_URL, async (admin) => {
    await ensureRole(admin, "cengiz_migrator", new URL(values.MIGRATION_DATABASE_URL).password);
    await ensureRole(admin, "cengiz_app", new URL(values.DATABASE_URL).password);
    await ensureDatabase(admin, "cengiz_dev");
    await ensureDatabase(admin, "cengiz_test");
  });

  for (const dbName of ["cengiz_dev", "cengiz_test"]) {
    const dbUrl = new URL(values.PG_ADMIN_URL);
    dbUrl.pathname = `/${dbName}`;
    await withClient(dbUrl.toString(), async (admin) => {
      await admin.query("REVOKE ALL ON SCHEMA public FROM PUBLIC");
      await admin.query("GRANT USAGE ON SCHEMA public TO cengiz_app");
      await admin.query("ALTER DEFAULT PRIVILEGES FOR ROLE cengiz_migrator IN SCHEMA public GRANT SELECT, INSERT ON TABLES TO cengiz_app");
    });
  }

  for (const key of ["MIGRATION_DATABASE_URL", "TEST_MIGRATION_DATABASE_URL", "DATABASE_URL", "TEST_DATABASE_URL"]) {
    await withClient(values[key], (client) => client.query("SELECT 1"));
  }
  console.log("Ayrı geliştirme/test veritabanları ve en az yetkili roller hazır. Parolalar yalnız .env.local içinde.");
}

async function grants() {
  if (!clusterExists() || !isRunning()) throw new Error("Proje PostgreSQL kümesi çalışmıyor");
  const values = readLocalEnv();
  for (const dbName of ["cengiz_dev", "cengiz_test"]) {
    const dbUrl = new URL(values.PG_ADMIN_URL);
    dbUrl.pathname = `/${dbName}`;
    await withClient(dbUrl.toString(), async (admin) => {
      await admin.query("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE stores, store_config_versions TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE auth_user, auth_session, auth_account, auth_verification, auth_two_factor, auth_rate_limit, staff_members, staff_invitations, staff_session_assurance, staff_reauth, staff_totp_uses TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE integration_requests, integration_outbox, integration_effects TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE store_connections, store_logos TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE tax_classes, products, product_paths, product_variants, variant_prices TO cengiz_app");
      await admin.query("GRANT SELECT ON TABLE product_search_documents TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE media_assets TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT ON TABLE media_derivatives TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE product_media TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories, category_paths, product_categories, collections, collection_paths, collection_items TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE inventory_balances, inventory_reservations, inventory_reservation_items TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE catalog_transfer_jobs, catalog_transfer_items TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE content_documents, content_navigation, privacy_requests TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE storefront_configs TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT ON TABLE storefront_revisions, storefront_events TO cengiz_app");
      await admin.query("REVOKE UPDATE, DELETE ON TABLE storefront_revisions, storefront_events FROM cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE customer_profiles, customer_addresses, guest_ownership_claims TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE support_tickets, support_messages, admin_notification_reads, transaction_mail_events TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE admin_notifications, admin_notification_settings TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE customer_email_tokens TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE promotions, promotion_assignments, promotion_reservations TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT ON TABLE promotion_usage_events TO cengiz_app");
      await admin.query("GRANT DELETE ON TABLE customer_addresses TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE carts, cart_items, checkout_quotes, checkout_intents TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE orders TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT ON TABLE order_items, order_events TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE payment_attempts, payment_notifications, commerce_outbox, fulfillment_packages, shipments TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT ON TABLE fulfillment_package_items TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE return_requests, return_request_items, refund_requests, reconciliation_cases, invoice_documents TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT, UPDATE ON TABLE support_tickets TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT ON TABLE support_messages, admin_notification_reads, transaction_mail_events TO cengiz_app");
      await admin.query("GRANT SELECT, INSERT ON TABLE refund_request_items, financial_entries TO cengiz_app");
      await admin.query("REVOKE DELETE ON TABLE return_requests, return_request_items, refund_requests, refund_request_items, financial_entries, reconciliation_cases, invoice_documents FROM cengiz_app");
      await admin.query("REVOKE UPDATE ON TABLE refund_request_items, financial_entries FROM cengiz_app");
      await admin.query("REVOKE DELETE ON TABLE payment_attempts, payment_notifications, commerce_outbox, fulfillment_packages, fulfillment_package_items, shipments FROM cengiz_app");
      await admin.query("REVOKE UPDATE, DELETE ON TABLE order_items, order_events FROM cengiz_app");
      await admin.query("GRANT SELECT, INSERT ON TABLE content_revisions, checkout_text_snapshots, consent_decisions TO cengiz_app");
      await admin.query("REVOKE UPDATE, DELETE ON TABLE content_revisions, checkout_text_snapshots, consent_decisions FROM cengiz_app");
      await admin.query("GRANT SELECT, INSERT ON TABLE inventory_movements TO cengiz_app");
      await admin.query("REVOKE UPDATE, DELETE ON TABLE inventory_movements FROM cengiz_app");
      await admin.query("GRANT SELECT, INSERT ON TABLE audit_events TO cengiz_app");
      await admin.query("REVOKE UPDATE, DELETE ON TABLE audit_events FROM cengiz_app");
    });
  }
  console.log("Uygulama rolü tablo izinleri doğrulandı; denetim olayı güncelleme/silme kapalı.");
}

switch (command) {
  case "init":
    await init();
    break;
  case "start":
    start();
    break;
  case "stop":
    stop();
    break;
  case "status":
    status();
    break;
  case "grants":
    await grants();
    break;
  default:
    throw new Error("Kullanım: node scripts/db/local.mjs init|start|stop|status|grants");
}
