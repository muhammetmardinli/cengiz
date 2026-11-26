import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { AccessError, createStaffService } from "@cengiz/auth";
import { compileRules } from "@cengiz/catalog/grouping-query";
import { ruleGroupSchema } from "@cengiz/catalog/grouping-contracts";
import { createDatabaseClient, stores, promotions, promotionAssignments, promotionReservations, promotionUsageEvents, customerProfiles, products, productVariants, variantPrices, taxClasses, collections, collectionItems, auditEvents, orders } from "@cengiz/db";
import { promotionQuote, promotionRule, type Candidate, type PromotionContext, type PromotionLine } from "./engine";

type Client = ReturnType<typeof createDatabaseClient>;
type Tx = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
class PromotionError extends AccessError { constructor(code: string, status = 400) { super(code, status); } }
const saveBase = z.object({ action: z.literal("save"), id: z.uuid().optional(), version: z.number().int().positive().optional(), name: z.string().trim().min(1).max(160), code: z.string().trim().regex(/^[A-Z0-9_-]{3,64}$/).nullable(), kind: z.enum(["code", "automatic"]), status: z.enum(["draft", "active", "paused"]), startsAt: z.iso.datetime({ offset: true }), endsAt: z.iso.datetime({ offset: true }).nullable(), rule: promotionRule });
const saveSchema = saveBase.superRefine((value, ctx) => {
  if (value.kind === "code" !== !!value.code) ctx.addIssue({ code: "custom", message: "Kodlu kupon için kod gerekli" });
  if (value.endsAt && new Date(value.endsAt) <= new Date(value.startsAt)) ctx.addIssue({ code: "custom", message: "Bitiş başlangıçtan sonra olmalı" });
});
const assignSchema = z.object({ action: z.literal("assign"), promotionId: z.uuid(), customerId: z.uuid() });
const basketSchema = z.object({ variants: z.array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(1000) })).min(1).max(100), shippingMinor: z.string().regex(/^(0|[1-9]\d{0,11})$/), shippingTaxBasisPoints: z.number().int().min(0).max(10000), customerId: z.uuid().nullable().default(null), firstOrderEligible: z.boolean().default(false), code: z.string().trim().max(64).optional() });
const previewSchema = basketSchema.extend({ action: z.literal("preview"), at: z.iso.datetime({ offset: true }).optional(), draft: saveBase.omit({ action: true }).optional() });
const uuid = z.uuid();
const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "cache-control": "no-store" } });
function safeQuote(value: ReturnType<typeof promotionQuote>) {
  return { applied: value.applied.map((item) => ({ ...item, amountMinor: item.amountMinor.toString() })), reasons: value.reasons, quote: { ...value.quote, payableMinor: value.quote.payableMinor.toString(), shippingMinor: value.quote.shippingMinor.toString(), shippingDiscountMinor: value.quote.shippingDiscountMinor.toString(), shippingTaxMinor: value.quote.shippingTaxMinor.toString(), lines: value.quote.lines.map((line) => ({ ...line, grossMinor: line.grossMinor.toString(), discountMinor: line.discountMinor.toString(), payableMinor: line.payableMinor.toString(), taxMinor: line.taxMinor.toString(), refundableUnitsMinor: line.refundableUnitsMinor.map(String) })) } };
}
export function createPromotionService({ client, staff, storeId, baseURL }: { client: Client; staff: ReturnType<typeof createStaffService>; storeId: string; baseURL: string }) {
  const scoped = (id: string) => and(eq(promotions.storeId, storeId), eq(promotions.id, id));
  async function list(headers: Headers) {
    await staff.requireStaff(headers, "campaigns.manage", storeId);
    const rows = await client.db.select().from(promotions).where(eq(promotions.storeId, storeId)).orderBy(desc(promotions.updatedAt), desc(promotions.id)).limit(100);
    const counts = await client.db.select({ promotionId: promotionReservations.promotionId, status: promotionReservations.status, count: sql<number>`count(*)::int` }).from(promotionReservations).where(and(eq(promotionReservations.storeId, storeId), sql`(${promotionReservations.status} <> 'active' OR ${promotionReservations.expiresAt} > now())`)).groupBy(promotionReservations.promotionId, promotionReservations.status);
    return rows.map((row) => ({ ...row, counts: { committed: counts.find((c) => c.promotionId === row.id && c.status === "committed")?.count ?? 0, active: counts.find((c) => c.promotionId === row.id && c.status === "active")?.count ?? 0 } }));
  }
  async function detail(headers: Headers, id: string) {
    uuid.parse(id); await staff.requireStaff(headers, "campaigns.manage", storeId);
    const [row] = await client.db.select().from(promotions).where(scoped(id)); if (!row) throw new PromotionError("PROMOTION_NOT_FOUND", 404);
    const history = await client.db.select({ event: promotionUsageEvents, reservation: promotionReservations }).from(promotionUsageEvents).innerJoin(promotionReservations, and(eq(promotionUsageEvents.storeId, promotionReservations.storeId), eq(promotionUsageEvents.reservationId, promotionReservations.id))).where(and(eq(promotionUsageEvents.storeId, storeId), eq(promotionReservations.promotionId, id))).orderBy(desc(promotionUsageEvents.occurredAt)).limit(100);
    const assignments = await client.db.select().from(promotionAssignments).where(and(eq(promotionAssignments.storeId, storeId), eq(promotionAssignments.promotionId, id))).limit(100);
    return { promotion: row, history: history.map(({ event, reservation }) => ({ event, reservation: { ...reservation, discountMinor: reservation.discountMinor.toString() } })), assignments };
  }
  async function options(headers: Headers) {
    await staff.requireStaff(headers, "campaigns.manage", storeId);
    const variants = await client.db.select({ id: productVariants.id, productId: products.id, sku: productVariants.sku, title: products.title, amountMinor: variantPrices.amountMinor }).from(productVariants).innerJoin(products, and(eq(products.storeId, productVariants.storeId), eq(products.id, productVariants.productId))).innerJoin(variantPrices, and(eq(variantPrices.storeId, productVariants.storeId), eq(variantPrices.variantId, productVariants.id))).where(and(eq(productVariants.storeId, storeId), eq(products.status, "published"), eq(productVariants.active, true), eq(productVariants.retired, false))).limit(200);
    const customers = await client.db.select({ id: customerProfiles.id, name: customerProfiles.name, email: customerProfiles.email, kind: customerProfiles.kind }).from(customerProfiles).where(eq(customerProfiles.storeId, storeId)).limit(200);
    const groups = await client.db.select({ id: collections.id, name: collections.name }).from(collections).where(and(eq(collections.storeId, storeId), eq(collections.status, "published"))).limit(200);
    return { variants: variants.map((v) => ({ ...v, amountMinor: v.amountMinor.toString() })), customers, collections: groups };
  }
  async function save(headers: Headers, input: unknown) {
    const value = saveSchema.parse(input); const code = value.code?.toLocaleUpperCase("tr-TR") ?? null;
    return client.db.transaction(async (tx) => {
      const actor = await staff.requireStaff(headers, "campaigns.manage", storeId, tx);
      if (value.id) {
        const [old] = await tx.select().from(promotions).where(scoped(value.id)).for("update"); if (!old) throw new PromotionError("PROMOTION_NOT_FOUND", 404);
        if (old.version !== value.version) throw new PromotionError("STALE_COMMAND", 409);
        const [updated] = await tx.update(promotions).set({ name: value.name, code, kind: value.kind, status: value.status, startsAt: new Date(value.startsAt), endsAt: value.endsAt ? new Date(value.endsAt) : null, rule: value.rule, version: old.version + 1, updatedAt: new Date() }).where(scoped(value.id)).returning();
        await tx.insert(auditEvents).values({ storeId, actorKind: "staff", actorRef: actor.userId, action: "promotion.update", entityKind: "promotion", entityRef: updated.id, summary: { version: String(updated.version), status: updated.status } });
        return updated;
      }
      const [created] = await tx.insert(promotions).values({ storeId, name: value.name, code, kind: value.kind, status: value.status, startsAt: new Date(value.startsAt), endsAt: value.endsAt ? new Date(value.endsAt) : null, rule: value.rule }).returning();
      await tx.insert(auditEvents).values({ storeId, actorKind: "staff", actorRef: actor.userId, action: "promotion.create", entityKind: "promotion", entityRef: created.id, summary: { status: created.status } });
      return created;
    });
  }
  async function assign(headers: Headers, input: unknown) {
    const value = assignSchema.parse(input); const actor = await staff.requireStaff(headers, "campaigns.manage", storeId);
    return client.db.transaction(async (tx) => {
      const [promotion] = await tx.select().from(promotions).where(scoped(value.promotionId));
      const [customer] = await tx.select().from(customerProfiles).where(and(eq(customerProfiles.storeId, storeId), eq(customerProfiles.id, value.customerId)));
      if (!promotion || !customer || promotion.kind !== "code") throw new PromotionError("ASSIGNMENT_INVALID", 404);
      await tx.insert(promotionAssignments).values({ storeId, promotionId: value.promotionId, customerId: value.customerId }).onConflictDoNothing();
      await tx.insert(auditEvents).values({ storeId, actorKind: "staff", actorRef: actor.userId, action: "promotion.assign", entityKind: "customer", entityRef: customer.id, summary: { promotionId: promotion.id } });
      return { ok: true };
    });
  }
  async function loadLines(tx: Tx, variants: z.infer<typeof basketSchema>["variants"]): Promise<PromotionLine[]> {
    if (new Set(variants.map((v) => v.variantId)).size !== variants.length) throw new PromotionError("DUPLICATE_VARIANT");
    const rows = await tx.select({ variantId: productVariants.id, productId: products.id, status: products.status, active: productVariants.active, retired: productVariants.retired, amountMinor: variantPrices.amountMinor, taxBasisPoints: taxClasses.basisPoints }).from(productVariants).innerJoin(products, and(eq(productVariants.storeId, products.storeId), eq(productVariants.productId, products.id))).innerJoin(variantPrices, and(eq(variantPrices.storeId, productVariants.storeId), eq(variantPrices.variantId, productVariants.id))).innerJoin(taxClasses, and(eq(taxClasses.storeId, products.storeId), eq(taxClasses.id, products.taxClassId))).where(and(eq(productVariants.storeId, storeId), inArray(productVariants.id, variants.map((v) => v.variantId))));
    if (rows.length !== variants.length || rows.some((v) => v.status !== "published" || !v.active || v.retired)) throw new PromotionError("PRODUCT_UNAVAILABLE", 409);
    const published = await tx.select().from(collections).where(and(eq(collections.storeId, storeId), eq(collections.status, "published")));
    const manual = await tx.select().from(collectionItems).where(and(eq(collectionItems.storeId, storeId), inArray(collectionItems.productId, rows.map((v) => v.productId))));
    const automatic = new Map<string, string[]>();
    for (const collection of published.filter((c) => c.type === "rule" && c.rules)) {
      const matches = await tx.select({ id: products.id }).from(products).where(and(eq(products.storeId, storeId), inArray(products.id, rows.map((r) => r.productId)), compileRules(ruleGroupSchema.parse(collection.rules))));
      for (const match of matches) automatic.set(match.id, [...automatic.get(match.id) ?? [], collection.id]);
    }
    return variants.map((entry) => { const row = rows.find((r) => r.variantId === entry.variantId)!; return { id: entry.variantId, variantId: entry.variantId, productId: row.productId, collectionIds: [...manual.filter((m) => m.productId === row.productId && published.some((c) => c.id === m.collectionId)).map((m) => m.collectionId), ...automatic.get(row.productId) ?? []], quantity: entry.quantity, unitMinor: row.amountMinor, taxBasisPoints: row.taxBasisPoints }; });
  }
  async function quoteCatalog(tx: Tx, input: z.infer<typeof basketSchema>, draft?: z.infer<typeof saveSchema>, at = new Date()) {
    const lines = await loadLines(tx, input.variants); let verifiedMember = false; let assignedPromotionIds: string[] = [];
    if (input.customerId) {
      const [customer] = await tx.select().from(customerProfiles).where(and(eq(customerProfiles.storeId, storeId), eq(customerProfiles.id, input.customerId)));
      if (!customer) throw new PromotionError("CUSTOMER_NOT_FOUND", 404);
      verifiedMember = customer.kind === "member" && !!customer.membershipActivatedAt;
      assignedPromotionIds = (await tx.select({ id: promotionAssignments.promotionId }).from(promotionAssignments).where(and(eq(promotionAssignments.storeId, storeId), eq(promotionAssignments.customerId, customer.id)))).map((r) => r.id);
    }
    const rows = await tx.select().from(promotions).where(eq(promotions.storeId, storeId));
    const usage = await tx.select({ promotionId: promotionReservations.promotionId, customerId: promotionReservations.customerId, discountMinor: promotionReservations.discountMinor }).from(promotionReservations).where(and(eq(promotionReservations.storeId, storeId), sql`(${promotionReservations.status} = 'committed' OR (${promotionReservations.status} = 'active' AND ${promotionReservations.expiresAt} > now()))`));
    const candidates: Candidate[] = rows.map((r) => { const used = usage.filter((u) => u.promotionId === r.id); return { id: r.id, code: r.code, kind: r.kind as "code" | "automatic", status: r.status, startsAt: r.startsAt, endsAt: r.endsAt, version: r.version, rule: promotionRule.parse(r.rule), activeUses: used.length, customerUses: used.filter((u) => u.customerId && u.customerId === input.customerId).length, spentMinor: used.reduce((sum, u) => sum + u.discountMinor, 0n) }; });
    if (draft) candidates.push({ id: draft.id ?? "00000000-0000-4000-8000-000000000001", code: draft.code, kind: draft.kind, status: "active", startsAt: new Date(draft.startsAt), endsAt: draft.endsAt ? new Date(draft.endsAt) : null, version: draft.version ?? 1, rule: draft.rule });
    const context: PromotionContext = { customerId: input.customerId, verifiedMember, firstOrderEligible: verifiedMember && input.firstOrderEligible, assignedPromotionIds };
    return promotionQuote({ lines, shippingMinor: BigInt(input.shippingMinor), shippingTaxBasisPoints: input.shippingTaxBasisPoints, context, now: at, code: input.code, candidates: draft ? candidates.filter((r) => r.id === (draft.id ?? "00000000-0000-4000-8000-000000000001")) : candidates });
  }
  async function preview(headers: Headers, input: unknown) { await staff.requireStaff(headers, "campaigns.manage", storeId); const value = previewSchema.parse(input); return client.db.transaction(async (tx) => safeQuote(await quoteCatalog(tx, value, value.draft ? saveSchema.parse({ ...value.draft, action: "save" }) : undefined, value.at ? new Date(value.at) : new Date()))); }
  /** Trusted checkout adapter. The caller supplies only variant IDs and a verified first-order decision. */
  async function trustedBasket(tx:Tx,value:z.infer<typeof basketSchema>){if(!value.customerId)return {...value,firstOrderEligible:false};const [previous]=await tx.select({id:orders.id}).from(orders).where(and(eq(orders.storeId,storeId),eq(orders.customerId,value.customerId),sql`${orders.status}<>'cancelled' AND ${orders.paymentStatus} IN ('pending','paid','review','refunded')`)).limit(1);return {...value,firstOrderEligible:!previous};}
  async function quoteForCheckout(input: unknown) { const value = basketSchema.parse(input); return client.db.transaction(async(tx) => quoteCatalog(tx, await trustedBasket(tx,value))); }
  async function reserveForCheckout(sourceRef: string, input: unknown, ttlSeconds = 900, expectedQuote?: Record<string, unknown>) {
    if (!/^[\w:-]{8,160}$/.test(sourceRef) || !Number.isInteger(ttlSeconds) || ttlSeconds < 60 || ttlSeconds > 3600) throw new PromotionError("RESERVATION_INVALID");
    const value = basketSchema.parse(input);
    const sourceHash = createHash("sha256").update(JSON.stringify(value)).digest("hex");
    return client.db.transaction(async (tx) => {
      await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update");
      const existing = await tx.select().from(promotionReservations).where(and(eq(promotionReservations.storeId, storeId), eq(promotionReservations.sourceRef, sourceRef)));
      if (existing.length) { if (existing.some((row) => row.snapshot.sourceHash !== sourceHash)) throw new PromotionError("RESERVATION_CONFLICT", 409); return existing; }
      const quote = await quoteCatalog(tx, await trustedBasket(tx,value)); if(expectedQuote){const actual=safeQuote(quote).quote as Record<string,unknown>;for(const [key,value] of Object.entries(expectedQuote))if(!isDeepStrictEqual(actual[key],value))throw new PromotionError("STALE_QUOTE",409);} if (value.code && !quote.applied.length) throw new PromotionError(quote.reasons.find((reason) => reason.reason !== "KOD_ONCELIKLI")?.reason ?? "COUPON_NOT_APPLICABLE", 409);
      const now = new Date(); const result = [];
      for (const applied of quote.applied) {
        const [promotion] = await tx.select().from(promotions).where(scoped(applied.id)).for("update");
        if (!promotion || promotion.status !== "active" || promotion.version !== applied.version || now < promotion.startsAt || promotion.endsAt && now >= promotion.endsAt) throw new PromotionError("PROMOTION_CHANGED", 409);
        const rule = promotionRule.parse(promotion.rule);
        const expired = await tx.update(promotionReservations).set({ status: "expired", closedAt: now }).where(and(eq(promotionReservations.storeId, storeId), eq(promotionReservations.promotionId, promotion.id), eq(promotionReservations.status, "active"), sql`${promotionReservations.expiresAt} <= ${now}`)).returning();
        for (const row of expired) await tx.insert(promotionUsageEvents).values({ storeId, reservationId: row.id, kind: "expired" });
        const used = await tx.select({ count: sql<number>`count(*)::int`, amount: sql<string>`coalesce(sum(${promotionReservations.discountMinor}),0)::text` }).from(promotionReservations).where(and(eq(promotionReservations.storeId, storeId), eq(promotionReservations.promotionId, promotion.id), inArray(promotionReservations.status, ["active", "committed"])));
        if (rule.maxUses !== null && used[0].count >= rule.maxUses || rule.budgetMinor !== null && BigInt(used[0].amount) + applied.amountMinor > BigInt(rule.budgetMinor)) throw new PromotionError("PROMOTION_LIMIT_REACHED", 409);
        if (rule.perCustomerUses !== null) {
          if (!value.customerId) throw new PromotionError("MUSTERI_GEREKLI", 409);
          const [mine] = await tx.select({ count: sql<number>`count(*)::int` }).from(promotionReservations).where(and(eq(promotionReservations.storeId, storeId), eq(promotionReservations.promotionId, promotion.id), eq(promotionReservations.customerId, value.customerId), inArray(promotionReservations.status, ["active", "committed"])));
          if (mine.count >= rule.perCustomerUses) throw new PromotionError("CUSTOMER_LIMIT_REACHED", 409);
        }
        const [created] = await tx.insert(promotionReservations).values({ storeId, promotionId: promotion.id, customerId: value.customerId, sourceRef, ruleVersion: promotion.version, snapshot: { ...safeQuote(quote), sourceHash }, discountMinor: applied.amountMinor, expiresAt: new Date(now.getTime() + ttlSeconds * 1000) }).returning();
        await tx.insert(promotionUsageEvents).values({ storeId, reservationId: created.id, kind: "held" }); result.push(created);
      }
      return result;
    });
  }
  async function settle(sourceRef: string, kind: "commit" | "release" | "refund", reason: string) {
    if (!/^[\w:-]{8,160}$/.test(sourceRef) || reason.length > 240) throw new PromotionError("INVALID_INPUT");
    return client.db.transaction(async (tx) => {
      await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update");
      const rows = await tx.select().from(promotionReservations).where(and(eq(promotionReservations.storeId, storeId), eq(promotionReservations.sourceRef, sourceRef))).for("update");
      if (!rows.length) throw new PromotionError("RESERVATION_NOT_FOUND", 404);
      for (const row of rows) {
        if (kind === "refund") {
          if (row.status !== "committed") throw new PromotionError("REFUND_REQUIRES_COMMIT", 409);
          const [already] = await tx.select().from(promotionUsageEvents).where(and(eq(promotionUsageEvents.storeId, storeId), eq(promotionUsageEvents.reservationId, row.id), eq(promotionUsageEvents.kind, "refund"))).limit(1);
          if (!already) await tx.insert(promotionUsageEvents).values({ storeId, reservationId: row.id, kind: "refund", reason });
          continue;
        }
        if (row.status === (kind === "commit" ? "committed" : "released")) continue;
        if (row.status !== "active" || kind === "commit" && row.expiresAt <= new Date()) throw new PromotionError("RESERVATION_CLOSED", 409);
        await tx.update(promotionReservations).set({ status: kind === "commit" ? "committed" : "released", closedAt: new Date() }).where(eq(promotionReservations.id, row.id));
        await tx.insert(promotionUsageEvents).values({ storeId, reservationId: row.id, kind: kind === "commit" ? "committed" : "released", reason });
      }
      return rows.length;
    });
  }
  async function handle(request: Request) {
    try {
      const url = new URL(request.url); const id = url.searchParams.get("id");
      if (request.method === "GET") return json(id ? await detail(request.headers, id) : url.searchParams.has("options") ? await options(request.headers) : await list(request.headers));
      if (request.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);
      if (request.headers.get("origin") !== baseURL) throw new PromotionError("ORIGIN_FORBIDDEN", 403);
      const body = await request.text(); if (body.length > 32_768) throw new PromotionError("REQUEST_TOO_LARGE", 413);
      const value = JSON.parse(body) as { action?: string };
      if (value.action === "save") return json(await save(request.headers, value));
      if (value.action === "assign") return json(await assign(request.headers, value));
      if (value.action === "preview") return json(await preview(request.headers, value));
      throw new PromotionError("INVALID_ACTION");
    } catch (error) {
      if (error instanceof AccessError) return json({ error: error.code }, error.status);
      if (error instanceof z.ZodError || error instanceof SyntaxError) return json({ error: "INVALID_INPUT" }, 400);
      if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") return json({ error: "CODE_ALREADY_EXISTS" }, 409);
      throw error;
    }
  }
  return { list, detail, options, save, assign, preview, quoteForCheckout, reserveForCheckout, settle, handle };
}
