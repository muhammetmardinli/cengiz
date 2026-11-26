import { createHash, randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { checkoutIntents, commerceOutbox, createDatabaseClient, financialEntries, orderEvents, orderItems, orders, paymentAttempts, paymentNotifications, storeConnections } from "@cengiz/db";
import { createPaytrIframeAdapter, decryptPayload, paytrCallbackDedupe, paytrCallbackSchema, type PaytrCredentials } from "@cengiz/integrations";

type Client = ReturnType<typeof createDatabaseClient>;
type InventorySettlement = { status: string; needsRefundReview?: boolean };
type SettlementOptions = { settleStock: (reservationId: string) => Promise<InventorySettlement>; releaseStock: (reservationId: string) => Promise<unknown>; settlePromotions: (sourceRef: string, kind: "commit" | "release", reason: string) => Promise<unknown> };
export class PaymentError extends Error { constructor(public code: string, public status = 409) { super(code); } }
const sessionSchema = z.object({ orderId: z.uuid(), idempotencyKey: z.string().trim().min(8).max(160), userIp: z.union([z.ipv4(), z.ipv6()]), email: z.email().max(100) }).strict();
const address = z.object({ recipient: z.string().min(1), phone: z.string().min(1), province: z.string().min(1), district: z.string().min(1), line1: z.string().min(1), line2: z.string().optional(), postalCode: z.string().optional() }).passthrough();

export function createPaymentService(options: { client: Client; storeId: string; baseURL: string; encryptionKey: string; settlements: SettlementOptions; fetcher?: typeof fetch }) {
  const { client, storeId, baseURL, encryptionKey, settlements } = options;
  const attemptScope = (merchantOrderId: string) => and(eq(paymentAttempts.storeId, storeId), eq(paymentAttempts.merchantOrderId, merchantOrderId));
  async function connection() {
    const [record] = await client.db.select().from(storeConnections).where(and(eq(storeConnections.storeId, storeId), eq(storeConnections.kind, "payment")));
    if (!record || record.provider !== "paytr" || !record.secretEnvelope || !record.publicConfig.merchantId) throw new PaymentError("PAYTR_NOT_CONFIGURED", 503);
    if (record.mode !== "test") throw new PaymentError("PAYMENT_LIVE_DISABLED", 503);
    const secret = z.object({ merchantKey: z.string().min(1), merchantSalt: z.string().min(1) }).parse(decryptPayload(encryptionKey, `${storeId}:connection:payment:${record.version}`, record.secretEnvelope));
    return { credentials: { merchantId: record.publicConfig.merchantId, ...secret } satisfies PaytrCredentials, mode: record.mode };
  }
  async function createSession(raw: unknown) {
    const input = sessionSchema.parse(raw); const configured = await connection();
    const existingRows = await client.db.select().from(paymentAttempts).where(and(eq(paymentAttempts.storeId, storeId), eq(paymentAttempts.idempotencyKey, input.idempotencyKey)));
    const existing = existingRows[0];
    if (existing) {
      if (existing.orderId !== input.orderId) throw new PaymentError("IDEMPOTENCY_CONFLICT");
      if (existing.sessionToken) return { attemptId: existing.id, merchantOrderId: existing.merchantOrderId, iframeUrl: `https://www.paytr.com/odeme/guvenli/${encodeURIComponent(existing.sessionToken)}`, status: existing.status };
    }
    const [order] = await client.db.select().from(orders).where(and(eq(orders.storeId, storeId), eq(orders.id, input.orderId)));
    if (!order) throw new PaymentError("ORDER_NOT_FOUND", 404);
    if (order.paymentStatus === "paid" || order.status === "cancelled") throw new PaymentError("ORDER_NOT_PAYABLE");
    const parsedAddress = address.parse(order.addressSnapshot);
    const items = await client.db.select().from(orderItems).where(and(eq(orderItems.storeId, storeId), eq(orderItems.orderId, order.id)));
    if (!items.length) throw new PaymentError("ORDER_EMPTY");
    const proposedMerchantOrderId = existing?.merchantOrderId ?? `CNGZ${randomUUID().replaceAll("-", "")}`;
    let attempt = existing;
    if (!attempt) {
      const [inserted] = await client.db.insert(paymentAttempts).values({ storeId, orderId: order.id, provider: "paytr", merchantOrderId: proposedMerchantOrderId, idempotencyKey: input.idempotencyKey, requestedAmountMinor: order.payableMinor }).onConflictDoNothing({ target: [paymentAttempts.storeId, paymentAttempts.idempotencyKey] }).returning();
      attempt = inserted ?? (await client.db.select().from(paymentAttempts).where(and(eq(paymentAttempts.storeId, storeId), eq(paymentAttempts.idempotencyKey, input.idempotencyKey))))[0];
      if (!attempt) throw new PaymentError("PAYMENT_ATTEMPT_MISSING", 500);
      if (attempt.orderId !== input.orderId) throw new PaymentError("IDEMPOTENCY_CONFLICT");
      if (attempt.sessionToken) return { attemptId: attempt.id, merchantOrderId: attempt.merchantOrderId, iframeUrl: `https://www.paytr.com/odeme/guvenli/${encodeURIComponent(attempt.sessionToken)}`, status: attempt.status };
    }
    const [claimed] = await client.db.update(paymentAttempts).set({ status: "pending", updatedAt: new Date() }).where(and(eq(paymentAttempts.id, attempt.id), eq(paymentAttempts.status, "created"))).returning();
    if (!claimed) {
      const [current] = await client.db.select().from(paymentAttempts).where(eq(paymentAttempts.id, attempt.id));
      if (current?.sessionToken) return { attemptId: current.id, merchantOrderId: current.merchantOrderId, iframeUrl: `https://www.paytr.com/odeme/guvenli/${encodeURIComponent(current.sessionToken)}`, status: current.status };
      throw new PaymentError(current?.status === "failed" ? "PAYTR_SESSION_FAILED" : current?.status === "pending" ? "PAYTR_SESSION_PENDING" : "PAYMENT_REVIEW_REQUIRED");
    }
    attempt = claimed; const merchantOrderId = attempt.merchantOrderId;
    const basket = items.map((item) => { const line = item.lineSnapshot as Record<string, unknown>; const amount = BigInt(typeof line.payableMinor === "string" ? line.payableMinor : "0"); return [item.titleSnapshot, `${amount / 100n}.${String(amount % 100n).padStart(2, "0")}`, 1] as [string, string, number]; });
    const adapter = createPaytrIframeAdapter(configured.credentials, options.fetcher);
    try {
      const result = await adapter.createSession({ merchantOrderId, userIp: input.userIp, email: input.email, paymentAmountMinor: order.payableMinor.toString(), basket, userName: parsedAddress.recipient.slice(0, 60), userAddress: `${parsedAddress.line1}${parsedAddress.line2 ? ` ${parsedAddress.line2}` : ""}, ${parsedAddress.district}/${parsedAddress.province} ${parsedAddress.postalCode ?? ""}`.trim().slice(0, 400), userPhone: parsedAddress.phone.slice(0, 20), okUrl: `${baseURL}/odeme/sonuc?siparis=${order.id}`, failUrl: `${baseURL}/odeme/sonuc?siparis=${order.id}`, testMode: true, timeoutMinutes: 15, noInstallment: false, maxInstallment: 0, language: "tr" });
      if (result.state === "failed") { await client.db.update(paymentAttempts).set({ status: "failed", failureCode: "SESSION_REJECTED", failureMessage: result.reason.slice(0, 500), updatedAt: new Date() }).where(eq(paymentAttempts.id, attempt.id)); const [heldIntent]=await client.db.select({intent:checkoutIntents}).from(orders).innerJoin(checkoutIntents,and(eq(checkoutIntents.storeId,storeId),eq(checkoutIntents.id,orders.checkoutIntentId))).where(and(eq(orders.storeId,storeId),eq(orders.id,order.id)));if(heldIntent?.intent.stockReservationId)await settlements.releaseStock(heldIntent.intent.stockReservationId);if(heldIntent?.intent.promotionSourceRef)await settlements.settlePromotions(heldIntent.intent.promotionSourceRef,"release","PayTR ödeme alanını oluşturmayı reddetti.").catch(()=>undefined);await client.db.transaction(async tx=>{const [current]=await tx.select().from(orders).where(and(eq(orders.storeId,storeId),eq(orders.id,order.id))).for("update");if(current?.paymentStatus==="pending"){await tx.update(orders).set({paymentStatus:"failed",updatedAt:new Date()}).where(eq(orders.id,order.id));await tx.insert(orderEvents).values({storeId,orderId:order.id,kind:"payment_session_failed",actorKind:"provider",actorRef:"paytr",detail:{attemptId:attempt.id}});}});throw new PaymentError("PAYTR_SESSION_FAILED", 502); }
      await client.db.update(paymentAttempts).set({ status: "session_ready", sessionToken: result.token, sessionTokenHash: createHash("sha256").update(result.token).digest("hex"), updatedAt: new Date() }).where(eq(paymentAttempts.id, attempt.id));
      return { attemptId: attempt.id, merchantOrderId, iframeUrl: result.iframeUrl, status: "session_ready" as const };
    } catch (error) {
      if (error instanceof PaymentError) throw error;
      await client.db.update(paymentAttempts).set({ status: "review", failureCode: "SESSION_UNKNOWN", updatedAt: new Date() }).where(eq(paymentAttempts.id, attempt.id));
      throw new PaymentError("PAYTR_SESSION_UNKNOWN", 503);
    }
  }
  async function reviewNotification(attempt: typeof paymentAttempts.$inferSelect, notificationId: string, reasons: string[], captured: bigint) {
    await client.db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(and(eq(orders.storeId, storeId), eq(orders.id, attempt.orderId))).for("update"); if (!order) throw new PaymentError("ORDER_NOT_FOUND", 404);
      if (order.paymentStatus !== "paid") await tx.update(orders).set({ paymentStatus: "review", updatedAt: new Date() }).where(and(eq(orders.storeId, storeId), eq(orders.id, order.id)));
      await tx.update(paymentAttempts).set({ status: "review", capturedAmountMinor: captured, failureCode: "CALLBACK_REVIEW", failureMessage: reasons.join(",").slice(0, 500), updatedAt: new Date() }).where(eq(paymentAttempts.id, attempt.id));
      await tx.update(paymentNotifications).set({ processingStatus: "review", processedAt: new Date() }).where(eq(paymentNotifications.id, notificationId));
      await tx.insert(orderEvents).values({ storeId, orderId: order.id, kind: "payment_review", actorKind: "provider", actorRef: "paytr", detail: { attemptId: attempt.id, reasons } });
      await tx.insert(commerceOutbox).values({ storeId, aggregateKind: "order", aggregateRef: order.id, kind: "payment.review_required", dedupeKey: `paytr-review:${notificationId}`, payload: { orderId: order.id, attemptId: attempt.id, reasons } }).onConflictDoNothing();
    });
  }
  async function applyCallback(raw: unknown) {
    const callback = paytrCallbackSchema.parse(raw); const [attempt] = await client.db.select().from(paymentAttempts).where(attemptScope(callback.merchant_oid));
    if (!attempt) throw new PaymentError("PAYTR_ORDER_UNKNOWN", 404);
    const configured = await connection(); const adapter = createPaytrIframeAdapter(configured.credentials, options.fetcher); const dedupeHash = paytrCallbackDedupe(callback);
    if (!adapter.verifyCallback(callback)) throw new PaymentError("PAYTR_BAD_HASH", 400);
    const [inserted] = await client.db.insert(paymentNotifications).values({ storeId, attemptId: attempt.id, dedupeHash, providerStatus: callback.status, totalAmountMinor: BigInt(callback.total_amount), paymentAmountMinor: callback.payment_amount ? BigInt(callback.payment_amount) : null, currency: callback.currency, paymentType: callback.payment_type, testMode: callback.test_mode === undefined ? null : callback.test_mode === "1", failedReasonCode: callback.failed_reason_code, failedReasonMessage: callback.failed_reason_msg }).onConflictDoNothing({ target: [paymentNotifications.storeId, paymentNotifications.dedupeHash] }).returning();
    const notification = inserted ?? (await client.db.select().from(paymentNotifications).where(and(eq(paymentNotifications.storeId, storeId), eq(paymentNotifications.dedupeHash, dedupeHash))))[0];
    if (!notification) throw new PaymentError("PAYTR_NOTIFICATION_MISSING", 500);
    if (!inserted && (notification.processingStatus !== "received" || notification.providerStatus !== callback.status || notification.totalAmountMinor.toString() !== callback.total_amount || notification.paymentAmountMinor?.toString() !== callback.payment_amount)) return { ok: true, duplicate: true };
    const captured = BigInt(callback.total_amount);
    const reasons = [callback.payment_amount !== attempt.requestedAmountMinor.toString() ? "PAYMENT_AMOUNT_MISMATCH" : null, !["TL", "TRY"].includes(callback.currency) ? "CURRENCY_MISMATCH" : null, callback.test_mode !== "1" ? "TEST_MODE_MISMATCH" : null].filter((value): value is string => !!value);
    if (reasons.length) { await reviewNotification(attempt, notification.id, reasons, captured); return { ok: true, review: true }; }
    const [intent] = await client.db.select().from(checkoutIntents).innerJoin(orders, and(eq(orders.storeId, checkoutIntents.storeId), eq(orders.checkoutIntentId, checkoutIntents.id))).where(and(eq(orders.storeId, storeId), eq(orders.id, attempt.orderId))).then((rows) => rows.map((row) => row.checkout_intents));
    if (!intent?.stockReservationId) throw new PaymentError("CHECKOUT_RESERVATION_MISSING", 500);
    if (callback.status === "failed") {
      const [current] = await client.db.select().from(orders).where(and(eq(orders.storeId, storeId), eq(orders.id, attempt.orderId)));
      if (current?.paymentStatus !== "paid") {
        await settlements.releaseStock(intent.stockReservationId);
        if (intent.promotionSourceRef) await settlements.settlePromotions(intent.promotionSourceRef, "release", "PayTR ödeme bildirimi başarısız oldu.").catch(() => undefined);
      }
      await client.db.transaction(async (tx) => {
        const [order] = await tx.select().from(orders).where(and(eq(orders.storeId, storeId), eq(orders.id, attempt.orderId))).for("update"); if (!order) throw new PaymentError("ORDER_NOT_FOUND", 404);
        if (order.paymentStatus === "paid") { await tx.update(paymentNotifications).set({ processingStatus: "duplicate", processedAt: new Date() }).where(eq(paymentNotifications.id, notification.id)); return; }
        await tx.update(orders).set({ paymentStatus: "failed", updatedAt: new Date() }).where(eq(orders.id, order.id));
        await tx.update(paymentAttempts).set({ status: "failed", capturedAmountMinor: captured, failureCode: callback.failed_reason_code ?? "PAYTR_FAILED", failureMessage: callback.failed_reason_msg, updatedAt: new Date() }).where(eq(paymentAttempts.id, attempt.id));
        await tx.update(paymentNotifications).set({ processingStatus: "applied", processedAt: new Date() }).where(eq(paymentNotifications.id, notification.id));
        await tx.insert(orderEvents).values({ storeId, orderId: order.id, kind: "payment_failed", actorKind: "provider", actorRef: "paytr", detail: { attemptId: attempt.id, reasonCode: callback.failed_reason_code ?? null } });
      });
      return { ok: true };
    }
    const stock = await settlements.settleStock(intent.stockReservationId);
    let promotionReview = false;
    if (intent.promotionSourceRef) await settlements.settlePromotions(intent.promotionSourceRef, "commit", "PayTR doğrulanmış tahsilatı.").catch(() => { promotionReview = true; });
    if (stock.needsRefundReview || stock.status === "review" || promotionReview) { await reviewNotification(attempt, notification.id, [stock.needsRefundReview || stock.status === "review" ? "LATE_STOCK_REVIEW" : "PROMOTION_REVIEW"], captured); return { ok: true, review: true }; }
    await client.db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(and(eq(orders.storeId, storeId), eq(orders.id, attempt.orderId))).for("update"); if (!order) throw new PaymentError("ORDER_NOT_FOUND", 404);
      if (order.paymentStatus === "paid") { await tx.update(paymentNotifications).set({ processingStatus: "duplicate", processedAt: new Date() }).where(eq(paymentNotifications.id, notification.id)); return; }
      await tx.update(orders).set({ paymentStatus: "paid", status: "confirmed", updatedAt: new Date() }).where(eq(orders.id, order.id));
      await tx.update(paymentAttempts).set({ status: "paid", capturedAmountMinor: captured, paidAt: new Date(), failureCode: null, failureMessage: null, updatedAt: new Date() }).where(eq(paymentAttempts.id, attempt.id));
      await tx.update(paymentNotifications).set({ processingStatus: "applied", processedAt: new Date() }).where(eq(paymentNotifications.id, notification.id));
      await tx.insert(orderEvents).values({ storeId, orderId: order.id, kind: "payment_confirmed", actorKind: "provider", actorRef: "paytr", detail: { attemptId: attempt.id, capturedAmountMinor: captured.toString() } });
      await tx.insert(financialEntries).values({ storeId, orderId: order.id, idempotencyKey: `capture:${attempt.id}`, kind: "capture", source: "paytr", sourceReference: attempt.merchantOrderId, amountMinor: captured, occurredAt: new Date() }).onConflictDoNothing();
      await tx.insert(commerceOutbox).values({ storeId, aggregateKind: "order", aggregateRef: order.id, kind: "payment.confirmed", dedupeKey: `paytr-paid:${attempt.id}`, payload: { orderId: order.id, attemptId: attempt.id, capturedAmountMinor: captured.toString(), currency: "TRY" } }).onConflictDoNothing();
    });
    return { ok: true };
  }
  async function handleCallback(request: Request) {
    try {
      if (request.method !== "POST") return new Response("", { status: 405 });
      if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) throw new PaymentError("FORM_REQUIRED", 415);
      const body = await request.text(); if (body.length > 16_384) throw new PaymentError("BODY_TOO_LARGE", 413);
      const params = new URLSearchParams(body); if ([...new Set(params.keys())].some((key) => params.getAll(key).length !== 1)) throw new PaymentError("DUPLICATE_FIELD", 400);
      await applyCallback(Object.fromEntries(params)); return new Response("OK", { status: 200, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
    } catch (error) {
      if (error instanceof PaymentError) return new Response(error.code === "PAYTR_BAD_HASH" ? "PAYTR notification failed: bad hash" : error.code, { status: error.status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
      if (error instanceof z.ZodError) return new Response("INVALID_INPUT", { status: 400 });
      console.error("PayTR callback failed", error); return new Response("INTERNAL_ERROR", { status: 500 });
    }
  }
  return { createSession, applyCallback, handleCallback };
}
