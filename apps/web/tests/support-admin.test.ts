import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { createDatabaseClient, stores, customerProfiles, customerAddresses } from "@cengiz/db";
import type { AdminContext } from "../src/lib/admin-model";
import { anonymizeGuest, createPrivacyRequest, createSupportTicket, exportPrivacyData, postSupportMessage, setSupportStatus, supportOverview } from "../src/lib/support-admin";

test("IP-25 support ownership, internal note and bounded privacy export/anonymization", async () => {
  const client = createDatabaseClient("test"); const cleanup = createDatabaseClient("test", "migration");
  const [store] = await client.db.insert(stores).values({ code: `ip25-${randomUUID()}`, name: "IP25 test mağazası" }).returning();
  const context: AdminContext = { storeId: store.id, storeName: store.name, name: "Test yönetici", email: "admin@example.invalid", role: "owner", permissions: ["customers.read", "customers.write", "customers.export"], logoId: null, modules: ["support"], settingsVersion: 1 };
  try {
    const [first] = await client.db.insert(customerProfiles).values({ storeId: store.id, kind: "guest", name: "İlk müşteri", email: "first@example.invalid" }).returning();
    const [second] = await client.db.insert(customerProfiles).values({ storeId: store.id, kind: "guest", name: "İkinci müşteri", email: "second@example.invalid" }).returning();
    await assert.rejects(createSupportTicket(context, { profileId: first.id, orderId: randomUUID(), subject: "Sipariş", body: "Kontrol" }, "test"), /ORDER_OWNER_MISMATCH/);
    const ticketId = await createSupportTicket(context, { profileId: first.id, subject: "Soru", body: "İlk iç not" }, "test");
    await postSupportMessage(context, { ticketId, kind: "note", body: "İkinci iç not" }, "test");
    const overview = await supportOverview(context, "test");
    assert.equal(overview.tickets[0].messages.length, 2);
    assert.equal(overview.tickets[0].profile?.id, first.id);
    await setSupportStatus(context, ticketId, "resolved", "test");
    await assert.rejects(postSupportMessage(context, { ticketId, kind: "note", body: "Geç yanıt" }, "test"), /TICKET_RESOLVED/);
    const firstRequest = await createPrivacyRequest(context, first.id, "test");
    assert.equal((await exportPrivacyData(context, firstRequest, "test")).profile.id, first.id);
    await assert.rejects(anonymizeGuest(context, firstRequest, "test"), /SUPPORT_RETENTION_REVIEW_REQUIRED/);
    await client.db.insert(customerAddresses).values({ storeId: store.id, profileId: second.id, label: "Ev", recipient: "İkinci müşteri", province: "İstanbul", district: "Kadıköy", line1: "Test sokak 1" });
    const secondRequest = await createPrivacyRequest(context, second.id, "test");
    await anonymizeGuest(context, secondRequest, "test");
    const [anonymized] = await client.db.select().from(customerProfiles).where(eq(customerProfiles.id, second.id));
    assert.equal(anonymized.name, "Anonim müşteri");
    assert.equal((await client.db.select().from(customerAddresses).where(eq(customerAddresses.profileId, second.id))).length, 0);
  } finally {
    await cleanup.db.execute(sql`DELETE FROM support_messages WHERE store_id = ${store.id}`);
    await cleanup.db.execute(sql`DELETE FROM support_tickets WHERE store_id = ${store.id}`);
    await cleanup.db.execute(sql`DELETE FROM privacy_requests WHERE store_id = ${store.id}`);
    await cleanup.db.execute(sql`DELETE FROM customer_addresses WHERE store_id = ${store.id}`);
    await cleanup.db.execute(sql`DELETE FROM audit_events WHERE store_id = ${store.id}`);
    await cleanup.db.execute(sql`DELETE FROM customer_profiles WHERE store_id = ${store.id}`);
    await cleanup.db.execute(sql`DELETE FROM stores WHERE id = ${store.id}`);
    await client.close(); await cleanup.close();
  }
});
