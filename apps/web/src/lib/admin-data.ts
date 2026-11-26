import type { Permission } from "@cengiz/auth";
import type { DashboardView, Metric } from "./admin-model";
import type { liveAnalytics } from './live-analytics';

export function liveDashboard(data: Awaited<ReturnType<typeof liveAnalytics>>): DashboardView {
  const finance = data.sales !== null;
  const compare = (current: string, prior: string, money: boolean) => { const now = BigInt(current), before = BigInt(prior); if (before === 0n) return now === 0n ? 'Önceki eşit süreye göre değişim yok' : 'Önceki eşit sürede kayıt yok'; if (money && (now < 0n || before < 0n)) return `Önceki eşit süreye göre fark ${formatDifference(now - before)}`; return `Önceki eşit süreye göre ${Number(now - before) / Number(before) * 100 >= 0 ? '+' : ''}${(Number(now - before) / Number(before) * 100).toFixed(1)}%`; };
  const formatDifference = (value: bigint) => `${value < 0n ? '-' : '+'}${new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(Number(value < 0n ? -value : value) / 100)}`;
  const metrics: Metric[] = finance ? [
    { id: 'orders', label: 'Siparişler', value: String(data.orderCount), money: false, icon: 'orders', color: 'orders', detail: compare(String(data.orderCount), data.comparison!.orders, false), trend: [] },
    { id: 'sales', label: 'Net ürün satışı', value: data.sales!.netProductMinor, money: true, icon: 'chart', color: 'sales', detail: `${compare(data.sales!.netProductMinor, data.comparison!.netProductMinor, true)} · vergi/kargo hariç`, trend: data.buckets.map(x => Number(x.net)) },
    { id: 'refunds', label: 'İade edilen tutar', value: data.sales!.refundedMinor, money: true, icon: 'refund', color: 'refunds', detail: compare(data.sales!.refundedMinor, data.comparison!.refundedMinor, true), trend: data.buckets.map(x => Number(x.refunds)) },
    { id: 'members', label: 'Yeni üyeler', value: String(data.members), money: false, icon: 'users', color: 'members', detail: compare(String(data.members), data.comparison!.members, false), trend: [] },
  ] : [
    { id: 'prepare', label: 'Hazırlanacak', value: String(data.prepare), money: false, icon: 'orders', color: 'orders', detail: 'Güncel siparişler', trend: [] },
    { id: 'ready', label: 'Gönderime hazır', value: String(data.ready), money: false, icon: 'products', color: 'sales', detail: 'Güncel paketler', trend: [] },
    { id: 'stock', label: 'Kritik stok', value: data.critical?.toString() ?? null, money: false, icon: 'alert', color: 'refunds', detail: data.critical === null ? 'Stok görme izni gerekli' : 'Güncel varyantlar', trend: [] },
    { id: 'tasks', label: 'Bekleyen iadeler', value: String(data.openReturns), money: false, icon: 'help', color: 'members', detail: 'Güncel ürün iadesi talepleri', trend: [] },
  ];
  const chart: DashboardView['chart'] = data.sales ? [
    { id: 'sales', label: 'Net ürün satışı', value: data.sales.netProductMinor, money: true, points: data.buckets.map(x => x.net) },
    { id: 'paid', label: 'Ödenen sipariş', value: String(data.sales.paidOrders), money: false, points: data.buckets.map(x => String(x.paid)) },
    { id: 'average', label: 'Ortalama sipariş', value: data.sales.averageOrderMinor ?? '0', money: true, points: data.buckets.map(x => x.average ?? '0') },
    { id: 'refunds', label: 'İade edilen tutar', value: data.sales.refundedMinor, money: true, points: data.buckets.map(x => x.refunds) },
  ] : undefined;
  return { sample: false, range: `${data.period.from} – ${data.period.to}`, period: { from: data.period.from, to: data.period.to }, bucketLabels: data.buckets.map(x => x.label), metrics, chart, topProducts: data.topProducts.map(x => ({ ...x, shape: 'shirt' as const, color: '#718297' })), recentOrders: data.recentOrders, work: data.work };
}

