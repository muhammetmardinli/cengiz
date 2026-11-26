import { and, eq, gte, inArray, lt, sql } from 'drizzle-orm';
import type { Permission } from '@cengiz/auth';
import { createDatabaseClient, customerProfiles, financialEntries, fulfillmentPackages, inventoryBalances, orderItems, orders, paymentAttempts, productVariants, promotionReservations, refundRequestItems, refundRequests, returnRequests, shipments } from '@cengiz/db';

type Client = ReturnType<typeof createDatabaseClient>;
type Period = { from: string; to: string; start: Date; end: Date; days: number };
const day = 86_400_000;
const tryDate = (value: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const date = new Date(`${value}T00:00:00+03:00`); return !Number.isNaN(date.getTime()) && new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date) === value; };
export function reportPeriod(input: { from?: string; to?: string } = {}, now = new Date()): Period {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const from = input.from ?? `${today.slice(0, 7)}-01`, to = input.to ?? today;
  if (!tryDate(from) || !tryDate(to)) throw new Error('INVALID_DATE');
  const start = new Date(`${from}T00:00:00+03:00`), last = new Date(`${to}T00:00:00+03:00`);
  const days = Math.round((last.getTime() - start.getTime()) / day) + 1;
  if (days < 1 || days > 366 || to > today) throw new Error('INVALID_DATE_RANGE');
  return { from, to, start, end: new Date(last.getTime() + day), days };
}
const minor = (value: unknown) => BigInt(String(value ?? '0'));
const sum = (values: readonly bigint[]) => values.reduce((a, b) => a + b, 0n);
type SaleLine = { orderId: string; paidAt: Date; itemId: string; variantId: string; title: string; sku: string; quantity: number; grossMinor: bigint; discountMinor: bigint; taxMinor: bigint; payableMinor: bigint };
type RefundLine = { refundId: string; resolvedAt: Date; orderItemId: string; quantity: number; amountMinor: bigint; taxMinor: bigint };
export function calculateSales(lines: readonly SaleLine[], refunds: readonly RefundLine[], paidOrders: readonly { orderId: string; paidAt: Date }[]) {
  const gross = sum(lines.map(x => x.grossMinor)), discount = sum(lines.map(x => x.discountMinor));
  const productSales = sum(lines.map(x => x.payableMinor - x.taxMinor));
  const productRefunds = sum(refunds.map(x => x.amountMinor - x.taxMinor));
  const moneyRefunds = sum(refunds.map(x => x.amountMinor));
  return { grossMinor: gross.toString(), discountMinor: discount.toString(), productSalesMinor: productSales.toString(), productRefundMinor: productRefunds.toString(), netProductMinor: (productSales - productRefunds).toString(), refundedMinor: moneyRefunds.toString(), paidOrders: new Set(paidOrders.map(x => x.orderId)).size, averageOrderMinor: paidOrders.length ? (productSales / BigInt(new Set(paidOrders.map(x => x.orderId)).size)).toString() : null };
}

