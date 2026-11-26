import { createHash, randomUUID } from "node:crypto";
import { and, asc, desc, eq, lte } from "drizzle-orm";
import { z } from "zod";
import { AccessError, createStaffService } from "@cengiz/auth";
import { createDatabaseClient, stores, contentDocuments, contentRevisions, contentNavigation, checkoutTextSnapshots, consentDecisions, privacyRequests, auditEvents } from "@cengiz/db";
import { cleanText, consentInput, documentCommand, publicPagePath } from "./contracts";

type Client = ReturnType<typeof createDatabaseClient>;
type Tx = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
class ContentError extends AccessError { constructor(code: string, status = 400) { super(code, status); } }
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
export function createContentService({ client, staff, storeId, baseURL }: { client: Client; staff: ReturnType<typeof createStaffService>; storeId: string; baseURL: string }) {
  const scoped = (id: string) => and(eq(contentDocuments.storeId, storeId), eq(contentDocuments.id, id));
  async function readDocument(tx: Tx, id: string) { const [row] = await tx.select().from(contentDocuments).where(scoped(id)); if (!row) throw new ContentError("DOCUMENT_NOT_FOUND", 404); return row; }
  async function list(headers: Headers) {
    await staff.requireStaff(headers, "content.publish", storeId);
    const documents = await client.db.select().from(contentDocuments).where(eq(contentDocuments.storeId, storeId)).orderBy(contentDocuments.kind, contentDocuments.key);
    const navigation = await client.db.select().from(contentNavigation).where(eq(contentNavigation.storeId, storeId)).orderBy(contentNavigation.position);
    return { documents, navigation };
  }
  async function detail(headers: Headers, id: string) {
    z.uuid().parse(id); await staff.requireStaff(headers, "content.publish", storeId);
    const [document] = await client.db.select().from(contentDocuments).where(scoped(id)); if (!document) throw new ContentError("DOCUMENT_NOT_FOUND", 404);
    const revisions = await client.db.select().from(contentRevisions).where(and(eq(contentRevisions.storeId, storeId), eq(contentRevisions.documentId, id))).orderBy(desc(contentRevisions.version));
    return { document, revisions };
  }
  async function mutate(headers: Headers, input: unknown) {
    const command = documentCommand.parse(input);
    return client.db.transaction(async (tx) => {
      await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update");
      const actor = await staff.requireStaff(headers, "content.publish", storeId, tx);
      if (command.action === "save") {
        const doc = command.document; const body = cleanText(doc.body);
        if (command.id) {
          const current = await readDocument(tx, command.id);
          if (current.draftVersion !== command.version || current.kind !== doc.kind || current.key !== doc.key) throw new ContentError("STALE_COMMAND", 409);
          await tx.update(contentDocuments).set({ title: doc.title,seoTitle:cleanText(doc.seoTitle),seoDescription:cleanText(doc.seoDescription), draft: body, draftVersion: current.draftVersion + 1, updatedAt: new Date() }).where(scoped(command.id));
          return { id: command.id, version: current.draftVersion + 1 };
        }
        const [created] = await tx.insert(contentDocuments).values({ storeId, kind: doc.kind, key: doc.key, title: doc.title,seoTitle:cleanText(doc.seoTitle),seoDescription:cleanText(doc.seoDescription), draft: body }).returning({ id: contentDocuments.id });
        return { id: created.id, version: 1 };
      }
      if(command.action==="visibility"){
        const doc=await readDocument(tx,command.id);if(doc.draftVersion!==command.version)throw new ContentError("STALE_COMMAND",409);
        if((command.footerVisible||command.checkoutVisible)&&command.publicationEnabled&&!doc.publishedRevisionId)throw new ContentError("PAGE_NOT_PUBLISHED",409);
        await tx.update(contentDocuments).set({publicationEnabled:command.publicationEnabled,footerVisible:command.footerVisible,checkoutVisible:command.checkoutVisible,linkLabel:command.label,displayPosition:command.position,draftVersion:doc.draftVersion+1,updatedAt:new Date()}).where(scoped(command.id));
        await tx.update(contentNavigation).set({published:false}).where(and(eq(contentNavigation.storeId,storeId),eq(contentNavigation.documentId,doc.id)));
        await tx.insert(auditEvents).values({storeId,actorKind:"staff",actorRef:actor.userId,action:"content.visibility",entityKind:doc.kind,entityRef:doc.id,summary:{publicationEnabled:String(command.publicationEnabled),footer:String(command.footerVisible),checkout:String(command.checkoutVisible)}});return {ok:true};
      }
      if (command.action === "publish") {
        const current = await readDocument(tx, command.id);
        if (current.draftVersion !== command.version) throw new ContentError("STALE_COMMAND", 409);
        if (!current.draft.trim()) throw new ContentError("EMPTY_DOCUMENT");
        const reviewedAt = new Date(command.reviewedAt); const effectiveAt = new Date(command.effectiveAt);
        if (reviewedAt > new Date() || effectiveAt < reviewedAt) throw new ContentError("INVALID_DATES");
        const [previous] = await tx.select({ version: contentRevisions.version }).from(contentRevisions).where(and(eq(contentRevisions.storeId, storeId), eq(contentRevisions.documentId, current.id))).orderBy(desc(contentRevisions.version)).limit(1);
        const [revision] = await tx.insert(contentRevisions).values({ storeId, documentId: current.id, version: (previous?.version ?? 0) + 1, title: current.title, body: current.draft,seoTitle:current.seoTitle,seoDescription:current.seoDescription, sha256: hash(current.draft), reviewedAt, reviewedBy: actor.userId, effectiveAt, publishedBy: actor.userId }).returning({ id: contentRevisions.id, version: contentRevisions.version });
        await tx.update(contentDocuments).set({ publishedRevisionId: revision.id, draftVersion: current.draftVersion + 1, updatedAt: new Date() }).where(scoped(current.id));
        await tx.insert(auditEvents).values({ storeId, actorKind: "staff", actorRef: actor.userId, action: "content.publish", entityKind: current.kind, entityRef: current.id, summary: { revision: String(revision.version), key: current.key } });
        return revision;
      }
      const doc = await readDocument(tx, command.documentId);
      if (doc.kind !== "page") throw new ContentError("NAVIGATION_REQUIRES_PAGE");
      if (command.published && !doc.publishedRevisionId) throw new ContentError("PAGE_NOT_PUBLISHED");
      const [existing] = await tx.select().from(contentNavigation).where(and(eq(contentNavigation.storeId, storeId), eq(contentNavigation.documentId, doc.id)));
      const values = { label: command.label, position: command.position, published: command.published };
      if (existing) await tx.update(contentNavigation).set(values).where(eq(contentNavigation.id, existing.id));
      else await tx.insert(contentNavigation).values({ storeId, documentId: doc.id, ...values });
      return { ok: true, href: publicPagePath(doc.key) };
    });
  }
  async function publicPage(key: string) {
    const [doc] = await client.db.select().from(contentDocuments).where(and(eq(contentDocuments.storeId, storeId), eq(contentDocuments.kind, "page"), eq(contentDocuments.key, key)));
    if (!doc?.publishedRevisionId||!doc.publicationEnabled) return null;
    const [revision] = await client.db.select().from(contentRevisions).where(and(eq(contentRevisions.storeId, storeId), eq(contentRevisions.documentId, doc.id), lte(contentRevisions.effectiveAt, new Date()))).orderBy(desc(contentRevisions.effectiveAt), desc(contentRevisions.version)).limit(1);
    return revision ? { title: revision.title, text: revision.body, version: revision.version,seoTitle:revision.seoTitle,seoDescription:revision.seoDescription,updatedAt:revision.publishedAt.toISOString() } : null;
  }
  async function publicNavigation() {
    const docs=await client.db.select().from(contentDocuments).where(and(eq(contentDocuments.storeId,storeId),eq(contentDocuments.publicationEnabled,true))).orderBy(asc(contentDocuments.displayPosition),asc(contentDocuments.id));
    const legacy=await client.db.select().from(contentNavigation).where(and(eq(contentNavigation.storeId,storeId),eq(contentNavigation.published,true)));
    const links=[];for(const doc of docs){const nav=legacy.find(n=>n.documentId===doc.id);if(!doc.publishedRevisionId||!doc.footerVisible&&!nav)continue;const [r]=await client.db.select({id:contentRevisions.id,title:contentRevisions.title}).from(contentRevisions).where(and(eq(contentRevisions.storeId,storeId),eq(contentRevisions.documentId,doc.id),lte(contentRevisions.effectiveAt,new Date()))).orderBy(desc(contentRevisions.effectiveAt),desc(contentRevisions.version)).limit(1);if(r)links.push({label:doc.linkLabel||nav?.label||r.title,href:doc.kind==="legal"?"/metin/"+doc.key:publicPagePath(doc.key),position:doc.footerVisible?doc.displayPosition:nav?.position??0});}return links.sort((a,b)=>a.position-b.position||a.href.localeCompare(b.href)).map(({label,href})=>({label,href}));
  }
  /** Trusted checkout adapter. One immutable copy per checkout and legal type. */
  async function snapshotForCheckout(checkoutRef: string, keys: readonly string[]) {
    if (!/^[\w:-]{8,160}$/.test(checkoutRef) || !keys.length) throw new ContentError("INVALID_INPUT");
    return client.db.transaction(async (tx) => {
      await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update");
      const copies = [];
      for (const key of new Set(keys)) {
        const [existing] = await tx.select().from(checkoutTextSnapshots).where(and(eq(checkoutTextSnapshots.storeId, storeId), eq(checkoutTextSnapshots.checkoutRef, checkoutRef), eq(checkoutTextSnapshots.documentKey, key)));
        if (existing) { copies.push(existing); continue; }
        const [doc] = await tx.select().from(contentDocuments).where(and(eq(contentDocuments.storeId, storeId), eq(contentDocuments.kind, "legal"), eq(contentDocuments.key, key)));
        if (!doc?.publishedRevisionId||!doc.publicationEnabled||!doc.checkoutVisible) throw new ContentError("LEGAL_DOCUMENT_MISSING", 409);
        const [revision] = await tx.select().from(contentRevisions).where(and(eq(contentRevisions.storeId, storeId), eq(contentRevisions.documentId, doc.id), lte(contentRevisions.effectiveAt, new Date()))).orderBy(desc(contentRevisions.effectiveAt), desc(contentRevisions.version)).limit(1);
        if (!revision) throw new ContentError("LEGAL_DOCUMENT_NOT_EFFECTIVE", 409);
        const [copy] = await tx.insert(checkoutTextSnapshots).values({ storeId, checkoutRef, documentKey: key, revisionId: revision.id, title: revision.title, renderedText: revision.body, sha256: revision.sha256 }).returning();
        copies.push(copy);
      }
      return copies;
    });
  }
  /** Trusted identity/checkout adapter; caller binds subjectRef to its authenticated session. */
  async function recordConsent(input: unknown) {
    const value = consentInput.parse(input);
    if (value.documentRevisionId) {
      const expectedKey = { disclosure: "privacy_notice", contract: "distance_contract", marketing: "marketing_notice", analytics: "cookie_notice", cookies: "cookie_notice" }[value.purpose];
      const [revision] = await client.db.select({ id: contentRevisions.id, kind: contentDocuments.kind, key: contentDocuments.key }).from(contentRevisions).innerJoin(contentDocuments, and(eq(contentRevisions.storeId, contentDocuments.storeId), eq(contentRevisions.documentId, contentDocuments.id))).where(and(eq(contentRevisions.storeId, storeId), eq(contentRevisions.id, value.documentRevisionId)));
      if (!revision || revision.kind !== "legal" || revision.key !== expectedKey) throw new ContentError("REVISION_NOT_FOUND", 404);
    }
    const [row] = await client.db.insert(consentDecisions).values({ storeId, ...value }).returning(); return row;
  }
  async function consentHistory(subjectRef: string) { return client.db.select().from(consentDecisions).where(and(eq(consentDecisions.storeId, storeId), eq(consentDecisions.subjectRef, subjectRef))).orderBy(asc(consentDecisions.occurredAt)); }
  async function recordPrivacyRequest(subjectRef: string, requestRef: string) { if (!subjectRef || !requestRef) throw new ContentError("INVALID_INPUT"); const [row] = await client.db.insert(privacyRequests).values({ storeId, subjectRef, requestRef }).onConflictDoNothing().returning(); return row; }
  async function handle(request: Request) {
    const response = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store", "x-request-id": randomUUID() } });
    try {
      const url = new URL(request.url);
      if (request.method === "GET") return response(url.searchParams.has("id") ? await detail(request.headers, url.searchParams.get("id")!) : await list(request.headers));
      if (request.method !== "POST") throw new ContentError("ENDPOINT_NOT_AVAILABLE", 404);
      if (request.headers.get("origin") !== baseURL) throw new ContentError("ORIGIN_FORBIDDEN", 403);
      if (!request.headers.get("content-type")?.startsWith("application/json")) throw new ContentError("INVALID_INPUT");
      const reader = request.body?.getReader(); if (!reader) throw new ContentError("INVALID_INPUT");
      const chunks: Uint8Array[] = []; let size = 0;
      for (;;) { const chunk = await reader.read(); if (chunk.done) break; size += chunk.value.length; if (size > 110_000) { await reader.cancel(); throw new ContentError("REQUEST_TOO_LARGE", 413); } chunks.push(chunk.value); }
      const text = Buffer.concat(chunks).toString("utf8");
      const actor = await staff.requireStaff(request.headers, "content.publish", storeId); await staff.limitOperation(`content:${storeId}:${actor.userId}`, 30);
      return response(await mutate(request.headers, JSON.parse(text)));
    } catch (error) {
      if (error instanceof AccessError) return response({ error: error.code }, error.status);
      if (error instanceof z.ZodError) return response({ error: "INVALID_INPUT", fields: error.issues }, 400);
      if (error instanceof SyntaxError) return response({ error: "INVALID_INPUT" }, 400);
      const pg = error as { code?: string; cause?: { code?: string } }; if ((pg.cause?.code ?? pg.code) === "23505") return response({ error: "RECORD_CONFLICT" }, 409);
      if (error instanceof Error && error.message === "UNSAFE_LINK") return response({ error: "UNSAFE_LINK" }, 400);
      return response({ error: "INTERNAL_ERROR" }, 500);
    }
  }
  return { list, detail, mutate, publicPage, publicNavigation, snapshotForCheckout, recordConsent, consentHistory, recordPrivacyRequest, handle };
}
