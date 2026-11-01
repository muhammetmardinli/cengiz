import { and, eq, ne, sql } from "drizzle-orm";
import { PgBoss, fromDrizzle, type JobWithMetadata } from "pg-boss";
import { integrationOutbox, integrationRequests, integrationEffects } from "@cengiz/db";
import { IntegrationError, checkedSchema, createSafeLogger, decryptPayload, jobReferenceSchema, mailMessageSchema, queueName, type DatabaseClient, type JobReference, type MailProvider, type SafeLogger, type IntegrationTransaction } from "@cengiz/integrations";

export async function startIntegrationWorker(options: {
  client: DatabaseClient; connectionString: string; encryptionKey: string; mail: MailProvider; schema?: string;
  logger?: SafeLogger; pollingSeconds?: number; superviseSeconds?: number; heartbeatRefreshSeconds?: number;
  afterDelivery?: () => Promise<void>;
}) {
  const schema = checkedSchema(options.schema); const log = options.logger ?? createSafeLogger();
  if (options.mail.mode !== "local-capture" || options.mail.idempotency !== "local-key") throw new IntegrationError("NOT_CONFIGURED");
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
  try {
    await boss.start();
    await synchronizeFailures();
    timer = setInterval(() => { void synchronizeFailures().catch(() => log("worker.error", { errorCode: "STATUS_SYNC_FAILED" })); }, 5_000);
    timer.unref();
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
  } catch (error) { clearInterval(timer); await boss.stop().catch(() => {}); throw error; }
  log("worker.started", { state: "running" });
  return {
    boss,
    async stop() { clearInterval(timer); await boss.stop({ graceful: true, timeout: 10_000 }); log("worker.stopped", { state: "stopped" }); },
  };
}