export function createAnalyticsService({ client, storeId }: { client: Client; storeId: string }) {
  async function load(permissions: readonly Permission[], period: Period) {
    const finance = permissions.includes('finance.read'), products = permissions.includes('products.read'), customers = permissions.includes('customers.read');
    const [orderCount, recent, prepare, ready, critical, openReturns, memberCount] = await Promise.all([
      client.db.select({ count: sql<number>`count(*)::int` }).from(orders).where(and(eq(orders.storeId, storeId), gte(orders.createdAt, period.start), lt(orders.createdAt, period.end))),
      client.db.select({ id: orders.id, createdAt: orders.createdAt, customerId: orders.customerId, payableMinor: orders.payableMinor, paymentStatus: orders.paymentStatus, fulfillmentStatus: orders.fulfillmentStatus }).from(orders).where(and(eq(orders.storeId, storeId), gte(orders.createdAt, period.start), lt(orders.createdAt, period.end))).orderBy(sql`${orders.createdAt} desc`, sql`${orders.id} desc`).limit(8),
      client.db.select({ count: sql<number>`count(*)::int` }).from(orders).where(and(eq(orders.storeId, storeId), eq(orders.paymentStatus, 'paid'), sql`${orders.status} <> 'cancelled'`, sql`${orders.fulfillmentStatus} <> 'fulfilled'`)),
      client.db.select({ count: sql<number>`count(*)::int` }).from(fulfillmentPackages).where(and(eq(fulfillmentPackages.storeId, storeId), eq(fulfillmentPackages.status, 'ready'))),
      products ? client.db.select({ count: sql<number>`count(*)::int` }).from(inventoryBalances).innerJoin(productVariants, and(eq(productVariants.storeId, inventoryBalances.storeId), eq(productVariants.id, inventoryBalances.variantId))).where(and(eq(inventoryBalances.storeId, storeId), eq(productVariants.retired, false), sql`${inventoryBalances.physical} - ${inventoryBalances.unsellable} - ${inventoryBalances.reserved} <= ${inventoryBalances.lowThreshold}`)) : Promise.resolve([{ count: 0 }]),
      client.db.select({ count: sql<number>`count(*)::int` }).from(returnRequests).where(and(eq(returnRequests.storeId, storeId), sql`${returnRequests.status} in ('requested','reviewing','waiting_item','received')`)),
      client.db.select({ count: sql<number>`count(*)::int` }).from(customerProfiles).where(and(eq(customerProfiles.storeId, storeId), eq(customerProfiles.kind, 'member'), gte(customerProfiles.membershipActivatedAt, period.start), lt(customerProfiles.membershipActivatedAt, period.end))),
    ]);
    const customerIds = recent.flatMap(x => x.customerId ? [x.customerId] : []);
    const customerRows = customers && customerIds.length ? await client.db.select({ id: customerProfiles.id, name: customerProfiles.name }).from(customerProfiles).where(and(eq(customerProfiles.storeId, storeId), inArray(customerProfiles.id, customerIds))) : [];
    const recentOrders = recent.map(x => ({ id: x.id, time: new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'short', timeStyle: 'short' }).format(x.createdAt), ...(customers ? { customer: customerRows.find(c => c.id === x.customerId)?.name ?? 'Misafir' } : {}), ...(finance ? { amount: x.payableMinor.toString() } : {}), paid: ['paid','refunded'].includes(x.paymentStatus), ready: ['fulfilled'].includes(x.fulfillmentStatus) }));
    const work = [
      { label: 'Hazırlanacak sipariş', count: prepare[0].count, path: '/yonetim/siparisler', icon: 'orders' as const },
      { label: 'Gönderime hazır paket', count: ready[0].count, path: '/yonetim/siparisler', icon: 'products' as const },
      { label: 'Bekleyen ürün iadesi', count: openReturns[0].count, path: '/yonetim/siparisler', icon: 'refund' as const },
      ...(products ? [{ label: 'Kritik stoktaki varyant', count: critical[0].count, path: '/yonetim/stok', icon: 'alert' as const }] : []),
    ];
    if (!finance) return { period, orderCount: orderCount[0].count, members: memberCount[0].count, prepare: prepare[0].count, ready: ready[0].count, critical: products ? critical[0].count : null, openReturns: openReturns[0].count, recentOrders, work, sales: null, buckets: [], topProducts: [], reports: null };
    const previousEnd = period.start, previousStart = new Date(period.start.getTime() - period.days * day);
    const [saleRows, refundRows, paidRows, refundTotals, campaignRows, shipmentIssues, previousOrders, previousMembers, previousSales, previousRefunds, paymentReviews, refundReviews] = await Promise.all([
      client.db.select({ orderId: orders.id, paidAt: paymentAttempts.paidAt, itemId: orderItems.id, variantId: orderItems.variantId, title: orderItems.titleSnapshot, sku: orderItems.skuSnapshot, quantity: orderItems.quantity, snapshot: orderItems.lineSnapshot }).from(paymentAttempts).innerJoin(orders, and(eq(orders.storeId, paymentAttempts.storeId), eq(orders.id, paymentAttempts.orderId))).innerJoin(orderItems, and(eq(orderItems.storeId, orders.storeId), eq(orderItems.orderId, orders.id))).where(and(eq(paymentAttempts.storeId, storeId), eq(paymentAttempts.status, 'paid'), gte(paymentAttempts.paidAt, period.start), lt(paymentAttempts.paidAt, period.end))),
      client.db.select({ refundId: refundRequests.id, resolvedAt: refundRequests.resolvedAt, orderItemId: refundRequestItems.orderItemId, quantity: refundRequestItems.quantity, amountMinor: refundRequestItems.amountMinor, taxMinor: refundRequestItems.taxMinor, customerId: orders.customerId }).from(refundRequests).innerJoin(refundRequestItems, and(eq(refundRequestItems.storeId, refundRequests.storeId), eq(refundRequestItems.refundId, refundRequests.id))).innerJoin(orders, and(eq(orders.storeId, refundRequests.storeId), eq(orders.id, refundRequests.orderId))).where(and(eq(refundRequests.storeId, storeId), eq(refundRequests.status, 'succeeded'), gte(refundRequests.resolvedAt, period.start), lt(refundRequests.resolvedAt, period.end))),
      client.db.select({ orderId: paymentAttempts.orderId, paidAt: paymentAttempts.paidAt, customerId: orders.customerId, capturedAmountMinor: paymentAttempts.capturedAmountMinor }).from(paymentAttempts).innerJoin(orders, and(eq(orders.storeId, paymentAttempts.storeId), eq(orders.id, paymentAttempts.orderId))).where(and(eq(paymentAttempts.storeId, storeId), eq(paymentAttempts.status, 'paid'), gte(paymentAttempts.paidAt, period.start), lt(paymentAttempts.paidAt, period.end))),
      client.db.select({ amount: sql<bigint>`coalesce(sum(${financialEntries.amountMinor}),0)`.mapWith(financialEntries.amountMinor) }).from(financialEntries).where(and(eq(financialEntries.storeId, storeId), eq(financialEntries.kind, 'refund'), eq(financialEntries.status, 'confirmed'), gte(financialEntries.occurredAt, period.start), lt(financialEntries.occurredAt, period.end))),
      client.db.select({ status: promotionReservations.status, count: sql<number>`count(*)::int`, discount: sql<bigint>`coalesce(sum(${promotionReservations.discountMinor}),0)`.mapWith(promotionReservations.discountMinor) }).from(promotionReservations).where(and(eq(promotionReservations.storeId, storeId), gte(promotionReservations.createdAt, period.start), lt(promotionReservations.createdAt, period.end))).groupBy(promotionReservations.status),
      client.db.select({ count: sql<number>`count(*)::int` }).from(shipments).where(and(eq(shipments.storeId, storeId), eq(shipments.status, 'issue'), gte(shipments.createdAt, period.start), lt(shipments.createdAt, period.end))),
      client.db.select({ count: sql<number>`count(*)::int` }).from(orders).where(and(eq(orders.storeId, storeId), gte(orders.createdAt, previousStart), lt(orders.createdAt, previousEnd))),
      client.db.select({ count: sql<number>`count(*)::int` }).from(customerProfiles).where(and(eq(customerProfiles.storeId, storeId), eq(customerProfiles.kind, 'member'), gte(customerProfiles.membershipActivatedAt, previousStart), lt(customerProfiles.membershipActivatedAt, previousEnd))),
      client.db.select({ snapshot: orderItems.lineSnapshot }).from(paymentAttempts).innerJoin(orderItems, and(eq(orderItems.storeId, paymentAttempts.storeId), eq(orderItems.orderId, paymentAttempts.orderId))).where(and(eq(paymentAttempts.storeId, storeId), eq(paymentAttempts.status, 'paid'), gte(paymentAttempts.paidAt, previousStart), lt(paymentAttempts.paidAt, previousEnd))),
      client.db.select({ amount: refundRequestItems.amountMinor, tax: refundRequestItems.taxMinor }).from(refundRequests).innerJoin(refundRequestItems, and(eq(refundRequestItems.storeId, refundRequests.storeId), eq(refundRequestItems.refundId, refundRequests.id))).where(and(eq(refundRequests.storeId, storeId), eq(refundRequests.status, 'succeeded'), gte(refundRequests.resolvedAt, previousStart), lt(refundRequests.resolvedAt, previousEnd))),
      client.db.select({ count: sql<number>`count(*)::int` }).from(paymentAttempts).where(and(eq(paymentAttempts.storeId, storeId), eq(paymentAttempts.status, 'review'))),
      client.db.select({ count: sql<number>`count(*)::int` }).from(refundRequests).where(and(eq(refundRequests.storeId, storeId), eq(refundRequests.status, 'review'))),
    ]);
    work.unshift({ label: 'Belirsiz ödeme ve iade', count: paymentReviews[0].count + refundReviews[0].count, path: '/yonetim/siparisler', icon: 'refund' });
    const lines: SaleLine[] = saleRows.filter(x => x.paidAt).map(x => ({ orderId: x.orderId, paidAt: x.paidAt!, itemId: x.itemId, variantId: x.variantId, title: x.title, sku: x.sku, quantity: x.quantity, grossMinor: minor(x.snapshot.grossMinor), discountMinor: minor(x.snapshot.discountMinor), taxMinor: minor(x.snapshot.taxMinor), payableMinor: minor(x.snapshot.payableMinor) }));
    const refunds: RefundLine[] = refundRows.filter(x => x.resolvedAt).map(x => ({ ...x, resolvedAt: x.resolvedAt! }));
    const paid = paidRows.filter(x => x.paidAt).map(x => ({ orderId: x.orderId, paidAt: x.paidAt! }));
    const sales = calculateSales(lines, refunds, paid);
    const previousProduct = sum(previousSales.map(x => minor(x.snapshot.payableMinor) - minor(x.snapshot.taxMinor))) - sum(previousRefunds.map(x => x.amount - x.tax));
    const previousRefundTotal = sum(previousRefunds.map(x => x.amount));
    const bucketKind = period.days > 62 ? 'month' : period.days > 31 ? 'week' : 'day';
    const bucketOf = (date: Date) => { const iso = new Date(date.getTime() + 3 * 3_600_000).toISOString().slice(0, 10); if (bucketKind === 'month') return iso.slice(0, 7); if (bucketKind === 'week') return Math.floor((Date.parse(`${iso}T00:00:00+03:00`) - period.start.getTime()) / (7 * day)).toString().padStart(2, '0'); return iso; };
    const bucketMap = new Map<string, { label: string; net: bigint; refunds: bigint; sales: bigint; paid: Set<string> }>();
    const getBucket = (date: Date) => { const key = bucketOf(date); if (!bucketMap.has(key)) bucketMap.set(key, { label: bucketKind === 'week' ? new Date(period.start.getTime() + Number(key) * 7 * day + 3 * 3_600_000).toISOString().slice(0, 10) : key, net: 0n, refunds: 0n, sales: 0n, paid: new Set() }); return bucketMap.get(key)!; };
    for (let offset = 0; offset < period.days; offset++) getBucket(new Date(period.start.getTime() + offset * day));
    for (const line of lines) { const b = getBucket(line.paidAt); b.net += line.payableMinor - line.taxMinor; b.sales += line.payableMinor - line.taxMinor; b.paid.add(line.orderId); }
    for (const refund of refunds) { const b = getBucket(refund.resolvedAt); b.net -= refund.amountMinor - refund.taxMinor; b.refunds += refund.amountMinor; }
    const buckets = [...bucketMap.values()].sort((a,b) => a.label.localeCompare(b.label)).map(x => ({ label: x.label, net: x.net.toString(), refunds: x.refunds.toString(), paid: x.paid.size, average: x.paid.size ? (x.sales / BigInt(x.paid.size)).toString() : null }));
    const productMap = new Map<string, { id: string; name: string; sku: string; sold: number; amount: bigint; refunded: number }>();
    for (const line of lines) { const x = productMap.get(line.variantId) ?? { id: line.variantId, name: line.title, sku: line.sku, sold: 0, amount: 0n, refunded: 0 }; x.sold += line.quantity; x.amount += line.payableMinor - line.taxMinor; productMap.set(line.variantId, x); }
    const productRanking = products ? [...productMap.values()].sort((a,b) => b.sold - a.sold || (b.amount > a.amount ? 1 : b.amount < a.amount ? -1 : 0) || a.id.localeCompare(b.id)).slice(0, 50).map(x => ({ ...x, amount: x.amount.toString(), stock: null as number | null })) : [];
    const topBalances = productRanking.length ? await client.db.select().from(inventoryBalances).where(and(eq(inventoryBalances.storeId, storeId), inArray(inventoryBalances.variantId, productRanking.map(x => x.id)))) : [];
    for (const product of productRanking) { const balance = topBalances.find(x => x.variantId === product.id); if (balance) product.stock = balance.physical - balance.unsellable - balance.reserved; }
    const topProducts = productRanking.slice(0, 5);
    const customerMap = new Map<string, { id: string; paidOrders: number; paidMinor: bigint; refundMinor: bigint }>();
    if (customers) {
      for (const row of paidRows) if (row.customerId && row.capturedAmountMinor) { const x = customerMap.get(row.customerId) ?? { id: row.customerId, paidOrders: 0, paidMinor: 0n, refundMinor: 0n }; x.paidOrders++; x.paidMinor += row.capturedAmountMinor; customerMap.set(x.id, x); }
      for (const row of refundRows) if (row.customerId) { const x = customerMap.get(row.customerId) ?? { id: row.customerId, paidOrders: 0, paidMinor: 0n, refundMinor: 0n }; x.refundMinor += row.amountMinor; customerMap.set(x.id, x); }
    }
    const customerReport = [...customerMap.values()].sort((a,b) => Number(b.paidMinor - b.refundMinor - (a.paidMinor - a.refundMinor))).slice(0, 50).map(x => ({ id: x.id, paidOrders: x.paidOrders, paidMinor: x.paidMinor.toString(), refundMinor: x.refundMinor.toString(), netMinor: (x.paidMinor - x.refundMinor).toString() }));
    const behavior=await client.db.execute(sql`SELECT event,count(*)::int n FROM storefront_events WHERE store_id=${storeId} AND occurred_at>=${period.start} AND occurred_at<${period.end} GROUP BY event`);const behaviorCounts=Object.fromEntries(behavior.rows.map(r=>[String(r.event),Number(r.n)]));const paidBehavior=await client.db.execute(sql`SELECT count(DISTINCT p.order_id)::int n FROM payment_attempts p JOIN orders o ON o.store_id=p.store_id AND o.id=p.order_id WHERE p.store_id=${storeId} AND p.status=\'paid\' AND p.paid_at>=${period.start} AND p.paid_at<${period.end} AND o.quote_snapshot->\'purchase\'->>\'analyticsAllowed\'=\'true\'`);const funnel={catalogViews:behaviorCounts.view_catalog??0,productViews:behaviorCounts.view_product??0,cartViews:behaviorCounts.view_cart??0,cartAdds:behaviorCounts.add_to_cart??0,checkoutStarts:behaviorCounts.begin_checkout??0,paymentStarts:behaviorCounts.payment_started??0,paidOrders:Number(paidBehavior.rows[0]?.n??0)};
    return { period, orderCount: orderCount[0].count, members: memberCount[0].count, prepare: prepare[0].count, ready: ready[0].count, critical: products ? critical[0].count : null, openReturns: openReturns[0].count, recentOrders, work, sales: { ...sales, refundedMinor: refundTotals[0].amount.toString() }, comparison: { orders: previousOrders[0].count.toString(), members: previousMembers[0].count.toString(), netProductMinor: previousProduct.toString(), refundedMinor: previousRefundTotal.toString() }, buckets, topProducts, reports: { funnel, products: productRanking, customers: customerReport, campaigns: campaignRows.map(x => ({ status: x.status, count: x.count, discountMinor: x.discount.toString() })), operations: { shipmentIssues: shipmentIssues[0].count, prepare: prepare[0].count, ready: ready[0].count, critical: products ? critical[0].count : null, openReturns: openReturns[0].count } } };
  }
  return { load };
}