/** Only the server selects allowed fields. Fixtures are never a live report source. */
export function dashboardView(permissions: readonly Permission[], sample: boolean): DashboardView {
  const finance = permissions.includes("finance.read");
  const sales = [52000, 78000, 65000, 118000, 93000, 83000, 141000, 110000, 159000, 172000, 174075];
  const salesTotal = sales.reduce((sum, value) => sum + value, 0).toString();
  const metrics: Metric[] = finance ? [
    { id: "orders", label: "Siparişler", value: "84", money: false, icon: "orders", color: "orders", detail: "Önceki eşit süreye göre 12 sipariş fazla", trend: [4, 6, 5, 8, 7, 6, 9, 7, 10, 10, 12] },
    { id: "sales", label: "Net ürün satışı", value: salesTotal, money: true, icon: "chart", color: "sales", detail: "Vergi ve kargo hariç · iadeler düşülmüş", trend: sales },
    { id: "refunds", label: "İade edilen tutar", value: "64250", money: true, icon: "refund", color: "refunds", detail: "Doğrulanmış toplam para iadesi", trend: [0, 0, 0, 18400, 0, 0, 22500, 0, 0, 23350, 0] },
    { id: "members", label: "Yeni üyeler", value: "36", money: false, icon: "users", color: "members", detail: "İlk kez doğrulanmış müşteri üyelikleri", trend: [1, 4, 2, 5, 3, 2, 4, 5, 2, 4, 4] },
  ] : [
    { id: "prepare", label: "Hazırlanacak", value: "12", money: false, icon: "orders", color: "orders", detail: "Hazırlama bekleyen sipariş", trend: [] },
    { id: "ready", label: "Gönderime hazır", value: "7", money: false, icon: "products", color: "sales", detail: "Taşıyıcıya teslim edilmemiş paket", trend: [] },
    { id: "stock", label: "Kritik stok", value: "4", money: false, icon: "alert", color: "refunds", detail: "Kritik eşiğe ulaşmış varyant", trend: [] },
    { id: "tasks", label: "Açık talepler", value: "3", money: false, icon: "help", color: "members", detail: "İşlem bekleyen operasyon görevi", trend: [] },
  ];
  const view: DashboardView = { sample, range: sample ? "1–31 Ekim 2026" : "Henüz hesaplanmadı", metrics: metrics.map((metric) => sample ? metric : { ...metric, value: null, detail: "Veri kaynağı henüz bağlı değil", trend: [] }), topProducts: [], recentOrders: [], work: [] };
  if (!sample) return view;
  if (finance) view.chart = [
    { id: "sales", label: "Net ürün satışı", value: salesTotal, money: true, points: sales.map(String) },
    { id: "paid", label: "Ödenen sipariş", value: "72", money: false, points: [4, 5, 4, 7, 6, 5, 8, 6, 9, 9, 9].map(String) },
    { id: "average", label: "Ortalama sipariş", value: "18000", money: true, points: [13000, 15600, 16250, 18957, 15500, 16600, 19875, 18333, 17667, 21136, 19342].map(String) },
    { id: "refunds", label: "İade edilen tutar", value: "64250", money: true, points: [0, 0, 0, 18400, 0, 0, 22500, 0, 0, 23350, 0].map(String) },
  ];
  const products: DashboardView["topProducts"] = [
    { id: "sample-1", name: "Pamuklu basic tişört", sku: "TSH-001 · 3 varyant", sold: 24, stock: 38, amount: "312000", shape: "shirt", color: "#5b7690" },
    { id: "sample-2", name: "Günlük sırt çantası", sku: "CNT-004 · Antrasit", sold: 18, stock: 12, amount: "275000", shape: "bag", color: "#434b53" },
    { id: "sample-3", name: "Kanvas günlük ayakkabı", sku: "AYK-012 · 5 varyant", sold: 15, stock: 21, amount: "228000", shape: "shoe", color: "#c7a88a" },
    { id: "sample-4", name: "Oversize sweatshirt", sku: "SWT-008 · 2 varyant", sold: 12, stock: 8, amount: "198000", shape: "shirt", color: "#8a9690" },
    { id: "sample-5", name: "Bez alışveriş çantası", sku: "CNT-002 · Doğal", sold: 9, stock: 44, amount: "72900", shape: "bag", color: "#c6b298" },
  ];
  if (permissions.includes("products.read")) view.topProducts = products.map(({ amount, ...product }) => finance ? { ...product, amount } : product);
  view.recentOrders = [
    { id: "ORNEK-1084", time: "31 Eki · 16.42", customer: "Örnek müşteri A", amount: "189900", paid: true, ready: false },
    { id: "ORNEK-1083", time: "31 Eki · 15.18", customer: "Örnek müşteri B", amount: "74900", paid: false, ready: false },
    { id: "ORNEK-1082", time: "31 Eki · 14.36", customer: "Misafir", amount: "129900", paid: true, ready: true },
  ].map(({ amount, customer, ...order }) => ({ ...order, ...(finance ? { amount } : {}), ...(permissions.includes("customers.read") ? { customer } : {}) }));
  view.work = [
    { label: "Hazırlanacak sipariş", count: 12, path: "/yonetim/siparisler", icon: "orders" },
    { label: "Kritik stoktaki varyant", count: 4, path: "/yonetim/stok", icon: "alert" },
    ...(permissions.includes("customers.read") ? [{ label: "Açık destek talebi", count: 3, path: "/yonetim/destek", icon: "help" as const }] : []),
  ];
  return view;
}
