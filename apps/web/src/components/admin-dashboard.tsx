"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { Badge, Button, DataState, DataTable, Dialog, FilterBar, Icon, Panel, formatCount, formatTry, type TableColumn } from "@cengiz/ui";
import type { ChartMetric, DashboardView, Metric } from "@/lib/admin-model";

function Sparkline({ values, bars = false }: { values: number[]; bars?: boolean }) {
  if (!values.length) return <span className="admin-kpi__no-trend">Güncel operasyon</span>;
  const maximum = Math.max(...values.map(Math.abs), 1);
  return <svg viewBox="0 0 200 35" preserveAspectRatio="none" aria-hidden="true" className="admin-sparkline">{bars ? values.map((value, index) => <rect key={index} x={index * 200 / values.length} y={value < 0 ? 17 : 17 - value / maximum * 15} width={Math.max(2, 160 / values.length)} height={Math.max(1, Math.abs(value) / maximum * 15)} rx={1} fill="currentColor" opacity=".6" />) : <polyline points={values.map((value, i) => `${i * 200 / Math.max(1, values.length - 1)},${17 - value / maximum * 15}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" />}</svg>;
}
const metricTargets: Record<string, string> = { orders: "siparisler", sales: "raporlar", refunds: "raporlar?type=sales", members: "musteriler", prepare: "siparisler", ready: "siparisler", stock: "stok", tasks: "siparisler" };
function MetricCard({ metric, period }: { metric: Metric; period?: { from: string; to: string } }) {
  const target = `/yonetim/${metricTargets[metric.id]}`; const href = period && ['orders', 'sales', 'refunds'].includes(metric.id) ? `${target}${target.includes('?') ? '&' : '?'}${new URLSearchParams(period)}` : target;
  return <section className={`admin-kpi admin-kpi--${metric.color}`} aria-label={metric.label}><div className="admin-kpi__top"><h2><Link prefetch={false} href={href}>{metric.label}</Link></h2><span className="admin-kpi__icon"><Icon name={metric.icon} size={22} /></span></div><strong className="admin-kpi__value">{metric.value === null ? "—" : metric.money ? formatTry(metric.value) : formatCount(BigInt(metric.value))}</strong><p>{metric.detail}</p><Sparkline values={metric.trend} bars={["sales", "members"].includes(metric.color)} /></section>;
}

function SalesChart({ metric, labels, sample }: { metric: ChartMetric; labels: string[]; sample: boolean }) {
  const id = useId(); const values = metric.points.map(Number); const minimum = Math.min(...values, 0), maximum = Math.max(...values, 0); const span = Math.max(1, maximum - minimum);
  const y = (value: number) => 170 - (value - minimum) / span * 150;
  const points = values.map((value, index) => `${index * 440 / Math.max(1, values.length - 1)},${y(value)}`).join(" ");
  return <div className="admin-chart-plot">
    <div className="admin-chart-y-labels" aria-hidden="true">{[4, 3, 2, 1, 0].map((index) => { const value = Math.round(minimum + span / 4 * index); return <span key={index}>{metric.money ? `₺${formatCount(Math.round(value / 100))}` : formatCount(value)}</span>; })}</div>
    <svg className="admin-sales-chart" viewBox="-2 -2 444 184" preserveAspectRatio="none" role="img" aria-labelledby={`${id}-title ${id}-description`}><title id={`${id}-title`}>{`${metric.label} · ${sample ? 'Örnek Ekim 2026' : 'Seçili dönem'}`}</title><desc id={`${id}-description`}>{values.length} tarih kovası. Kesin değerler aşağıdaki tabloda bulunur.</desc>{[0, 1, 2, 3, 4].map((index) => <line key={index} x1="0" x2="440" y1={20 + index * 37.5} y2={20 + index * 37.5} stroke="var(--color-border)" strokeDasharray={index ? "3 4" : undefined} vectorEffect="non-scaling-stroke" />)}<line x1="0" x2="440" y1={y(0)} y2={y(0)} stroke="var(--color-border)" vectorEffect="non-scaling-stroke" /><polyline points={points} fill="none" stroke="var(--color-chart-sales)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" /></svg>
    <div className="admin-chart-x-labels" aria-hidden="true">{labels.filter((_, index) => index === 0 || index === labels.length - 1 || index % Math.max(1, Math.ceil(labels.length / 5)) === 0).map((label) => <span key={label}>{label}</span>)}</div>
  </div>;
}
function ProductMark({ shape, color }: { shape: "shirt" | "bag" | "shoe"; color: string }) {
  return <svg viewBox="0 0 56 56" aria-hidden="true" width="56" height="56"><rect width="56" height="56" rx="5" fill="#f0f3f6" />{shape === "shirt" ? <><path d="m18 12-9 7 6 9 5-4v23h17V24l5 4 6-9-10-7-5 4h-9Z" fill={color} /><path d="M24 13q4 8 9 0" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" /></> : shape === "bag" ? <><rect x="14" y="18" width="29" height="29" rx="6" fill={color} /><path d="M23 19v-5a6 6 0 0 1 12 0v5" fill="none" stroke={color} strokeWidth="3" /><rect x="20" y="31" width="17" height="11" rx="2" fill="#fff" fillOpacity=".13" /></> : <><path d="m10 32 5-15 11 12 15 4 7 8-2 4H9l-2-5Z" fill={color} /><path d="M9 40h38M23 29l4-4M28 32l4-4M34 34l4-4" fill="none" stroke="#fff" strokeWidth="2.5" /></>}</svg>;
}

export function AdminDashboard({ view }: { view: DashboardView }): React.JSX.Element {
  const [metricId, setMetricId] = useState("sales"); const [showTable, setShowTable] = useState(false); const [rangeOpen, setRangeOpen] = useState(false);
  const metric = view.chart?.find((item) => item.id === metricId) ?? view.chart?.[0];
  const orders: TableColumn<DashboardView["recentOrders"][number]>[] = [
    { id: "id", title: "Sipariş", cell: (row) => <><Link prefetch={false} href={`/yonetim/siparisler?id=${row.id}`}>{row.id.slice(0, 8)}</Link><small className="admin-table-secondary">{row.customer ?? row.time}</small></> },
    { id: "payment", title: "Ödeme", cell: (row) => <Badge tone={row.paid ? "success" : "warning"}>{row.paid ? "Ödendi" : "Bekleniyor"}</Badge> },
    { id: "preparation", title: "Hazırlama", cell: (row) => <Badge tone={row.ready ? "info" : "neutral"}>{row.ready ? "Hazır" : "Bekliyor"}</Badge> },
    ...(view.recentOrders.some((row) => row.amount !== undefined) ? [{ id: "amount", title: "Toplam", numeric: true, cell: (row: DashboardView["recentOrders"][number]) => row.amount ? formatTry(row.amount) : "—" }] : []),
  ];
  return <>
    <div className="admin-page-heading"><div><h1 tabIndex={-1}>Genel bakış</h1><p>Mağazanızın satış ve operasyon özeti.</p></div><FilterBar label="Gösterim dönemi"><Button onClick={() => setRangeOpen(true)} aria-haspopup="dialog"><Icon name="calendar" size={18} />{view.range}<Icon name="down" size={14} /></Button></FilterBar></div>
    <div className="admin-sample-note" role="note"><Badge tone={view.sample ? "warning" : "info"}>{view.sample ? "Örnek görünüm" : "Gerçek kayıtlar"}</Badge><p>{view.sample ? "Bu ekrandaki veriler örnektir; gerçek satış ve müşteri kayıtları değildir." : "Satış ödeme, iade sonuç tarihine göre; operasyon görevleri güncel duruma göre hesaplanır. Türkiye saati."}</p></div>
    <div className="admin-metrics">{view.metrics.map((item) => <MetricCard key={item.id} metric={item} period={view.period} />)}</div>
    <div className="admin-main-panels">
      {metric ? <Panel title="Satış özeti" action={<Link prefetch={false} href={view.period ? `/yonetim/raporlar?${new URLSearchParams(view.period)}` : '/yonetim/raporlar'}>Raporu aç</Link>}>
        <div className="admin-chart-metrics" role="group" aria-label="Grafik metriği">{view.chart!.map((item) => <button type="button" key={item.id} aria-pressed={metric.id === item.id} onClick={() => setMetricId(item.id)}><span>{item.label}</span><strong>{item.money ? formatTry(item.value) : formatCount(BigInt(item.value))}</strong></button>)}</div>
        <SalesChart metric={metric} labels={view.bucketLabels ?? metric.points.map((_, index) => `${1 + index * 3} Eki`)} sample={view.sample} /><div className="admin-chart-footer"><span><i />{metric.label}</span><Button variant="ghost" aria-expanded={showTable} onClick={() => setShowTable(!showTable)}>{showTable ? "Veri tablosunu gizle" : "Verileri tablo olarak göster"}</Button></div>
        {showTable && <DataTable caption={`${metric.label}, ${view.range} değerleri`} rows={metric.points.map((value, index) => ({ date: view.bucketLabels?.[index] ?? `${1 + index * 3} Ekim 2026`, value }))} rowKey={(row) => row.date} columns={[{ id: "date", title: "Tarih", cell: (row) => row.date }, { id: "value", title: metric.money ? "Tutar (TRY)" : "Adet", numeric: true, cell: (row) => metric.money ? formatTry(row.value) : formatCount(BigInt(row.value)) }]} />}
      </Panel> : <Panel title="Operasyon özeti" description="Güncel durum"><DataState title="Operasyon görevleriniz"><p>Güncel sipariş hazırlığı ve stok bilgilerine aşağıdaki görevlerden ulaşabilirsiniz.</p></DataState></Panel>}
      <Panel title="Çok satan ürünler" action={<Link prefetch={false} href="/yonetim/urunler">Ürünleri aç</Link>}>
        {view.topProducts.length ? <ul className="admin-top-products">{view.topProducts.map((product) => <li key={product.id}><div className="admin-product-mark"><ProductMark shape={product.shape} color={product.color} /></div><div className="admin-product-detail"><Link prefetch={false} href="/yonetim/raporlar?type=products">{product.name}</Link><small>{product.sku}</small><span>{product.sold} adet{product.stock === null ? '' : ` · ${product.stock} kullanılabilir`}</span></div>{product.amount && <div className="admin-product-amount"><strong>{formatTry(product.amount)}</strong><small>Ürün satışı</small></div>}</li>)}</ul> : <DataState title="Bu dönemde ödenmiş ürün satışı yok" />}
      </Panel>
    </div>
    <div className="admin-bottom-panels"><Panel title="Son siparişler" action={<Link prefetch={false} href="/yonetim/siparisler">Tüm siparişler</Link>} description="Seçili dönemde oluşturulan kayıtlar">{view.recentOrders.length ? <DataTable caption="Son siparişler" rows={view.recentOrders} columns={orders} rowKey={(row) => row.id} /> : <DataState title="Bu dönemde sipariş yok" />}</Panel>
    <Panel title="Bekleyen işler" description="Güncel işler · tarih filtresinden bağımsız">{view.work.length ? <ul className="admin-open-work">{view.work.map((item) => <li key={item.label}><span className="admin-work-icon"><Icon name={item.icon} size={18} /></span><Link prefetch={false} href={item.path}>{item.label}</Link><strong>{item.count}</strong><Icon name="chevron" size={16} /></li>)}</ul> : <DataState title="İş listesi hazırlanıyor"><p>Güncel görevler bağlandığında burada görünecek.</p></DataState>}</Panel></div>
    <Dialog open={rangeOpen} onClose={() => setRangeOpen(false)} title="Tarih aralığı"><form className="admin-range-form" method="get" action="/yonetim"><p>Başlangıç ve bitiş günleri dahil · Türkiye saati · en fazla 366 gün.</p><label>Başlangıç<input type="date" name="from" defaultValue={view.period?.from} required /></label><label>Bitiş<input type="date" name="to" defaultValue={view.period?.to} required /></label><Button variant="primary" type="submit">Dönemi uygula</Button></form></Dialog>
  </>;
}
