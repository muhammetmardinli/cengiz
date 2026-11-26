import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { eq } from "drizzle-orm";
import { createDatabaseClient, stores, contentDocuments, contentRevisions, contentNavigation, checkoutTextSnapshots, consentDecisions, privacyRequests, auditEvents } from "@cengiz/db";
import { createContentService } from "../src/service";

test("IP-14 published text, checkout copy and optional refusal remain independent", { timeout: 60_000 }, async () => {
  const client = createDatabaseClient("test"); const cleanup = createDatabaseClient("test", "migration");
  const [store] = await client.db.insert(stores).values({ code: `ip14-${randomUUID()}`, name: "Content fixture" }).returning();
  const staff = { requireStaff: async () => ({ userId: "reviewer-fixture" }), limitOperation: async () => {} } as unknown as Parameters<typeof createContentService>[0]["staff"];
  const service = createContentService({ client, staff, storeId: store.id, baseURL: "http://127.0.0.1:3000" });
  try {
    const headers = new Headers({ origin: "http://127.0.0.1:3000", "content-type": "application/json" });
    const save = async (body: string, id?: string, version?: number) => service.mutate(headers, { action: "save", ...(id ? { id, version } : {}), document: { kind: "legal", key: "distance_contract", title: "Test sözleşmesi", body } }) as Promise<{ id: string; version: number }>;
    const first = await save("İlk sürüm");
    assert.rejects(() => save("javascript:alert(1)", first.id, first.version), /UNSAFE_LINK/);
    const publish = async (version: number) => service.mutate(headers, { action: "publish", id: first.id, version, reviewedAt: new Date(Date.now() - 1_000).toISOString(), effectiveAt: new Date().toISOString() }) as Promise<{ id: string; version: number }>;
    const v1 = await publish(1);
    const checkoutRef = `checkout-${randomUUID()}`;
    const [copy] = await service.snapshotForCheckout(checkoutRef, ["distance_contract"]);
    assert.equal(copy.renderedText, "İlk sürüm");
    const second = await save("İkinci sürüm", first.id, 2); const v2 = await publish(second.version);
    assert.equal(v2.version, 2);
    const [sameCopy] = await service.snapshotForCheckout(checkoutRef, ["distance_contract"]);
    assert.equal(sameCopy.id, copy.id); assert.equal(sameCopy.renderedText, "İlk sürüm"); assert.equal(sameCopy.revisionId, v1.id);
    const [newCopy] = await service.snapshotForCheckout(`checkout-${randomUUID()}`, ["distance_contract"]);
    assert.equal(newCopy.renderedText, "İkinci sürüm");
    const decision = await service.recordConsent({ subjectRef: "subject-123", checkoutRef, purpose: "marketing", channel: "email", decision: "rejected", evidenceRef: "evidence-123" });
    assert.equal(decision.decision, "rejected");
    assert.equal((await service.snapshotForCheckout(checkoutRef, ["distance_contract"]))[0].id, copy.id);
    assert.equal((await service.consentHistory("subject-123")).length, 1);
    const request = await service.recordPrivacyRequest("subject-123", "request-123"); assert.equal(request?.subjectRef, "subject-123");
    await assert.rejects(() => service.mutate(headers, { action: "navigation", documentId: first.id, label: "Sözleşme", position: 0, published: true }), /NAVIGATION_REQUIRES_PAGE/);
  } finally {
    for (const table of [consentDecisions, checkoutTextSnapshots, contentNavigation, contentRevisions, contentDocuments, privacyRequests, auditEvents]) await cleanup.db.delete(table).where(eq(table.storeId, store.id));
    await cleanup.db.delete(stores).where(eq(stores.id, store.id)); await client.close(); await cleanup.close();
  }
});
