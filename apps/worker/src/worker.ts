import { and, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { PgBoss, fromDrizzle, type JobWithMetadata } from "pg-boss";
import { integrationOutbox, integrationRequests, integrationEffects, inventoryReservations, promotionReservations, orderEvents, orders, customerProfiles, transactionMailEvents, stores } from "@cengiz/db";
import { createInventoryService } from "@cengiz/catalog/inventory";
import { expirePromotionDue } from "@cengiz/promotions/expiry";
import { IntegrationError, checkedSchema, createPublisher, createSafeLogger, decryptPayload, jobReferenceSchema, mailMessageSchema, queueName, type DatabaseClient, type JobReference, type MailProvider, type SafeLogger, type IntegrationTransaction } from "@cengiz/integrations";

export async function startIntegrationWorker(options: {
  client: DatabaseClient; connectionString: string; encryptionKey: string; mail: MailProvider; schema?: string; appOrigin?: string;
  logger?: SafeLogger; pollingSeconds?: number; superviseSeconds?: number; heartbeatRefreshSeconds?: number;
  afterDelivery?: () => Promise<void>;
}) {
  const schema = checkedSchema(options.schema); const log = options.logger ?? createSafeLogger();
  if (options.mail.mode === "local-capture" ? options.mail.idempotency !== "local-key" : options.mail.idempotency !== "provider-key") throw new IntegrationError("NOT_CONFIGURED");
  const boss = new PgBoss({ connectionString: options.connectionString, schema, max: 5, migrate: false, createSchema: false, supervise: true, schedule: false, superviseIntervalSeconds: options.superviseSeconds ?? 5, persistQueueStats: false, reindex: false });
  boss.on("error", () => log("worker.error", { errorCode: "QUEUE_ERROR" }));
  boss.on("warning", () => log("worker.error", { errorCode: "QUEUE_WARNING" }));
  const ownAttempt = async (tx: IntegrationTransaction, job: JobWithMetadata<JobReference>) => {
    const claim = await tx.execute(sql`SELECT id FROM ${sql.raw(`${schema}.job`)} WHERE id = ${job.id} AND name = ${queueName} AND state = 'active' AND retry_count = ${job.retryCount} FOR UPDATE`);
    return claim.rows.length === 1;
  };
  async function synchronizeFailures() {
    await options.client.db.execute(sql`UPDATE integration_outbox AS event SET status = 'failed', last_error_code = COALESCE(event.last_error_code, 'LEASE_EXHAUSTED') FROM ${sql.raw(`${schema}.job`)} AS job WHERE event.id = job.id AND job.name = ${queueName} AND job.state = 'failed' AND event.status IN ('pending', 'processing')`);
  }
  let timer: ReturnType<typeof setInterval> | undefined;
  let inventoryTimer: ReturnType<typeof setInterval> | undefined;
  let inventoryBusy = false;
  let promotionTimer: ReturnType<typeof setInterval> | undefined;
  let promotionBusy = false;
  let mailPublisher: Awaited<ReturnType<typeof createPublisher>> | undefined;
  let transactionTimer: ReturnType<typeof setInterval> | undefined;
  let transactionBusy = false;
  const transactionKinds = ["created", "payment_confirmed", "payment_failed", "manual_shipment_created", "shipment_delivered", "return_requested", "refund_succeeded"];
  const transactionText: Record<string, string> = { created: "Siparişiniz oluşturuldu.", payment_confirmed: "Ödemeniz onaylandı.", payment_failed: "Ödemeniz tamamlanamadı.", manual_shipment_created: "Siparişiniz kargoya verildi.", shipment_delivered: "Gönderiniz teslim edildi.", return_requested: "İade talebiniz alındı.", refund_succeeded: "Para iadeniz tamamlandı." };
  async function sweepTransactions() {
    if (transactionBusy || !mailPublisher) return; transactionBusy = true;
    try {
      const rows = await options.client.db.select({ event: orderEvents, order: orders, profile: customerProfiles, store: stores }).from(orderEvents)
        .innerJoin(orders, and(eq(orders.id, orderEvents.orderId), eq(orders.storeId, orderEvents.storeId)))
        .innerJoin(stores, eq(stores.id, orderEvents.storeId))
        .leftJoin(customerProfiles, and(eq(customerProfiles.id, orders.customerId), eq(customerProfiles.storeId, orders.storeId)))
        .leftJoin(transactionMailEvents, eq(transactionMailEvents.orderEventId, orderEvents.id))
        .where(and(inArray(orderEvents.kind, transactionKinds), isNull(transactionMailEvents.orderEventId)))
        .orderBy(orderEvents.occurredAt).limit(20);
      for (const { event, order, profile, store } of rows) {
        await options.client.db.transaction(async (tx) => {
          const mailEventId = profile ? await mailPublisher!.enqueueMail(tx, { storeId: event.storeId, correlationId: event.id, idempotencyKey: `order-event:${event.id}`, message: { kind: "order-update", to: profile.email, name: profile.name.slice(0, 100), storeName: store.name, url: options.appOrigin ?? "http://127.0.0.1:3000", body: `${transactionText[event.kind]}\nSipariş: ${order.id}` } }) : null;
          await tx.insert(transactionMailEvents).values({ orderEventId: event.id, storeId: event.storeId, mailEventId, status: mailEventId ? "queued" : "skipped" }).onConflictDoNothing();
        });
      }
    } catch { log("worker.error", { errorCode: "TRANSACTION_MAIL_SWEEP_FAILED" }); }
    finally { transactionBusy = false; }
  }
  async function sweepInventory() {
    if (inventoryBusy) return;
    inventoryBusy = true;
    try {
      const dueStores = await options.client.db.selectDistinct({ storeId: inventoryReservations.storeId }).from(inventoryReservations).where(and(eq(inventoryReservations.status, "active"), sql`${inventoryReservations.expiresAt} <= now()`)).limit(100);
      for (const { storeId } of dueStores) await createInventoryService({ client: options.client, storeId }).expireDue(new Date(), 50);
    } catch { log("worker.error", { errorCode: "INVENTORY_EXPIRY_FAILED" }); }
    finally { inventoryBusy = false; }
  }
  async function sweepPromotions() {
    if (promotionBusy) return;
    promotionBusy = true;
    try {
      const dueStores = await options.client.db.selectDistinct({ storeId: promotionReservations.storeId }).from(promotionReservations).where(and(eq(promotionReservations.status, "active"), sql`${promotionReservations.expiresAt} <= now()`)).limit(100);
      for (const { storeId } of dueStores) await expirePromotionDue(options.client, storeId);
    } catch { log("worker.error", { errorCode: "PROMOTION_EXPIRY_FAILED" }); }
    finally { promotionBusy = false; }
  }
  try {
    await boss.start();
    mailPublisher = await createPublisher({ client: options.client, encryptionKey: options.encryptionKey, schema });
    await synchronizeFailures();
    timer = setInterval(() => { void synchronizeFailures().catch(() => log("worker.error", { errorCode: "STATUS_SYNC_FAILED" })); }, 5_000);
    timer.unref();
    await sweepInventory();
    inventoryTimer = setInterval(() => { void sweepInventory(); }, 5_000);
    inventoryTimer.unref();
    await sweepPromotions();
    promotionTimer = setInterval(() => { void sweepPromotions(); }, 5_000);
    promotionTimer.unref();
    await sweepTransactions();
    transactionTimer = setInterval(() => { void sweepTransactions(); }, 10_000);
    transactionTimer.unref();
    const workOptions = { includeMetadata: true as const, batchSize: 1, localConcurrency: 1, pollingIntervalSeconds: options.pollingSeconds ?? 2, heartbeatRefreshSeconds: options.heartbeatRefreshSeconds ?? 5 };
    await boss.work<JobReference, void, typeof workOptions>(queueName, workOptions, async ([job]) => {
      let reference: JobReference;
      try { reference = jobReferenceSchema.parse(job.data); } catch { throw new IntegrationError("INVALID_PAYLOAD"); }
      const context = { ...reference, jobId: job.id, attempt: job.retryCount + 1, providerId: options.mail.id };
      try {
        if (reference.eventId !== job.id) throw new IntegrationError("INVALID_PAYLOAD");
        const [record] = await options.client.db.select({ event: integrationOutbox, request: integrationRequests }).from(integrationOutbox).innerJoin(integrationRequests, eq(integrationRequests.id, integrationOutbox.requestId)).where(and(eq(integrationOutbox.id, reference.eventId), eq(integrationOutbox.storeId, reference.storeId), eq(integrationOutbox.correlationId, reference.correlationId)));
        if (!record || record.request.storeId !== reference.storeId || record.request.kind !== "mail.send" || record.event.kind !== "mail.send") throw new IntegrationError("INVALID_PAYLOAD");
        if (record.event.status === "delivered") return;
        await options.client.db.update(integrationOutbox).set({ status: "processing", attempts: sql`${integrationOutbox.attempts} + 1`, lastAttemptAt: new Date() }).where(and(eq(integrationOutbox.id, reference.eventId), ne(integrationOutbox.status, "delivered")));
        log("job.started", context);
        const payload = mailMessageSchema.safeParse(decryptPayload(options.encryptionKey, `${record.request.storeId}:${record.request.kind}:${record.request.id}`, record.request.envelope));
        if (!payload.success) throw new IntegrationError("INVALID_PAYLOAD");
        // Sağlayıcı çağrısında ticari satır/işlem kilidi tutulmaz.
        const delivered = await options.mail.deliver(payload.data, { eventId: reference.eventId, storeId: reference.storeId, correlationId: reference.correlationId, createdAt: record.event.createdAt.toISOString() });
        await options.afterDelivery?.();
        if (job.signal.aborted) throw new IntegrationError("LEASE_LOST");
        await options.client.db.transaction(async (tx) => {
          if (!await ownAttempt(tx, job)) throw new IntegrationError("LEASE_LOST");
          await tx.insert(integrationEffects).values({ eventId: reference.eventId, providerId: options.mail.id, receipt: delivered.receipt }).onConflictDoNothing();
          await tx.update(integrationOutbox).set({ status: "delivered", deliveredAt: new Date(), lastErrorCode: null }).where(eq(integrationOutbox.id, reference.eventId));
          await boss.complete(queueName, { id: job.id, retryCount: job.retryCount }, null, { db: fromDrizzle(tx, sql) });
        });
        log("job.delivered", { ...context, state: "delivered" });
      } catch (failure) {
        const safe = failure instanceof IntegrationError ? failure : new IntegrationError("UNEXPECTED_FAILURE", true);
        if (safe.code === "LEASE_LOST" || job.signal.aborted) { log("job.retry", { ...context, errorCode: "LEASE_LOST" }); throw safe; }
        const state = safe.retryable ? job.retryCount >= job.retryLimit ? "failed" : "pending" : "review";
        const recorded = await options.client.db.transaction(async (tx) => {
          if (!await ownAttempt(tx, job)) return false;
          await tx.update(integrationOutbox).set({ status: state, lastErrorCode: safe.code }).where(and(eq(integrationOutbox.id, reference.eventId), eq(integrationOutbox.storeId, reference.storeId), ne(integrationOutbox.status, "delivered")));
          if (!safe.retryable) await boss.cancel(queueName, { id: job.id, retryCount: job.retryCount }, { db: fromDrizzle(tx, sql) });
          return true;
        });
        log(state === "review" ? "job.review" : state === "failed" ? "job.failed" : "job.retry", { ...context, state, errorCode: safe.code });
        if (recorded && !safe.retryable) return;
        throw safe;
      }
    });
  } catch (error) { clearInterval(timer); clearInterval(inventoryTimer); clearInterval(promotionTimer); clearInterval(transactionTimer); await mailPublisher?.close().catch(() => {}); await boss.stop().catch(() => {}); throw error; }
  log("worker.started", { state: "running" });
  return {
    boss,
    async stop() { clearInterval(timer); clearInterval(inventoryTimer); clearInterval(promotionTimer); clearInterval(transactionTimer); await mailPublisher?.close(); await boss.stop({ graceful: true, timeout: 10_000 }); log("worker.stopped", { state: "stopped" }); },
  };
}
