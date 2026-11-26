import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { AccessError, createStaffService } from "@cengiz/auth";
import { createDatabaseClient, fulfillmentPackageItems, fulfillmentPackages, orderEvents, orderItems, orders, shipments, storeConnections } from "@cengiz/db";

type Client = ReturnType<typeof createDatabaseClient>;
type Tx = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
export class FulfillmentError extends Error { constructor(public code: string, public status = 409) { super(code); } }
const uuid = z.uuid();
const createSchema = z.object({ orderId: z.uuid(), idempotencyKey: z.string().trim().min(8).max(160), items: z.array(z.object({ orderItemId: z.uuid(), quantity: z.number().int().min(1).max(1_000) }).strict()).min(1).max(100) }).strict();
const shipmentSchema = z.object({ packageId: z.uuid(), idempotencyKey: z.string().trim().min(8).max(160), trackingCode: z.string().trim().max(160).optional(), trackingUrl: z.union([z.literal(""), z.url().max(2_048).refine((value) => { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; })]).optional() }).strict().superRefine((value, context) => { if (!!value.trackingCode !== !!value.trackingUrl) context.addIssue({ code: "custom", message: "Takip kodu ve HTTPS bağlantısı birlikte girilmeli." }); });
const statusSchema = z.object({ shipmentId: z.uuid(), status: z.enum(["shipped", "delivered", "issue"]) }).strict();

