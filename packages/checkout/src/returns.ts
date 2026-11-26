import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { AccessError, type createStaffService } from "@cengiz/auth";
import { allocateMinor } from "@cengiz/commerce";
import {
  checkoutIntents, commerceOutbox, createDatabaseClient, financialEntries, fulfillmentPackages,
  orderEvents, orderItems, orders, paymentAttempts, refundRequestItems, refundRequests,
  returnRequestItems, returnRequests, shipments,
} from "@cengiz/db";

type Client = ReturnType<typeof createDatabaseClient>;
type Staff = ReturnType<typeof createStaffService>;
export class ReturnError extends Error { constructor(public code: string, public status = 409) { super(code); } }

const refundCommandSchema = z.object({ action: z.literal("refund.request"), orderId: z.uuid(), idempotencyKey: z.string().trim().min(8).max(160), items: z.array(z.object({ orderItemId: z.uuid(), quantity: z.number().int().min(1).max(1000) }).strict()).min(1).max(50), reason: z.string().trim().min(5).max(500), returnId: z.uuid().optional() }).strict();
const returnRequestSchema = z.object({ orderId: z.uuid(), idempotencyKey: z.string().trim().min(8).max(160), reason: z.string().trim().min(5).max(500), items: z.array(z.object({ orderItemId: z.uuid(), quantity: z.number().int().min(1).max(1000) }).strict()).min(1).max(50) }).strict();
const returnReviewSchema = z.object({ returnId: z.uuid(), status: z.enum(["reviewing", "waiting_item", "rejected", "cancelled"]), resolution: z.string().trim().min(5).max(500) }).strict();
const returnResolveSchema = z.object({ returnId: z.uuid(), resolution: z.string().trim().min(5).max(500), items: z.array(z.object({ orderItemId: z.uuid(), decision: z.enum(["restock", "quarantine", "no_stock", "reject"]) }).strict()).min(1).max(50) }).strict();
const resultSchema = z.object({ refundId: z.uuid(), result: z.enum(["confirmed", "failed", "unknown"]), providerReference: z.string().trim().min(3).max(200) }).strict();

function parseLine(value: Record<string, unknown>) {
  const parsed = z.object({ payableMinor: z.string().regex(/^\d+$/), taxMinor: z.string().regex(/^\d+$/), refundableUnitsMinor: z.array(z.string().regex(/^\d+$/)).min(1) }).passthrough().safeParse(value);
  if (!parsed.success) throw new ReturnError("ORDER_ALLOCATION_INVALID", 422);
  return parsed.data;
}

