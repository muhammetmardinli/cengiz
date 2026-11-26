import { randomUUID } from "node:crypto";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { createDatabaseClient, customerProfiles, customerAddresses, guestOwnershipClaims, carts, orders, privacyRequests, supportMessages, supportTickets, integrationOutbox, adminNotificationReads, consentDecisions, auditEvents } from "@cengiz/db";
import { createPublisher } from "@cengiz/integrations";
import { integrationEnvironment } from "@cengiz/integrations/runtime";
import type { AdminContext } from "./admin-model";

type Target = "development" | "test";
const client = (target: Target = "development") => createDatabaseClient(target);
export async function supportOverview(context: AdminContext, target: Target = "development") {
  const dbClient = client(target);
  try {
    const tickets = await dbClient.db.select({ ticket: supportTickets, profile: customerProfiles }).from(supportTickets).leftJoin(customerProfiles, and(eq(customerProfiles.storeId, context.storeId), eq(customerProfiles.id, supportTickets.profileId))).where(eq(supportTickets.storeId, context.storeId)).orderBy(desc(supportTickets.updatedAt)).limit(100);
    const messages = await dbClient.db.select({ message: supportMessages, delivery: integrationOutbox.status, error: integrationOutbox.lastErrorCode }).from(supportMessages).leftJoin(integrationOutbox, eq(integrationOutbox.id, supportMessages.mailEventId)).where(eq(supportMessages.storeId, context.storeId)).orderBy(desc(supportMessages.createdAt)).limit(500);
    const privacy = context.permissions.includes("customers.write") ? await dbClient.db.select().from(privacyRequests).where(eq(privacyRequests.storeId, context.storeId)).orderBy(desc(privacyRequests.receivedAt)).limit(100) : [];
    return { tickets: tickets.map(({ ticket, profile }) => {
      const thread = messages.filter(({ message }) => message.ticketId === ticket.id).reverse();
      const reply = [...thread].reverse().find(({ message }) => message.kind === "reply");
      const status = ticket.status === "waiting" && reply?.delivery === "delivered" ? "answered" : ticket.status;
      return { ...ticket, status, profile: profile && { id: profile.id, name: profile.name, email: profile.email }, messages: thread };
    }), privacy };
  } finally { await dbClient.close(); }
}

export async function createSupportTicket(context: AdminContext, input: { profileId: string; orderId?: string; subject: string; body: string }, target: Target = "development") {
  const dbClient = client(target);
  try {
    const [profile] = await dbClient.db.select({ id: customerProfiles.id }).from(customerProfiles).where(and(eq(customerProfiles.storeId, context.storeId), eq(customerProfiles.id, input.profileId)));
    if (!profile) throw new Error("CUSTOMER_NOT_FOUND");
    if (input.orderId) {
      const [order] = await dbClient.db.select({ id: orders.id }).from(orders).where(and(eq(orders.storeId, context.storeId), eq(orders.id, input.orderId), eq(orders.customerId, profile.id)));
      if (!order) throw new Error("ORDER_OWNER_MISMATCH");
    }
    return await dbClient.db.transaction(async (tx) => {
      const [ticket] = await tx.insert(supportTickets).values({ storeId: context.storeId, profileId: profile.id, orderId: input.orderId ?? null, subject: input.subject, createdBy: context.email }).returning();
      await tx.insert(supportMessages).values({ storeId: context.storeId, ticketId: ticket.id, kind: "note", body: input.body, authorRef: context.email });
      return ticket.id;
    });
  } finally { await dbClient.close(); }
}

