"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { Badge, Button, DataState, DataTable, Dialog, FilterBar, Icon, Panel, TextField, formatCount, formatTry, type TableColumn } from "@cengiz/ui";
import type { ChartMetric, DashboardView, Metric } from "@/lib/admin-model";

function Sparkline({ values, bars = false }: { values: number[]; bars?: boolean }) {
  if (!values.length) return <span className="admin-kpi__no-trend">Güncel operasyon</span>;
  const maximum = Math.max(...values, 1);
  return <svg viewBox="0 0 200 35" preserveAspectRatio="none" aria-hidden="true" className="admin-sparkline">{bars ? values.map((value, index) => <rect key={index} x={index * 19} y={33 - value / maximum * 29} width={11} height={value / maximum * 29 + 1} rx={1} fill="currentColor" opacity=".6" />) : <><polygon points={`0,35 ${values.map((value, i) => `${i * 20},${32 - value / maximum * 27}`).join(" ")} 200,35`} fill="currentColor" opacity=".15" /><polyline points={values.map((value, i) => `${i * 20},${32 - value / maximum * 27}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" /></>}</svg>;
}
const metricTargets: Record<string, string> = { orders: "siparisler", sales: "raporlar", refunds: "para-iadeleri", members: "musteriler", prepare: "siparisler", ready: "gonderiler", stock: "stok", tasks: "siparisler" };
function MetricCard({ metric }: { metric: Metric }) {
  return <section className={`admin-kpi admin-kpi--${metric.color}`} aria-label={metric.label}><div className="admin-kpi__top"><h2><Link prefetch={false} href={`/yonetim/${metricTargets[metric.id]}`}>{metric.label}</Link></h2><span className="admin-kpi__icon"><Icon name={metric.icon} size={22} /></span></div><strong className="admin-kpi__value">{metric.value === null ? "—" : metric.money ? formatTry(metric.value) : formatCount(BigInt(metric.value))}</strong><p>{metric.detail}</p><Sparkline values={metric.trend} bars={["sales", "members"].includes(metric.color)} /></section>;
}

function SalesChart({ metric }: { metric: ChartMetric }) {
  const id = useId(); const values = metric.points.map(Number); const maximum = Math.max(...values, 1) * 1.15;
  const points = values.map((value, index) => `${index * 44},${180 - value / maximum * 180}`).join(" ");
  return <div className="admin-chart-plot">
    <div className="admin-chart-y-labels" aria-hidden="true">{[4, 3, 2, 1, 0].map((index) => { const value = Math.round(maximum / 4 * index); return <span key={index}>{metric.money ? `₺${formatCount(Math.round(value / 100))}` : formatCount(value)}</span>; })}</div>
    <svg className="admin-sales-chart" viewBox="-2 -2 444 184" preserveAspectRatio="none" role="img" aria-labelledby={`${id}-title ${id}-description`}><title id={`${id}-title`}>{`${metric.label} · Örnek Ekim 2026`}</title><desc id={`${id}-description`}>11 örnek tarih noktası. Kesin değerler aşağıdaki veri tablosunda bulunur.</desc>{[0, 1, 2, 3, 4].map((index) => <line key={index} x1="0" x2="440" y1={180 - index * 45} y2={180 - index * 45} stroke="var(--color-border)" strokeDasharray={index ? "3 4" : undefined} vectorEffect="non-scaling-stroke" />)}<polygon points={`0,180 ${points} 440,180`} fill="var(--color-chart-sales)" opacity=".12" /><polyline points={points} fill="none" stroke="var(--color-chart-sales)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" /></svg>
    <div className="admin-chart-x-labels" aria-hidden="true">{[0, 2, 4, 6, 8, 10].map((index) => <span key={index}>{1 + index * 3} Eki</span>)}</div>
  </div>;
}
function ProductMark({ shape, color }: { shape: "shirt" | "bag" | "shoe"; color: string }) {
  return <svg viewBox="0 0 56 56" aria-hidden="true" width="56" height="56"><rect width="56" height="56" rx="5" fill="#f0f3f6" />{shape === "shirt" ? <><path d="m18 12-9 7 6 9 5-4v23h17V24l5 4 6-9-10-7-5 4h-9Z" fill={color} /><path d="M24 13q4 8 9 0" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" /></> : shape === "bag" ? <><rect x="14" y="18" width="29" height="29" rx="6" fill={color} /><path d="M23 19v-5a6 6 0 0 1 12 0v5" fill="none" stroke={color} strokeWidth="3" /><rect x="20" y="31" width="17" height="11" rx="2" fill="#fff" fillOpacity=".13" /></> : <><path d="m10 32 5-15 11 12 15 4 7 8-2 4H9l-2-5Z" fill={color} /><path d="M9 40h38M23 29l4-4M28 32l4-4M34 34l4-4" fill="none" stroke="#fff" strokeWidth="2.5" /></>}</svg>;
}

export function AdminDashboard({ view }: { view: DashboardView }): React.JSX.Element {
  const [metricId, setMetricId] = useState("sales"); const [showTable, setShowTable] = useState(false); const [rangeOpen, setRangeOpen] = useState(false);
  const metric = view.chart?.find((item) => item.id === metricId) ?? view.chart?.[0];
  const orders: TableColumn<DashboardView["recentOrders"][number]>[] = [
    { id: "id", title: "Sipariş", cell: (row) => <><Link prefetch={false} href="/yonetim/siparisler">{row.id}</Link><small className="admin-table-secondary">{row.customer ?? row.time}</small></> },
    { id: "payment", title: "Ödeme", cell: (row) => <Badge tone={row.paid ? "success" : "warning"}>{row.paid ? "Ödendi" : "Bekleniyor"}</Badge> },
    { id: "preparation", title: "Hazırlama", cell: (row) => <Badge tone={row.ready ? "info" : "neutral"}>{row.ready ? "Hazır" : "Bekliyor"}</Badge> },
    ...(view.recentOrders.some((row) => row.amount !== undefined) ? [{ id: "amount", title: "Toplam", numeric: true, cell: (row: DashboardView["recentOrders"][number]) => row.amount ? formatTry(row.amount) : "—" }] : []),
  ];
  return <>
    <div className="admin-page-heading"><div><h1 tabIndex={-1}>Genel bakış</h1><p>Mağazanızın satış ve operasyon özeti.</p></div><FilterBar label="Gösterim dönemi"><Button onClick={() => setRangeOpen(true)} aria-haspopup="dialog"><Icon name="calendar" size={18} />{view.range}<Icon name="down" size={14} /></Button></FilterBar></div>
    <div className="admin-sample-note" role="note"><Badge tone={view.sample ? "warning" : "info"}>{view.sample ? "Örnek görünüm" : "Panel başlangıcı"}</Badge><p>{view.sample ? "Bu ekrandaki veriler örnektir; gerçek satış ve müşteri kayıtları değildir." : "Satış ve operasyon verileri henüz bağlı değil. Bu alanda gerçek sonuçlar gösterilecek."}</p></div>
    <div className="admin-metrics">{view.metrics.map((item) => <MetricCard key={item.id} metric={item} />)}</div>
    <div className="admin-main-panels">
      {metric ? <Panel title="Satış özeti" action={<Link prefetch={false} href="/yonetim/raporlar">Raporu aç</Link>}>
        <div className="admin-chart-metrics" role="group" aria-label="Grafik metriği">{view.chart!.map((item) => <button type="button" key={item.id} aria-pressed={metric.id === item.id} onClick={() => setMetricId(item.id)}><span>{item.label}</span><strong>{item.money ? formatTry(item.value) : formatCount(BigInt(item.value))}</strong></button>)}</div>
        <SalesChart metric={metric} /><div className="admin-chart-footer"><span><i />{metric.label}</span><Button variant="ghost" aria-expanded={showTable} onClick={() => setShowTable(!showTable)}>{showTable ? "Veri tablosunu gizle" : "Verileri tablo olarak göster"}</Button></div>
        {showTable && <DataTable caption={`${metric.label}, örnek Ekim 2026 değerleri`} rows={metric.points.map((value, index) => ({ date: `${1 + index * 3} Ekim 2026`, value }))} rowKey={(row) => row.date} columns={[{ id: "date", title: "Tarih", cell: (row) => row.date }, { id: "value", title: metric.money ? "Tutar (TRY)" : "Adet", numeric: true, cell: (row) => metric.money ? formatTry(row.value) : formatCount(BigInt(row.value)) }]} />}
      </Panel> : <Panel title={view.metrics.some((item) => item.money) ? "Satış özeti" : "Operasyon özeti"} description="Güncel durum"><DataState title={view.sample ? "Operasyon görevleriniz" : "Özet hazırlanıyor"}><p>{view.sample ? "Sipariş hazırlığı ve izinli stok bilgilerinize aşağıdaki görevlerden ulaşabilirsiniz." : "Veri kaynağı hazır olduğunda bu panelde güncel bilgiler görünecek."}</p></DataState></Panel>}
      <Panel title="Çok satan ürünler" action={<Link prefetch={false} href="/yonetim/urunler">Ürünleri aç</Link>}>
        {view.topProducts.length ? <ul className="admin-top-products">{view.topProducts.map((product) => <li key={product.id}><div className="admin-product-mark"><ProductMark shape={product.shape} color={product.color} /></div><div className="admin-product-detail"><Link prefetch={false} href="/yonetim/urunler">{product.name}</Link><small>{product.sku}</small><span>{product.sold} adet · {product.stock} kullanılabilir</span></div>{product.amount && <div className="admin-product-amount"><strong>{formatTry(product.amount)}</strong><small>Satış tutarı</small></div>}</li>)}</ul> : <DataState title="Ürün sıralaması henüz yok"><p>Doğrulanmış satışlar raporlamaya bağlandığında ürünler burada listelenecek.</p></DataState>}
      </Panel>
    </div>
    <div className="admin-bottom-panels"><Panel title="Son siparişler" action={<Link prefetch={false} href="/yonetim/siparisler">Tüm siparişler</Link>} description={view.sample ? "Seçili örnek dönemde oluşturulan kayıtlar" : undefined}>{view.recentOrders.length ? <DataTable caption="Örnek son siparişler" rows={view.recentOrders} columns={orders} rowKey={(row) => row.id} /> : <DataState title="Sipariş görünümü hazırlanıyor"><p>Gerçek siparişler bağlandığında bu alanda listelenecek.</p></DataState>}</Panel>
    <Panel title="Bekleyen işler" description="Güncel işler · tarih filtresinden bağımsız">{view.work.length ? <ul className="admin-open-work">{view.work.map((item) => <li key={item.label}><span className="admin-work-icon"><Icon name={item.icon} size={18} /></span><Link prefetch={false} href={item.path}>{item.label}</Link><strong>{item.count}</strong><Icon name="chevron" size={16} /></li>)}</ul> : <DataState title="İş listesi hazırlanıyor"><p>Güncel görevler bağlandığında burada görünecek.</p></DataState>}</Panel></div>
    <Dialog open={rangeOpen} onClose={() => setRangeOpen(false)} title="Tarih aralığı"><div className="admin-range-form"><p>Bu örnek görünüm sabit bir dönemi gösterir. Canlı tarih filtreleri raporlar kullanıma açıldığında etkinleşecek.</p><div className="admin-range-presets" role="group" aria-label="Dönem seçenekleri"><Button disabled>Bugün</Button><Button disabled>Bu hafta</Button><Button disabled>Bu ay</Button><Button disabled>Bu yıl</Button></div><TextField label="Başlangıç" type="date" value="2026-10-01" readOnly /><TextField label="Bitiş" type="date" value="2026-10-31" readOnly /><p className="ui-muted">Türkiye saati · Örnek veri kesimi: 31 Ekim 2026, 23.59</p><Button variant="primary" onClick={() => setRangeOpen(false)}>Görünüme dön</Button></div></Dialog>
  </>;
}
