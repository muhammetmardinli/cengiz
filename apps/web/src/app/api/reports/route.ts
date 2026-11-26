import { adminContext } from '@/lib/admin-session';
import { liveAnalytics } from '@/lib/live-analytics';

const cell = (value: unknown) => { const text = String(value ?? ''); return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`; };
export async function GET(request: Request) {
  const context = await adminContext();
  if (!context.permissions.includes('finance.read')) return Response.json({ error: 'PERMISSION_DENIED' }, { status: 403 });
  const query = new URL(request.url).searchParams;
  try {
    const data = await liveAnalytics(context, { from: query.get('from') ?? undefined, to: query.get('to') ?? undefined });
    const kind = query.get('type') ?? 'sales';
    if (kind === 'products' && !context.permissions.includes('products.read') || kind === 'campaigns' && !context.permissions.includes('campaigns.manage') || kind === 'customers' && !context.permissions.includes('customers.read')) return Response.json({ error: 'PERMISSION_DENIED' }, { status: 403 });
    const rows: unknown[][] = kind === 'sales' ? [['date', 'net_product_minor', 'paid_orders', 'average_order_minor', 'money_refunds_minor'], ...data.buckets.map(x => [x.label, x.net, x.paid, x.average, x.refunds])] : kind === 'products' ? [['variant_id', 'name', 'sku', 'sold_quantity', 'product_sales_minor', 'available_stock'], ...data.reports!.products.map(x => [x.id, x.name, x.sku, x.sold, x.amount, x.stock])] : kind === 'campaigns' ? [['status', 'reservation_count', 'discount_minor'], ...data.reports!.campaigns.map(x => [x.status, x.count, x.discountMinor])] : kind === 'customers' ? [['customer_id', 'paid_orders', 'captured_minor', 'refunded_minor', 'net_minor'], ...data.reports!.customers.map(x => [x.id, x.paidOrders, x.paidMinor, x.refundMinor, x.netMinor])] : kind === 'operations' ? [['metric', 'count', 'basis'], ['prepare_orders', data.prepare, 'current'], ['ready_packages', data.ready, 'current'], ['open_returns', data.openReturns, 'current'], ['critical_variants', data.critical, 'current'], ['shipment_issues', data.reports!.operations.shipmentIssues, 'selected_period']] : [];
    if (!rows.length) return Response.json({ error: 'INVALID_REPORT' }, { status: 400 });
    const prefix = [`# timezone;Europe/Istanbul`, `# from;${data.period.from}`, `# to_inclusive;${data.period.to}`, `# basis;sale_paid_at_refund_resolved_at`];
    return new Response(`\uFEFF${prefix.join('\r\n')}\r\n${rows.map(row => row.map(cell).join(';')).join('\r\n')}\r\n`, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="report-${kind}-${data.period.from}-${data.period.to}.csv"`, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  } catch { return Response.json({ error: 'INVALID_RANGE_OR_REPORT' }, { status: 400 }); }
}
