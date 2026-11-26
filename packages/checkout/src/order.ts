import {validateLocation} from "@cengiz/shipping/locations";
import { randomBytes, randomUUID } from 'node:crypto';
import { and, desc, eq, gte, ilike, inArray, lt, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { AccessError, createStaffService } from '@cengiz/auth';
import { carts, checkoutIntents, checkoutQuotes, contentDocuments, createDatabaseClient, customerProfiles, fulfillmentPackageItems, fulfillmentPackages, inventoryReservations, orderEvents, orderItems, orders, shipments, stores } from '@cengiz/db';
import type { createCheckoutService } from './service';
import { fulfillmentFailure, type createFulfillmentService } from './fulfillment';
import { reportPeriod } from './analytics';

type Client = ReturnType<typeof createDatabaseClient>;
export class OrderError extends Error { constructor(public code: string, public status = 409) { super(code); } }
const uuid = z.uuid();
const addressSchema = z.object({ recipient: z.string().trim().min(2).max(160), phone: z.string().trim().min(5).max(32), province: z.string().trim().min(2).max(100), district: z.string().trim().min(2).max(100), line1: z.string().trim().min(5).max(300), line2: z.string().trim().max(300), postalCode: z.string().trim().max(20) }).strict().superRefine(validateLocation);
const noteSchema = z.string().trim().min(3).max(2000);
const manualSchema = z.object({ items: z.array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(1000) })).min(1).max(50), address: addressSchema, code: z.string().trim().max(64).optional() }).strict();
const stateSchema = z.discriminatedUnion('field', [
  z.object({ field: z.literal('status'), value: z.enum(['pending', 'confirmed', 'cancelled']) }),
  z.object({ field: z.literal('paymentStatus'), value: z.enum(['pending', 'failed', 'review']) }),
  z.object({ field: z.literal('fulfillmentStatus'), value: z.enum(['unfulfilled', 'preparing', 'cancelled']) }),
  z.object({ field: z.literal('shippingStatus'), value: z.literal('pending') }),
  z.object({ field: z.literal('refundStatus'), value: z.literal('none') }),
]);
const transitions: Record<string, Record<string, readonly string[]>> = {
  status: { pending: ['confirmed', 'cancelled'], confirmed: ['cancelled'], cancelled: [] },
  paymentStatus: { pending: ['failed', 'review'], failed: ['pending', 'review'], review: ['pending', 'failed'] },
  fulfillmentStatus: { unfulfilled: ['preparing', 'cancelled'], preparing: ['unfulfilled', 'cancelled'], cancelled: [] },
  shippingStatus: { pending: [] }, refundStatus: { none: [] },
};
type SnapshotLine = { id: string; quantity: number; grossMinor: string; discountMinor: string; payableMinor: string; taxMinor: string };
type SnapshotProduct = { variantId: string; quantity: number; title: string; sku: string };
function isLine(value: unknown): value is SnapshotLine {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === 'string' && Number.isInteger(row.quantity) && typeof row.grossMinor === 'string' && typeof row.discountMinor === 'string' && typeof row.payableMinor === 'string' && typeof row.taxMinor === 'string';
}
function isProduct(value: unknown): value is SnapshotProduct {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.variantId === 'string' && Number.isInteger(row.quantity) && typeof row.title === 'string' && typeof row.sku === 'string';
}
export function createOrderService({ client, storeId }: { client: Client; storeId: string }) {
  async function fromCheckout(intentId: string) {
    return client.db.transaction(async (tx) => {
      // Independent orders share the configuration barrier; aggregate rows stay exclusive.
      await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for('share');
      const [intent] = await tx.select().from(checkoutIntents).where(and(eq(checkoutIntents.storeId, storeId), eq(checkoutIntents.id, intentId))).for('update');
      if (!intent) throw new OrderError('CHECKOUT_NOT_FOUND', 404);
      const [existing] = await tx.select().from(orders).where(and(eq(orders.storeId, storeId), eq(orders.checkoutIntentId, intent.id)));
      if (existing) return existing;
      if (intent.status !== 'reserved' || !intent.stockReservationId) throw new OrderError('CHECKOUT_NOT_RESERVED');
      const [held] = await tx.select().from(inventoryReservations).where(and(eq(inventoryReservations.storeId, storeId), eq(inventoryReservations.id, intent.stockReservationId))).for('update');
      if (!held || held.status !== 'active' || held.expiresAt <= new Date()) throw new OrderError('STOCK_RESERVATION_EXPIRED');
      const [cart] = await tx.select().from(carts).where(and(eq(carts.storeId, storeId), eq(carts.id, intent.cartId))).for('update');
      const [quote] = await tx.select().from(checkoutQuotes).where(and(eq(checkoutQuotes.storeId, storeId), eq(checkoutQuotes.id, intent.quoteId)));
      if (!cart || !quote || cart.status !== 'active' || cart.version !== quote.cartVersion) throw new OrderError('CART_CHANGED');
      const rawLines = quote.snapshot.lines, rawProducts = quote.snapshot.pricing;
      if (!Array.isArray(rawLines) || !rawLines.every(isLine) || !Array.isArray(rawProducts) || !rawProducts.every(isProduct) || rawLines.length !== rawProducts.length || !rawLines.length) throw new OrderError('QUOTE_SNAPSHOT_INVALID');
      const lines = rawLines as SnapshotLine[], products = rawProducts as SnapshotProduct[];
      const byId = new Map(products.map((item) => [item.variantId, item]));
      if (lines.some((line) => !byId.has(line.id) || byId.get(line.id)?.quantity !== line.quantity)) throw new OrderError('QUOTE_SNAPSHOT_INVALID');
      const address = intent.snapshot.address, consents = intent.snapshot.consents;
      if (!address || typeof address !== 'object' || !Array.isArray(consents) || consents.length !== 2) throw new OrderError('CHECKOUT_SNAPSHOT_INVALID');
      const [order] = await tx.insert(orders).values({ storeId, checkoutIntentId: intent.id, cartId: cart.id, customerId: cart.customerId, payableMinor: quote.payableMinor, addressSnapshot: address as Record<string, unknown>, quoteSnapshot: quote.snapshot, consentSnapshot: { consents } }).returning();
      await tx.insert(orderItems).values(lines.map((line) => ({ storeId, orderId: order.id, variantId: line.id, quantity: line.quantity, titleSnapshot: byId.get(line.id)!.title, skuSnapshot: byId.get(line.id)!.sku, lineSnapshot: line })));
      await tx.insert(orderEvents).values({ storeId, orderId: order.id, kind: 'created', actorKind: 'system', detail: { checkoutIntentId: intent.id } });
      await tx.update(checkoutIntents).set({ status: 'converted', updatedAt: new Date() }).where(and(eq(checkoutIntents.storeId, storeId), eq(checkoutIntents.id, intent.id)));
      await tx.update(carts).set({ status: 'converted', updatedAt: new Date() }).where(and(eq(carts.storeId, storeId), eq(carts.id, cart.id)));
      return order;
    });
  }
  return { fromCheckout };
}

