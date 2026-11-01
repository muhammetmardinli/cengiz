import { notFound } from "next/navigation";
import Link from "next/link";
import { Badge, DataState, Panel } from "@cengiz/ui";
import { allDestinations, moduleEnabled } from "@/lib/admin-model";
import { adminPageAccess } from "@/lib/admin-session";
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
  return <><div className="admin-breadcrumb"><Link prefetch={false} href="/yonetim">Genel bakış</Link><span aria-hidden="true">/</span><span>{destination.label}</span></div><div className="admin-page-heading"><div><h1>{destination.label}</h1><p>{destination.description}</p></div><Badge tone="info">Hazırlanıyor</Badge></div><Panel title={destination.label}><DataState title="Bu alan henüz kullanıma açık değil"><p>Şu anda kayıt görüntüleme veya değiştirme işlemi yapılamaz. Hazır olduğunda aynı menüden erişebilirsiniz.</p></DataState></Panel></>;
}
