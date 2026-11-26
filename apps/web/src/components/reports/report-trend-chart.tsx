"use client";

import { useId, useState } from "react";
import { formatCount, formatTry } from "@cengiz/ui";

type Bucket = { label: string; net: string; refunds: string; paid: number; average: string | null };
type Metric = "net" | "paid" | "refunds";
const metrics: { id: Metric; label: string; color: string; money: boolean }[] = [
  { id: "net", label: "Net ürün satışı", color: "#14804a", money: true },
  { id: "paid", label: "Ödenmiş sipariş", color: "#087d95", money: false },
  { id: "refunds", label: "Para iadesi", color: "#1463f3", money: true },
];
const compact = (value: number, money: boolean) => `${money ? "₺" : ""}${new Intl.NumberFormat("tr-TR", { notation: "compact", maximumFractionDigits: 1 }).format(money ? value / 100 : value)}`;

export function ReportTrendChart({ buckets }: { buckets: Bucket[] }) {
  const [metricId, setMetricId] = useState<Metric>("net");
  const id = useId();
  const metric = metrics.find(item => item.id === metricId)!;
  const values = buckets.map(bucket => Number(bucket[metricId]));
  const minimum = Math.min(0, ...values), maximum = Math.max(0, ...values);
  const hasMovement = values.some(value => value !== 0);
  const top = 24, bottom = 218, left = 52, right = 706;
  const span = maximum - minimum || 1;
  const x = (index: number) => left + index * (right - left) / Math.max(1, values.length - 1);
  const y = (value: number) => bottom - (value - minimum) / span * (bottom - top);
  const baseline = y(0);
  const points = values.map((value, index) => `${x(index)},${y(value)}`).join(" ");
  const line = values.map((value, index) => `${index ? "L" : "M"} ${x(index)} ${y(value)}`).join(" ");
  const area = `${line} L ${x(values.length - 1)} ${baseline} L ${x(0)} ${baseline} Z`;
  const selected = buckets.length ? [0, Math.floor((buckets.length - 1) / 4), Math.floor((buckets.length - 1) / 2), Math.floor((buckets.length - 1) * 3 / 4), buckets.length - 1].filter((index, position, all) => all.indexOf(index) === position) : [];
  return <div className="reports-trend">
    <div className="reports-trend__switch" role="group" aria-label="Grafikte gösterilen ölçüt">{metrics.map(item => <button key={item.id} type="button" aria-pressed={metricId === item.id} onClick={() => setMetricId(item.id)}><span className={`reports-trend__dot reports-trend__dot--${item.id}`} />{item.label}</button>)}</div>
    {hasMovement ? <div className="reports-trend__plot">
      <svg viewBox="0 0 720 240" preserveAspectRatio="none" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
        <title id={`${id}-title`}>{metric.label} zaman grafiği</title><desc id={`${id}-desc`}>Seçili dönemin {buckets.length} zaman kovası. Kesin değerler alttaki tabloda gösterilir.</desc>
        <defs><linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={metric.color} stopOpacity=".2" /><stop offset="100%" stopColor={metric.color} stopOpacity=".01" /></linearGradient></defs>
        {[0, 1, 2, 3, 4].map(index => { const value = maximum - span * index / 4; const yy = top + (bottom - top) * index / 4; return <g key={index}><line x1={left} x2={right} y1={yy} y2={yy} className="reports-trend__grid" /><text x={left - 9} y={yy + 4} textAnchor="end" className="reports-trend__axis">{compact(value, metric.money)}</text></g>; })}
        <line x1={left} x2={right} y1={baseline} y2={baseline} className="reports-trend__zero" />
        {metricId === "paid" ? values.map((value, index) => { const barWidth = Math.min(34, (right - left) / Math.max(1, values.length) * .64); return <rect key={buckets[index].label} x={x(index) - barWidth / 2} y={y(value)} width={barWidth} height={Math.max(2, baseline - y(value))} rx="4" fill={metric.color}><title>{buckets[index].label}: {formatCount(value)} sipariş</title></rect>; }) : <><path d={area} fill={`url(#${id}-fill)`} /><polyline points={points} fill="none" stroke={metric.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />{values.map((value, index) => <circle key={buckets[index].label} cx={x(index)} cy={y(value)} r="4" fill={metric.color} stroke="#fff" strokeWidth="2"><title>{buckets[index].label}: {formatTry(String(value))}</title></circle>)}</>}
      </svg><div className="reports-trend__dates" aria-hidden="true">{selected.map(index => <span key={buckets[index].label}>{buckets[index].label}</span>)}</div>
    </div> : <div className="reports-trend__empty"><strong>Bu ölçütte henüz hareket yok</strong><span>Başka bir ölçüt seçebilir veya tarih aralığını genişletebilirsiniz.</span></div>}
  </div>;
}
