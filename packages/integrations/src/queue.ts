import { createHash, randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { PgBoss, fromDrizzle } from "pg-boss";
import { z } from "zod";
import { createDatabaseClient, integrationRequests, integrationOutbox } from "@cengiz/db";
import { IntegrationError, mailMessageSchema, type MailMessage } from "./contracts";
import { encryptPayload, payloadSignature } from "./crypto";
import { createSafeLogger, type SafeLogger } from "./logging";

export type DatabaseClient = ReturnType<typeof createDatabaseClient>;
export type IntegrationTransaction = Parameters<Parameters<DatabaseClient["db"]["transaction"]>[0]>[0];
export const queueName = "integration-delivery";
export const defaultQueueSchema = "cengiz_jobs";
export const queuePolicy = { retryLimit: 3, retryDelay: 5, retryBackoff: true, retryDelayMax: 60, expireInSeconds: 120, heartbeatSeconds: 30, deleteAfterSeconds: 86_400 };
export function checkedSchema(value = defaultQueueSchema) {
  return z.string().regex(/^[a-z][a-z0-9_]{0,50}$/).parse(value);
}
export type JobReference = { eventId: string; storeId: string; correlationId: string; version: 1 };
export const jobReferenceSchema = z.object({ eventId: z.uuid(), storeId: z.uuid(), correlationId: z.uuid(), version: z.literal(1) }).strict();

export async function createPublisher(options: { client: DatabaseClient; encryptionKey: string; schema?: string; logger?: SafeLogger }) {
  const schema = checkedSchema(options.schema); const log = options.logger ?? createSafeLogger();
  const boss = new PgBoss({ db: fromDrizzle(options.client.db, sql), schema, migrate: false, createSchema: false, supervise: false, schedule: false, registerInstance: false });
  boss.on("error", () => log("queue.error", { errorCode: "QUEUE_ERROR" }));
  try { await boss.start(); }
  catch { await boss.stop().catch(() => {}); throw new IntegrationError("UNEXPECTED_FAILURE", true); }
  return {
    async enqueueMail(tx: IntegrationTransaction, input: { storeId: string; correlationId: string; idempotencyKey: string; message: MailMessage }) {
      z.uuid().parse(input.storeId); z.uuid().parse(input.correlationId); z.string().min(1).max(256).parse(input.idempotencyKey);
      const message = mailMessageSchema.parse(input.message);
      const kind = "mail.send";
      const dedupeHash = createHash("sha256").update(input.idempotencyKey).digest("hex");
      const payloadHash = payloadSignature(options.encryptionKey, message);
      const requestId = randomUUID();
      const [inserted] = await tx.insert(integrationRequests).values({ id: requestId, storeId: input.storeId, kind, dedupeHash, payloadHash, envelope: encryptPayload(options.encryptionKey, `${input.storeId}:${kind}:${requestId}`, message) }).onConflictDoNothing({ target: [integrationRequests.storeId, integrationRequests.kind, integrationRequests.dedupeHash] }).returning({ id: integrationRequests.id });
      if (!inserted) {
        const [existing] = await tx.select().from(integrationRequests).where(and(eq(integrationRequests.storeId, input.storeId), eq(integrationRequests.kind, kind), eq(integrationRequests.dedupeHash, dedupeHash)));
        if (!existing || existing.payloadHash !== payloadHash) throw new IntegrationError("IDEMPOTENCY_CONFLICT");
        const [event] = await tx.select({ id: integrationOutbox.id }).from(integrationOutbox).where(eq(integrationOutbox.requestId, existing.id));
        if (!event) throw new IntegrationError("UNEXPECTED_FAILURE");
        return event.id;
      }
      const eventId = randomUUID();
      await tx.insert(integrationOutbox).values({ id: eventId, requestId, storeId: input.storeId, correlationId: input.correlationId, kind });
      const data: JobReference = { eventId, storeId: input.storeId, correlationId: input.correlationId, version: 1 };
      const queued = await boss.send(queueName, data, { id: eventId, db: fromDrizzle(tx, sql) });
      if (queued !== eventId) throw new IntegrationError("UNEXPECTED_FAILURE");
      return eventId;
    },
    close: () => boss.stop(),
  };
}
