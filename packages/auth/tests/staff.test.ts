import assert from "node:assert/strict";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { createDatabaseClient, stores, staffInvitations, staffMembers, staffReauth, staffSessionAssurance, rateLimit, user, account, auditEvents, session } from "@cengiz/db";
import { hashPassword } from "better-auth/crypto";
import { createStaffService, permissionsFor, type AuthMessage } from "../src/index";

const origin = "http://127.0.0.1:3000";
function otp(uri: string, offset = 0) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const secret = new URL(uri).searchParams.get("secret")!;
  let bits = "";
  for (const char of secret.replaceAll("=", "")) bits += alphabet.indexOf(char).toString(2).padStart(5, "0");
  const bytes = Buffer.from(bits.match(/.{8}/g)!.map((entry) => parseInt(entry, 2)));
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + offset));
  const digest = createHmac("sha1", bytes).update(counter).digest();
  return ((digest.readUInt32BE(digest[digest.length - 1] & 15) & 0x7fffffff) % 1_000_000).toString().padStart(6, "0");
}

test("IP-05 gerçek DB üzerinde yönetici güvenliği", async (t) => {
  const client = createDatabaseClient("test");
  const cleanup = createDatabaseClient("test", "migration");
  await client.db.delete(rateLimit);
  const [store] = await client.db.insert(stores).values({ code: `auth-${randomUUID()}`, name: "Kimlik testi" }).returning();
  const [otherStore] = await client.db.insert(stores).values({ code: `auth-${randomUUID()}`, name: "Diğer mağaza" }).returning();
  const messages: AuthMessage[] = [];
  const secret = randomBytes(32).toString("hex");
  const service = createStaffService({ client, storeId: store.id, secret, baseURL: origin, sendMail: async (message) => { messages.push(message); } });
  const other = createStaffService({ client, storeId: otherStore.id, secret, baseURL: origin, sendMail: async () => {} });
  const emails: string[] = [];
  const browser = () => {
    const cookies = new Map<string, string>();
    const headers = () => new Headers({ origin, "content-type": "application/json", cookie: [...cookies].map(([key, value]) => `${key}=${value}`).join("; ") });
    const call = async (kind: "auth" | "admin", path: string, body?: object, customOrigin?: string) => {
      const h = headers(); if (customOrigin) h.set("origin", customOrigin);
      const response = await (kind === "auth" ? service.handleAuth : service.handleAdmin)(new Request(`${origin}/api/${kind}/${path}`, { method: body ? "POST" : "GET", headers: h, body: body ? JSON.stringify(body) : undefined }));
      for (const cookie of response.headers.getSetCookie()) { const pair = cookie.split(";")[0]; const i = pair.indexOf("="); cookies.set(pair.slice(0, i), pair.slice(i + 1)); }
      return { status: response.status, data: await response.json() as Record<string, unknown>, headers: response.headers };
    };
    return { call, headers };
  };
  const makeEmail = () => { const email = `auth-${randomUUID()}@example.invalid`; emails.push(email); return email; };
  const password = randomBytes(18).toString("hex");
  const ownerEmail = makeEmail();
  const owner = browser();
  let ownerUri = "";
  const ownerUsedCodes = new Set<string>();
  const freshOwnerCode = () => {
    const code = [0, 1, -1].map((offset) => otp(ownerUri, offset)).find((value) => !ownerUsedCodes.has(value));
    assert.ok(code); ownerUsedCodes.add(code); return code;
  };
  let backupCodes: string[] = [];
  let employeeId = "";
  const employee = browser();
  const employeeEmail = makeEmail();
  const tokenFromLastMail = () => new URL(messages[messages.length - 1].url).hash.split("=")[1];
  try {
    await t.test("anonim istek ve açık sahip kaydı reddedilir; roller ayrı izinler taşır", async () => {
      assert.equal((await owner.call("admin", "session")).status, 401);
      assert.equal((await owner.call("auth", "sign-up/email", { email: ownerEmail, password, name: "Saldırı" })).status, 404);
      assert.equal((await owner.call("auth", "sign-in/email", { email: ownerEmail, password }, "https://invalid.example")).status, 403);
      for (const permission of ["cost.read", "refund.issue", "customers.export", "staff.manage"] as const) assert.equal(permissionsFor("admin").has(permission), false);
      assert.equal(permissionsFor("manager").has("finance.read"), false);
      assert.equal(permissionsFor("employee").has("stock.adjust"), false);
      assert.throws(() => permissionsFor("employee", ["roles.manage"]));
    });
    await t.test("kontrollü sahip daveti bir kez etkinleşir, token diğer mağazada kullanılamaz", async () => {
      await service.bootstrapOwner({ email: ownerEmail, name: "Test sahibi" });
      await assert.rejects(service.bootstrapOwner({ email: ownerEmail, name: "Tekrar" }));
      const token = tokenFromLastMail();
      const wrongStore = await other.handleAdmin(new Request(`${origin}/api/admin/invitations/accept`, { method: "POST", headers: owner.headers(), body: JSON.stringify({ token, password }) }));
      assert.equal(wrongStore.status, 400);
      assert.equal((await owner.call("admin", "invitations/accept", { token, password })).status, 200);
      assert.equal((await owner.call("admin", "invitations/accept", { token, password })).status, 400);
    });
    await t.test("parola tek başına yönetici erişimi vermez; TOTP ve oturum güvencesi gerekir", async () => {
      const login = await owner.call("auth", "sign-in/email", { email: ownerEmail, password });
      assert.equal(login.status, 200);
      assert.ok(login.headers.getSetCookie().some((value) => value.includes("HttpOnly") && value.includes("SameSite=Lax")));
      const denied = await owner.call("admin", "session");
      assert.equal(denied.data.error, "MFA_REQUIRED");
      const setup = await owner.call("auth", "two-factor/enable", { password });
      assert.equal(setup.status, 200);
      ownerUri = setup.data.totpURI as string; backupCodes = setup.data.backupCodes as string[];
      const enrolledCode = freshOwnerCode();
      assert.equal((await owner.call("auth", "two-factor/verify-totp", { code: enrolledCode })).status, 200);
      assert.equal((await owner.call("admin", "session")).status, 200);
      const replay = await owner.call("auth", "two-factor/verify-totp", { code: enrolledCode });
      assert.equal(replay.status, 409);
      assert.equal(replay.data.error, "MFA_CODE_REUSED");
      assert.equal((await owner.call("auth", "two-factor/disable", { password })).status, 404);
      await assert.rejects(service.requireStaff(owner.headers(), undefined, otherStore.id));
      const current = await service.requireStaff(owner.headers());
      await client.db.delete(staffSessionAssurance).where(eq(staffSessionAssurance.sessionId, current.sessionId));
      assert.equal((await owner.call("admin", "session")).data.error, "MFA_REQUIRED");
      assert.equal((await owner.call("auth", "two-factor/get-totp-uri", { password })).status, 403);
      await client.db.insert(staffSessionAssurance).values({ sessionId: current.sessionId, factor: "totp" });
    });
    await t.test("IP-30: full pool transaction rechecks reuse signed proof and still enforce current MFA", async () => {
      const requests = Array.from({ length: 5 }, () => owner.headers());
      for (const headers of requests) await service.requireStaff(headers);
      let entered = 0; let release!: () => void; const ready = new Promise<void>(done => { release = done; });
      await Promise.all(requests.map(headers => client.db.transaction(async tx => {
        if (++entered === 5) release(); await ready;
        const identity = await service.requireStaff(headers, undefined, store.id, tx);
        assert.equal(identity.email, ownerEmail);
      })));
      const headers = owner.headers(), identity = await service.requireStaff(headers); const rollback = Error("rollback assurance check");
      await assert.rejects(client.db.transaction(async tx => {
        await tx.delete(staffSessionAssurance).where(eq(staffSessionAssurance.sessionId, identity.sessionId));
        await assert.rejects(service.requireStaff(headers, undefined, store.id, tx), /MFA_REQUIRED/);
        throw rollback;
      }), error => error === rollback);
      headers.set("cookie", "invalid=changed");
      await assert.rejects(client.db.transaction(tx => service.requireStaff(headers, undefined, store.id, tx)), /AUTHENTICATION_REQUIRED/);
    });
    await t.test("davetle eleman etkinleşir; rol yükseltme ve finans izinleri reddedilir", async () => {
      assert.equal((await owner.call("admin", "invitations", { email: employeeEmail, name: "Eleman", role: "employee" })).status, 201);
      const token = tokenFromLastMail();
      assert.equal((await employee.call("admin", "invitations/accept", { token, password })).status, 200);
      assert.equal((await employee.call("auth", "sign-in/email", { email: employeeEmail, password })).status, 200);
      const oldPasswordSession = browser();
      assert.equal((await oldPasswordSession.call("auth", "sign-in/email", { email: employeeEmail, password })).status, 200);
      const setup = await employee.call("auth", "two-factor/enable", { password });
      assert.equal((await employee.call("auth", "two-factor/verify-totp", { code: otp(setup.data.totpURI as string) })).status, 200);
      assert.equal((await oldPasswordSession.call("admin", "session")).status, 401);
      employeeId = (await employee.call("admin", "session")).data.memberId as string;
      for (const permission of ["refund.issue", "cost.read", "customers.export", "stock.adjust"] as const) await assert.rejects(service.requireStaff(employee.headers(), permission));
      assert.equal((await employee.call("admin", "invitations", { email: makeEmail(), name: "Yetkisiz", role: "owner" })).status, 403);
      const command = { action: "member.update", memberId: employeeId, version: 1, role: "owner", status: "active", permissions: [] };
      assert.equal((await employee.call("admin", "members/change", { command, reauthToken: randomBytes(32).toString("base64url") })).status, 403);
    });
    await t.test("oturum sonlanma anı PG saat dilimi değişince korunur", async () => {
      const identity = await service.requireStaff(owner.headers());
      const connection = await client.pool.connect();
      try {
        await connection.query("SET TIME ZONE 'UTC'");
        const utc = await connection.query<{ expires_at: Date }>("SELECT expires_at FROM auth_session WHERE id = $1", [identity.sessionId]);
        await connection.query("SET TIME ZONE 'Europe/Istanbul'");
        const local = await connection.query<{ expires_at: Date }>("SELECT expires_at FROM auth_session WHERE id = $1", [identity.sessionId]);
        assert.equal(utc.rows[0].expires_at.toISOString(), local.rows[0].expires_at.toISOString());
      } finally { await connection.query("RESET TIME ZONE"); connection.release(); }
    });
    await t.test("kurtarma kodu tek kullanımlı; iptal edilen oturum tekrar çalışmaz", async () => {
      const recovery = browser();
      const signIn = await recovery.call("auth", "sign-in/email", { email: ownerEmail, password });
      assert.equal(signIn.data.twoFactorRedirect, true);
      assert.equal((await recovery.call("admin", "session")).status, 401);
      assert.equal((await recovery.call("auth", "two-factor/verify-backup-code", { code: backupCodes[0] })).status, 200);
      assert.equal((await recovery.call("admin", "session")).status, 200);
      const list = await recovery.call("admin", "sessions");
      const entries = list.data as unknown as { id: string; current: boolean }[];
      assert.equal(JSON.stringify(entries).includes('"token"'), false);
      const current = entries.find((entry) => entry.current)!;
      assert.equal((await recovery.call("admin", "sessions/revoke", { id: current.id })).status, 200);
      assert.equal((await recovery.call("admin", "session")).status, 401);
      await recovery.call("auth", "sign-in/email", { email: ownerEmail, password });
      assert.equal((await recovery.call("auth", "two-factor/verify-backup-code", { code: backupCodes[0] })).status, 401);
      const contenders = [browser(), browser()];
      for (const contender of contenders) await contender.call("auth", "sign-in/email", { email: ownerEmail, password });
      const outcomes = await Promise.all(contenders.map((contender) => contender.call("auth", "two-factor/verify-backup-code", { code: backupCodes[1] })));
      assert.equal(outcomes.filter((result) => result.status === 200).length, 1);
    });
    await t.test("yeniden doğrulama işlem içeriğine bağlıdır ve erişim kaldırma tüm oturumları iptal eder", async () => {
      const command = { action: "member.update", memberId: employeeId, version: 1, role: "employee", status: "disabled", permissions: [] };
      const grant = await owner.call("admin", "reauthenticate", { password, code: freshOwnerCode(), command });
      assert.equal(grant.status, 200);
      const hash = createHash("sha256").update(grant.data.token as string).digest("hex");
      await client.db.update(staffReauth).set({ expiresAt: new Date(0) }).where(eq(staffReauth.tokenHash, hash));
      assert.equal((await owner.call("admin", "members/change", { command, reauthToken: grant.data.token })).status, 401);
      await client.db.update(staffReauth).set({ expiresAt: new Date(Date.now() + 300_000) }).where(eq(staffReauth.tokenHash, hash));
      assert.equal((await owner.call("admin", "members/change", { command: { ...command, role: "admin" }, reauthToken: grant.data.token })).status, 401);
      assert.equal((await owner.call("admin", "members/change", { command, reauthToken: grant.data.token })).status, 200);
      assert.equal((await employee.call("admin", "session")).status, 401);
      assert.equal((await owner.call("admin", "members/change", { command, reauthToken: grant.data.token })).status, 409);
    });
    await t.test("son sahip devre dışı bırakılamaz", async () => {
      const identity = await owner.call("admin", "session");
      const command = { action: "member.update", memberId: identity.data.memberId, version: 1, role: "owner", status: "disabled", permissions: [] };
      const grant = await owner.call("admin", "reauthenticate", { password, code: freshOwnerCode(), command });
      assert.equal(grant.status, 200);
      const rejected = await owner.call("admin", "members/change", { command, reauthToken: grant.data.token });
      assert.equal(rejected.status, 409);
      assert.equal(rejected.data.error, "LAST_OWNER_PROTECTED");
      assert.equal((await owner.call("admin", "session")).status, 200);
    });
    await t.test("süresi dolmuş davet etkinleşmez ve başka kullanıcının oturumu iptal edilemez", async () => {
      const email = makeEmail();
      assert.equal((await owner.call("admin", "invitations", { email, name: "Süre testi", role: "employee" })).status, 201);
      const token = tokenFromLastMail();
      await client.db.update(staffInvitations).set({ expiresAt: new Date(0) }).where(eq(staffInvitations.email, email));
      assert.equal((await employee.call("admin", "invitations/accept", { token, password })).status, 400);
      const [foreign] = await client.db.insert(session).values({ id: randomUUID(), userId: (await client.db.select().from(user).where(eq(user.email, employeeEmail)))[0].id, token: randomUUID(), expiresAt: new Date(Date.now() + 60_000) }).returning();
      assert.equal((await owner.call("admin", "sessions/revoke", { id: foreign.id })).status, 403);
    });
    await t.test("müşteri kimliği staff erişimi vermez; giriş denemeleri sınırlandırılır", async () => {
      const email = makeEmail(); const id = randomUUID();
      await client.db.insert(user).values({ id, name: "Müşteri", email, emailVerified: true });
      await client.db.insert(account).values({ id: randomUUID(), userId: id, accountId: id, providerId: "credential", password: await hashPassword(password) });
      const customer = browser();
      assert.equal((await customer.call("auth", "sign-in/email", { email, password })).status, 401);
      assert.equal((await customer.call("admin", "session")).status, 401);
      for (let i = 0; i < 5; i++) await customer.call("auth", "sign-in/email", { email: "missing@example.invalid", password });
      assert.equal((await customer.call("auth", "sign-in/email", { email: "missing@example.invalid", password })).status, 429);
    });
    await t.test("parola kurtarma tokenı tek kullanımlı ve oturumları iptal eder; audit sır içermez", async () => {
      const requested = await owner.call("auth", "request-password-reset", { email: ownerEmail, redirectTo: `${origin}/yonetim/giris` });
      assert.equal(requested.status, 200);
      const resetMessage = messages.filter((message) => message.kind === "password-reset").at(-1)!;
      const token = new URLSearchParams(new URL(resetMessage.url).hash.slice(1)).get("reset")!;
      const newPassword = randomBytes(18).toString("hex");
      assert.equal((await owner.call("auth", "reset-password", { token, newPassword })).status, 200);
      assert.equal((await owner.call("admin", "session")).status, 401);
      assert.equal((await owner.call("auth", "reset-password", { token, newPassword })).status, 401);
      const records = await client.db.select().from(auditEvents).where(eq(auditEvents.storeId, store.id));
      const text = JSON.stringify(records);
      for (const sensitive of [password, newPassword, token, backupCodes[0], ownerEmail]) assert.equal(text.includes(sensitive), false);
      assert.ok(records.every((record) => record.correlationId));
    });
    await t.test("iki sahip eşzamanlı kendisini kaldırsa da son aktif sahip korunur", async () => {
      // Önkoşul olarak iki sahipli bir durumu kur; giriş ve yeniden doğrulama gerçek API'den geçer.
      await client.db.update(staffMembers).set({ role: "admin" }).where(eq(staffMembers.storeId, store.id));
      const owners = [];
      for (let i = 0; i < 2; i++) {
        const email = makeEmail(); const id = randomUUID();
        await client.db.insert(user).values({ id, name: "Yarış sahibi", email, emailVerified: true });
        await client.db.insert(account).values({ id: randomUUID(), userId: id, accountId: id, providerId: "credential", password: await hashPassword(password) });
        const [member] = await client.db.insert(staffMembers).values({ storeId: store.id, userId: id, role: "owner" }).returning();
        const participant = browser();
        await participant.call("auth", "sign-in/email", { email, password });
        const setup = await participant.call("auth", "two-factor/enable", { password });
        const uri = setup.data.totpURI as string;
        assert.equal((await participant.call("auth", "two-factor/verify-totp", { code: otp(uri) })).status, 200);
        const command = { action: "member.update", memberId: member.id, version: 1, role: "owner", status: "disabled", permissions: [] };
        const grant = await participant.call("admin", "reauthenticate", { password, code: otp(uri, 1), command });
        assert.equal(grant.status, 200);
        owners.push({ participant, command, grant });
      }
      const outcomes = await Promise.all(owners.map(({ participant, command, grant }) => participant.call("admin", "members/change", { command, reauthToken: grant.data.token })));
      assert.deepEqual(outcomes.map((result) => result.status).sort(), [200, 409]);
      const active = await client.db.select().from(staffMembers).where(eq(staffMembers.storeId, store.id));
      assert.equal(active.filter((member) => member.role === "owner" && member.status === "active").length, 1);
    });
  } finally {
    const people = await client.db.select({ id: user.id }).from(user).where(inArray(user.email, emails));
    await cleanup.db.delete(auditEvents).where(inArray(auditEvents.storeId, [store.id, otherStore.id]));
    await client.db.delete(staffInvitations).where(inArray(staffInvitations.storeId, [store.id, otherStore.id]));
    await client.db.delete(staffMembers).where(inArray(staffMembers.storeId, [store.id, otherStore.id]));
    if (people.length) { await client.db.delete(session).where(inArray(session.userId, people.map((person) => person.id))); await client.db.delete(user).where(inArray(user.id, people.map((person) => person.id))); }
    await client.db.delete(stores).where(inArray(stores.id, [store.id, otherStore.id]));
    await client.db.delete(rateLimit);
    await Promise.all([client.close(), cleanup.close()]);
  }
});
