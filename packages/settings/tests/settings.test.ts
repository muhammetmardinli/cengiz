import assert from "node:assert/strict";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { and, eq, inArray, sql } from "drizzle-orm";
import sharp from "sharp";
import { hashPassword } from "better-auth/crypto";
import { createStaffService, type AuthMessage } from "@cengiz/auth";
import { projectRoot } from "@cengiz/config";
import { createDatabaseClient, stores, storeConfigVersions, storeConnections, storeLogos, user, account, session, staffMembers, staffSessionAssurance, staffReauth, staffInvitations, auditEvents, integrationOutbox, integrationRequests } from "@cengiz/db";
import { createPublisher, decryptPayload, localFileStorage } from "@cengiz/integrations";
import type { ConnectionCommand, SettingsCommand } from "@cengiz/config/store";
import { createSettingsService } from "../src/service";
import type { ConnectionView, SettingsSnapshot, SystemView } from "../src/contracts";
const origin = "http://127.0.0.1:3000";
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const canonical = (value: unknown): string => value === null || typeof value !== "object" ? JSON.stringify(value) : Array.isArray(value) ? `[${value.map(canonical).join(",")}]` : `{${Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(",")}}`;
function otp(uri: string, offset = 0) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; const secret = new URL(uri).searchParams.get("secret")!;
  const bits = [...secret.replaceAll("=", "")].map((character) => alphabet.indexOf(character).toString(2).padStart(5, "0")).join("");
  const bytes = Buffer.from(bits.match(/.{8}/g)!.map((part) => parseInt(part, 2))); const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + offset)); const signature = createHmac("sha1", bytes).update(counter).digest();
  return ((signature.readUInt32BE(signature[signature.length - 1] & 15) & 0x7fffffff) % 1_000_000).toString().padStart(6, "0");
}
test("IP-08 real PostgreSQL settings, credentials, team and logo boundaries", { timeout: 180_000 }, async (t) => {
  const client = createDatabaseClient("test"); const cleanup = createDatabaseClient("test", "migration");
  const [store] = await client.db.insert(stores).values({ code: `ip08-${randomUUID()}`, name: "IP08 fixture" }).returning();
  const [other] = await client.db.insert(stores).values({ code: `ip08-${randomUUID()}`, name: "Other fixture" }).returning();
  await client.db.insert(storeConfigVersions).values([store, other].map((entry) => ({ storeId: entry.id, version: 1, publicSettings: { currency: "TRY", locale: "tr-TR" } })));
  const ids: string[] = []; const password = randomBytes(20).toString("hex"); const secret = randomBytes(32).toString("hex"); const key = randomBytes(32).toString("hex");
  const messages: AuthMessage[] = []; const parent = resolve(projectRoot(), "local-data/integration-tests"); await mkdir(parent, { recursive: true }); const directory = await mkdtemp(join(parent, "ip08-"));
  const publisher = await createPublisher({ client, encryptionKey: key, logger: () => {} });
  const staff = createStaffService({ client, storeId: store.id, secret, baseURL: origin, sendMail: async (message) => { messages.push(message); }, queueMail: async (tx, message, context) => { messages.push(message); return publisher.enqueueMail(tx, { ...context, message }); } });
  const foreignStaff = createStaffService({ client, storeId: other.id, secret, baseURL: origin, sendMail: async () => {} });
  const settings = createSettingsService({ client, staff, storeId: store.id, baseURL: origin, encryptionKey: key, storage: localFileStorage(directory) });
  const browser = (service = staff) => {
    const cookies = new Map<string, string>();
    const headers = () => new Headers({ origin, "content-type": "application/json", cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join("; ") });
    const request = (kind: string, path: string, body?: unknown, customOrigin?: string) => { const h = headers(); if (customOrigin) h.set("origin", customOrigin); return new Request(`${origin}/api/${kind}${path ? `/${path}` : ""}`, { method: body === undefined ? "GET" : "POST", headers: h, body: body === undefined ? undefined : JSON.stringify(body) }); };
    const call = async <T = Record<string, unknown>>(kind: "auth" | "admin" | "settings", path: string, body?: unknown, customOrigin?: string) => {
      const response = await (kind === "auth" ? service.handleAuth : kind === "admin" ? service.handleAdmin : settings.handle)(request(kind, path, body, customOrigin));
      for (const cookie of response.headers.getSetCookie()) { const pair = cookie.split(";")[0]; const index = pair.indexOf("="); cookies.set(pair.slice(0, index), pair.slice(index + 1)); }
      return { status: response.status, data: await response.json() as T, headers: response.headers };
    };
    return { call, headers, request };
  };
  const owner = browser(); const employee = browser(); const foreign = browser(foreignStaff); const guest = browser();
  let ownerSession = ""; let ownerUri = ""; const usedCodes = new Set<string>();
  const fresh = () => { const code = [0, 1, -1].map((offset) => otp(ownerUri, offset)).find((value) => !usedCodes.has(value)); assert.ok(code); usedCodes.add(code); return code; };
  async function proof(command: object, expiresAt = new Date(Date.now() + 300_000)) {
    // Trusted proof fixture for replay/version/secret tests. Two commands below use actual password + TOTP reauthentication.
    const token = randomBytes(32).toString("base64url"); await client.db.insert(staffReauth).values({ tokenHash: digest(token), sessionId: ownerSession, commandHash: digest(canonical(command)), expiresAt }); return token;
  }
  async function current() { const result = await owner.call<SettingsSnapshot>("settings", ""); assert.equal(result.status, 200); return result.data; }
  async function actor(target: ReturnType<typeof browser>, storeId: string) {
    const id = randomUUID(); ids.push(id); const email = `${id}@example.invalid`;
    await client.db.insert(user).values({ id, name: "Synthetic employee", email, emailVerified: true });
    await client.db.insert(account).values({ id: randomUUID(), userId: id, accountId: id, providerId: "credential", password: await hashPassword(password) });
    const [member] = await client.db.insert(staffMembers).values({ storeId, userId: id, role: "employee" }).returning();
    assert.equal((await target.call("auth", "sign-in/email", { email, password })).status, 200);
    const [active] = await client.db.select().from(session).where(eq(session.userId, id));
    await client.db.update(user).set({ twoFactorEnabled: true }).where(eq(user.id, id)); await client.db.insert(staffSessionAssurance).values({ sessionId: active.id, factor: "totp" });
    return { id, email, memberId: member.id };
  }
  try {
    const ownerEmail = `owner-${randomUUID()}@example.invalid`;
    await staff.bootstrapOwner({ email: ownerEmail, name: "Synthetic owner" }); const token = new URL(messages.at(-1)!.url).hash.split("=")[1];
    assert.equal((await owner.call("admin", "invitations/accept", { token, password })).status, 200);
    ids.push((await client.db.select({ id: user.id }).from(user).where(eq(user.email, ownerEmail)))[0].id);
    assert.equal((await owner.call("auth", "sign-in/email", { email: ownerEmail, password })).status, 200);
    assert.equal((await owner.call("settings", "")).status, 403);
    const enrollment = await owner.call<{ totpURI: string }>("auth", "two-factor/enable", { password }); ownerUri = enrollment.data.totpURI;
    assert.equal((await owner.call("auth", "two-factor/verify-totp", { code: fresh() })).status, 200);
    ownerSession = (await staff.requireStaff(owner.headers())).sessionId;
    const employeeFixture = await actor(employee, store.id); const foreignFixture = await actor(foreign, other.id);
    await t.test("owner-only configuration, origin and store boundaries", async () => {
      assert.equal((await guest.call("settings", "")).status, 401);
      for (const path of ["", "connections", "status"]) { assert.equal((await employee.call("settings", path)).status, 403); assert.equal((await foreign.call("settings", path)).status, 403); }
      assert.equal((await owner.call("settings", "", {}, "https://attacker.example")).status, 403);
      const initial = await current(); assert.equal(initial.version, 1); assert.equal(initial.readyToPublish, false); assert.ok(initial.checklist.some((entry) => !entry.complete));
    });
    await t.test("actual TOTP reauthentication saves immutable private/public snapshots", async () => {
      const initial = await current(); const command: SettingsCommand = { action: "settings.update", version: initial.version, settings: { ...initial.settings, name: "Brand A", modules: ["content"], company: { legalName: "Private company fixture", taxNumber: "1234567890", taxOffice: "Fixture", address: "Private address fixture" }, contact: { email: "business@example.invalid", phone: "+90 555 000 00 00" }, shipping: { ...initial.settings.shipping, tariff: { ...initial.settings.shipping.tariff, version: initial.settings.shipping.tariff.version + 1, method: "desi", desiTiers: [{ upTo: 5, amountMinor: "8900" }] } } } };
      const grant = await owner.call<{ token: string }>("admin", "reauthenticate", { command, password, code: fresh() }); assert.equal(grant.status, 200);
      assert.equal((await owner.call("settings", "", { command: { ...command, settings: { ...command.settings, name: "Tampered" } }, reauthToken: grant.data.token })).status, 401);
      assert.equal((await owner.call("settings", "", { command, reauthToken: grant.data.token })).status, 200);
      const persisted = await current(); assert.equal(persisted.settings.shipping.tariff.method, "desi"); assert.equal(persisted.settings.shipping.tariff.version, 2);
      assert.equal((await owner.call("settings", "", { command, reauthToken: grant.data.token })).status, 409);
      const saved = await current(); assert.equal(saved.version, 2); assert.equal(saved.settings.name, "Brand A"); assert.ok(saved.checklist.find((entry) => entry.id === "company")!.complete); assert.equal(saved.readyToPublish, false);
      const [version] = await client.db.select().from(storeConfigVersions).where(and(eq(storeConfigVersions.storeId, store.id), eq(storeConfigVersions.version, 2)));
      assert.ok(!JSON.stringify(version.publicSettings).includes("Private")); assert.ok(!("allowedOrigins" in version.publicSettings)); assert.ok("company" in version.privateSettings);
      const context = await staff.panelContext(owner.headers()); assert.equal(context.storeName, "Brand A"); assert.deepEqual(context.modules, ["content"]);
      assert.equal((await owner.call("settings", "", { command: { ...command, version: 2, settings: { ...command.settings, allowedOrigins: ["https://other.example.invalid"] } }, reauthToken: "x".repeat(43) })).data.error, "CURRENT_ORIGIN_REQUIRED");
    });
    const apiKey = `synthetic-${randomBytes(20).toString("hex")}`;
    await t.test("remote credentials remain encrypted and unverified, blanks preserve and explicit removal clears", async () => {
      const command: ConnectionCommand = { action: "connection.update", kind: "email", provider: "resend", mode: "test", version: 0, clearCredentials: false, config: { sender: "sender@example.invalid" }, credentials: { apiKey } };
      const grant = await owner.call<{ token: string }>("admin", "reauthenticate", { command, password, code: fresh() }); assert.equal(grant.status, 200);
      assert.equal((await owner.call("settings", "connections", { command, reauthToken: grant.data.token })).status, 200);
      let list = (await owner.call<ConnectionView[]>("settings", "connections")).data; const email = list.find((entry) => entry.kind === "email")!;
      assert.equal(email.status, "saved_unverified"); assert.equal(email.lastCheckedAt, null); assert.equal(email.activeAdapter, "local-mailbox"); assert.ok(!JSON.stringify(list).includes(apiKey));
      let [record] = await client.db.select().from(storeConnections).where(and(eq(storeConnections.storeId, store.id), eq(storeConnections.kind, "email")));
      assert.ok(!JSON.stringify(record).includes(apiKey)); assert.ok((decryptPayload(key, `${store.id}:connection:email:1`, record.secretEnvelope!) as { apiKey: string }).apiKey === apiKey);
      const preserve: ConnectionCommand = { ...command, version: 1, credentials: { apiKey: "" } };
      assert.equal((await owner.call("settings", "connections", { command: preserve, reauthToken: await proof(preserve) })).status, 200);
      [record] = await client.db.select().from(storeConnections).where(and(eq(storeConnections.storeId, store.id), eq(storeConnections.kind, "email")));
      assert.ok((decryptPayload(key, `${store.id}:connection:email:2`, record.secretEnvelope!) as { apiKey: string }).apiKey === apiKey);
      const clear: ConnectionCommand = { ...preserve, version: 2, clearCredentials: true };
      assert.equal((await owner.call("settings", "connections", { command: clear, reauthToken: await proof(clear) })).status, 200);
      list = (await owner.call<ConnectionView[]>("settings", "connections")).data; assert.equal(list.find((entry) => entry.kind === "email")!.hasCredentials, false);
      [record] = await client.db.select().from(storeConnections).where(and(eq(storeConnections.storeId, store.id), eq(storeConnections.kind, "email"))); assert.equal(record.secretEnvelope, null);
      const pay: ConnectionCommand = { action: "connection.update", kind: "payment", provider: "paytr", mode: "live", version: 0, clearCredentials: false, config: { merchantId: "12345" }, credentials: { merchantKey: "synthetic-key", merchantSalt: "synthetic-salt" } };
      assert.equal((await owner.call("settings", "connections", { command: pay, reauthToken: await proof(pay) })).status, 200);
      const payment = (await owner.call<ConnectionView[]>("settings", "connections")).data.find((entry) => entry.kind === "payment")!; assert.equal(payment.mode, "live"); assert.equal(payment.status, "saved_unverified"); assert.equal(payment.activeAdapter, "not-configured");
    });
    await t.test("simultaneous configuration edits cannot overwrite, expired and wrong proofs fail", async () => {
      const currentValue = await current(); const base: SettingsCommand = { action: "settings.update", version: currentValue.version, settings: currentValue.settings };
      assert.equal((await owner.call("settings", "", { command: base, reauthToken: await proof(base, new Date(0)) })).status, 401);
      const commands = ["Race A", "Race B"].map((name) => ({ ...base, settings: { ...base.settings, name } })); const tokens = await Promise.all(commands.map((command) => proof(command)));
      const outcomes = await Promise.all(commands.map((command, index) => owner.call("settings", "", { command, reauthToken: tokens[index] })));
      assert.deepEqual(outcomes.map((entry) => entry.status).sort(), [200, 409]); assert.equal((await current()).version, currentValue.version + 1);
    });
    await t.test("normalized logo preview and attachment enforce store ownership", async () => {
      const bytes = await sharp({ create: { width: 64, height: 32, channels: 3, background: "#135ba4" } }).png().toBuffer();
      const headers = owner.headers(); headers.set("content-type", "image/png");
      const uploaded = await settings.handle(new Request(`${origin}/api/settings/logo`, { method: "POST", headers, body: new Uint8Array(bytes) })); assert.equal(uploaded.status, 201); const logo = await uploaded.json() as { id: string };
      const path = `logo/${logo.id}`; assert.equal((await settings.handle(employee.request("settings", path))).status, 403);
      const currentValue = await current(); const command: SettingsCommand = { action: "settings.update", version: currentValue.version, settings: { ...currentValue.settings, logoId: logo.id } };
      assert.equal((await owner.call("settings", "", { command, reauthToken: await proof(command) })).status, 200);
      const response = await settings.handle(employee.request("settings", path)); assert.equal(response.status, 200); assert.equal(response.headers.get("content-type"), "image/png"); assert.ok((await response.arrayBuffer()).byteLength > 0);
      assert.equal((await settings.handle(foreign.request("settings", path))).status, 403);
      const [asset] = await client.db.select().from(storeLogos).where(eq(storeLogos.id, logo.id)); const foreignId = randomUUID(); await client.db.insert(storeLogos).values({ id: foreignId, storeId: other.id, reference: asset.reference });
      const next = await current(); const foreignLogo: SettingsCommand = { action: "settings.update", version: next.version, settings: { ...next.settings, logoId: foreignId } };
      assert.equal((await owner.call("settings", "", { command: foreignLogo, reauthToken: await proof(foreignLogo) })).status, 403); assert.equal((await current()).version, next.version);
    });
    await t.test("team list, queued invitations, cancellation and member session revocation use real records", async () => {
      assert.equal((await employee.call("admin", "members")).status, 403);
      const members = await owner.call<{ members: { id: string; email: string }[] }>("admin", "members"); assert.equal(members.status, 200); assert.ok(!JSON.stringify(members.data).includes(foreignFixture.email));
      const email = `invite-${randomUUID()}@example.invalid`; const invitation = await owner.call<{ id: string }>("admin", "invitations", { email, name: "Invited fixture", role: "employee" }); assert.equal(invitation.status, 201);
      const inviteToken = new URL(messages.at(-1)!.url).hash.split("=")[1]; const invites = await owner.call<{ id: string; delivery: string }[]>("admin", "invitations"); assert.equal(invites.data.find((entry) => entry.id === invitation.data.id)?.delivery, "pending"); assert.ok(!JSON.stringify(invites.data).includes(inviteToken));
      assert.equal((await owner.call("admin", "invitations/cancel", { id: invitation.data.id })).status, 200); assert.equal((await employee.call("admin", "invitations/accept", { token: inviteToken, password })).status, 400);
      const active = await owner.call<unknown[]>("admin", `members/sessions?memberId=${employeeFixture.memberId}`); assert.equal(active.status, 200); assert.ok(active.data.length); assert.ok(!JSON.stringify(active.data).includes('"token"'));
      assert.equal((await owner.call("admin", `members/sessions?memberId=${foreignFixture.memberId}`)).status, 403);
      const command = { action: "member.sessions.revoke", memberId: employeeFixture.memberId, version: 1 };
      assert.equal((await employee.call("admin", "members/sessions/revoke", { command, reauthToken: await proof(command) })).status, 403);
      assert.equal((await owner.call("admin", "members/sessions/revoke", { command, reauthToken: await proof(command) })).status, 200); assert.equal((await employee.call("admin", "session")).status, 401);
      const ownerMember = (await staff.requireStaff(owner.headers())).memberId;
      const removeOwner = { action: "member.update", memberId: ownerMember, version: 1, role: "admin", status: "disabled", permissions: [] };
      assert.equal((await owner.call("admin", "members/change", { command: removeOwner, reauthToken: await proof(removeOwner) })).data.error, "LAST_OWNER_PROTECTED");
    });
    await t.test("system evidence stays distinct from publication, audit contains no credentials or company values", async () => {
      const status = await owner.call<SystemView>("settings", "status"); assert.equal(status.status, 200); assert.equal(status.data.backup, "not_measured"); assert.equal(status.data.restore, "not_measured"); assert.ok(status.data.jobs.pending >= 1); assert.equal((await current()).readyToPublish, false);
      const events = await client.db.select().from(auditEvents).where(eq(auditEvents.storeId, store.id)); const text = JSON.stringify(events);
      for (const value of [apiKey, "synthetic-key", "synthetic-salt", "1234567890", "business@example.invalid", "Private address fixture"]) assert.ok(!text.includes(value));
      assert.ok(events.some((event) => event.action === "settings.updated")); assert.ok(events.some((event) => event.action === "settings.connection_updated")); assert.ok(events.some((event) => event.action === "staff.member_sessions_revoked"));
    });
  } finally {
    await publisher.close();
    const storeIds = [store.id, other.id];
    await cleanup.pool.query("DELETE FROM cengiz_jobs.job WHERE data->>'storeId' = ANY($1::text[])", [storeIds]);
    await cleanup.db.execute(sql`DELETE FROM integration_effects WHERE event_id IN (SELECT id FROM integration_outbox WHERE store_id IN (${store.id}, ${other.id}))`);
    await cleanup.db.delete(integrationOutbox).where(inArray(integrationOutbox.storeId, storeIds)); await cleanup.db.delete(integrationRequests).where(inArray(integrationRequests.storeId, storeIds));
    await cleanup.db.delete(storeConnections).where(inArray(storeConnections.storeId, storeIds)); await cleanup.db.delete(storeLogos).where(inArray(storeLogos.storeId, storeIds));
    await cleanup.db.delete(storeConfigVersions).where(inArray(storeConfigVersions.storeId, storeIds)); await cleanup.db.delete(auditEvents).where(inArray(auditEvents.storeId, storeIds));
    await cleanup.db.delete(staffInvitations).where(inArray(staffInvitations.storeId, storeIds)); await cleanup.db.delete(staffMembers).where(inArray(staffMembers.storeId, storeIds));
    if (ids.length) { await cleanup.db.delete(session).where(inArray(session.userId, ids)); await cleanup.db.delete(user).where(inArray(user.id, ids)); }
    await cleanup.db.delete(stores).where(inArray(stores.id, storeIds)); await client.close(); await cleanup.close();
    assert.equal(dirname(resolve(directory)), parent); await rm(directory, { recursive: true, force: true });
  }
});
