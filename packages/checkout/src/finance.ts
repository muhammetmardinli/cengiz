import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { AccessError, type createStaffService } from "@cengiz/auth";
import { createDatabaseClient, financialEntries, invoiceDocuments, orderEvents, orderItems, orders, reconciliationCases, refundRequestItems, refundRequests } from "@cengiz/db";
import { fileReferenceSchema, maxUploadBytes, type FileStorage } from "@cengiz/integrations";

type Client = ReturnType<typeof createDatabaseClient>;
type Staff = ReturnType<typeof createStaffService>;
export class FinanceError extends Error { constructor(public code: string, public status = 409) { super(code); } }
const documentCreateSchema = z.object({ orderId: z.uuid(), refundId: z.uuid().optional(), documentType: z.enum(["invoice", "credit_note", "cancellation"]), idempotencyKey: z.string().trim().min(8).max(160) }).strict();
const documentIssueSchema = z.object({ documentId: z.uuid(), documentNumber: z.string().trim().min(1).max(100), documentDate: z.iso.datetime({ offset: true }), externalReference: z.string().trim().min(3).max(200), processApproved: z.literal(true) }).strict();
const caseCreateSchema = z.object({ orderId: z.uuid().optional(), idempotencyKey: z.string().trim().min(8).max(160), expectedAmountMinor: z.string().regex(/^\d+$/).optional(), observedAmountMinor: z.string().regex(/^\d+$/).optional(), reason: z.string().trim().min(3).max(500).optional() }).strict();
const caseResolveSchema = z.object({ caseId: z.uuid(), resolution: z.string().trim().min(5).max(1000) }).strict();
const csvCell = (value: unknown) => { const text = String(value ?? ""); const guarded = /^[=+\-@]/.test(text) ? `'${text}` : text; return `"${guarded.replaceAll('"', '""')}"`; };