export async function postSupportMessage(context: AdminContext, input: { ticketId: string; kind: "reply" | "note"; body: string }, target: Target = "development") {
  const dbClient = client(target); let publisher: Awaited<ReturnType<typeof createPublisher>> | undefined;
  try {
    const [ticket] = await dbClient.db.select({ ticket: supportTickets, profile: customerProfiles }).from(supportTickets).leftJoin(customerProfiles, and(eq(customerProfiles.storeId, context.storeId), eq(customerProfiles.id, supportTickets.profileId))).where(and(eq(supportTickets.storeId, context.storeId), eq(supportTickets.id, input.ticketId)));
    if (!ticket) throw new Error("TICKET_NOT_FOUND");
    if (input.kind === "reply" && !ticket.profile) throw new Error("RECIPIENT_NOT_FOUND");
    if (input.kind === "reply") publisher = await createPublisher({ client: dbClient, encryptionKey: integrationEnvironment().INTEGRATION_ENCRYPTION_KEY });
    const queue = publisher;
    return await dbClient.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT id FROM support_tickets WHERE store_id = ${context.storeId} AND id = ${input.ticketId} FOR UPDATE`);
      const [current] = await tx.select({ status: supportTickets.status }).from(supportTickets).where(and(eq(supportTickets.storeId, context.storeId), eq(supportTickets.id, input.ticketId)));
      if (!current || current.status === "resolved") throw new Error("TICKET_RESOLVED");
      if (input.kind === "reply") {
        const [quota] = await tx.select({ count: sql<number>`count(*)::int` }).from(supportMessages).where(and(eq(supportMessages.storeId, context.storeId), eq(supportMessages.ticketId, input.ticketId), eq(supportMessages.kind, "reply"), gte(supportMessages.createdAt, new Date(Date.now() - 86_400_000))));
        if (quota.count >= 10) throw new Error("REPLY_DAILY_LIMIT");
      }
      const id = randomUUID();
      const eventId = input.kind === "reply" && ticket.profile && queue ? await queue.enqueueMail(tx, { storeId: context.storeId, correlationId: id, idempotencyKey: `support:${id}`, message: { kind: "support-reply", to: ticket.profile.email, name: ticket.profile.name.slice(0, 100), storeName: context.storeName, url: `${integrationEnvironment().APP_ORIGIN}/hesap`, body: input.body } }) : null;
      await tx.insert(supportMessages).values({ id, storeId: context.storeId, ticketId: input.ticketId, kind: input.kind, body: input.body, authorRef: context.email, mailEventId: eventId });
      if (input.kind === "reply") await tx.update(supportTickets).set({ status: "waiting", updatedAt: new Date() }).where(and(eq(supportTickets.storeId, context.storeId), eq(supportTickets.id, input.ticketId)));
      return id;
    });
  } finally { await publisher?.close(); await dbClient.close(); }
}

export async function setSupportStatus(context: AdminContext, ticketId: string, status: "open" | "resolved", target: Target = "development") {
  const dbClient = client(target);
  try {
    await dbClient.db.transaction(async tx => {
      const lock = await tx.execute(sql`SELECT id FROM support_tickets WHERE store_id = ${context.storeId} AND id = ${ticketId} FOR UPDATE`);
      if (!lock.rows.length) throw new Error("TICKET_NOT_FOUND");
      if (status === "resolved") {
        const pending = await tx.select({ id: supportMessages.id }).from(supportMessages).innerJoin(integrationOutbox, eq(integrationOutbox.id, supportMessages.mailEventId)).where(and(eq(supportMessages.storeId, context.storeId), eq(supportMessages.ticketId, ticketId), sql`${integrationOutbox.status} <> 'delivered'`)).limit(1);
        if (pending.length) throw new Error("REPLY_NOT_DELIVERED");
      }
      await tx.update(supportTickets).set({ status, updatedAt: new Date() }).where(and(eq(supportTickets.storeId, context.storeId), eq(supportTickets.id, ticketId)));
    });
  } finally { await dbClient.close(); }
}

export async function notificationOverview(context: AdminContext, target: Target = "development") {
  const dbClient = client(target);
  try {
    const [tickets, privacy, failed, reads] = await Promise.all([
      dbClient.db.select({ id: supportTickets.id, subject: supportTickets.subject, createdAt: supportTickets.updatedAt }).from(supportTickets).where(and(eq(supportTickets.storeId, context.storeId), sql`${supportTickets.status} <> 'resolved'`)).orderBy(desc(supportTickets.updatedAt)).limit(30),
      dbClient.db.select({ id: privacyRequests.id, subject: privacyRequests.subjectRef, createdAt: privacyRequests.receivedAt }).from(privacyRequests).where(and(eq(privacyRequests.storeId, context.storeId), sql`${privacyRequests.status} <> 'resolved'`)).orderBy(desc(privacyRequests.receivedAt)).limit(30),
      dbClient.db.select({ id: integrationOutbox.id, createdAt: integrationOutbox.createdAt }).from(integrationOutbox).where(and(eq(integrationOutbox.storeId, context.storeId), sql`${integrationOutbox.status} IN ('failed','review')`)).orderBy(desc(integrationOutbox.createdAt)).limit(30),
      dbClient.db.select().from(adminNotificationReads).where(and(eq(adminNotificationReads.storeId, context.storeId), eq(adminNotificationReads.staffEmail, context.email))),
    ]);
    const items = [
      ...tickets.map(x => ({ id: x.id, kind: "support", title: x.subject, href: `/yonetim/destek?id=${x.id}`, createdAt: x.createdAt })),
      ...(context.permissions.includes("customers.write") ? privacy.map(x => ({ id: x.id, kind: "privacy", title: `Hak talebi: ${x.subject}`, href: "/yonetim/destek", createdAt: x.createdAt })) : []),
      ...(context.permissions.includes("providers.manage") ? failed.map(x => ({ id: x.id, kind: "delivery", title: "E-posta teslimi incelenmeli", href: "/yonetim/ayarlar/sistem", createdAt: x.createdAt })) : []),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 50);
    return items.map(x => ({ ...x, createdAt: x.createdAt.toISOString(), read: reads.some(r => r.sourceKind === x.kind && r.sourceId === x.id) }));
  } finally { await dbClient.close(); }
}

export async function markNotificationRead(context: AdminContext, kind: string, id: string, target: Target = "development") {
  const items = await notificationOverview(context, target);
  if (!items.some(x => x.kind === kind && x.id === id)) throw new Error("NOTIFICATION_NOT_FOUND");
  const dbClient = client(target);
  try { await dbClient.db.insert(adminNotificationReads).values({ storeId: context.storeId, staffEmail: context.email, sourceKind: kind, sourceId: id }).onConflictDoNothing(); }
  finally { await dbClient.close(); }
}

export async function setPrivacyStatus(context: AdminContext, id: string, status: "reviewing" | "resolved", target: Target = "development") {
  const dbClient = client(target);
  try { const [row] = await dbClient.db.update(privacyRequests).set({ status, resolvedAt: status === "resolved" ? new Date() : null }).where(and(eq(privacyRequests.storeId, context.storeId), eq(privacyRequests.id, id))).returning({ id: privacyRequests.id }); if (!row) throw new Error("REQUEST_NOT_FOUND"); }
  finally { await dbClient.close(); }
}

export async function withdrawMarketing(context: AdminContext, profileId: string, target: Target = "development") {
  const dbClient = client(target);
  try {
    const [profile] = await dbClient.db.select({ id: customerProfiles.id }).from(customerProfiles).where(and(eq(customerProfiles.storeId, context.storeId), eq(customerProfiles.id, profileId)));
    if (!profile) throw new Error("CUSTOMER_NOT_FOUND");
    await dbClient.db.insert(consentDecisions).values({ storeId: context.storeId, subjectRef: `customer:${profileId}`, purpose: "marketing", channel: "email", decision: "withdrawn", evidenceRef: `admin:${context.email}:${randomUUID()}` });
  } finally { await dbClient.close(); }
}

export async function createPrivacyRequest(context: AdminContext, profileId: string, target: Target = "development") {
  const dbClient = client(target);
  try {
    const [profile] = await dbClient.db.select({ id: customerProfiles.id }).from(customerProfiles).where(and(eq(customerProfiles.storeId, context.storeId), eq(customerProfiles.id, profileId)));
    if (!profile) throw new Error("CUSTOMER_NOT_FOUND");
    const [request] = await dbClient.db.insert(privacyRequests).values({ storeId: context.storeId, subjectRef: `customer:${profileId}`, requestRef: `admin:${randomUUID()}` }).returning({ id: privacyRequests.id });
    return request.id;
  } finally { await dbClient.close(); }
}

export async function exportPrivacyData(context: AdminContext, requestId: string, target: Target = "development") {
  const dbClient = client(target);
  try {
    const [request] = await dbClient.db.select().from(privacyRequests).where(and(eq(privacyRequests.storeId, context.storeId), eq(privacyRequests.id, requestId)));
    const profileId = request?.subjectRef.startsWith("customer:") ? request.subjectRef.slice(9) : null;
    if (!profileId) throw new Error("REQUEST_NOT_FOUND");
    const [profile] = await dbClient.db.select().from(customerProfiles).where(and(eq(customerProfiles.storeId, context.storeId), eq(customerProfiles.id, profileId)));
    if (!profile) throw new Error("CUSTOMER_NOT_FOUND");
    const [addresses, consents, purchases, tickets] = await Promise.all([
      dbClient.db.select().from(customerAddresses).where(and(eq(customerAddresses.storeId, context.storeId), eq(customerAddresses.profileId, profileId))),
      dbClient.db.select().from(consentDecisions).where(and(eq(consentDecisions.storeId, context.storeId), eq(consentDecisions.subjectRef, `customer:${profileId}`))),
      dbClient.db.select({ id: orders.id, status: orders.status, createdAt: orders.createdAt }).from(orders).where(and(eq(orders.storeId, context.storeId), eq(orders.customerId, profileId))),
      dbClient.db.select({ id: supportTickets.id, subject: supportTickets.subject, status: supportTickets.status }).from(supportTickets).where(and(eq(supportTickets.storeId, context.storeId), eq(supportTickets.profileId, profileId))),
    ]);
    await dbClient.db.insert(auditEvents).values({ storeId: context.storeId, actorKind: "staff", actorRef: context.email, action: "privacy.export", entityKind: "privacy_request", entityRef: requestId, summary: { profileId } });
    return { requestId, profile, addresses, consents, orders: purchases, supportTickets: tickets };
  } finally { await dbClient.close(); }
}

export async function anonymizeGuest(context: AdminContext, requestId: string, target: Target = "development") {
  const dbClient = client(target);
  try {
    await dbClient.db.transaction(async tx => {
      const [request] = await tx.select().from(privacyRequests).where(and(eq(privacyRequests.storeId, context.storeId), eq(privacyRequests.id, requestId)));
      const profileId = request?.subjectRef.startsWith("customer:") ? request.subjectRef.slice(9) : null;
      if (!profileId || request?.status === "resolved") throw new Error("REQUEST_NOT_ACTIVE");
      await tx.execute(sql`SELECT id FROM customer_profiles WHERE store_id = ${context.storeId} AND id = ${profileId} FOR UPDATE`);
      const [profile] = await tx.select().from(customerProfiles).where(and(eq(customerProfiles.storeId, context.storeId), eq(customerProfiles.id, profileId)));
      if (!profile || profile.kind !== "guest") throw new Error("GUEST_ONLY");
      const [purchase] = await tx.select({ id: orders.id }).from(orders).where(and(eq(orders.storeId, context.storeId), eq(orders.customerId, profileId))).limit(1);
      if (purchase) throw new Error("ORDER_RETENTION_REVIEW_REQUIRED");
      const tickets = await tx.select({ id: supportTickets.id, status: supportTickets.status }).from(supportTickets).where(and(eq(supportTickets.storeId, context.storeId), eq(supportTickets.profileId, profileId)));
      if (tickets.length) throw new Error("SUPPORT_RETENTION_REVIEW_REQUIRED");
      await tx.delete(customerAddresses).where(and(eq(customerAddresses.storeId, context.storeId), eq(customerAddresses.profileId, profileId)));
      await tx.update(guestOwnershipClaims).set({ consumedAt: new Date() }).where(and(eq(guestOwnershipClaims.storeId, context.storeId), eq(guestOwnershipClaims.profileId, profileId), sql`${guestOwnershipClaims.consumedAt} IS NULL`));
      await tx.update(carts).set({ status: "expired", updatedAt: new Date() }).where(and(eq(carts.storeId, context.storeId), eq(carts.customerId, profileId), eq(carts.status, "active")));
      await tx.update(customerProfiles).set({ name: "Anonim müşteri", email: `anon-${profileId}@example.invalid`, updatedAt: new Date() }).where(and(eq(customerProfiles.storeId, context.storeId), eq(customerProfiles.id, profileId)));
      await tx.update(privacyRequests).set({ status: "resolved", resolvedAt: new Date() }).where(eq(privacyRequests.id, requestId));
      await tx.insert(auditEvents).values({ storeId: context.storeId, actorKind: "staff", actorRef: context.email, action: "privacy.anonymize_guest", entityKind: "privacy_request", entityRef: requestId, summary: { profileId } });
    });
  } finally { await dbClient.close(); }
}
