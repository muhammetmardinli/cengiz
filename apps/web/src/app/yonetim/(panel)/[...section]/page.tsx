import {AdminListTable} from "@/components/admin-list-table";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Badge, DataState, Panel } from "@cengiz/ui";
import { allDestinations, moduleEnabled } from "@/lib/admin-model";
import { adminPageAccess } from "@/lib/admin-session";
import { adminRecords } from "@/lib/admin-records";
type Props = { params: Promise<{ section: string[] }> };
export async function generateMetadata({ params }: Props) {
  const { section } = await params; const destination = allDestinations.find((item) => item.path === `/yonetim/${section.join("/")}`);
  return { title: destination?.label ?? "Sayfa bulunamadı" };
}
export default async function ModulePage({ params }: Props) {
  const { section } = await params; const destination = allDestinations.find((item) => item.path === `/yonetim/${section.join("/")}`);
  if (!destination) notFound();
  const { allowed, context } = await adminPageAccess(destination.permission);
  if (!allowed) return <><div className="admin-page-heading"><h1>Erişim kısıtlı</h1></div><Panel title="Yetki gerekli"><DataState kind="denied" title="Bu sayfa için yetkiniz yok"><p>Bu alanı kullanmanız gerekiyorsa mağaza sahibinizle görüşün.</p></DataState></Panel></>;
  if (!moduleEnabled(destination.path, context.modules)) return <><div className="admin-page-heading"><h1>{destination.label}</h1></div><Panel title="Özellik kapalı"><DataState title="Bu özellik mağaza ayarlarında kapalı"><p>Mağaza sahibi ayarlardan tekrar etkinleştirebilir.</p></DataState></Panel></>;
  const records = await adminRecords(context.storeId, section.join("/"));
  if (!records.headings.length) notFound();
  return <><div className="admin-breadcrumb"><Link prefetch={false} href="/yonetim">Genel bakış</Link><span aria-hidden="true">/</span><span>{destination.label}</span></div><div className="admin-page-heading"><div><h1>{destination.label}</h1><p>{records.note}</p></div><Badge tone="info">Son 100 kayıt</Badge></div><Panel title={destination.label}>{records.rows.length ? <div className="customer-table-wrap"><AdminListTable caption={destination.label}><table className="customer-table"><thead><tr>{records.headings.map(heading => <th key={heading}>{heading}</th>)}</tr></thead><tbody>{records.rows.map(row => <tr key={row.id}>{row.cells.map((cell, index) => <td key={index}>{row.orderId && index === row.cells.length - 1 ? <Link href={`/yonetim/siparisler?id=${row.orderId}`}>{cell}</Link> : cell}</td>)}</tr>)}</tbody></table></AdminListTable></div> : <DataState title="Henüz kayıt yok"><p>{records.note}</p></DataState>}</Panel></>;
}
