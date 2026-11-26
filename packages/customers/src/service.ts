import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { and, asc, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { AccessError, createStaffService } from "@cengiz/auth";
import { createDatabaseClient, user, customerProfiles, customerAddresses, guestOwnershipClaims, customerEmailTokens, consentDecisions, auditEvents, orders, financialEntries } from "@cengiz/db";
import * as schema from "@cengiz/db/schema";
import { addressInput, consentSubject, customerCommand, guestInput } from "./contracts";
import { createCustomerPortal } from "./portal";

type Client = ReturnType<typeof createDatabaseClient>;
type CustomerMail = { kind: "customer-verification" | "customer-password-reset" | "customer-email-change"; to: string; name: string; url: string };
type Options = { client: Client; staff: ReturnType<typeof createStaffService>; storeId: string; secret: string; baseURL: string; sendMail: (message: CustomerMail) => Promise<void>; google?: { clientId: string; clientSecret: string } };
class CustomerError extends AccessError { constructor(code: string, status = 400) { super(code, status); } }
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
async function boundedBody(request: Request, limit: number) {
  const reader = request.body?.getReader(); if (!reader) throw new CustomerError("INVALID_INPUT");
  const chunks: Uint8Array[] = []; let size = 0;
  for (;;) { const part = await reader.read(); if (part.done) break; size += part.value.length; if (size > limit) { await reader.cancel(); throw new CustomerError("REQUEST_TOO_LARGE", 413); } chunks.push(part.value); }
  return Buffer.concat(chunks).toString("utf8");
}
export function createCustomerService({ client, staff, storeId, secret, baseURL, sendMail, google }: Options) {
  if (secret.length < 32 || new URL(baseURL).origin !== baseURL) throw new Error("CUSTOMER_AUTH_ENV_INVALID");
  const verificationMail = async (message: CustomerMail, token: string) => {
    const proof = randomBytes(24).toString("base64url");
    const url = new URL(message.url); url.searchParams.set("proof", proof);
    await client.db.insert(customerEmailTokens).values({ tokenHash: hash(`${token}:${proof}`), storeId, expiresAt: new Date(Date.now() + 900_000) });
    await sendMail({ ...message, url: url.toString() });
  };
  const auth = betterAuth({
    appName: "Müşteri hesabı", baseURL, basePath: "/api/customer-auth", secret,
    database: drizzleAdapter(client.db, { provider: "pg", schema, transaction: true }), trustedOrigins: [baseURL],
    advanced: { cookiePrefix: "cengiz-customer", useSecureCookies: new URL(baseURL).protocol === "https:", defaultCookieAttributes: { httpOnly: true, sameSite: "lax" } },
    account: { accountLinking: { enabled: true, disableImplicitLinking: true, trustedProviders: [] } },
    user: { changeEmail: { enabled: true, updateEmailWithoutVerification: false, sendChangeEmailConfirmation: async ({ user: person, url, token }) => { await verificationMail({ kind: "customer-email-change", to: person.email, name: person.name, url }, token); } } },
    emailAndPassword: { enabled: true, disableSignUp: false, minPasswordLength: 12, maxPasswordLength: 128, requireEmailVerification: true, revokeSessionsOnPasswordReset: true, resetPasswordTokenExpiresIn: 900, sendResetPassword: async ({ user: person, token }) => { await sendMail({ kind: "customer-password-reset", to: person.email, name: person.name, url: `${baseURL}/hesap/parola-yenile#token=${encodeURIComponent(token)}` }); } },
    emailVerification: { sendOnSignUp: true, sendOnSignIn: false, expiresIn: 900, autoSignInAfterVerification: false, sendVerificationEmail: async ({ user: person, url, token }) => { await verificationMail({ kind: "customer-verification", to: person.email, name: person.name, url }, token); }, afterEmailVerification: async (person) => { await client.db.update(customerProfiles).set({ email: person.email, updatedAt: new Date() }).where(and(eq(customerProfiles.storeId, storeId), eq(customerProfiles.userId, person.id))); } },
    session: { expiresIn: 604_800, updateAge: 86_400, freshAge: 300, cookieCache: { enabled: false } },
    rateLimit: { enabled: true, storage: "database", window: 60, max: 60, customRules: { "/sign-up/email": { window: 60, max: 10 }, "/sign-in/email": { window: 60, max: 20 }, "/send-verification-email": { window: 60, max: 10 }, "/request-password-reset": { window: 60, max: 10 } } },
    ...(google ? { socialProviders: { google: { ...google, requireEmailVerification: true } } } : {}),
  });
  const response = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store", "referrer-policy": "no-referrer", "x-request-id": randomUUID() } });
  async function limit(key: string, max: number) {
    const now = Date.now();
    const digest = createHmac("sha256", secret).update(key).digest("hex");
    const result = await client.pool.query<{ count: number }>(`INSERT INTO auth_rate_limit (id, key, count, last_request) VALUES ($1,$2,1,$3) ON CONFLICT (key) DO UPDATE SET count = CASE WHEN auth_rate_limit.last_request < $4 THEN 1 ELSE auth_rate_limit.count + 1 END, last_request = CASE WHEN auth_rate_limit.last_request < $4 THEN $3 ELSE auth_rate_limit.last_request END RETURNING count`, [randomUUID(), `customer:${digest}`, now, now - 60_000]);
    if (result.rows[0].count > max) throw new CustomerError("RATE_LIMITED", 429);
  }
  async function sessionUser(headers: Headers) {
    const current = await auth.api.getSession({ headers, query: { disableCookieCache: true } });
    if (!current) throw new CustomerError("AUTHENTICATION_REQUIRED", 401);
    const [person] = await client.db.select().from(user).where(eq(user.id, current.user.id));
    if (!person?.emailVerified) throw new CustomerError("EMAIL_VERIFICATION_REQUIRED", 403);
    return person;
  }
  /** Membership begins at the first verified customer session, never at auth_user creation. */
  async function memberProfile(headers: Headers) {
    const person = await sessionUser(headers);
    const [existing] = await client.db.select().from(customerProfiles).where(and(eq(customerProfiles.storeId, storeId), eq(customerProfiles.userId, person.id)));
    if (existing) {
      if (existing.email !== person.email || existing.name !== person.name) { const [updated] = await client.db.update(customerProfiles).set({ email: person.email, name: person.name, updatedAt: new Date() }).where(and(eq(customerProfiles.storeId, storeId), eq(customerProfiles.id, existing.id))).returning(); return updated; }
      return existing;
    }
    const [created] = await client.db.insert(customerProfiles).values({ storeId, userId: person.id, kind: "member", name: person.name, email: person.email, membershipActivatedAt: new Date() }).onConflictDoNothing().returning();
    if (created) return created;
    const [raced] = await client.db.select().from(customerProfiles).where(and(eq(customerProfiles.storeId, storeId), eq(customerProfiles.userId, person.id)));
    if (!raced) throw new CustomerError("PROFILE_UNAVAILABLE", 409);
    return raced;
  }
  async function createGuest(input: unknown) {
    const value = guestInput.parse(input);
    const [row] = await client.db.insert(customerProfiles).values({ storeId, kind: "guest", name: value.name, email: value.email }).returning();
    return row;
  }
  async function issueGuestClaim(profileId: string) {
    z.uuid().parse(profileId); const token = randomBytes(32).toString("base64url");
    const [guest] = await client.db.select().from(customerProfiles).where(and(eq(customerProfiles.storeId, storeId), eq(customerProfiles.id, profileId), eq(customerProfiles.kind, "guest")));
    if (!guest) throw new CustomerError("GUEST_NOT_FOUND", 404);
    await client.db.insert(guestOwnershipClaims).values({ storeId, profileId, tokenHash: hash(token), expiresAt: new Date(Date.now() + 86_400_000) });
    return token;
  }
  async function claimGuest(headers: Headers, token: string) {
    const member = await memberProfile(headers);
    return client.db.transaction(async (tx) => {
      const [claim] = await tx.select().from(guestOwnershipClaims).where(and(eq(guestOwnershipClaims.storeId, storeId), eq(guestOwnershipClaims.tokenHash, hash(token)), isNull(guestOwnershipClaims.consumedAt), gt(guestOwnershipClaims.expiresAt, new Date()))).for("update");
      if (!claim) throw new CustomerError("CLAIM_INVALID", 400);
      await tx.update(guestOwnershipClaims).set({ consumedAt: new Date(), claimedByUserId: member.userId }).where(eq(guestOwnershipClaims.id, claim.id));
      await tx.insert(auditEvents).values({ storeId, actorKind: "customer", actorRef: member.userId, action: "customer.guest_claimed", entityKind: "customer", entityRef: claim.profileId, summary: { claim: claim.id } });
      return { profileId: claim.profileId };
    });
  }
  async function addresses(headers: Headers) { const profile = await memberProfile(headers); return client.db.select().from(customerAddresses).where(and(eq(customerAddresses.storeId, storeId), eq(customerAddresses.profileId, profile.id))).orderBy(desc(customerAddresses.isDefault), asc(customerAddresses.createdAt)); }
  async function saveAddress(headers: Headers, input: unknown) {
    const profile = await memberProfile(headers); const value = addressInput.parse(input);
    return client.db.transaction(async (tx) => {
      await tx.select({ id: customerProfiles.id }).from(customerProfiles).where(and(eq(customerProfiles.storeId, storeId), eq(customerProfiles.id, profile.id))).for("update");
      if (value.isDefault) await tx.update(customerAddresses).set({ isDefault: false }).where(and(eq(customerAddresses.storeId, storeId), eq(customerAddresses.profileId, profile.id)));
      const { id, ...fields } = value;
      if (id) { const [updated] = await tx.update(customerAddresses).set({ ...fields, updatedAt: new Date() }).where(and(eq(customerAddresses.storeId, storeId), eq(customerAddresses.profileId, profile.id), eq(customerAddresses.id, id))).returning(); if (!updated) throw new CustomerError("ADDRESS_NOT_FOUND", 404); return updated; }
      const [created] = await tx.insert(customerAddresses).values({ ...fields, storeId, profileId: profile.id }).returning(); return created;
    });
  }
  async function deleteAddress(headers: Headers, id: string) { z.uuid().parse(id); const profile = await memberProfile(headers); const [deleted] = await client.db.delete(customerAddresses).where(and(eq(customerAddresses.storeId, storeId), eq(customerAddresses.profileId, profile.id), eq(customerAddresses.id, id))).returning({ id: customerAddresses.id }); if (!deleted) throw new CustomerError("ADDRESS_NOT_FOUND", 404); return deleted; }
  async function adminList(headers: Headers, query: { q?: string; kind?: string; page?: string } = {}) {
    const actor = await staff.requireStaff(headers, "customers.read", storeId);
    const page = Math.max(1, Math.min(10_000, Number(query.page ?? "1") || 1));
    const q = query.q?.trim().slice(0, 100);
    const filters = [eq(customerProfiles.storeId, storeId), ...(query.kind === "guest" || query.kind === "member" ? [eq(customerProfiles.kind, query.kind)] : []), ...(q ? [sql`(${customerProfiles.name} ILIKE ${`%${q}%`} OR ${customerProfiles.email} ILIKE ${`%${q}%`})`] : [])];
    const [total] = await client.db.select({ value: sql<number>`count(*)::int` }).from(customerProfiles).where(and(...filters));
    const rows = await client.db.select({ profile: customerProfiles, verified: user.emailVerified }).from(customerProfiles).leftJoin(user, eq(customerProfiles.userId, user.id)).where(and(...filters)).orderBy(desc(customerProfiles.createdAt), desc(customerProfiles.id)).limit(25).offset((page - 1) * 25);
    const subjects = rows.map(({ profile }) => consentSubject(profile.id));
    const decisions = subjects.length ? await client.db.select().from(consentDecisions).where(and(eq(consentDecisions.storeId, storeId), eq(consentDecisions.purpose, "marketing"), inArray(consentDecisions.subjectRef, subjects))).orderBy(desc(consentDecisions.occurredAt)) : [];
    const ids = rows.map(x => x.profile.id);
    const activity = ids.length ? await client.db.select({ profileId: orders.customerId, count: sql<number>`count(*)::int`, last: sql<Date>`max(${orders.createdAt})` }).from(orders).where(and(eq(orders.storeId, storeId), inArray(orders.customerId, ids))).groupBy(orders.customerId) : [];
    const finance = ids.length && actor?.permissions?.has("finance.read") ? await client.db.select({ profileId: orders.customerId, net: sql<string>`sum(case when ${financialEntries.kind} = 'capture' then ${financialEntries.amountMinor} when ${financialEntries.kind} = 'refund' then -${financialEntries.amountMinor} else 0 end)::text` }).from(financialEntries).innerJoin(orders, and(eq(orders.id, financialEntries.orderId), eq(orders.storeId, financialEntries.storeId))).where(and(eq(financialEntries.storeId, storeId), eq(financialEntries.status, "confirmed"), inArray(orders.customerId, ids))).groupBy(orders.customerId) : [];
    return { items: rows.map(({ profile, verified }) => ({ ...profile, emailVerified: verified ?? false, marketingDecision: decisions.find((entry) => entry.subjectRef === consentSubject(profile.id))?.decision ?? null, orderCount: activity.find(x => x.profileId === profile.id)?.count ?? 0, paidMinusRefundedMinor: finance.find(x => x.profileId === profile.id)?.net ?? null, lastOrderAt: activity.find(x => x.profileId === profile.id)?.last ?? null })), total: total.value, page, pageSize: 25 };
  }
  async function adminDetail(headers: Headers, id: string) {
    z.uuid().parse(id); const actor = await staff.requireStaff(headers, "customers.read", storeId);
    const [profile] = await client.db.select().from(customerProfiles).where(and(eq(customerProfiles.storeId, storeId), eq(customerProfiles.id, id)));
    if (!profile) throw new CustomerError("CUSTOMER_NOT_FOUND", 404);
    const addresses = await client.db.select().from(customerAddresses).where(and(eq(customerAddresses.storeId, storeId), eq(customerAddresses.profileId, id)));
    const consent = await client.db.select().from(consentDecisions).where(and(eq(consentDecisions.storeId, storeId), eq(consentDecisions.subjectRef, consentSubject(id)))).orderBy(desc(consentDecisions.occurredAt));
    const [person] = profile.userId ? await client.db.select({ verified: user.emailVerified }).from(user).where(eq(user.id, profile.userId)) : [];
    const [activity] = await client.db.select({ count: sql<number>`count(*)::int`, last: sql<Date | null>`max(${orders.createdAt})` }).from(orders).where(and(eq(orders.storeId, storeId), eq(orders.customerId, id)));
    const [finance] = actor?.permissions?.has("finance.read") ? await client.db.select({ net: sql<string>`sum(case when ${financialEntries.kind} = 'capture' then ${financialEntries.amountMinor} when ${financialEntries.kind} = 'refund' then -${financialEntries.amountMinor} else 0 end)::text` }).from(financialEntries).innerJoin(orders, and(eq(orders.id, financialEntries.orderId), eq(orders.storeId, financialEntries.storeId))).where(and(eq(financialEntries.storeId, storeId), eq(financialEntries.status, "confirmed"), eq(orders.customerId, id))) : [];
    return { profile: { ...profile, emailVerified: person?.verified ?? false }, addresses, consent, orderCount: activity.count, paidMinusRefundedMinor: finance?.net ?? null, lastOrderAt: activity.last };
  }
  async function handleAuth(request: Request) {
    try {
      const url = new URL(request.url); const path = url.pathname.replace(/^\/api\/customer-auth/, "");
      const post = new Set(["/sign-up/email", "/sign-in/email", "/sign-out", "/send-verification-email", "/request-password-reset", "/reset-password", "/change-email", "/sign-in/social", "/link-social"]);
      const get = new Set(["/verify-email", "/callback/google"]);
      if (!(request.method === "POST" && post.has(path) || request.method === "GET" && get.has(path))) throw new CustomerError("ENDPOINT_NOT_AVAILABLE", 404);
      if (request.method === "POST" && request.headers.get("origin") !== baseURL) throw new CustomerError("ORIGIN_FORBIDDEN", 403);
      if (path.includes("social") || path === "/callback/google") { if (!google) throw new CustomerError("GOOGLE_NOT_CONFIGURED", 503); }
      if (request.method === "POST") {
        if (!request.headers.get("content-type")?.startsWith("application/json")) throw new CustomerError("INVALID_INPUT");
        const body = await boundedBody(request.clone(), 16_384);
        const input = JSON.parse(body) as Record<string, unknown>;
        if (path === "/sign-up/email" || path === "/send-verification-email" || path === "/request-password-reset") await limit(`${path}:${String(input.email ?? "").toLowerCase()}`, 3);
        if (path === "/sign-in/email") await limit(`${path}:${String(input.email ?? "").toLowerCase()}`, 10);
        if (path === "/sign-in/social" || path === "/link-social") { if (input.provider !== "google" || input.idToken) throw new CustomerError("GOOGLE_FLOW_INVALID"); }
      }
      if (path === "/verify-email") {
        const token = url.searchParams.get("token"); const proof = url.searchParams.get("proof"); if (!token || token.length > 4096 || !proof || !/^[A-Za-z0-9_-]{32}$/.test(proof)) throw new CustomerError("VERIFICATION_INVALID");
        const [claimed] = await client.db.update(customerEmailTokens).set({ consumedAt: new Date() }).where(and(eq(customerEmailTokens.storeId, storeId), eq(customerEmailTokens.tokenHash, hash(`${token}:${proof}`)), isNull(customerEmailTokens.consumedAt), gt(customerEmailTokens.expiresAt, new Date()))).returning({ tokenHash: customerEmailTokens.tokenHash });
        if (!claimed) throw new CustomerError("VERIFICATION_INVALID");
      }
      const result = await auth.handler(request);
      if (path === "/sign-up/email" || path === "/send-verification-email" || path === "/request-password-reset") return response({ accepted: true }, 200);
      if (!result.ok && request.method === "POST") return response({ error: "AUTHENTICATION_FAILED" }, result.status === 429 ? 429 : 401);
      if (request.method === "POST" && result.headers.get("content-type")?.includes("application/json")) {
        const data = await result.clone().json() as Record<string, unknown>; delete data.token;
        const output = response(data, result.status);
        for (const cookie of result.headers.getSetCookie()) output.headers.append("set-cookie", cookie);
        return output;
      }
      return result;
    } catch (error) { if (error instanceof AccessError) return response({ error: error.code }, error.status); return response({ error: "INVALID_INPUT" }, 400); }
  }
  async function handleProfile(request: Request) {
    try {
      if (request.method === "GET") return response({ profile: await memberProfile(request.headers), addresses: await addresses(request.headers) });
      if (request.method !== "POST" || request.headers.get("origin") !== baseURL) throw new CustomerError("ORIGIN_FORBIDDEN", 403);
      const body = await boundedBody(request, 16_384);
      const command = customerCommand.parse(JSON.parse(body));
      return response(command.action === "address.save" ? await saveAddress(request.headers, command.address) : command.action === "address.delete" ? await deleteAddress(request.headers, command.id) : await claimGuest(request.headers, command.token));
    } catch (error) { if (error instanceof AccessError) return response({ error: error.code }, error.status); if (error instanceof z.ZodError) return response({ error: "INVALID_INPUT" }, 400); return response({ error: "INVALID_INPUT" }, 400); }
  }
  async function handleAdmin(request: Request) {
    try {
      const url = new URL(request.url);
      if (request.method === "GET") return response(url.searchParams.has("id") ? await adminDetail(request.headers, url.searchParams.get("id")!) : await adminList(request.headers, Object.fromEntries(url.searchParams)));
      if (request.method !== "POST") throw new CustomerError("ENDPOINT_NOT_AVAILABLE", 404);
      if (request.headers.get("origin") !== baseURL) throw new CustomerError("ORIGIN_FORBIDDEN", 403);
      const actor = await staff.requireStaff(request.headers, "customers.write", storeId); await staff.limitOperation(`customer-create:${storeId}:${actor.userId}`, 20);
      const text = await boundedBody(request, 2_000);
      const body = z.object({ action: z.literal("guest.create"), guest: guestInput }).strict().parse(JSON.parse(text));
      const profile = await createGuest(body.guest);
      await client.db.insert(auditEvents).values({ storeId, actorKind: "staff", actorRef: actor.userId, action: "customer.guest_created", entityKind: "customer", entityRef: profile.id, summary: {} });
      return response({ id: profile.id }, 201);
    } catch (error) { if (error instanceof AccessError) return response({ error: error.code }, error.status); if (error instanceof z.ZodError) return response({ error: "INVALID_INPUT" }, 400); return response({ error: "INVALID_INPUT" }, 400); }
  }
  const portal = createCustomerPortal({ client, storeId, secret, baseURL, memberProfile, issueGuestClaim, sendMail, limit });
  return { handleAuth, handleProfile, handleAdmin, memberProfile, createGuest, issueGuestClaim, claimGuest, addresses, saveAddress, adminList, adminDetail, portal };
}