const csvCell = (value: unknown) => {
  const text = String(value ?? ''); const guarded = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${guarded.replaceAll('"', '""')}"`;
};

export function createOrderAdminService({ client, staff, checkout, fulfillment, storeId, baseURL }: { client: Client; staff: ReturnType<typeof createStaffService>; checkout?: ReturnType<typeof createCheckoutService>; fulfillment?: ReturnType<typeof createFulfillmentService>; storeId: string; baseURL: string }) {
  const core = createOrderService({ client, storeId });
  const scope = (id: string) => and(eq(orders.storeId, storeId), eq(orders.id, id));
  async function list(headers: Headers, input: Record<string, string | undefined> = {}) {
    await staff.requireStaff(headers, 'operations.read', storeId);
    const status = input.status && ['pending', 'confirmed', 'cancelled'].includes(input.status) ? input.status : undefined;
    const q = input.q?.trim().slice(0, 100);
    const period = input.from || input.to ? reportPeriod({ from: input.from, to: input.to }) : null;
    const rows = await client.db.select({ order: orders, customerName: customerProfiles.name, customerEmail: customerProfiles.email }).from(orders)
      .leftJoin(customerProfiles, and(eq(customerProfiles.storeId, orders.storeId), eq(customerProfiles.id, orders.customerId)))
      .where(and(eq(orders.storeId, storeId), status ? eq(orders.status, status) : undefined, period ? gte(orders.createdAt, period.start) : undefined, period ? lt(orders.createdAt, period.end) : undefined, q ? or(ilike(sql`${orders.id}::text`, `%${q}%`), ilike(customerProfiles.name, `%${q}%`), ilike(customerProfiles.email, `%${q}%`)) : undefined))
      .orderBy(desc(orders.createdAt), desc(orders.id)).limit(100);
    return rows.map(({ order, ...customer }) => ({ ...order, payableMinor: order.payableMinor.toString(), ...customer }));
  }
  async function detail(headers: Headers, id: string) {
    uuid.parse(id); await staff.requireStaff(headers, 'operations.read', storeId);
    const [order] = await client.db.select().from(orders).where(scope(id)); if (!order) throw new OrderError('ORDER_NOT_FOUND', 404);
    const [items, events, packageRows] = await Promise.all([
      client.db.select().from(orderItems).where(and(eq(orderItems.storeId, storeId), eq(orderItems.orderId, id))).orderBy(orderItems.createdAt),
      client.db.select().from(orderEvents).where(and(eq(orderEvents.storeId, storeId), eq(orderEvents.orderId, id))).orderBy(desc(orderEvents.occurredAt), desc(orderEvents.id)).limit(200),
      client.db.select().from(fulfillmentPackages).where(and(eq(fulfillmentPackages.storeId, storeId), eq(fulfillmentPackages.orderId, id))).orderBy(fulfillmentPackages.createdAt),
    ]);
    const packageIds = packageRows.map((item) => item.id);
    const [packedItems, shipmentRows] = packageIds.length ? await Promise.all([client.db.select().from(fulfillmentPackageItems).where(and(eq(fulfillmentPackageItems.storeId, storeId), inArray(fulfillmentPackageItems.packageId, packageIds))), client.db.select().from(shipments).where(and(eq(shipments.storeId, storeId), inArray(shipments.packageId, packageIds)))]) : [[], []];
    return { order: { ...order, payableMinor: order.payableMinor.toString() }, items, events, packages: packageRows.map((record) => ({ ...record, items: packedItems.filter((item) => item.packageId === record.id), shipment: shipmentRows.find((item) => item.packageId === record.id) ?? null })) };
  }
  async function addNote(headers: Headers, id: string, note: unknown) {
    const text = noteSchema.parse(note); const actor = await staff.requireStaff(headers, 'orders.prepare', storeId);
    const [order] = await client.db.select({ id: orders.id }).from(orders).where(scope(uuid.parse(id))); if (!order) throw new OrderError('ORDER_NOT_FOUND', 404);
    await client.db.insert(orderEvents).values({ storeId, orderId: id, kind: 'internal_note', actorKind: 'staff', actorRef: actor.userId, detail: { note: text } }); return { ok: true };
  }
  async function correctAddress(headers: Headers, id: string, input: unknown) {
    const address = addressSchema.parse(input); const actor = await staff.requireStaff(headers, 'orders.prepare', storeId);
    return client.db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(scope(uuid.parse(id))).for('update'); if (!order) throw new OrderError('ORDER_NOT_FOUND', 404);
      if (order.shippingStatus !== 'pending' || order.status === 'cancelled') throw new OrderError('ADDRESS_LOCKED');
      await tx.update(orders).set({ addressSnapshot: address, updatedAt: new Date() }).where(scope(id));
      await tx.insert(orderEvents).values({ storeId, orderId: id, kind: 'address_corrected', actorKind: 'staff', actorRef: actor.userId, detail: { before: order.addressSnapshot, after: address } }); return { ok: true };
    });
  }
  async function transition(headers: Headers, id: string, input: unknown) {
    const value = stateSchema.parse(input); const actor = await staff.requireStaff(headers, 'orders.prepare', storeId);
    return client.db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(scope(uuid.parse(id))).for('update'); if (!order) throw new OrderError('ORDER_NOT_FOUND', 404);
      const current = String(order[value.field]); if (!(transitions[value.field]?.[current] ?? []).includes(value.value)) throw new OrderError('ORDER_TRANSITION_FORBIDDEN');
      const [updated] = await tx.update(orders).set({ [value.field]: value.value, updatedAt: new Date() }).where(scope(id)).returning();
      await tx.insert(orderEvents).values({ storeId, orderId: id, kind: 'state_changed', actorKind: 'staff', actorRef: actor.userId, detail: { field: value.field, from: current, to: value.value } });
      return { ...updated, payableMinor: updated.payableMinor.toString() };
    });
  }
  async function convertCheckout(headers: Headers, intentId: string) { await staff.requireStaff(headers, 'orders.prepare', storeId); return core.fromCheckout(uuid.parse(intentId)); }
  async function manualCreate(headers: Headers, input: unknown) {
    const value = manualSchema.parse(input); const actor = await staff.requireStaff(headers, 'orders.prepare', storeId); if (!checkout) throw new OrderError('CHECKOUT_UNAVAILABLE', 503);
    const legal = await client.db.select({ key: contentDocuments.key, revisionId: contentDocuments.publishedRevisionId }).from(contentDocuments).where(and(eq(contentDocuments.storeId, storeId), eq(contentDocuments.kind, 'legal')));
    const privacy = legal.find((item) => item.key === 'preliminary_information')?.revisionId; const contract = legal.find((item) => item.key === 'distance_contract')?.revisionId;
    if (!privacy || !contract) throw new OrderError('LEGAL_TEXTS_NOT_PUBLISHED');
    const owner = { kind: 'guest' as const, token: randomBytes(32).toString('base64url') }; let cart = await checkout.create(owner);
    for (const item of value.items) cart = await checkout.mutate({ action: 'add', cartId: cart.id, version: cart.version, owner, item });
    const quote = await checkout.quote({ cartId: cart.id, version: cart.version, owner, address: value.address, ...(value.code ? { code: value.code } : {}) });
    const intent = await checkout.begin({ action: 'begin', idempotencyKey: `manual:${randomUUID()}`, cartId: cart.id, quoteId: quote.id, owner, address: value.address, consents: [{ purpose: 'disclosure', revisionId: privacy, decision: 'accepted', evidenceRef: `staff:${actor.userId}` }, { purpose: 'contract', revisionId: contract, decision: 'accepted', evidenceRef: `staff:${actor.userId}` }] });
    const order = await core.fromCheckout(intent.id); await client.db.insert(orderEvents).values({ storeId, orderId: order.id, kind: 'manual_created', actorKind: 'staff', actorRef: actor.userId, detail: {} }); return order;
  }
  async function exportCsv(headers: Headers) {
    const actor = await staff.requireStaff(headers, undefined, storeId); if (!actor.permissions.has('customers.export')) return Response.json({ error: 'PERMISSION_DENIED' }, { status: 403 }); const rows = await list(headers);
    const body = ['order_id;created_at;status;payment_status;fulfillment_status;customer_name;customer_email;currency;payable_minor', ...rows.map((row) => [row.id, row.createdAt.toISOString(), row.status, row.paymentStatus, row.fulfillmentStatus, row.customerName, row.customerEmail, row.currency, row.payableMinor].map(csvCell).join(';'))].join('\r\n');
    return new Response(`\uFEFF${body}\r\n`, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"`, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  }
  async function handle(request: Request) {
    try {
      const url = new URL(request.url);
      if (request.method === 'GET' && url.searchParams.get('export') === 'csv') return exportCsv(request.headers);
      if (request.method === 'GET') return Response.json(url.searchParams.get('id') ? await detail(request.headers, url.searchParams.get('id')!) : await list(request.headers, Object.fromEntries(url.searchParams)), { headers: { 'cache-control': 'no-store' } });
      if (request.method !== 'POST') throw new OrderError('METHOD_NOT_ALLOWED', 405); if (request.headers.get('origin') !== baseURL) throw new OrderError('ORIGIN_FORBIDDEN', 403);
      const text = await request.text(); if (text.length > 16_384) throw new OrderError('BODY_TOO_LARGE', 413); const body = JSON.parse(text) as Record<string, unknown>; const id = String(body.id ?? '');
      const result = body.action === 'note' ? await addNote(request.headers, id, body.note) : body.action === 'address' ? await correctAddress(request.headers, id, body.address) : body.action === 'transition' ? await transition(request.headers, id, body.transition) : body.action === 'convert' ? await convertCheckout(request.headers, String(body.intentId ?? '')) : body.action === 'manual.create' ? await manualCreate(request.headers, body.input) : body.action === 'fulfillment.start' && fulfillment ? await fulfillment.start(request.headers, id) : body.action === 'package.create' && fulfillment ? await fulfillment.createPackage(request.headers, body.input) : body.action === 'package.ready' && fulfillment ? await fulfillment.ready(request.headers, String(body.packageId ?? '')) : body.action === 'package.cancel' && fulfillment ? await fulfillment.cancelPackage(request.headers, String(body.packageId ?? '')) : body.action === 'shipment.manual' && fulfillment ? await fulfillment.createManualShipment(request.headers, body.input) : body.action === 'shipment.status' && fulfillment ? await fulfillment.updateShipment(request.headers, body.input) : (() => { throw new OrderError('INVALID_ACTION', 400); })();
      return Response.json(result);
    } catch (error) {
      if (error instanceof AccessError || error instanceof OrderError) return Response.json({ error: error.code }, { status: error.status });
      const fulfillment = fulfillmentFailure(error); if (fulfillment) return Response.json({ error: fulfillment.code }, { status: fulfillment.status });
      if (error && typeof error === 'object' && 'code' in error && 'status' in error && typeof error.code === 'string' && typeof error.status === 'number') return Response.json({ error: error.code }, { status: error.status });
      if (error instanceof z.ZodError || error instanceof SyntaxError) return Response.json({ error: 'INVALID_INPUT' }, { status: 400 });
      console.error('Order API failed', error); return Response.json({ error: 'INTERNAL_ERROR' }, { status: 500 });
    }
  }
  return { list, detail, addNote, correctAddress, transition, convertCheckout, manualCreate, exportCsv, handle };
}
