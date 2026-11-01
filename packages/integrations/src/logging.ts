const idFields = new Set(["storeId", "eventId", "jobId", "correlationId"]);
const events = new Set(["worker.started", "worker.stopped", "worker.error", "job.started", "job.delivered", "job.failed", "job.retry", "job.review", "queue.error"]);
const states = new Set(["pending", "processing", "delivered", "failed", "review", "running", "stopped"]);
const errorCodes = new Set(["MAILBOX_UNAVAILABLE", "INVALID_PAYLOAD", "IDEMPOTENCY_CONFLICT", "LEASE_LOST", "NOT_CONFIGURED", "STORAGE_FORBIDDEN", "FILE_TOO_LARGE", "FILE_CONFLICT", "UNEXPECTED_FAILURE", "QUEUE_ERROR", "QUEUE_WARNING", "WORKER_START_FAILED", "STATUS_SYNC_FAILED"]);
export type SafeLogger = (event: string, context?: Record<string, unknown>) => void;
export function createSafeLogger(sink: (line: string) => void = console.log): SafeLogger {
  return (event, context = {}) => {
    const safe: Record<string, string | number> = {};
    for (const [key, value] of Object.entries(context)) {
      if (key === "attempt" && typeof value === "number" && Number.isInteger(value) && value >= 0) safe[key] = value;
      if (typeof value !== "string") continue;
      if (idFields.has(key) && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)) safe[key] = value;
      if (key === "state" && states.has(value)) safe[key] = value;
      if (key === "errorCode" && errorCodes.has(value)) safe[key] = value;
      if (key === "providerId" && ["local-mailbox", "not-configured"].includes(value)) safe[key] = value;
    }
    sink(JSON.stringify({ time: new Date().toISOString(), event: events.has(event) ? event : "integration.event", ...safe }));
  };
}
