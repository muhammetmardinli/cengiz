import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { AccessError, createStaffService } from "@cengiz/auth";
import { auditEvents, createDatabaseClient, inventoryBalances, inventoryMovements, inventoryReservationItems, inventoryReservations, products, productVariants, stores } from "@cengiz/db";
import { reserveCommandSchema, stockCommandSchema, stockQuerySchema, type ReserveCommand, type StockCommand } from "./inventory-contracts";
type Client = ReturnType<typeof createDatabaseClient>;
type Tx = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
type Balance = typeof inventoryBalances.$inferSelect;
type Snapshot = Pick<Balance, "physical" | "unsellable" | "reserved">;
export class StockError extends AccessError { constructor(code: string, status = 409) { super(code, status); } }
const available = (row: Snapshot) => row.physical - row.unsellable - row.reserved;
const retryCode = (error: unknown) => { const pg = error as { code?: string; cause?: { code?: string } }; return pg.cause?.code ?? pg.code; };
async function retry<T>(work: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try { return await work(); }
    catch (error) { if (!new Set(["40P01", "40001"]).has(retryCode(error) ?? "") || attempt >= 2) throw error; await new Promise((done) => setTimeout(done, 10 * (attempt + 1))); }
  }
}
export function createInventoryService({ client, staff, storeId, baseURL }: { client: Client; staff?: ReturnType<typeof createStaffService>; storeId: string; baseURL?: string }) {
  async function ensure(tx: Tx, variantId: string, requireActive = false) {
    const [variant] = await tx.select({ id: productVariants.id, active: productVariants.active, retired: productVariants.retired, productStatus: products.status }).from(productVariants).innerJoin(products, and(eq(products.id, productVariants.productId), eq(products.storeId, storeId))).where(and(eq(productVariants.storeId, storeId), eq(productVariants.id, variantId)));
    if (!variant || requireActive && (!variant.active || variant.retired || variant.productStatus !== "published")) throw new StockError("VARIANT_NOT_AVAILABLE", 404);
    await tx.insert(inventoryBalances).values({ storeId, variantId }).onConflictDoNothing();
    const [balance] = await tx.select().from(inventoryBalances).where(and(eq(inventoryBalances.storeId, storeId), eq(inventoryBalances.variantId, variantId))).for("update");
    return balance;
  }
  async function record(tx: Tx, variantId: string, before: Balance, after: Snapshot, kind: string, quantity: number, reason: string, actorKind: string, actorRef: string, reservationId?: string, sourceRef?: string) {
    await tx.update(inventoryBalances).set({ ...after, version: before.version + 1, updatedAt: new Date() }).where(and(eq(inventoryBalances.storeId, storeId), eq(inventoryBalances.variantId, variantId)));
    await tx.insert(inventoryMovements).values({ storeId, variantId, reservationId, kind, quantity, reason, actorKind, actorRef, sourceRef, physicalBefore: before.physical, physicalAfter: after.physical, unsellableBefore: before.unsellable, unsellableAfter: after.unsellable, reservedBefore: before.reserved, reservedAfter: after.reserved });
  }
  async function list(headers: Headers, input: unknown) {
    if (!staff) throw new StockError("STAFF_NOT_CONFIGURED", 500);
    await staff.requireStaff(headers, "products.read", storeId);
    const query = stockQuerySchema.parse(input);
    const search = `%${query.q.replace(/[\\%_]/g, (v) => `\\${v}`)}%`;
    const filters: SQL[] = [eq(productVariants.storeId, storeId), eq(productVariants.retired, false)];
    if (query.q) filters.push(sql`(${products.title} ILIKE ${search} OR ${productVariants.sku} ILIKE ${search} OR ${productVariants.barcode} ILIKE ${search})`);
    const physical = sql<number>`coalesce(${inventoryBalances.physical}, 0)`;
    const unsellable = sql<number>`coalesce(${inventoryBalances.unsellable}, 0)`;
    const reserved = sql<number>`coalesce(${inventoryBalances.reserved}, 0)`;
    const threshold = sql<number>`coalesce(${inventoryBalances.lowThreshold}, 0)`;
    if (query.filter === "low") filters.push(sql`${physical} - ${unsellable} - ${reserved} <= ${threshold}`);
    if (query.filter === "out") filters.push(sql`${physical} - ${unsellable} - ${reserved} = 0`);
    if (query.filter === "reserved") filters.push(sql`${reserved} > 0`);
    return client.db.transaction(async (tx) => {
      const base = tx.select({ variantId: productVariants.id, productId: products.id, productTitle: products.title, sku: productVariants.sku, values: productVariants.values, active: productVariants.active, physical, unsellable, reserved, lowThreshold: threshold, version: sql<number>`coalesce(${inventoryBalances.version}, 1)` }).from(productVariants).innerJoin(products, and(eq(products.id, productVariants.productId), eq(products.storeId, storeId))).leftJoin(inventoryBalances, and(eq(inventoryBalances.variantId, productVariants.id), eq(inventoryBalances.storeId, storeId))).where(and(...filters));
      const [count] = await tx.select({ count: sql<number>`count(*)::int` }).from(productVariants).innerJoin(products, and(eq(products.id, productVariants.productId), eq(products.storeId, storeId))).leftJoin(inventoryBalances, and(eq(inventoryBalances.variantId, productVariants.id), eq(inventoryBalances.storeId, storeId))).where(and(...filters));
      const rows = await base.orderBy(asc(products.title), asc(productVariants.sku), asc(productVariants.id)).limit(query.size).offset((query.page - 1) * query.size);
      return { items: rows.map((row) => ({ ...row, available: available(row) })), total: count.count, query };
    }, { isolationLevel: "repeatable read", accessMode: "read only" });
  }
  async function history(headers: Headers, variantId: string) {
    if (!staff) throw new StockError("STAFF_NOT_CONFIGURED", 500);
    await staff.requireStaff(headers, "products.read", storeId); z.uuid().parse(variantId);
    const rows = await client.db.select().from(inventoryMovements).where(and(eq(inventoryMovements.storeId, storeId), eq(inventoryMovements.variantId, variantId))).orderBy(desc(inventoryMovements.occurredAt), desc(inventoryMovements.id)).limit(50);
    return rows.map((row) => ({ ...row, occurredAt: row.occurredAt.toISOString() }));
  }
  async function adjust(headers: Headers, input: unknown) {
    if (!staff) throw new StockError("STAFF_NOT_CONFIGURED", 500);
    const command = stockCommandSchema.parse(input);
    return retry(() => client.db.transaction(async (tx) => {
      await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update");
      const actor = await staff.requireStaff(headers, "stock.adjust", storeId, tx);
      const balance = await ensure(tx, command.variantId);
      if (balance.version !== command.expectedVersion) throw new StockError("STALE_COMMAND");
      if (command.action === "stock.threshold") {
        await tx.update(inventoryBalances).set({ lowThreshold: command.quantity, version: balance.version + 1, updatedAt: new Date() }).where(and(eq(inventoryBalances.storeId, storeId), eq(inventoryBalances.variantId, command.variantId)));
      } else {
        const after: Snapshot = { physical: balance.physical, unsellable: balance.unsellable, reserved: balance.reserved };
        if (command.kind === "add") after.physical += command.quantity;
        if (command.kind === "remove") after.physical -= command.quantity;
        if (command.kind === "count") after.physical = command.quantity;
        if (command.kind === "quarantine") after.unsellable += command.quantity;
        if (command.kind === "release_quarantine") after.unsellable -= command.quantity;
        if (after.physical < 0 || after.unsellable < 0 || available(after) < 0) throw new StockError("INSUFFICIENT_STOCK");
        await record(tx, command.variantId, balance, after, command.kind, command.quantity, command.reason, "staff", actor.userId);
      }
      await tx.insert(auditEvents).values({ storeId, actorKind: "staff", actorRef: actor.userId, action: command.action, entityKind: "variant", entityRef: command.variantId, correlationId: randomUUID(), summary: { version: String(balance.version + 1) } });
      return { version: balance.version + 1 };
    }));
  }
  async function lockItems(tx: Tx, items: { variantId: string; quantity: number }[], requireActive = false) {
    const ordered = [...items].sort((a, b) => a.variantId.localeCompare(b.variantId));
    const result: { item: typeof ordered[number]; balance: Balance }[] = [];
    for (const item of ordered) result.push({ item, balance: await ensure(tx, item.variantId, requireActive) });
    return result;
  }
  async function reserve(input: ReserveCommand) {
    const command = reserveCommandSchema.parse(input);
    const now = Date.now(); if (command.expiresAt.getTime() <= now || command.expiresAt.getTime() > now + 24 * 60 * 60 * 1000) throw new StockError("INVALID_EXPIRY", 400);
    return retry(() => client.db.transaction(async (tx) => {
      const [created] = await tx.insert(inventoryReservations).values({ id: command.reservationId, storeId, sourceRef: command.sourceRef, expiresAt: command.expiresAt }).onConflictDoNothing().returning({ id: inventoryReservations.id });
      if (!created) {
        const [existing] = await tx.select().from(inventoryReservations).where(and(eq(inventoryReservations.storeId, storeId), eq(inventoryReservations.sourceRef, command.sourceRef)));
        if (!existing || existing.id !== command.reservationId || existing.expiresAt.getTime() !== command.expiresAt.getTime()) throw new StockError("RESERVATION_CONFLICT");
        const old = await tx.select().from(inventoryReservationItems).where(and(eq(inventoryReservationItems.storeId, storeId), eq(inventoryReservationItems.reservationId, existing.id)));
        if (JSON.stringify(old.map((r) => [r.variantId, r.quantity]).sort()) !== JSON.stringify(command.items.map((r) => [r.variantId, r.quantity]).sort())) throw new StockError("RESERVATION_CONFLICT");
        return { id: existing.id, status: existing.status };
      }
      const locked = await lockItems(tx, command.items, true);
      if (locked.some(({ item, balance }) => available(balance) < item.quantity)) throw new StockError("INSUFFICIENT_STOCK");
      for (const { item, balance } of locked) await record(tx, item.variantId, balance, { physical: balance.physical, unsellable: balance.unsellable, reserved: balance.reserved + item.quantity }, "reserve", item.quantity, "Ödeme oturumu için stok ayrıldı.", "system", command.sourceRef, command.reservationId, command.sourceRef);
      await tx.insert(inventoryReservationItems).values(command.items.map((item) => ({ ...item, storeId, reservationId: command.reservationId })));
      return { id: command.reservationId, status: "active" };
    }));
  }
  async function release(reservationId: string, reason: "released" | "expired" = "released") {
    z.uuid().parse(reservationId);
    return retry(() => client.db.transaction(async (tx) => {
      const [reservation] = await tx.select().from(inventoryReservations).where(and(eq(inventoryReservations.storeId, storeId), eq(inventoryReservations.id, reservationId))).for("update");
      if (!reservation) throw new StockError("RESERVATION_NOT_FOUND", 404);
      if (reservation.status !== "active") return { id: reservationId, status: reservation.status };
      const items = await tx.select({ variantId: inventoryReservationItems.variantId, quantity: inventoryReservationItems.quantity }).from(inventoryReservationItems).where(and(eq(inventoryReservationItems.storeId, storeId), eq(inventoryReservationItems.reservationId, reservationId)));
      const locked = await lockItems(tx, items);
      for (const { item, balance } of locked) await record(tx, item.variantId, balance, { physical: balance.physical, unsellable: balance.unsellable, reserved: balance.reserved - item.quantity }, reason === "expired" ? "expire" : "release_reservation", item.quantity, reason === "expired" ? "Rezervasyon süresi doldu." : "Ödeme denemesi kapandı.", "system", reservation.sourceRef, reservationId, reservation.sourceRef);
      await tx.update(inventoryReservations).set({ status: reason, closedAt: new Date() }).where(and(eq(inventoryReservations.storeId, storeId), eq(inventoryReservations.id, reservationId)));
      return { id: reservationId, status: reason };
    }));
  }
  async function settle(reservationId: string, now = new Date()) {
    z.uuid().parse(reservationId);
    return retry(() => client.db.transaction(async (tx) => {
      const [reservation] = await tx.select().from(inventoryReservations).where(and(eq(inventoryReservations.storeId, storeId), eq(inventoryReservations.id, reservationId))).for("update");
      if (!reservation) throw new StockError("RESERVATION_NOT_FOUND", 404);
      if (reservation.status === "committed" || reservation.status === "review") return { id: reservationId, status: reservation.status, needsRefundReview: reservation.status === "review" };
      const items = await tx.select({ variantId: inventoryReservationItems.variantId, quantity: inventoryReservationItems.quantity }).from(inventoryReservationItems).where(and(eq(inventoryReservationItems.storeId, storeId), eq(inventoryReservationItems.reservationId, reservationId)));
      const locked = await lockItems(tx, items);
      const held = reservation.status === "active";
      if (!held && locked.some(({ item, balance }) => available(balance) < item.quantity)) {
        await tx.update(inventoryReservations).set({ status: "review", closedAt: now }).where(and(eq(inventoryReservations.storeId, storeId), eq(inventoryReservations.id, reservationId)));
        for (const { item, balance } of locked) await tx.insert(inventoryMovements).values({ storeId, variantId: item.variantId, reservationId, kind: "review", quantity: item.quantity, reason: "Geç tahsilatta stok karşılanamadı; iade/çözüm incelemesi gerekli.", actorKind: "system", actorRef: reservation.sourceRef, sourceRef: reservation.sourceRef, physicalBefore: balance.physical, physicalAfter: balance.physical, unsellableBefore: balance.unsellable, unsellableAfter: balance.unsellable, reservedBefore: balance.reserved, reservedAfter: balance.reserved });
        return { id: reservationId, status: "review", needsRefundReview: true };
      }
      for (const { item, balance } of locked) await record(tx, item.variantId, balance, { physical: balance.physical - item.quantity, unsellable: balance.unsellable, reserved: balance.reserved - (held ? item.quantity : 0) }, held && reservation.expiresAt > now ? "sale" : "late_sale", item.quantity, "Doğrulanmış tahsilatla stok kesinleşti.", "system", reservation.sourceRef, reservationId, reservation.sourceRef);
      await tx.update(inventoryReservations).set({ status: "committed", closedAt: now }).where(and(eq(inventoryReservations.storeId, storeId), eq(inventoryReservations.id, reservationId)));
      return { id: reservationId, status: "committed", needsRefundReview: false };
    }));
  }
  async function acceptReturn(input: { variantId: string; quantity: number; sourceRef: string; sellable: boolean; reason: string }) {
    const command = z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(1_000_000_000), sourceRef: z.string().trim().min(3).max(160), sellable: z.boolean(), reason: z.string().trim().min(5).max(500) }).strict().parse(input);
    return retry(() => client.db.transaction(async (tx) => {
      await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update");
      const [existing] = await tx.select({ id: inventoryMovements.id, quantity: inventoryMovements.quantity, reason: inventoryMovements.reason, unsellableBefore: inventoryMovements.unsellableBefore, unsellableAfter: inventoryMovements.unsellableAfter }).from(inventoryMovements).where(and(eq(inventoryMovements.storeId, storeId), eq(inventoryMovements.variantId, command.variantId), eq(inventoryMovements.kind, "return_accept"), eq(inventoryMovements.sourceRef, command.sourceRef)));
      if (existing) {
        if (existing.quantity !== command.quantity || existing.reason !== command.reason || existing.unsellableAfter - existing.unsellableBefore !== (command.sellable ? 0 : command.quantity)) throw new StockError("RETURN_CONFLICT");
        return { applied: false };
      }
      const balance = await ensure(tx, command.variantId);
      await record(tx, command.variantId, balance, { physical: balance.physical + command.quantity, unsellable: balance.unsellable + (command.sellable ? 0 : command.quantity), reserved: balance.reserved }, "return_accept", command.quantity, command.reason, "system", command.sourceRef, undefined, command.sourceRef);
      return { applied: true };
    }));
  }
  async function expireDue(now = new Date(), limit = 50) {
    const due = await client.db.select({ id: inventoryReservations.id }).from(inventoryReservations).where(and(eq(inventoryReservations.status, "active"), sql`${inventoryReservations.expiresAt} <= ${now}`, eq(inventoryReservations.storeId, storeId))).orderBy(asc(inventoryReservations.expiresAt), asc(inventoryReservations.id)).limit(limit);
    let expired = 0; for (const row of due) if ((await release(row.id, "expired")).status === "expired") expired++;
    return expired;
  }
  async function handle(request: Request) {
    const respond = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
    try {
      if (!staff || !baseURL) throw new StockError("STAFF_NOT_CONFIGURED", 500);
      const url = new URL(request.url);
      if (request.method === "GET") {
        if (url.searchParams.has("variantId")) return respond({ items: await history(request.headers, url.searchParams.get("variantId") ?? "") });
        return respond(await list(request.headers, Object.fromEntries(url.searchParams)));
      }
      if (request.method !== "POST") throw new StockError("ENDPOINT_NOT_AVAILABLE", 404);
      if (request.headers.get("origin") !== baseURL) throw new StockError("ORIGIN_FORBIDDEN", 403);
      const actor = await staff.requireStaff(request.headers, "stock.adjust", storeId);
      await staff.limitOperation(`stock:${storeId}:${actor.userId}`, 60);
      if (!request.headers.get("content-type")?.startsWith("application/json")) throw new StockError("INVALID_INPUT", 400);
      const body = await request.text(); if (body.length > 10_000) throw new StockError("REQUEST_TOO_LARGE", 413);
      return respond(await adjust(request.headers, JSON.parse(body) as StockCommand));
    } catch (error) {
      if (error instanceof AccessError) return respond({ error: error.code }, error.status);
      if (error instanceof z.ZodError || error instanceof SyntaxError) return respond({ error: "INVALID_INPUT" }, 400);
      return respond({ error: "INTERNAL_ERROR" }, 500);
    }
  }
  return { list, history, adjust, reserve, release, settle, acceptReturn, expireDue, handle };
}