export function createFinanceService({ client, staff, storeId, baseURL, storage }: { client: Client; staff: Staff; storeId: string; baseURL: string; storage: FileStorage }) {
  async function detail(headers: Headers, orderId: string) {
    await staff.requireStaff(headers, "finance.read", storeId); z.uuid().parse(orderId);
    const [documents, entries, cases] = await Promise.all([
      client.db.select().from(invoiceDocuments).where(and(eq(invoiceDocuments.storeId, storeId), eq(invoiceDocuments.orderId, orderId))).orderBy(desc(invoiceDocuments.createdAt)),
      client.db.select().from(financialEntries).where(and(eq(financialEntries.storeId, storeId), eq(financialEntries.orderId, orderId))).orderBy(desc(financialEntries.occurredAt)),
      client.db.select().from(reconciliationCases).where(and(eq(reconciliationCases.storeId, storeId), eq(reconciliationCases.orderId, orderId))).orderBy(desc(reconciliationCases.createdAt)),
    ]);
    return { documents: documents.map((row) => ({ ...row, totalMinor: row.totalMinor.toString(), taxMinor: row.taxMinor.toString(), hasPrivateFile: Boolean(row.fileReference), fileReference: undefined })), entries: entries.map((row) => ({ ...row, amountMinor: row.amountMinor.toString() })), cases: cases.map((row) => ({ ...row, expectedAmountMinor: row.expectedAmountMinor?.toString() ?? null, observedAmountMinor: row.observedAmountMinor?.toString() ?? null, varianceMinor: row.expectedAmountMinor == null || row.observedAmountMinor == null ? null : (row.observedAmountMinor - row.expectedAmountMinor).toString() })) };
  }

  async function createDocument(headers: Headers, input: unknown) {
    const value = documentCreateSchema.parse(input); const actor = await staff.requireStaff(headers, "finance.manage", storeId);
    return client.db.transaction(async (tx) => {
      const [existing] = await tx.select().from(invoiceDocuments).where(and(eq(invoiceDocuments.storeId, storeId), eq(invoiceDocuments.idempotencyKey, value.idempotencyKey))); if (existing) return existing;
      const [order] = await tx.select().from(orders).where(and(eq(orders.storeId, storeId), eq(orders.id, value.orderId))); if (!order) throw new FinanceError("ORDER_NOT_FOUND", 404);
      let totalMinor = order.payableMinor, taxMinor = 0n;
      if (value.documentType === "invoice") {
        const lines = await tx.select({ line: orderItems.lineSnapshot }).from(orderItems).where(and(eq(orderItems.storeId, storeId), eq(orderItems.orderId, value.orderId)));
        taxMinor = lines.reduce((sum, item) => sum + BigInt(typeof item.line.taxMinor === "string" ? item.line.taxMinor : "0"), 0n) + BigInt(typeof order.quoteSnapshot.shippingTaxMinor === 'string' ? order.quoteSnapshot.shippingTaxMinor : '0');
      } else {
        if (!value.refundId) throw new FinanceError("REFUND_REFERENCE_REQUIRED", 400);
        const [refund] = await tx.select().from(refundRequests).where(and(eq(refundRequests.storeId, storeId), eq(refundRequests.id, value.refundId), eq(refundRequests.orderId, value.orderId))); if (!refund || refund.status !== "succeeded") throw new FinanceError("SUCCEEDED_REFUND_REQUIRED");
        const items = await tx.select().from(refundRequestItems).where(and(eq(refundRequestItems.storeId, storeId), eq(refundRequestItems.refundId, refund.id))); totalMinor = refund.refundedAmountMinor ?? refund.requestedAmountMinor; taxMinor = items.reduce((sum, item) => sum + item.taxMinor, 0n);
      }
      const [document] = await tx.insert(invoiceDocuments).values({ storeId, orderId: value.orderId, refundId: value.refundId, idempotencyKey: value.idempotencyKey, documentType: value.documentType, totalMinor, taxMinor, createdBy: actor.userId }).returning();
      await tx.insert(orderEvents).values({ storeId, orderId: value.orderId, kind: "invoice_external_process_opened", actorKind: "staff", actorRef: actor.userId, detail: { documentId: document.id, documentType: document.documentType, status: document.status, warning: "Bu kayıt e-belge oluşturmaz." } }); return document;
    });
  }

  async function issueDocument(headers: Headers, input: unknown) {
    const value = documentIssueSchema.parse(input); const actor = await staff.requireStaff(headers, "finance.manage", storeId);
    return client.db.transaction(async (tx) => {
      const [document] = await tx.select().from(invoiceDocuments).where(and(eq(invoiceDocuments.storeId, storeId), eq(invoiceDocuments.id, value.documentId))).for("update"); if (!document) throw new FinanceError("DOCUMENT_NOT_FOUND", 404);
      if (document.status === "issued") { if (document.externalReference !== value.externalReference || document.documentNumber !== value.documentNumber || document.documentDate?.toISOString() !== new Date(value.documentDate).toISOString()) throw new FinanceError("DOCUMENT_RESULT_CONFLICT"); return document; }
      if (!["preparing", "external_process", "error"].includes(document.status)) throw new FinanceError("DOCUMENT_STATE_FORBIDDEN"); const now = new Date();
      const [updated] = await tx.update(invoiceDocuments).set({ status: "issued", process: "manual_external_approved", documentNumber: value.documentNumber, documentDate: new Date(value.documentDate), externalReference: value.externalReference, issuedAt: now, updatedAt: now }).where(eq(invoiceDocuments.id, document.id)).returning();
      await tx.insert(orderEvents).values({ storeId, orderId: document.orderId, kind: "invoice_reference_recorded", actorKind: "staff", actorRef: actor.userId, detail: { documentId: document.id, documentNumber: value.documentNumber, externalReference: value.externalReference, process: "manual_external_approved" } }); return updated;
    });
  }

  async function attachPdf(headers: Headers, documentId: string, request: Request) {
    const actor = await staff.requireStaff(headers, "finance.manage", storeId); z.uuid().parse(documentId);
    if (request.headers.get("content-type") !== "application/pdf") throw new FinanceError("PDF_REQUIRED", 415);
    const length = Number(request.headers.get("content-length") ?? "0"); if (length > maxUploadBytes) throw new FinanceError("FILE_TOO_LARGE", 413);
    const bytes = Buffer.from(await request.arrayBuffer()); if (!bytes.length || bytes.length > maxUploadBytes) throw new FinanceError("FILE_TOO_LARGE", 413);
    const [document] = await client.db.select().from(invoiceDocuments).where(and(eq(invoiceDocuments.storeId, storeId), eq(invoiceDocuments.id, documentId))); if (!document) throw new FinanceError("DOCUMENT_NOT_FOUND", 404);
    if (document.status !== "issued") throw new FinanceError("ISSUED_DOCUMENT_REQUIRED"); const current = document.fileReference ? fileReferenceSchema.parse(document.fileReference) : null;
    const reference = await storage.put({ storeId, objectId: current?.objectId, version: (current?.version ?? 0) + 1, visibility: "private", contentType: "application/pdf", bytes });
    await client.db.transaction(async (tx) => { await tx.update(invoiceDocuments).set({ fileReference: reference, updatedAt: new Date() }).where(and(eq(invoiceDocuments.storeId, storeId), eq(invoiceDocuments.id, documentId))); await tx.insert(orderEvents).values({ storeId, orderId: document.orderId, kind: "invoice_private_file_attached", actorKind: "staff", actorRef: actor.userId, detail: { documentId, version: reference.version, checksum: reference.checksum } }); });
    return { ok: true, version: reference.version };
  }

  async function download(headers: Headers, documentId: string) {
    await staff.requireStaff(headers, "finance.read", storeId); z.uuid().parse(documentId);
    const [document] = await client.db.select().from(invoiceDocuments).where(and(eq(invoiceDocuments.storeId, storeId), eq(invoiceDocuments.id, documentId))); if (!document) throw new FinanceError("DOCUMENT_NOT_FOUND", 404); if (!document.fileReference) throw new FinanceError("DOCUMENT_FILE_NOT_FOUND", 404);
    const bytes = await storage.read(fileReferenceSchema.parse(document.fileReference), { storeId, allowPrivate: true });
    return new Response(new Uint8Array(bytes), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${document.documentType}-${document.id}.pdf"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
  }

  async function createCase(headers: Headers, input: unknown) {
    const value = caseCreateSchema.parse(input); const actor = await staff.requireStaff(headers, "finance.manage", storeId);
    const [record] = await client.db.insert(reconciliationCases).values({ storeId, orderId: value.orderId, idempotencyKey: value.idempotencyKey, expectedAmountMinor: value.expectedAmountMinor == null ? null : BigInt(value.expectedAmountMinor), observedAmountMinor: value.observedAmountMinor == null ? null : BigInt(value.observedAmountMinor), reason: value.reason, openedBy: actor.userId }).onConflictDoNothing().returning();
    if (record) return record; return (await client.db.select().from(reconciliationCases).where(and(eq(reconciliationCases.storeId, storeId), eq(reconciliationCases.idempotencyKey, value.idempotencyKey))))[0];
  }

  async function resolveCase(headers: Headers, input: unknown) {
    const value = caseResolveSchema.parse(input); const actor = await staff.requireStaff(headers, "finance.manage", storeId); const [record] = await client.db.update(reconciliationCases).set({ status: "resolved", resolution: value.resolution, resolvedBy: actor.userId, resolvedAt: new Date(), updatedAt: new Date() }).where(and(eq(reconciliationCases.storeId, storeId), eq(reconciliationCases.id, value.caseId), eq(reconciliationCases.status, "open"))).returning(); if (!record) throw new FinanceError("RECONCILIATION_CASE_NOT_FOUND", 404); return record;
  }

  async function exportAccounting(headers: Headers) {
    await staff.requireStaff(headers, "finance.read", storeId);
    const [entries, documents] = await Promise.all([client.db.select().from(financialEntries).where(eq(financialEntries.storeId, storeId)).orderBy(financialEntries.occurredAt), client.db.select().from(invoiceDocuments).where(eq(invoiceDocuments.storeId, storeId)).orderBy(invoiceDocuments.createdAt)]);
    const header = ["record_type", "record_id", "order_id", "occurred_at", "kind", "status", "direction", "currency", "amount_minor", "tax_minor", "source", "external_reference", "document_number"];
    const rows = [
      ...entries.map((row) => ["financial_entry", row.id, row.orderId, row.occurredAt.toISOString(), row.kind, row.status, ["refund", "commission", "payout"].includes(row.kind) ? "out" : "in", row.currency, row.amountMinor, "", row.source, row.sourceReference, ""]),
      ...documents.map((row) => ["fiscal_document", row.id, row.orderId, (row.documentDate ?? row.createdAt).toISOString(), row.documentType, row.status, row.documentType === "invoice" ? "in" : "out", row.currency, row.totalMinor, row.taxMinor, row.process, row.externalReference, row.documentNumber]),
    ];
    const body = [header, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
    return new Response(`\uFEFF${body}\r\n`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="accounting-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
  }

  async function handle(request: Request) {
    try {
      const url = new URL(request.url); const segments = url.pathname.split("/").filter(Boolean); const documentIndex = segments.indexOf("documents"); const documentId = documentIndex >= 0 ? segments[documentIndex + 1] : undefined; const isFile = documentIndex >= 0 && segments[documentIndex + 2] === "file";
      if (request.method === "GET" && url.searchParams.get("export") === "accounting") return exportAccounting(request.headers);
      if (request.method === "GET" && documentId && isFile) return download(request.headers, documentId);
      if (request.method === "PUT" && documentId && isFile) { if (request.headers.get("origin") !== baseURL) throw new FinanceError("ORIGIN_FORBIDDEN", 403); return Response.json(await attachPdf(request.headers, documentId, request)); }
      if (request.method === "GET") return Response.json(await detail(request.headers, z.uuid().parse(url.searchParams.get("orderId"))), { headers: { "cache-control": "private, no-store" } });
      if (request.method !== "POST") throw new FinanceError("METHOD_NOT_ALLOWED", 405); if (request.headers.get("origin") !== baseURL) throw new FinanceError("ORIGIN_FORBIDDEN", 403);
      const text = await request.text(); if (text.length > 32_768) throw new FinanceError("BODY_TOO_LARGE", 413); const body = JSON.parse(text) as Record<string, unknown>;
      const result = body.action === "document.create" ? await createDocument(request.headers, body.input) : body.action === "document.issue" ? await issueDocument(request.headers, body.input) : body.action === "reconciliation.create" ? await createCase(request.headers, body.input) : body.action === "reconciliation.resolve" ? await resolveCase(request.headers, body.input) : (() => { throw new FinanceError("INVALID_ACTION", 400); })(); return Response.json(result);
    } catch (error) {
      if (error instanceof AccessError || error instanceof FinanceError) return Response.json({ error: error.code }, { status: error.status }); if (error instanceof z.ZodError || error instanceof SyntaxError) return Response.json({ error: "INVALID_INPUT" }, { status: 400 }); console.error("Finance API failed", error); return Response.json({ error: "INTERNAL_ERROR" }, { status: 500 });
    }
  }
  return { detail, createDocument, issueDocument, attachPdf, download, createCase, resolveCase, exportAccounting, handle };
}
