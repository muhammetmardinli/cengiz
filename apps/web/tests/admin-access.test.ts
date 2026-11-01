import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { randomBytes, randomUUID } from "node:crypto";
import { join } from "node:path";
import { test } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { createStaffService, type StaffRole } from "@cengiz/auth";
import { loadDatabaseUrls, projectRoot, serverEnvironment } from "@cengiz/config";
import { initialStoreSettings, publicStoreSettings } from "@cengiz/config/store";
import { createDatabaseClient, stores, storeConfigVersions, user, account, session, staffMembers, staffSessionAssurance, auditEvents } from "@cengiz/db";

test("IP-07 production pages enforce real DB sessions, MFA, role and store boundaries", { timeout: 180_000 }, async (t) => {
  const client = createDatabaseClient("test"); const cleanup = createDatabaseClient("test", "migration"); const urls = loadDatabaseUrls();
  const secret = randomBytes(32).toString("hex"); const code = `ip07-${randomUUID()}`;
  const [store] = await client.db.insert(stores).values({ code, name: "IP07 örnek test mağazası" }).returning();
  const [otherStore] = await client.db.insert(stores).values({ code: `${code}-other`, name: "IP07 diğer mağaza" }).returning();
  const ids: string[] = []; const listener = createServer(); await new Promise<void>((done) => listener.listen(0, "127.0.0.1", done));
  const port = (listener.address() as { port: number }).port; await new Promise<void>((done) => listener.close(() => done()));
  const origin = `http://127.0.0.1:${port}`;
  const configuration = initialStoreSettings(store.name, origin); configuration.company.legalName = "Private company HTTP fixture"; configuration.company.address = "Private address HTTP fixture";
  await client.db.insert(storeConfigVersions).values({ storeId: store.id, version: 1, publicSettings: publicStoreSettings(configuration), privateSettings: { company: configuration.company, contact: configuration.contact, allowedOrigins: configuration.allowedOrigins } });
  const require = createRequire(join(projectRoot(), "apps/web/package.json"));
  const child = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: join(projectRoot(), "apps/web"), stdio: "ignore",
    env: { ...serverEnvironment(), ...process.env, NODE_ENV: "production", DATABASE_URL: urls.get("test", "application"), MIGRATION_DATABASE_URL: urls.get("test", "migration"), TEST_DATABASE_URL: urls.get("development", "application"), TEST_MIGRATION_DATABASE_URL: urls.get("development", "migration"), AUTH_SECRET: secret, STORE_CODE: code, APP_ORIGIN: origin, INTEGRATIONS_MODE: "local", INTEGRATION_ENCRYPTION_KEY: randomBytes(32).toString("hex"), NEXT_TELEMETRY_DISABLED: "1" },
  });
  const serviceFor = (storeId: string) => createStaffService({ client, storeId, secret, baseURL: origin, sendMail: async () => {} });
  async function fixture(role: StaffRole, targetStore = store.id) {
    const id = randomUUID(); ids.push(id); const password = randomBytes(20).toString("hex");
    const email = `${id}@example.invalid`;
    await client.db.insert(user).values({ id, email, name: `Örnek ${role}`, emailVerified: true });
    await client.db.insert(account).values({ id: randomUUID(), userId: id, accountId: id, providerId: "credential", password: await hashPassword(password) });
    await client.db.insert(staffMembers).values({ storeId: targetStore, userId: id, role });
    const service = serviceFor(targetStore);
    const response = await service.handleAuth(new Request(`${origin}/api/auth/sign-in/email`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ email, password }) }));
    assert.equal(response.status, 200);
    const cookie = response.headers.getSetCookie().map((entry) => entry.split(";")[0]).join("; ");
    const [active] = await client.db.select().from(session).where(eq(session.userId, id)); assert.ok(active);
    return { id, email, cookie, sessionId: active.id, service };
  }
  async function assure(person: Awaited<ReturnType<typeof fixture>>) {
    // Trusted DB fixture for page authorization, not a substitute for the IP-05 TOTP tests.
    await client.db.update(user).set({ twoFactorEnabled: true }).where(eq(user.id, person.id));
    await client.db.insert(staffSessionAssurance).values({ sessionId: person.sessionId, factor: "totp" });
  }
  async function page(path: string, cookie = "") {
    const response = await fetch(`${origin}${path}`, { headers: cookie ? { cookie } : {}, redirect: "manual", signal: AbortSignal.timeout(25_000) });
    return { status: response.status, headers: response.headers, body: await response.text() };
  }
  function requiresLogin(result: Awaited<ReturnType<typeof page>>) {
    const redirected = [303, 307, 308].includes(result.status) && result.headers.get("location")?.includes("/yonetim/giris");
    const streamed = result.status === 200 && /(?:http-equiv="refresh"|NEXT_REDIRECT)/.test(result.body) && result.body.includes("/yonetim/giris");
    assert.ok(redirected || streamed, "Protected page must require login");
    assert.ok(!result.body.includes(store.name));
  }
  try {
    let ready = false;
    for (let attempt = 0; attempt < 80 && child.exitCode === null; attempt++) {
      try { if ((await fetch(`${origin}/api/health`, { signal: AbortSignal.timeout(1500) })).ok) { ready = true; break; } } catch {}
      await new Promise((done) => setTimeout(done, 500));
    }
    assert.ok(ready, "Production test server did not start");
    const owner = await fixture("owner"); const employee = await fixture("employee"); const foreign = await fixture("employee", otherStore.id);
    await t.test("anonymous and password-only sessions cannot render the panel", async () => {
      requiresLogin(await page("/yonetim")); requiresLogin(await page("/yonetim", owner.cookie));
    });
    await assure(owner); await assure(employee); await assure(foreign);
    await t.test("owner sees actual store context, production has no sample sales", async () => {
      const result = await page("/yonetim", owner.cookie); assert.equal(result.status, 200); assert.match(result.body, /Genel bakış/); assert.ok(result.body.includes(store.name));
      assert.match(result.body, /Net ürün satışı/); assert.ok(!result.body.includes("ORNEK-1084")); assert.ok(!result.body.includes("Pamuklu basic tişört"));
      assert.match(result.headers.get("cache-control") ?? "", /no-store/);
      const context = await owner.service.panelContext(new Headers({ cookie: owner.cookie })); assert.equal(context.storeId, store.id); assert.equal(context.email, owner.email);
    });
    await t.test("employee response contains no finance cards or other person's identity", async () => {
      const result = await page("/yonetim", employee.cookie); assert.equal(result.status, 200); assert.match(result.body, /Hazırlanacak/);
      assert.ok(!result.body.includes("Net ürün satışı")); assert.ok(!result.body.includes("İade edilen tutar")); assert.ok(!result.body.includes(owner.email));
      assert.ok(!result.body.includes('\\"money\\":true'));
      const payments = await page("/yonetim/odemeler", employee.cookie); assert.ok(payments.body.includes("Bu sayfa için yetkiniz yok"));
      const createProduct = await page("/yonetim/urunler/yeni", employee.cookie); assert.ok(createProduct.body.includes("Bu sayfa için yetkiniz yok"));
    });
    await t.test("settings and team pages use permission gates and private data stays owner-only", async () => {
      const ownerSettings = await page("/yonetim/ayarlar", owner.cookie); assert.equal(ownerSettings.status, 200); assert.ok(ownerSettings.body.includes(configuration.company.address));
      for (const path of ["/yonetim/ayarlar", "/yonetim/ayarlar/baglantilar", "/yonetim/ayarlar/ekip", "/yonetim/ayarlar/sistem", "/yonetim/islem-gecmisi"]) {
        const denied = await page(path, employee.cookie); assert.ok(denied.body.includes("Bu sayfa için yetkiniz yok")); assert.ok(!denied.body.includes(configuration.company.address));
      }
      const settingsApi = await page("/api/settings", employee.cookie); assert.equal(settingsApi.status, 403); assert.ok(!settingsApi.body.includes(configuration.company.address));
      const membersApi = await page("/api/admin/members", employee.cookie); assert.equal(membersApi.status, 403);
      const currentOwner = await page("/yonetim", owner.cookie); assert.ok(!currentOwner.body.includes(configuration.company.address));
    });
    await t.test("different-store, revoked and expired sessions lose page access", async () => {
      requiresLogin(await page("/yonetim", foreign.cookie));
      await client.db.delete(session).where(eq(session.id, employee.sessionId)); requiresLogin(await page("/yonetim", employee.cookie));
      await client.db.update(session).set({ expiresAt: new Date(Date.now() - 60_000) }).where(eq(session.id, owner.sessionId)); requiresLogin(await page("/yonetim", owner.cookie));
    });
  } finally {
    const exited = new Promise<void>((done) => child.once("exit", () => done())); child.kill(); await Promise.race([exited, new Promise((done) => setTimeout(done, 3000))]);
    if (ids.length) { await cleanup.db.delete(session).where(inArray(session.userId, ids)); await cleanup.db.delete(staffMembers).where(inArray(staffMembers.userId, ids)); await cleanup.db.delete(account).where(inArray(account.userId, ids)); await cleanup.db.delete(user).where(inArray(user.id, ids)); }
    await cleanup.db.delete(auditEvents).where(inArray(auditEvents.storeId, [store.id, otherStore.id]));
    await cleanup.db.delete(storeConfigVersions).where(inArray(storeConfigVersions.storeId, [store.id, otherStore.id]));
    await cleanup.db.delete(stores).where(inArray(stores.id, [store.id, otherStore.id]));
    await client.close(); await cleanup.close();
  }
});