export function createFulfillmentService({ client, staff, storeId }: { client: Client; staff: ReturnType<typeof createStaffService>; storeId: string }) {
  async function packageView(db: Client["db"] | Tx, packageId: string) {
    const [record] = await db.select().from(fulfillmentPackages).where(and(eq(fulfillmentPackages.storeId, storeId), eq(fulfillmentPackages.id, packageId)));
    if (!record) throw new FulfillmentError("PACKAGE_NOT_FOUND", 404);
    const [items, shipment] = await Promise.all([db.select().from(fulfillmentPackageItems).where(and(eq(fulfillmentPackageItems.storeId, storeId), eq(fulfillmentPackageItems.packageId, packageId))), db.select().from(shipments).where(and(eq(shipments.storeId, storeId), eq(shipments.packageId, packageId))).then((rows) => rows[0] ?? null)]);
    return { ...record, items, shipment };
  }
  async function recalculate(tx: Tx, orderId: string) {
    const orderRows = await tx.select().from(orderItems).where(and(eq(orderItems.storeId, storeId), eq(orderItems.orderId, orderId)));
    const packageRows = await tx.select().from(fulfillmentPackages).where(and(eq(fulfillmentPackages.storeId, storeId), eq(fulfillmentPackages.orderId, orderId), inArray(fulfillmentPackages.status, ["draft", "ready", "shipped", "delivered", "issue"]))).orderBy(asc(fulfillmentPackages.createdAt));
    const packageIds = packageRows.map((row) => row.id);
    const packed = packageIds.length ? await tx.select().from(fulfillmentPackageItems).where(and(eq(fulfillmentPackageItems.storeId, storeId), inArray(fulfillmentPackageItems.packageId, packageIds))) : [];
    const required = orderRows.reduce((sum, item) => sum + item.quantity, 0), allocated = packed.reduce((sum, item) => sum + item.quantity, 0);
    const fullyAllocated = required > 0 && allocated === required;
    const fulfillmentStatus = fullyAllocated && packageRows.length > 0 && packageRows.every((row) => ["ready", "shipped", "delivered", "issue"].includes(row.status)) ? "fulfilled" : packageRows.length ? "preparing" : "unfulfilled";
    let shippingStatus = "pending";
    if (packageRows.some((row) => row.status === "issue")) shippingStatus = "issue";
    else if (fullyAllocated && packageRows.length > 0 && packageRows.every((row) => row.status === "delivered")) shippingStatus = "delivered";
    else if (packageRows.some((row) => ["shipped", "delivered"].includes(row.status))) shippingStatus = fullyAllocated && packageRows.every((row) => ["shipped", "delivered"].includes(row.status)) ? "shipped" : "partially_shipped";
    await tx.update(orders).set({ fulfillmentStatus, shippingStatus, updatedAt: new Date() }).where(and(eq(orders.storeId, storeId), eq(orders.id, orderId)));
    return { fulfillmentStatus, shippingStatus, remainingQuantity: required - allocated };
  }
  async function lockOrder(tx: Tx, orderId: string) {
    const [order] = await tx.select().from(orders).where(and(eq(orders.storeId, storeId), eq(orders.id, orderId))).for("update");
    if (!order) throw new FulfillmentError("ORDER_NOT_FOUND", 404);
    if (order.paymentStatus !== "paid") throw new FulfillmentError("ORDER_NOT_PAID");
    if (order.status === "cancelled") throw new FulfillmentError("ORDER_CANCELLED");
    return order;
  }
  async function start(headers: Headers, orderId: string) {
    const actor = await staff.requireStaff(headers, "orders.prepare", storeId); uuid.parse(orderId);
    return client.db.transaction(async (tx) => {
      const order = await lockOrder(tx, orderId); if (["preparing", "fulfilled"].includes(order.fulfillmentStatus)) return recalculate(tx, orderId);
      await tx.update(orders).set({ fulfillmentStatus: "preparing", updatedAt: new Date() }).where(and(eq(orders.storeId, storeId), eq(orders.id, orderId)));
      await tx.insert(orderEvents).values({ storeId, orderId, kind: "preparation_started", actorKind: "staff", actorRef: actor.userId, detail: {} }); return { fulfillmentStatus: "preparing", shippingStatus: order.shippingStatus };
    });
  }
  async function createPackage(headers: Headers, raw: unknown) {
    const value = createSchema.parse(raw); const actor = await staff.requireStaff(headers, "orders.prepare", storeId);
    return client.db.transaction(async (tx) => {
      await lockOrder(tx, value.orderId);
      const [existing] = await tx.select().from(fulfillmentPackages).where(and(eq(fulfillmentPackages.storeId, storeId), eq(fulfillmentPackages.idempotencyKey, value.idempotencyKey)));
      if (existing) {
        if (existing.orderId !== value.orderId) throw new FulfillmentError("IDEMPOTENCY_CONFLICT");
        const old = await tx.select().from(fulfillmentPackageItems).where(and(eq(fulfillmentPackageItems.storeId, storeId), eq(fulfillmentPackageItems.packageId, existing.id)));
        const normalize = (rows: { orderItemId: string; quantity: number }[]) => JSON.stringify(rows.map((row) => [row.orderItemId, row.quantity]).sort());
        if (normalize(old) !== normalize(value.items)) throw new FulfillmentError("IDEMPOTENCY_CONFLICT"); return packageView(tx, existing.id);
      }
      const itemRows = await tx.select().from(orderItems).where(and(eq(orderItems.storeId, storeId), eq(orderItems.orderId, value.orderId)));
      const requested = new Map(value.items.map((item) => [item.orderItemId, item.quantity])); if (requested.size !== value.items.length || value.items.some((item) => !itemRows.some((row) => row.id === item.orderItemId))) throw new FulfillmentError("PACKAGE_ITEMS_INVALID", 400);
      const activePackages = await tx.select({ id: fulfillmentPackages.id }).from(fulfillmentPackages).where(and(eq(fulfillmentPackages.storeId, storeId), eq(fulfillmentPackages.orderId, value.orderId), inArray(fulfillmentPackages.status, ["draft", "ready", "shipped", "delivered", "issue"]))).for("update");
      const allocatedRows = activePackages.length ? await tx.select().from(fulfillmentPackageItems).where(and(eq(fulfillmentPackageItems.storeId, storeId), inArray(fulfillmentPackageItems.packageId, activePackages.map((row) => row.id)))) : [];
      for (const item of value.items) { const ordered = itemRows.find((row) => row.id === item.orderItemId)!; const allocated = allocatedRows.filter((row) => row.orderItemId === item.orderItemId).reduce((sum, row) => sum + row.quantity, 0); if (allocated + item.quantity > ordered.quantity) throw new FulfillmentError("PACKAGE_QUANTITY_EXCEEDED"); }
      const [record] = await tx.insert(fulfillmentPackages).values({ storeId, orderId: value.orderId, idempotencyKey: value.idempotencyKey, createdBy: actor.userId }).returning();
      await tx.insert(fulfillmentPackageItems).values(value.items.map((item) => ({ storeId, packageId: record.id, ...item })));
      const aggregate = await recalculate(tx, value.orderId); await tx.insert(orderEvents).values({ storeId, orderId: value.orderId, kind: "package_created", actorKind: "staff", actorRef: actor.userId, detail: { packageId: record.id, items: value.items, remainingQuantity: aggregate.remainingQuantity } }); return packageView(tx, record.id);
    });
  }
  async function ready(headers: Headers, packageId: string) {
    const actor = await staff.requireStaff(headers, "orders.prepare", storeId); uuid.parse(packageId);
    return client.db.transaction(async (tx) => {
      const [record] = await tx.select().from(fulfillmentPackages).where(and(eq(fulfillmentPackages.storeId, storeId), eq(fulfillmentPackages.id, packageId))).for("update"); if (!record) throw new FulfillmentError("PACKAGE_NOT_FOUND", 404);
      await lockOrder(tx, record.orderId); if (record.status === "ready") return packageView(tx, packageId); if (record.status !== "draft") throw new FulfillmentError("PACKAGE_STATE_FORBIDDEN");
      const items = await tx.select().from(fulfillmentPackageItems).where(and(eq(fulfillmentPackageItems.storeId, storeId), eq(fulfillmentPackageItems.packageId, packageId))); if (!items.length) throw new FulfillmentError("PACKAGE_EMPTY");
      await tx.update(fulfillmentPackages).set({ status: "ready", updatedAt: new Date() }).where(eq(fulfillmentPackages.id, packageId)); await recalculate(tx, record.orderId);
      await tx.insert(orderEvents).values({ storeId, orderId: record.orderId, kind: "package_ready", actorKind: "staff", actorRef: actor.userId, detail: { packageId } }); return packageView(tx, packageId);
    });
  }
  async function createManualShipment(headers: Headers, raw: unknown) {
    const value = shipmentSchema.parse(raw); const actor = await staff.requireStaff(headers, "orders.prepare", storeId);
    const [connection] = await client.db.select().from(storeConnections).where(and(eq(storeConnections.storeId, storeId), eq(storeConnections.kind, "shipping")));
    const carrier = connection?.provider === "manual" ? connection.publicConfig.carrier?.trim() : ""; if (!carrier) throw new FulfillmentError("MANUAL_SHIPPING_NOT_CONFIGURED", 503);
    return client.db.transaction(async (tx) => {
      const [record] = await tx.select().from(fulfillmentPackages).where(and(eq(fulfillmentPackages.storeId, storeId), eq(fulfillmentPackages.id, value.packageId))).for("update"); if (!record) throw new FulfillmentError("PACKAGE_NOT_FOUND", 404);
      await lockOrder(tx, record.orderId); const [existing] = await tx.select().from(shipments).where(and(eq(shipments.storeId, storeId), eq(shipments.packageId, record.id)));
      if (existing) { if (existing.idempotencyKey !== value.idempotencyKey || (existing.trackingCode ?? undefined) !== value.trackingCode || (existing.trackingUrl ?? undefined) !== (value.trackingUrl || undefined)) throw new FulfillmentError("SHIPMENT_ALREADY_EXISTS"); return existing; }
      if (record.status !== "ready") throw new FulfillmentError("PACKAGE_NOT_READY");
      const [shipment] = await tx.insert(shipments).values({ storeId, packageId: record.id, idempotencyKey: value.idempotencyKey, method: "manual", provider: "manual", carrier, trackingCode: value.trackingCode, trackingUrl: value.trackingUrl || null, trackingVerification: value.trackingUrl ? "operator" : "none" }).returning();
      await tx.update(fulfillmentPackages).set({ status: "shipped", updatedAt: new Date() }).where(eq(fulfillmentPackages.id, record.id)); const aggregate = await recalculate(tx, record.orderId);
      await tx.insert(orderEvents).values({ storeId, orderId: record.orderId, kind: "manual_shipment_created", actorKind: "staff", actorRef: actor.userId, detail: { packageId: record.id, shipmentId: shipment.id, carrier, tracking: value.trackingCode ? "operator_provided" : "none", shippingStatus: aggregate.shippingStatus } }); return shipment;
    });
  }
  async function updateShipment(headers: Headers, raw: unknown) {
    const value = statusSchema.parse(raw); const actor = await staff.requireStaff(headers, "orders.prepare", storeId);
    return client.db.transaction(async (tx) => {
      const [row] = await tx.select({ shipment: shipments, package: fulfillmentPackages }).from(shipments).innerJoin(fulfillmentPackages, and(eq(fulfillmentPackages.storeId, shipments.storeId), eq(fulfillmentPackages.id, shipments.packageId))).where(and(eq(shipments.storeId, storeId), eq(shipments.id, value.shipmentId))).for("update"); if (!row) throw new FulfillmentError("SHIPMENT_NOT_FOUND", 404);
      await lockOrder(tx, row.package.orderId); const allowed: Record<string, string[]> = { shipped: ["delivered", "issue"], issue: ["shipped", "delivered"], delivered: [] }; if (row.shipment.status === value.status) return row.shipment; if (!(allowed[row.shipment.status] ?? []).includes(value.status)) throw new FulfillmentError("SHIPMENT_STATE_FORBIDDEN");
      const [updated] = await tx.update(shipments).set({ status: value.status, updatedAt: new Date() }).where(eq(shipments.id, value.shipmentId)).returning(); await tx.update(fulfillmentPackages).set({ status: value.status, updatedAt: new Date() }).where(eq(fulfillmentPackages.id, row.package.id)); const aggregate = await recalculate(tx, row.package.orderId);
      await tx.insert(orderEvents).values({ storeId, orderId: row.package.orderId, kind: value.status === "issue" ? "delivery_issue" : value.status === "delivered" ? "shipment_delivered" : "shipment_redispatched", actorKind: "staff", actorRef: actor.userId, detail: { packageId: row.package.id, shipmentId: updated.id, shippingStatus: aggregate.shippingStatus } }); return updated;
    });
  }
  async function cancelPackage(headers: Headers, packageId: string) {
    const actor = await staff.requireStaff(headers, "orders.prepare", storeId); uuid.parse(packageId);
    return client.db.transaction(async (tx) => {
      const [record] = await tx.select().from(fulfillmentPackages).where(and(eq(fulfillmentPackages.storeId, storeId), eq(fulfillmentPackages.id, packageId))).for("update"); if (!record) throw new FulfillmentError("PACKAGE_NOT_FOUND", 404);
      await lockOrder(tx, record.orderId); if (record.status === "cancelled") return packageView(tx, packageId); if (!["draft", "ready"].includes(record.status)) throw new FulfillmentError("PACKAGE_STATE_FORBIDDEN");
      await tx.update(fulfillmentPackages).set({ status: "cancelled", updatedAt: new Date() }).where(eq(fulfillmentPackages.id, packageId)); await recalculate(tx, record.orderId); await tx.insert(orderEvents).values({ storeId, orderId: record.orderId, kind: "package_cancelled", actorKind: "staff", actorRef: actor.userId, detail: { packageId } }); return packageView(tx, packageId);
    });
  }
  return { start, createPackage, ready, createManualShipment, updateShipment, cancelPackage };
}

export function fulfillmentFailure(error: unknown) {
  if (error instanceof AccessError || error instanceof FulfillmentError) return { code: error.code, status: error.status };
  if (error instanceof z.ZodError || error instanceof SyntaxError) return { code: "INVALID_INPUT", status: 400 };
  return null;
}
