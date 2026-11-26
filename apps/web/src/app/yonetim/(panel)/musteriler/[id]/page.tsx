import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Badge, Panel } from "@cengiz/ui";
import { AccessError } from "@cengiz/auth";
import { customerRuntime } from "@cengiz/customers/runtime";
import { settingsPage } from "@/components/settings/page-access";
export const metadata = { title: "Müşteri kartı" };
type Props = { params: Promise<{ id: string }> };
export default async function Page({ params }: Props) {
  return settingsPage("customers.read", async (context) => {
    let detail: Awaited<ReturnType<Awaited<ReturnType<typeof customerRuntime>>["adminDetail"]>>;
    try { detail = await (await customerRuntime()).adminDetail(new Headers(await headers()), (await params).id); } catch (error) { if (error instanceof AccessError && error.status === 404) notFound(); throw error; }
    const { profile } = detail;
    return <><div className="admin-breadcrumb"><Link href="/yonetim/musteriler">Müşteriler</Link><span>/</span><span>{profile.name}</span></div><div className="admin-page-heading"><div><h1>{profile.name}</h1><p>{profile.email}</p></div><Badge tone={profile.kind === "member" ? "success" : "neutral"}>{profile.kind === "member" ? "Üye" : "Misafir"}</Badge></div>
      <div className="customer-detail-grid"><Panel title="Kimlik ve erişim"><p>E-posta: {profile.emailVerified ? "Doğrulandı" : "Doğrulanmadı"}</p><p>Üyelik etkinleşmesi: {profile.membershipActivatedAt ? new Date(profile.membershipActivatedAt).toLocaleString("tr-TR") : "Yok"}</p><p>Telefon doğrulaması kullanılmıyor.</p></Panel>
      <Panel title="Adresler">{detail.addresses.length ? <ul>{detail.addresses.map((address) => <li key={address.id}>{address.label}: {address.recipient}, {address.line1}, {address.district}/{address.province} · Telefon (doğrulanmamış): {address.phone || "Yok"}</li>)}</ul> : <p>Kayıtlı adres yok.</p>}</Panel>
      <Panel title="Sipariş ve harcama"><p>{detail.orderCount} sipariş</p><p>Son sipariş: {detail.lastOrderAt ? new Date(detail.lastOrderAt).toLocaleString("tr-TR") : "Yok"}</p>{context.permissions.includes("finance.read") && <p>Tahsilat eksi iade: {((Number(detail.paidMinusRefundedMinor ?? 0)) / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺</p>}</Panel>
      <Panel title="İzin geçmişi">{detail.consent.length ? <ul>{detail.consent.map((entry) => <li key={entry.id}>{entry.purpose} · {entry.channel} · {entry.decision} · {new Date(entry.occurredAt).toLocaleString("tr-TR")}</li>)}</ul> : <p>İzin kararı kayıtlı değil.</p>}</Panel></div>
    </>;
  });
}
