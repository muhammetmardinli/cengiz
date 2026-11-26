import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { twoFactor } from "better-auth/plugins";
import { and, desc, eq, gt, inArray, isNull, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { createDatabaseClient, user, account, session, stores, storeConfigVersions, staffMembers, staffInvitations, staffSessionAssurance, staffReauth, staffTotpUses, auditEvents, integrationRequests, integrationOutbox } from "@cengiz/db";
import * as schema from "@cengiz/db/schema";
import { connectionCommandSchema, settingsCommandSchema, revokeMemberSessionsSchema, optionalModules } from "@cengiz/config";
import { type AuthMailSender, type AuthMessage } from "./mail";
import { permissionsFor, roleNames, type Permission, type StaffRole } from "./permissions";

type Client = ReturnType<typeof createDatabaseClient>;
type Transaction = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
type Executor = Client["db"] | Transaction;
type Identity = { userId: string; sessionId: string; memberId: string; name: string; email: string; role: StaffRole; permissions: Set<Permission> };
export class AccessError extends Error {
  constructor(public code: string, public status = 403) { super(code); }
}
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const canonical = (value: unknown): string => {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  return `{${Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, entry]) => `${JSON.stringify(key)}:${canonical(entry)}`).join(",")}}`;
};
const inviteInput = z.object({ email: z.email().max(254).transform((value) => value.toLowerCase()), name: z.string().trim().min(1).max(100), role: z.enum(roleNames) }).strict();
const memberCommand = z.object({ action: z.literal("member.update"), memberId: z.uuid(), version: z.number().int().positive(), role: z.enum(roleNames), status: z.enum(["active", "disabled"]), permissions: z.array(z.string()).max(20) }).strict();
const refundCommand = z.object({ action: z.literal("refund.request"), orderId: z.uuid(), idempotencyKey: z.string().trim().min(8).max(160), items: z.array(z.object({ orderItemId: z.uuid(), quantity: z.number().int().min(1).max(1000) }).strict()).min(1).max(50), reason: z.string().trim().min(5).max(500), returnId: z.uuid().optional() }).strict();
const criticalCommand = z.union([memberCommand, settingsCommandSchema, connectionCommandSchema, revokeMemberSessionsSchema, refundCommand]);
const maskEmail = (email: string) => `${email.slice(0, 1)}***@${email.split("@")[1]}`;
const deviceLabel = (agent: string | null) => {
  const system = /Android/i.test(agent ?? "") ? "Android" : /iPhone|iPad/i.test(agent ?? "") ? "iOS" : /Windows/i.test(agent ?? "") ? "Windows" : /Mac/i.test(agent ?? "") ? "macOS" : /Linux/i.test(agent ?? "") ? "Linux" : "Cihaz";
  const browser = /Edg\//.test(agent ?? "") ? "Edge" : /Firefox\//.test(agent ?? "") ? "Firefox" : /Chrome\//.test(agent ?? "") ? "Chrome" : /Safari\//.test(agent ?? "") ? "Safari" : "Tarayıcı";
  return `${system} · ${browser}`;
};

export function createStaffService(options: { client: Client; storeId: string; secret: string; baseURL: string; sendMail: AuthMailSender; queueMail?: (tx: Transaction, message: AuthMessage, context: { storeId: string; correlationId: string; idempotencyKey: string }) => Promise<unknown> }) {
  const { client, storeId, secret, baseURL, sendMail } = options;
  if (secret.length < 32 || new URL(baseURL).origin !== baseURL) throw new Error("Geçersiz kimlik ortamı");
  const audit = async (db: Executor, action: string, actorRef: string | null, entityRef: string | null, correlationId: string, summary: Record<string, string> = {}, outcome = "success") => {
    await db.insert(auditEvents).values({ storeId, actorKind: actorRef ? "staff" : "system", actorRef, action, entityKind: "staff", entityRef, correlationId, summary, outcome });
  };
  const auth = betterAuth({
    appName: "Mağaza Yönetimi", baseURL, secret,
    database: drizzleAdapter(client.db, { provider: "pg", schema, transaction: true }),
    trustedOrigins: [baseURL],
    emailAndPassword: {
      enabled: true, disableSignUp: true, minPasswordLength: 12, maxPasswordLength: 128,
      requireEmailVerification: true, revokeSessionsOnPasswordReset: true, resetPasswordTokenExpiresIn: 900,
      sendResetPassword: async ({ user: person, token }) => {
        const [member] = await client.db.select().from(staffMembers).where(and(eq(staffMembers.storeId, storeId), eq(staffMembers.userId, person.id), eq(staffMembers.status, "active")));
        if (member) await sendMail({ kind: "password-reset", to: person.email, name: person.name, url: `${baseURL}/yonetim/giris#reset=${encodeURIComponent(token)}` });
      },
      onPasswordReset: async ({ user: person }) => { await audit(client.db, "staff.password_reset", person.id, person.id, randomUUID()); },
    },
    session: { expiresIn: 28_800, updateAge: 900, freshAge: 300, cookieCache: { enabled: false } },
    advanced: { useSecureCookies: new URL(baseURL).protocol === "https:", defaultCookieAttributes: { httpOnly: true, sameSite: "lax" } },
    rateLimit: { enabled: true, storage: "database", window: 60, max: 100, customRules: { "/sign-in/email": { window: 60, max: 30 }, "/two-factor/*": { window: 60, max: 30 } } },
    plugins: [twoFactor({ issuer: "Mağaza Yönetimi", backupCodeOptions: { storeBackupCodes: "encrypted" }, accountLockout: { enabled: true, maxFailedAttempts: 5, durationSeconds: 900 } })],
  });

  const limit = async (key: string, max = 5) => {
    const now = Date.now();
    const result = await client.pool.query<{ count: number }>(
      `INSERT INTO auth_rate_limit (id, key, count, last_request) VALUES ($1, $2, 1, $3)
       ON CONFLICT (key) DO UPDATE SET count = CASE WHEN auth_rate_limit.last_request < $4 THEN 1 ELSE auth_rate_limit.count + 1 END,
       last_request = CASE WHEN auth_rate_limit.last_request < $4 THEN $3 ELSE auth_rate_limit.last_request END RETURNING count`,
      [randomUUID(), `staff:${createHmac("sha256", secret).update(key).digest("hex")}`, now, now - 60_000],
    );
    if (result.rows[0].count > max) throw new AccessError("RATE_LIMITED", 429);
  };
  const lockStore = async (tx: Transaction) => { await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update"); };
  const currentSession = (headers: Headers) => auth.api.getSession({ headers, query: { disableCookieCache: true } });
  // Reuse only the signed session proof already checked on this request's Headers.
  // The transaction below still reads session expiry, membership, verification and MFA.
  const verifiedSessions = new WeakMap<Headers, { key: string; active: NonNullable<Awaited<ReturnType<typeof currentSession>>> }>();

  async function requireStaff(headers: Headers, permission?: Permission, resourceStoreId = storeId, db: Executor = client.db): Promise<Identity> {
    if (resourceStoreId !== storeId) throw new AccessError("RESOURCE_FORBIDDEN");
    const key = JSON.stringify([headers.get("cookie"), headers.get("authorization")]);
    const checked = db === client.db ? undefined : verifiedSessions.get(headers);
    const active = checked?.key === key ? checked.active : await currentSession(headers);
    if (!active) throw new AccessError("AUTHENTICATION_REQUIRED", 401);
    const [identity] = await db.select({ member: staffMembers, person: user, assurance: staffSessionAssurance }).from(staffMembers)
      .innerJoin(user, eq(user.id, staffMembers.userId))
      .innerJoin(session, and(eq(session.userId, user.id), eq(session.id, active.session.id), gt(session.expiresAt, new Date())))
      .leftJoin(staffSessionAssurance, eq(staffSessionAssurance.sessionId, session.id))
      .where(and(eq(staffMembers.storeId, storeId), eq(staffMembers.userId, active.user.id), eq(staffMembers.status, "active")));
    if (!identity || !identity.person.emailVerified) throw new AccessError("STAFF_REQUIRED");
    if (!identity.person.twoFactorEnabled || !identity.assurance) throw new AccessError("MFA_REQUIRED");
    const permissions = permissionsFor(identity.member.role as StaffRole, identity.member.permissions);
    if (permission && !permissions.has(permission)) throw new AccessError("PERMISSION_DENIED");
    if (db === client.db) verifiedSessions.set(headers, { key, active });
    return { userId: active.user.id, sessionId: active.session.id, memberId: identity.member.id, name: identity.person.name, email: identity.person.email, role: identity.member.role as StaffRole, permissions };
  }

  async function createInvitation(input: z.infer<typeof inviteInput>, actor: Identity | null, correlationId: string) {
    const token = randomBytes(32).toString("base64url");
    const result = await client.db.transaction(async (tx) => {
      await lockStore(tx);
      if (actor) {
        const [member] = await tx.select().from(staffMembers).where(and(eq(staffMembers.id, actor.memberId), eq(staffMembers.status, "active")));
        if (!member || !permissionsFor(member.role as StaffRole, member.permissions).has("staff.manage")) throw new AccessError("PERMISSION_DENIED");
        if (input.role === "owner") throw new AccessError("OWNER_INVITATION_FORBIDDEN");
      } else {
        const [owner] = await tx.select().from(staffMembers).where(and(eq(staffMembers.storeId, storeId), eq(staffMembers.role, "owner")));
        if (owner) throw new AccessError("OWNER_ALREADY_EXISTS", 409);
        const [pending] = await tx.select().from(staffInvitations).where(and(eq(staffInvitations.storeId, storeId), eq(staffInvitations.role, "owner"), isNull(staffInvitations.consumedAt), gt(staffInvitations.expiresAt, new Date())));
        if (pending) throw new AccessError("OWNER_INVITATION_EXISTS", 409);
      }
      const existing = await tx.select({ role: staffMembers.role, status: staffMembers.status }).from(staffMembers).innerJoin(user, eq(user.id, staffMembers.userId)).where(and(eq(staffMembers.storeId, storeId), eq(user.email, input.email)));
      if (existing.some((member) => member.status === "active" || member.role === "owner")) throw new AccessError("MEMBERSHIP_EXISTS", 409);
      await tx.update(staffInvitations).set({ consumedAt: new Date() }).where(and(eq(staffInvitations.storeId, storeId), eq(staffInvitations.email, input.email), isNull(staffInvitations.consumedAt)));
      const [invitation] = await tx.insert(staffInvitations).values({ ...input, storeId, tokenHash: digest(token), expiresAt: new Date(Date.now() + 86_400_000) }).returning({ id: staffInvitations.id });
      await audit(tx, actor ? "staff.invited" : "staff.owner_bootstrap", actor?.userId ?? null, invitation.id, correlationId, { role: input.role, email: maskEmail(input.email) });
      await options.queueMail?.(tx, { kind: "invitation", to: input.email, name: input.name, url: `${baseURL}/yonetim/giris#activation=${token}` }, { storeId, correlationId, idempotencyKey: `invitation:${invitation.id}` });
      return invitation;
    });
    const url = `${baseURL}/yonetim/giris#activation=${token}`;
    if (!options.queueMail) await sendMail({ kind: "invitation", to: input.email, name: input.name, url });
    return { id: result.id, delivery: options.queueMail ? "queued" : "accepted_by_sender" };
  }

  async function acceptInvitation(token: string, password: string, correlationId: string) {
    await limit(`activate:${digest(token)}`);
    const hashed = await hashPassword(password);
    await client.db.transaction(async (tx) => {
      await lockStore(tx);
      const [invitation] = await tx.select().from(staffInvitations).where(and(eq(staffInvitations.storeId, storeId), eq(staffInvitations.tokenHash, digest(token)), isNull(staffInvitations.consumedAt), gt(staffInvitations.expiresAt, new Date()))).for("update");
      if (!invitation) throw new AccessError("INVITATION_INVALID", 400);
      let [person] = await tx.select().from(user).where(eq(user.email, invitation.email));
      if (person) {
        const [existing] = await tx.select().from(staffMembers).where(and(eq(staffMembers.storeId, storeId), eq(staffMembers.userId, person.id)));
        if (existing && (existing.status === "active" || existing.role === "owner")) throw new AccessError("MEMBERSHIP_EXISTS", 409);
        const [credential] = await tx.select().from(account).where(and(eq(account.userId, person.id), eq(account.providerId, "credential")));
        if (!credential?.password || !await verifyPassword({ hash: credential.password, password })) throw new AccessError("INVITATION_INVALID", 400);
        await tx.update(user).set({ emailVerified: true }).where(eq(user.id, person.id));
      } else {
        [person] = await tx.insert(user).values({ id: randomUUID(), email: invitation.email, name: invitation.name, emailVerified: true }).returning();
        await tx.insert(account).values({ id: randomUUID(), userId: person.id, accountId: person.id, providerId: "credential", password: hashed });
      }
      if (invitation.role === "owner") {
        const [owner] = await tx.select().from(staffMembers).where(and(eq(staffMembers.storeId, storeId), eq(staffMembers.role, "owner")));
        if (owner) throw new AccessError("OWNER_ALREADY_EXISTS", 409);
      }
      await tx.insert(staffMembers).values({ storeId, userId: person.id, role: invitation.role }).onConflictDoUpdate({ target: [staffMembers.storeId, staffMembers.userId], set: { status: "active", role: invitation.role, permissions: [], version: sql`${staffMembers.version} + 1` } });
      await tx.update(staffInvitations).set({ consumedAt: new Date() }).where(eq(staffInvitations.id, invitation.id));
      await audit(tx, "staff.activated", person.id, invitation.id, correlationId, { role: invitation.role });
    });
  }

  const mergeCookies = (headers: Headers, response: Response) => {
    const cookies = new Map((headers.get("cookie") ?? "").split("; ").filter(Boolean).map((part) => { const i = part.indexOf("="); return [part.slice(0, i), part.slice(i + 1)]; }));
    for (const part of response.headers.getSetCookie()) {
      const pair = part.split(";")[0]; const i = pair.indexOf("="); cookies.set(pair.slice(0, i), pair.slice(i + 1));
    }
    const merged = new Headers(headers); merged.set("cookie", [...cookies].map(([key, value]) => `${key}=${value}`).join("; ")); return merged;
  };
  const response = (data: unknown, status = 200, correlationId: string = randomUUID()) => Response.json(data, { status, headers: { "cache-control": "no-store", "x-request-id": correlationId, "referrer-policy": "no-referrer" } });
  async function parseBody(request: Request) {
    if (!request.headers.get("content-type")?.startsWith("application/json")) throw new AccessError("JSON_REQUIRED", 415);
    const body = await request.text();
    if (body.length > 16_384) throw new AccessError("REQUEST_TOO_LARGE", 413);
    try { return z.record(z.string(), z.unknown()).parse(JSON.parse(body)); } catch { throw new AccessError("INVALID_INPUT", 400); }
  }
  function checkOrigin(request: Request) {
    if (request.headers.get("origin") !== baseURL) throw new AccessError("ORIGIN_FORBIDDEN");
  }
  const errorResponse = async (error: unknown, correlationId: string) => {
    const code = error instanceof AccessError ? error.code : error instanceof z.ZodError ? "INVALID_INPUT" : "INTERNAL_ERROR";
    await audit(client.db, "staff.request_rejected", null, null, correlationId, { code }, "denied").catch(() => {});
    return response({ error: code }, error instanceof AccessError ? error.status : error instanceof z.ZodError ? 400 : 500, correlationId);
  };

  async function handleAuth(request: Request): Promise<Response> {
    const correlationId = randomUUID();
    try {
      const path = new URL(request.url).pathname.replace(/^\/api\/auth/, "");
      const allowed = new Set(["/sign-in/email", "/sign-out", "/two-factor/enable", "/two-factor/verify-totp", "/two-factor/verify-backup-code", "/two-factor/get-totp-uri", "/two-factor/generate-backup-codes", "/request-password-reset", "/reset-password"]);
      if (request.method !== "POST" || !allowed.has(path)) throw new AccessError("ENDPOINT_NOT_AVAILABLE", 404);
      checkOrigin(request);
      const body = await parseBody(request);
      const before = await currentSession(request.headers);
      if (path === "/sign-in/email") await limit(`login:${String(body.email).toLowerCase()}`);
      if (path === "/request-password-reset") await limit(`reset:${String(body.email).toLowerCase()}`, 3);
      if (path.startsWith("/two-factor/") && before) {
        const [member] = await client.db.select().from(staffMembers).where(and(eq(staffMembers.storeId, storeId), eq(staffMembers.userId, before.user.id), eq(staffMembers.status, "active")));
        if (!member) throw new AccessError("STAFF_REQUIRED");
        if (path === "/two-factor/enable" && before.user.twoFactorEnabled) throw new AccessError("MFA_ALREADY_ENABLED", 409);
        if (["/two-factor/get-totp-uri", "/two-factor/generate-backup-codes"].includes(path)) await requireStaff(request.headers);
      }
      if (path.startsWith("/two-factor/")) { body.trustDevice = false; body.disableSession = false; }
      const forwarded = new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(body) });
      const result = await auth.handler(forwarded);
      if (!result.ok) {
        await audit(client.db, "staff.authentication_failed", null, null, correlationId, { path }, "denied");
        return response({ error: result.status === 429 ? "RATE_LIMITED" : "AUTHENTICATION_FAILED" }, result.status === 429 ? 429 : 401, correlationId);
      }
      const afterHeaders = mergeCookies(request.headers, result);
      const active = await currentSession(afterHeaders);
      const data = await result.clone().json() as Record<string, unknown>;
      if (path === "/sign-in/email" || path.includes("verify-totp") || path.includes("verify-backup-code")) {
        const personId = active?.user.id ?? (data.user as { id?: string } | undefined)?.id;
        // A pending 2FA challenge deliberately has no session or user in its response.
        const email = path === "/sign-in/email" ? String(body.email).toLowerCase() : null;
        const [member] = personId
          ? await client.db.select().from(staffMembers).where(and(eq(staffMembers.storeId, storeId), eq(staffMembers.userId, personId), eq(staffMembers.status, "active")))
          : email ? await client.db.select({ id: staffMembers.id }).from(staffMembers).innerJoin(user, eq(user.id, staffMembers.userId)).where(and(eq(staffMembers.storeId, storeId), eq(user.email, email), eq(staffMembers.status, "active"))) : [];
        if (!member) {
          if (active) await client.db.delete(session).where(eq(session.id, active.session.id));
          throw new AccessError("AUTHENTICATION_FAILED", 401);
        }
      }
      if (path === "/two-factor/verify-totp" || path === "/two-factor/verify-backup-code") {
        if (!active?.user.twoFactorEnabled) throw new AccessError("MFA_REQUIRED");
        await client.db.transaction(async (tx) => {
          if (path.endsWith("verify-totp")) {
            const key = createHmac("sha256", secret).update(`${active.user.id}:${String(body.code)}`).digest("hex");
            const claimed = await tx.insert(staffTotpUses).values({ key, expiresAt: new Date(Date.now() + 90_000) }).onConflictDoUpdate({ target: staffTotpUses.key, set: { expiresAt: new Date(Date.now() + 90_000) }, setWhere: sql`${staffTotpUses.expiresAt} < now()` }).returning();
            if (!claimed.length) {
              if (before?.session.id !== active.session.id) await client.db.delete(session).where(eq(session.id, active.session.id));
              throw new AccessError("MFA_CODE_REUSED", 409);
            }
          }
          await tx.insert(staffSessionAssurance).values({ sessionId: active.session.id, factor: path.endsWith("verify-totp") ? "totp" : "recovery" }).onConflictDoUpdate({ target: staffSessionAssurance.sessionId, set: { verifiedAt: new Date() } });
          if (before && !before.user.twoFactorEnabled) await tx.delete(session).where(and(eq(session.userId, active.user.id), ne(session.id, active.session.id)));
          await audit(tx, "staff.mfa_verified", active.user.id, active.session.id, correlationId);
        });
      }
      if (path === "/sign-out" && before) await audit(client.db, "staff.signed_out", before.user.id, before.session.id, correlationId);
      if (before && ["/two-factor/enable", "/two-factor/generate-backup-codes"].includes(path)) await audit(client.db, path.endsWith("enable") ? "staff.mfa_enrollment_started" : "staff.recovery_codes_rotated", before.user.id, before.session.id, correlationId);
      delete data.token;
      const output = response(data, 200, correlationId);
      for (const cookie of result.headers.getSetCookie()) output.headers.append("set-cookie", cookie);
      return output;
    } catch (error) { return errorResponse(error, correlationId); }
  }

  async function reauthenticate(headers: Headers, password: string, code: string, command: unknown, correlationId: string) {
    const identity = await requireStaff(headers);
    const parsedCommand = criticalCommand.parse(command);
    const requiredPermission = parsedCommand.action === "settings.update" || parsedCommand.action === "connection.update" ? "providers.manage" : "staff.manage";
    if (!identity.permissions.has(requiredPermission) && !(parsedCommand.action === "member.update" && identity.permissions.has("roles.manage"))) throw new AccessError("PERMISSION_DENIED");
    await limit(`reauth:${identity.userId}`);
    try { await auth.api.verifyPassword({ headers, body: { password } }); } catch { throw new AccessError("REAUTHENTICATION_FAILED", 401); }
    const verified = await handleAuth(new Request(`${baseURL}/api/auth/two-factor/verify-totp`, { method: "POST", headers, body: JSON.stringify({ code }) }));
    if (!verified.ok) throw new AccessError("REAUTHENTICATION_FAILED", 401);
    const token = randomBytes(32).toString("base64url");
    await client.db.transaction(async (tx) => {
      await tx.insert(staffReauth).values({ tokenHash: digest(token), sessionId: identity.sessionId, commandHash: digest(canonical(command)), expiresAt: new Date(Date.now() + 300_000) });
      await audit(tx, "staff.reauthenticated", identity.userId, identity.memberId, correlationId);
    });
    return { token, expiresIn: 300 };
  }

  async function claimReauthentication(tx: Transaction, identity: Identity, command: unknown, token: string) {
    const claimed = await tx.update(staffReauth).set({ consumedAt: new Date() }).where(and(eq(staffReauth.tokenHash, digest(token)), eq(staffReauth.sessionId, identity.sessionId), eq(staffReauth.commandHash, digest(canonical(command))), isNull(staffReauth.consumedAt), gt(staffReauth.expiresAt, new Date()))).returning();
    if (!claimed.length) throw new AccessError("REAUTHENTICATION_REQUIRED", 401);
  }

  async function changeMember(headers: Headers, command: z.infer<typeof memberCommand>, reauthToken: string, correlationId: string) {
    await client.db.transaction(async (tx) => {
      await lockStore(tx);
      const actor = await requireStaff(headers, undefined, storeId, tx);
      const [target] = await tx.select().from(staffMembers).where(and(eq(staffMembers.id, command.memberId), eq(staffMembers.storeId, storeId))).for("update");
      if (!target) throw new AccessError("RESOURCE_FORBIDDEN");
      if (target.version !== command.version) throw new AccessError("STALE_COMMAND", 409);
      const roleChange = target.role !== command.role || canonical(target.permissions) !== canonical(command.permissions);
      if (!actor.permissions.has(roleChange ? "roles.manage" : "staff.manage") || (actor.role !== "owner" && (target.role === "owner" || command.role === "owner"))) throw new AccessError("PERMISSION_DENIED");
      try { permissionsFor(command.role, command.permissions); } catch { throw new AccessError("INVALID_PERMISSIONS", 400); }
      await claimReauthentication(tx, actor, command, reauthToken);
      if (target.role === "owner" && target.status === "active" && (command.role !== "owner" || command.status !== "active")) {
        const owners = await tx.select({ id: staffMembers.id }).from(staffMembers).where(and(eq(staffMembers.storeId, storeId), eq(staffMembers.role, "owner"), eq(staffMembers.status, "active")));
        if (owners.length <= 1) throw new AccessError("LAST_OWNER_PROTECTED", 409);
      }
      await tx.update(staffMembers).set({ role: command.role, status: command.status, permissions: command.permissions, version: target.version + 1 }).where(eq(staffMembers.id, target.id));
      await tx.delete(session).where(eq(session.userId, target.userId));
      if (command.status === "disabled") {
        const [person] = await tx.select({ email: user.email }).from(user).where(eq(user.id, target.userId));
        await tx.update(staffInvitations).set({ consumedAt: new Date() }).where(and(eq(staffInvitations.storeId, storeId), eq(staffInvitations.email, person.email), isNull(staffInvitations.consumedAt)));
      }
      await audit(tx, "staff.membership_changed", actor.userId, target.id, correlationId, { previousRole: target.role, role: command.role, status: command.status, previousPermissions: target.permissions.join(","), permissions: command.permissions.join(",") });
    });
  }

  async function handleAdmin(request: Request): Promise<Response> {
    const correlationId = randomUUID();
    try {
      const path = new URL(request.url).pathname.replace(/^\/api\/admin\/?/, "");
      if (request.method === "POST") checkOrigin(request);
      const body = request.method === "POST" ? await parseBody(request) : {};
      if (path === "invitations/accept" && request.method === "POST") {
        const input = z.object({ token: z.string().min(40).max(100), password: z.string().min(12).max(128) }).strict().parse(body);
        await acceptInvitation(input.token, input.password, correlationId);
        return response({ activated: true }, 200, correlationId);
      }
      const identity = await requireStaff(request.headers);
      if (path === "session" && request.method === "GET") return response({ storeId, userId: identity.userId, memberId: identity.memberId, name: identity.name, role: identity.role, permissions: [...identity.permissions], ...await brandContext() }, 200, correlationId);
      if (path === "invitations" && request.method === "POST") {
        const input = inviteInput.parse(body);
        return response(await createInvitation(input, identity, correlationId), 201, correlationId);
      }
      if (path === "reauthenticate" && request.method === "POST") {
        const input = z.object({ password: z.string().min(1).max(128), code: z.string().regex(/^\d{6}$/), command: criticalCommand }).strict().parse(body);
        return response(await reauthenticate(request.headers, input.password, input.code, input.command, correlationId), 200, correlationId);
      }
      if (path === "members/change" && request.method === "POST") {
        const input = z.object({ command: memberCommand, reauthToken: z.string().min(40).max(100) }).strict().parse(body);
        await changeMember(request.headers, input.command, input.reauthToken, correlationId);
        return response({ changed: true }, 200, correlationId);
      }
      if (path === "members" && request.method === "GET") {
        await requireStaff(request.headers, "staff.manage");
        const entries = await client.db.select({ id: staffMembers.id, userId: staffMembers.userId, name: user.name, email: user.email, role: staffMembers.role, status: staffMembers.status, permissions: staffMembers.permissions, version: staffMembers.version, mfaEnabled: user.twoFactorEnabled, lastActiveAt: sql<number | null>`(SELECT (extract(epoch FROM max(updated_at)) * 1000)::double precision FROM auth_session WHERE user_id = ${staffMembers.userId} AND expires_at > now())` }).from(staffMembers).innerJoin(user, eq(user.id, staffMembers.userId)).where(eq(staffMembers.storeId, storeId)).orderBy(staffMembers.createdAt, staffMembers.id).limit(100);
        return response({ members: entries.map((entry) => ({ ...entry, lastActiveAt: entry.lastActiveAt === null ? null : new Date(entry.lastActiveAt).toISOString(), permissions: [...permissionsFor(entry.role as StaffRole, entry.permissions)], additions: entry.permissions })), limited: entries.length === 100 }, 200, correlationId);
      }
      if (path === "invitations" && request.method === "GET") {
        await requireStaff(request.headers, "staff.manage");
        const invitations = await client.db.select({ id: staffInvitations.id, email: staffInvitations.email, name: staffInvitations.name, role: staffInvitations.role, expiresAt: staffInvitations.expiresAt, createdAt: staffInvitations.createdAt }).from(staffInvitations).where(and(eq(staffInvitations.storeId, storeId), isNull(staffInvitations.consumedAt))).orderBy(desc(staffInvitations.createdAt)).limit(50);
        const deliveries = invitations.length ? await client.db.select({ hash: integrationRequests.dedupeHash, status: integrationOutbox.status }).from(integrationRequests).innerJoin(integrationOutbox, eq(integrationOutbox.requestId, integrationRequests.id)).where(and(eq(integrationRequests.storeId, storeId), inArray(integrationRequests.dedupeHash, invitations.map((entry) => digest(`invitation:${entry.id}`))))) : [];
        return response(invitations.map((entry) => ({ ...entry, state: entry.expiresAt > new Date() ? "pending" : "expired", delivery: deliveries.find((delivery) => delivery.hash === digest(`invitation:${entry.id}`))?.status ?? "not_recorded" })), 200, correlationId);
      }
      if (path === "invitations/cancel" && request.method === "POST") {
        const input = z.object({ id: z.uuid() }).strict().parse(body);
        await client.db.transaction(async (tx) => {
          await lockStore(tx); const actor = await requireStaff(request.headers, "staff.manage", storeId, tx);
          const updated = await tx.update(staffInvitations).set({ consumedAt: new Date() }).where(and(eq(staffInvitations.id, input.id), eq(staffInvitations.storeId, storeId), isNull(staffInvitations.consumedAt))).returning({ id: staffInvitations.id });
          if (!updated.length) throw new AccessError("RESOURCE_FORBIDDEN");
          await audit(tx, "staff.invitation_cancelled", actor.userId, input.id, correlationId);
        });
        return response({ cancelled: true }, 200, correlationId);
      }
      if (path === "members/sessions" && request.method === "GET") {
        await requireStaff(request.headers, "staff.manage");
        const memberId = z.uuid().parse(new URL(request.url).searchParams.get("memberId"));
        const [target] = await client.db.select().from(staffMembers).where(and(eq(staffMembers.id, memberId), eq(staffMembers.storeId, storeId)));
        if (!target || (identity.role !== "owner" && target.role === "owner")) throw new AccessError("RESOURCE_FORBIDDEN");
        const entries = await client.db.select({ createdAt: session.createdAt, updatedAt: session.updatedAt, expiresAt: session.expiresAt, device: session.userAgent }).from(session).where(and(eq(session.userId, target.userId), gt(session.expiresAt, new Date()))).orderBy(desc(session.updatedAt)).limit(50);
        return response(entries.map((entry) => ({ ...entry, device: deviceLabel(entry.device) })), 200, correlationId);
      }
      if (path === "members/sessions/revoke" && request.method === "POST") {
        const input = z.object({ command: revokeMemberSessionsSchema, reauthToken: z.string().min(40).max(100) }).strict().parse(body);
        await client.db.transaction(async (tx) => {
          await lockStore(tx); const actor = await requireStaff(request.headers, "staff.manage", storeId, tx);
          const [target] = await tx.select().from(staffMembers).where(and(eq(staffMembers.id, input.command.memberId), eq(staffMembers.storeId, storeId)));
          if (!target || (actor.role !== "owner" && target.role === "owner")) throw new AccessError("RESOURCE_FORBIDDEN");
          if (target.version !== input.command.version) throw new AccessError("STALE_COMMAND", 409);
          await claimReauthentication(tx, actor, input.command, input.reauthToken);
          await tx.delete(session).where(eq(session.userId, target.userId));
          await audit(tx, "staff.member_sessions_revoked", actor.userId, target.id, correlationId);
        });
        return response({ revoked: true }, 200, correlationId);
      }
      if (path === "sessions" && request.method === "GET") {
        const entries = await client.db.select({ id: session.id, createdAt: session.createdAt, expiresAt: session.expiresAt, device: session.userAgent }).from(session).where(and(eq(session.userId, identity.userId), gt(session.expiresAt, new Date())));
        return response(entries.map((entry) => ({ ...entry, device: deviceLabel(entry.device), current: entry.id === identity.sessionId })), 200, correlationId);
      }
      if (path === "sessions/revoke" && request.method === "POST") {
        const input = z.object({ id: z.string().max(128) }).strict().parse(body);
        await client.db.transaction(async (tx) => {
          const removed = await tx.delete(session).where(and(eq(session.id, input.id), eq(session.userId, identity.userId))).returning({ id: session.id });
          if (!removed.length) throw new AccessError("RESOURCE_FORBIDDEN");
          await audit(tx, "staff.session_revoked", identity.userId, input.id, correlationId);
        });
        return response({ revoked: true }, 200, correlationId);
      }
      if (path === "audit" && request.method === "GET") {
        await requireStaff(request.headers, "audit.read");
        const entries = await client.db.select().from(auditEvents).where(eq(auditEvents.storeId, storeId)).orderBy(desc(auditEvents.occurredAt)).limit(50);
        return response(entries, 200, correlationId);
      }
      throw new AccessError("ENDPOINT_NOT_AVAILABLE", 404);
    } catch (error) { return errorResponse(error, correlationId); }
  }

  async function brandContext() {
    const [store] = await client.db.select({ name: stores.name, version: stores.configVersion, settings: storeConfigVersions.publicSettings }).from(stores).leftJoin(storeConfigVersions, and(eq(storeConfigVersions.storeId, stores.id), eq(storeConfigVersions.version, stores.configVersion))).where(eq(stores.id, storeId));
    if (!store) throw new AccessError("RESOURCE_FORBIDDEN");
    const brand = store.settings?.schemaVersion === 1 ? z.object({ logoId: z.uuid().nullable(), modules: z.array(z.enum(optionalModules)) }).parse(store.settings) : { logoId: null, modules: [...optionalModules] };
    return { storeName: store.name, settingsVersion: store.version, logoId: brand.logoId, modules: brand.modules };
  }
  return {
    handleAuth, handleAdmin, requireStaff,
    limitOperation: limit,
    async authorizeCritical(tx: Transaction, headers: Headers, command: unknown, token: string, permission: Permission) {
      const identity = await requireStaff(headers, permission, storeId, tx);
      await claimReauthentication(tx, identity, criticalCommand.parse(command), token);
      return identity;
    },
    async panelContext(headers: Headers) {
      const identity = await requireStaff(headers);
      return { storeId, ...await brandContext(), name: identity.name, email: identity.email, role: identity.role, permissions: [...identity.permissions] };
    },
    bootstrapOwner: (input: { email: string; name: string }) => createInvitation(inviteInput.parse({ ...input, role: "owner" }), null, randomUUID()),
  };
}