export function createReturnService(options: {
  client: Client; staff: Staff; storeId: string;
  inventory: { acceptReturn(input: { variantId: string; quantity: number; sourceRef: string; sellable: boolean; reason: string }): Promise<unknown>; release(id: string, reason?: "expired" | "released"): Promise<unknown> };
  promotions?: { settle(sourceRef: string, kind: "release" | "refund", reason: string): Promise<unknown> };
}) {
  const { client, staff, storeId, inventory, promotions } = options;
  const orderScope = (id: string) => and(eq(orders.storeId, storeId), eq(orders.id, id));

  async function detail(headers: Headers, orderId: string) {
    await staff.requireStaff(headers, "operations.read", storeId); z.uuid().parse(orderId);
    const returns = await client.db.select().from(returnRequests).where(and(eq(returnRequests.storeId, storeId), eq(returnRequests.orderId, orderId))).orderBy(desc(returnRequests.createdAt));
    const refunds = await client.db.select().from(refundRequests).where(and(eq(refundRequests.storeId, storeId), eq(refundRequests.orderId, orderId))).orderBy(desc(refundRequests.createdAt));
    const returnIds = returns.map((row) => row.id), refundIds = refunds.map((row) => row.id);
    const [returnItems, refundItems] = await Promise.all([
      returnIds.length ? client.db.select().from(returnRequestItems).where(and(eq(returnRequestItems.storeId, storeId), inArray(returnRequestItems.returnId, returnIds))) : Promise.resolve([]),
      refundIds.length ? client.db.select().from(refundRequestItems).where(and(eq(refundRequestItems.storeId, storeId), inArray(refundRequestItems.refundId, refundIds))) : Promise.resolve([]),
    ]);
    const captured = await capturedMinor(orderId); const reserved = refunds.filter((row) => ["pending_external", "processing", "review", "succeeded"].includes(row.status)).reduce((sum, row) => sum + row.requestedAmountMinor, 0n);
    return {
      returns: returns.map((row) => ({ ...row, items: returnItems.filter((item) => item.returnId === row.id) })),
      refunds: refunds.map((row) => ({ ...row, requestedAmountMinor: row.requestedAmountMinor.toString(), refundedAmountMinor: row.refundedAmountMinor?.toString() ?? null, items: refundItems.filter((item) => item.refundId === row.id).map((item) => ({ ...item, amountMinor: item.amountMinor.toString(), taxMinor: item.taxMinor.toString() })) })),
      capturedMinor: captured.toString(), remainingRefundableMinor: (captured > reserved ? captured - reserved : 0n).toString(),
    };
  }

  async function capturedMinor(orderId: string) {
    const [row] = await client.db.select({ amount: sql<bigint>`coalesce(max(${paymentAttempts.capturedAmountMinor}), 0)`.mapWith(paymentAttempts.capturedAmountMinor) }).from(paymentAttempts).where(and(eq(paymentAttempts.storeId, storeId), eq(paymentAttempts.orderId, orderId), eq(paymentAttempts.status, "paid")));
    return row?.amount ?? 0n;
  }

  async function cancel(headers: Headers, orderId: string, reasonInput: unknown) {
    const reason = z.string().trim().min(5).max(500).parse(reasonInput); const actor = await staff.requireStaff(headers, "orders.prepare", storeId); z.uuid().parse(orderId);
    const [order] = await client.db.select().from(orders).where(orderScope(orderId)); if (!order) throw new ReturnError("ORDER_NOT_FOUND", 404);
    const shipped = await client.db.select({ id: shipments.id }).from(shipments).innerJoin(fulfillmentPackages, and(eq(fulfillmentPackages.storeId, shipments.storeId), eq(fulfillmentPackages.id, shipments.packageId))).where(and(eq(shipments.storeId, storeId), eq(fulfillmentPackages.orderId, orderId), inArray(shipments.status, ["shipped", "delivered", "issue"]))).limit(1);
    if (shipped.length) throw new ReturnError("RETURN_REQUIRED");
    if (["paid", "refunded"].includes(order.paymentStatus)) throw new ReturnError("REFUND_REQUIRED");
    if (order.status === "cancelled") return { status: "cancelled" };
    const [intent] = await client.db.select().from(checkoutIntents).where(and(eq(checkoutIntents.storeId, storeId), eq(checkoutIntents.id, order.checkoutIntentId)));
    if (intent?.stockReservationId) await inventory.release(intent.stockReservationId, "released");
    if (intent?.promotionSourceRef && promotions) await promotions.settle(intent.promotionSourceRef, "release", `Sipariş iptali: ${reason}`);
    return client.db.transaction(async (tx) => {
      const [locked] = await tx.select().from(orders).where(orderScope(orderId)).for("update"); if (!locked) throw new ReturnError("ORDER_NOT_FOUND", 404);
      await tx.update(fulfillmentPackages).set({ status: "cancelled", updatedAt: new Date() }).where(and(eq(fulfillmentPackages.storeId, storeId), eq(fulfillmentPackages.orderId, orderId), inArray(fulfillmentPackages.status, ["draft", "ready"])));
      await tx.update(orders).set({ status: "cancelled", fulfillmentStatus: "cancelled", updatedAt: new Date() }).where(orderScope(orderId));
      await tx.insert(orderEvents).values({ storeId, orderId, kind: "order_cancelled", actorKind: "staff", actorRef: actor.userId, detail: { reason, paymentStatus: locked.paymentStatus, stockReleased: Boolean(intent?.stockReservationId), promotionReleased: Boolean(intent?.promotionSourceRef) } });
      return { status: "cancelled" };
    });
  }

  async function requestReturn(headers: Headers, input: unknown, customer?: { profileIds: string[]; actorRef: string }) {
    const value = returnRequestSchema.parse(input); const actor = customer ? { userId: customer.actorRef } : await staff.requireStaff(headers, "returns.review", storeId);
    return client.db.transaction(async (tx) => {
      const [existing] = await tx.select().from(returnRequests).where(and(eq(returnRequests.storeId, storeId), eq(returnRequests.idempotencyKey, value.idempotencyKey)));
      if (existing) { if (existing.orderId !== value.orderId) throw new ReturnError("IDEMPOTENCY_CONFLICT"); if (customer) { const [owned] = await tx.select().from(orders).where(orderScope(value.orderId)); if (!owned?.customerId || !customer.profileIds.includes(owned.customerId)) throw new ReturnError("ORDER_NOT_FOUND", 404); } return existing; }
      const [order] = await tx.select().from(orders).where(orderScope(value.orderId)).for("update"); if (!order) throw new ReturnError("ORDER_NOT_FOUND", 404);
      if (customer && (!order.customerId || !customer.profileIds.includes(order.customerId))) throw new ReturnError("ORDER_NOT_FOUND", 404);
      if (order.paymentStatus !== "paid" || order.shippingStatus === "pending") throw new ReturnError("RETURN_NOT_AVAILABLE");
      const ids = value.items.map((item) => item.orderItemId); if (new Set(ids).size !== ids.length) throw new ReturnError("DUPLICATE_ITEM", 400);
      const rows = await tx.select().from(orderItems).where(and(eq(orderItems.storeId, storeId), eq(orderItems.orderId, value.orderId), inArray(orderItems.id, ids)));
      if (rows.length !== ids.length) throw new ReturnError("ORDER_ITEM_NOT_FOUND", 404);
      const active = await tx.select({ orderItemId: returnRequestItems.orderItemId, quantity: returnRequestItems.quantity }).from(returnRequestItems).innerJoin(returnRequests, and(eq(returnRequests.storeId, returnRequestItems.storeId), eq(returnRequests.id, returnRequestItems.returnId))).where(and(eq(returnRequests.storeId, storeId), eq(returnRequests.orderId, value.orderId), inArray(returnRequests.status, ["requested", "reviewing", "waiting_item", "received", "accepted"]), inArray(returnRequestItems.orderItemId, ids)));
      for (const requested of value.items) {
        const ordered = rows.find((row) => row.id === requested.orderItemId)!; const used = active.filter((row) => row.orderItemId === requested.orderItemId).reduce((sum, row) => sum + row.quantity, 0);
        if (requested.quantity + used > ordered.quantity) throw new ReturnError("RETURN_QUANTITY_EXCEEDED");
      }
      const [record] = await tx.insert(returnRequests).values({ storeId, orderId: value.orderId, idempotencyKey: value.idempotencyKey, reason: value.reason, createdBy: actor.userId }).returning();
      await tx.insert(returnRequestItems).values(value.items.map((item) => ({ storeId, returnId: record.id, orderItemId: item.orderItemId, quantity: item.quantity })));
      await tx.insert(orderEvents).values({ storeId, orderId: value.orderId, kind: "return_requested", actorKind: customer ? "customer" : "staff", actorRef: actor.userId, detail: { returnId: record.id, items: value.items, stockChanged: false } });
      return record;
    });
  }

  async function reviewReturn(headers: Headers, input: unknown) {
    const value = returnReviewSchema.parse(input); const actor = await staff.requireStaff(headers, "returns.review", storeId);
    return client.db.transaction(async (tx) => {
      const [record] = await tx.select().from(returnRequests).where(and(eq(returnRequests.storeId, storeId), eq(returnRequests.id, value.returnId))).for("update"); if (!record) throw new ReturnError("RETURN_NOT_FOUND", 404);
      if (["accepted", "rejected", "cancelled"].includes(record.status)) throw new ReturnError("RETURN_STATE_FORBIDDEN");
      const [updated] = await tx.update(returnRequests).set({ status: value.status, resolution: value.resolution, reviewedBy: actor.userId, updatedAt: new Date(), ...(["rejected", "cancelled"].includes(value.status) ? { resolvedAt: new Date() } : {}) }).where(eq(returnRequests.id, record.id)).returning();
      await tx.insert(orderEvents).values({ storeId, orderId: record.orderId, kind: `return_${value.status}`, actorKind: "staff", actorRef: actor.userId, detail: { returnId: record.id, resolution: value.resolution } }); return updated;
    });
  }

  async function receiveReturn(headers: Headers, returnId: string) {
    const actor = await staff.requireStaff(headers, "returns.receive", storeId); z.uuid().parse(returnId);
    return client.db.transaction(async (tx) => {
      const [record] = await tx.select().from(returnRequests).where(and(eq(returnRequests.storeId, storeId), eq(returnRequests.id, returnId))).for("update"); if (!record) throw new ReturnError("RETURN_NOT_FOUND", 404);
      if (record.status === "received") return record; if (!['requested', 'reviewing', 'waiting_item'].includes(record.status)) throw new ReturnError("RETURN_STATE_FORBIDDEN");
      const [updated] = await tx.update(returnRequests).set({ status: "received", receivedBy: actor.userId, receivedAt: new Date(), updatedAt: new Date() }).where(eq(returnRequests.id, returnId)).returning();
      await tx.insert(orderEvents).values({ storeId, orderId: record.orderId, kind: "return_received", actorKind: "staff", actorRef: actor.userId, detail: { returnId, stockChanged: false } }); return updated;
    });
  }

  async function resolveReturn(headers: Headers, input: unknown) {
    const value = returnResolveSchema.parse(input); const actor = await staff.requireStaff(headers, "returns.review", storeId);
    const [record] = await client.db.select().from(returnRequests).where(and(eq(returnRequests.storeId, storeId), eq(returnRequests.id, value.returnId))); if (!record) throw new ReturnError("RETURN_NOT_FOUND", 404);
    const rows = await client.db.select({ item: returnRequestItems, orderItem: orderItems }).from(returnRequestItems).innerJoin(orderItems, and(eq(orderItems.storeId, returnRequestItems.storeId), eq(orderItems.id, returnRequestItems.orderItemId))).where(and(eq(returnRequestItems.storeId, storeId), eq(returnRequestItems.returnId, value.returnId)));
    if (rows.length !== value.items.length || value.items.some((item) => !rows.some((row) => row.item.orderItemId === item.orderItemId))) throw new ReturnError("RETURN_ITEMS_INCOMPLETE");
    if (["accepted", "rejected"].includes(record.status)) {
      const same = record.resolution === value.resolution && value.items.every((decision) => { const item = rows.find((row) => row.item.orderItemId === decision.orderItemId)!.item; return decision.decision === "reject" ? item.status === "rejected" : item.status === "accepted" && item.stockDecision === decision.decision; });
      if (!same) throw new ReturnError("RETURN_RESULT_CONFLICT"); return record;
    }
    if (record.status !== "received") throw new ReturnError("RETURN_NOT_RECEIVED");
    for (const decision of value.items) {
      const row = rows.find((candidate) => candidate.item.orderItemId === decision.orderItemId)!;
      if (decision.decision === "restock" || decision.decision === "quarantine") await inventory.acceptReturn({ variantId: row.orderItem.variantId, quantity: row.item.quantity, sourceRef: `return:${value.returnId}:${row.item.orderItemId}`, sellable: decision.decision === "restock", reason: value.resolution });
    }
    return client.db.transaction(async (tx) => {
      const [locked] = await tx.select().from(returnRequests).where(and(eq(returnRequests.storeId, storeId), eq(returnRequests.id, value.returnId))).for("update"); if (!locked || !["received", "accepted"].includes(locked.status)) throw new ReturnError("RETURN_STATE_FORBIDDEN");
      for (const decision of value.items) await tx.update(returnRequestItems).set({ status: decision.decision === "reject" ? "rejected" : "accepted", stockDecision: decision.decision === "reject" ? "no_stock" : decision.decision, stockAppliedAt: ["restock", "quarantine"].includes(decision.decision) ? new Date() : null }).where(and(eq(returnRequestItems.storeId, storeId), eq(returnRequestItems.returnId, value.returnId), eq(returnRequestItems.orderItemId, decision.orderItemId)));
      const accepted = value.items.some((item) => item.decision !== "reject"); const [updated] = await tx.update(returnRequests).set({ status: accepted ? "accepted" : "rejected", resolution: value.resolution, reviewedBy: actor.userId, resolvedAt: new Date(), updatedAt: new Date() }).where(eq(returnRequests.id, value.returnId)).returning();
      await tx.insert(orderEvents).values({ storeId, orderId: record.orderId, kind: accepted ? "return_accepted" : "return_rejected", actorKind: "staff", actorRef: actor.userId, detail: { returnId: value.returnId, items: value.items, resolution: value.resolution } }); return updated;
    });
  }

  async function requestRefund(headers: Headers, input: unknown, reauthToken: string) {
    const value = refundCommandSchema.parse(input);
    return client.db.transaction(async (tx) => {
      await staff.requireStaff(headers, "refund.issue", storeId, tx);
      const [existing] = await tx.select().from(refundRequests).where(and(eq(refundRequests.storeId, storeId), eq(refundRequests.idempotencyKey, value.idempotencyKey)));
      if (existing) {
        const items = await tx.select().from(refundRequestItems).where(and(eq(refundRequestItems.storeId, storeId), eq(refundRequestItems.refundId, existing.id)));
        const same = existing.orderId === value.orderId && existing.returnId === (value.returnId ?? null) && existing.reason === value.reason && items.length === value.items.length && value.items.every((requested) => items.some((item) => item.orderItemId === requested.orderItemId && item.quantity === requested.quantity));
        if (!same) throw new ReturnError("IDEMPOTENCY_CONFLICT"); return { ...existing, requestedAmountMinor: existing.requestedAmountMinor.toString() };
      }
      const actor = await staff.authorizeCritical(tx, headers, value, z.string().min(40).max(100).parse(reauthToken), "refund.issue");
      const [order] = await tx.select().from(orders).where(orderScope(value.orderId)).for("update"); if (!order) throw new ReturnError("ORDER_NOT_FOUND", 404); if (order.paymentStatus !== "paid") throw new ReturnError("REFUND_REQUIRES_PAID_ORDER");
      if (value.returnId) { const [returned] = await tx.select().from(returnRequests).where(and(eq(returnRequests.storeId, storeId), eq(returnRequests.id, value.returnId), eq(returnRequests.orderId, value.orderId))); if (!returned || returned.status !== "accepted") throw new ReturnError("RETURN_NOT_ACCEPTED"); }
      const ids = value.items.map((item) => item.orderItemId); if (new Set(ids).size !== ids.length) throw new ReturnError("DUPLICATE_ITEM", 400);
      const lines = await tx.select().from(orderItems).where(and(eq(orderItems.storeId, storeId), eq(orderItems.orderId, value.orderId), inArray(orderItems.id, ids))); if (lines.length !== ids.length) throw new ReturnError("ORDER_ITEM_NOT_FOUND", 404);
      const previous = await tx.select({ item: refundRequestItems, status: refundRequests.status }).from(refundRequestItems).innerJoin(refundRequests, and(eq(refundRequests.storeId, refundRequestItems.storeId), eq(refundRequests.id, refundRequestItems.refundId))).where(and(eq(refundRequests.storeId, storeId), eq(refundRequests.orderId, value.orderId), inArray(refundRequests.status, ["pending_external", "processing", "review", "succeeded"]), inArray(refundRequestItems.orderItemId, ids)));
      const allocations = value.items.map((requested) => {
        const line = lines.find((item) => item.id === requested.orderItemId)!; const snapshot = parseLine(line.lineSnapshot); const used = new Set(previous.filter((row) => row.item.orderItemId === line.id).flatMap((row) => row.item.unitIndexes)); const available = snapshot.refundableUnitsMinor.map((_, index) => index).filter((index) => !used.has(index));
        if (requested.quantity > available.length) throw new ReturnError("REFUND_QUANTITY_EXCEEDED");
        const unitIndexes = available.slice(0, requested.quantity); const amountMinor = unitIndexes.reduce((sum, index) => sum + BigInt(snapshot.refundableUnitsMinor[index]), 0n); const taxByUnit = allocateMinor(BigInt(snapshot.taxMinor), snapshot.refundableUnitsMinor.map((weight, index) => ({ id: String(index), weight: BigInt(weight) })));
        const taxMinor = unitIndexes.reduce((sum, index) => sum + (taxByUnit.get(String(index)) ?? 0n), 0n);
        return { storeId, orderItemId: line.id, quantity: requested.quantity, unitIndexes, amountMinor, taxMinor, allocationSnapshot: { source: "order_line_snapshot", payableMinor: snapshot.payableMinor, taxMinor: snapshot.taxMinor, refundableUnitsMinor: snapshot.refundableUnitsMinor } };
      });
      const requestedAmountMinor = allocations.reduce((sum, row) => sum + row.amountMinor, 0n); const captured = await tx.select({ amount: sql<bigint>`coalesce(max(${paymentAttempts.capturedAmountMinor}), 0)`.mapWith(paymentAttempts.capturedAmountMinor) }).from(paymentAttempts).where(and(eq(paymentAttempts.storeId, storeId), eq(paymentAttempts.orderId, value.orderId), eq(paymentAttempts.status, "paid")));
      const reserved = await tx.select({ amount: sql<bigint>`coalesce(sum(${refundRequests.requestedAmountMinor}), 0)`.mapWith(refundRequests.requestedAmountMinor) }).from(refundRequests).where(and(eq(refundRequests.storeId, storeId), eq(refundRequests.orderId, value.orderId), inArray(refundRequests.status, ["pending_external", "processing", "review", "succeeded"])));
      if (requestedAmountMinor <= 0n || requestedAmountMinor + (reserved[0]?.amount ?? 0n) > (captured[0]?.amount ?? 0n)) throw new ReturnError("REFUND_AMOUNT_EXCEEDED");
      const [refund] = await tx.insert(refundRequests).values({ storeId, orderId: value.orderId, returnId: value.returnId, idempotencyKey: value.idempotencyKey, reason: value.reason, requestedAmountMinor, requestedBy: actor.userId }).returning();
      await tx.insert(refundRequestItems).values(allocations.map((row) => ({ ...row, refundId: refund.id })));
      await tx.insert(orderEvents).values({ storeId, orderId: value.orderId, kind: "refund_requested", actorKind: "staff", actorRef: actor.userId, detail: { refundId: refund.id, amountMinor: requestedAmountMinor.toString(), process: "manual_external", providerResult: "pending" } });
      return { ...refund, requestedAmountMinor: refund.requestedAmountMinor.toString() };
    });
  }

  async function recordRefundResult(headers: Headers, input: unknown) {
    const value = resultSchema.parse(input); const actor = await staff.requireStaff(headers, "refund.issue", storeId);
    return client.db.transaction(async (tx) => {
      const [refund] = await tx.select().from(refundRequests).where(and(eq(refundRequests.storeId, storeId), eq(refundRequests.id, value.refundId))).for("update"); if (!refund) throw new ReturnError("REFUND_NOT_FOUND", 404);
      if (["succeeded", "failed", "cancelled"].includes(refund.status)) { if (refund.providerReference !== value.providerReference || (refund.status === "succeeded" ? "confirmed" : "failed") !== value.result) throw new ReturnError("REFUND_RESULT_CONFLICT"); return refund; }
      const status = value.result === "confirmed" ? "succeeded" : value.result === "failed" ? "failed" : "review"; const now = new Date();
      const [updated] = await tx.update(refundRequests).set({ status, providerReference: value.providerReference, refundedAmountMinor: status === "succeeded" ? refund.requestedAmountMinor : null, resolvedBy: actor.userId, resolvedAt: status === "review" ? null : now, updatedAt: now }).where(eq(refundRequests.id, refund.id)).returning();
      if (status === "succeeded") {
        await tx.insert(financialEntries).values({ storeId, orderId: refund.orderId, refundId: refund.id, idempotencyKey: `refund:${refund.id}`, kind: "refund", source: refund.process, sourceReference: value.providerReference, amountMinor: refund.requestedAmountMinor, occurredAt: now }).onConflictDoNothing();
        const [total] = await tx.select({ amount: sql<bigint>`coalesce(sum(${refundRequests.requestedAmountMinor}), 0)`.mapWith(refundRequests.requestedAmountMinor) }).from(refundRequests).where(and(eq(refundRequests.storeId, storeId), eq(refundRequests.orderId, refund.orderId), eq(refundRequests.status, "succeeded")));
        const captured = await tx.select({ amount: sql<bigint>`coalesce(max(${paymentAttempts.capturedAmountMinor}), 0)`.mapWith(paymentAttempts.capturedAmountMinor) }).from(paymentAttempts).where(and(eq(paymentAttempts.storeId, storeId), eq(paymentAttempts.orderId, refund.orderId), eq(paymentAttempts.status, "paid")));
        const full = (total?.amount ?? 0n) >= (captured[0]?.amount ?? 0n);
        await tx.update(orders).set({ refundStatus: full ? "full" : "partial", ...(full ? { paymentStatus: "refunded" } : {}), updatedAt: now }).where(orderScope(refund.orderId));
        await tx.insert(commerceOutbox).values({ storeId, aggregateKind: "order", aggregateRef: refund.orderId, kind: "refund.succeeded", dedupeKey: `refund:${refund.id}:succeeded`, payload: { refundId: refund.id, amountMinor: refund.requestedAmountMinor.toString(), providerReference: value.providerReference } }).onConflictDoNothing();
      }
      await tx.insert(orderEvents).values({ storeId, orderId: refund.orderId, kind: status === "succeeded" ? "refund_succeeded" : status === "failed" ? "refund_failed" : "refund_result_uncertain", actorKind: "staff", actorRef: actor.userId, detail: { refundId: refund.id, providerReference: value.providerReference, status } }); return updated;
    });
  }

  return { detail, cancel, requestReturn, requestCustomerReturn: (input: unknown, principal: { profileIds: string[]; actorRef: string }) => requestReturn(new Headers(), input, principal), reviewReturn, receiveReturn, resolveReturn, requestRefund, recordRefundResult };
}

export function returnFailure(error: unknown) {
  if (error instanceof AccessError || error instanceof ReturnError) return { code: error.code, status: error.status };
  if (error instanceof z.ZodError || error instanceof SyntaxError) return { code: "INVALID_INPUT", status: 400 };
  return null;
}
