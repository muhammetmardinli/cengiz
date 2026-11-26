import {CustomerList} from "@/components/customers/customer-list";
import { headers } from "next/headers";
import Link from "next/link";
import { DataState, Panel } from "@cengiz/ui";
import { customerRuntime } from "@cengiz/customers/runtime";
import { settingsPage } from "@/components/settings/page-access";
import { GuestCreate } from "@/components/customers/guest-create";
export const metadata = { title: "Müşteriler" };
type Props = { searchParams: Promise<{ q?: string; kind?: string; page?: string }> };
export default async function Page({ searchParams }: Props) {
  return settingsPage("customers.read", async (context) => {
    const query = await searchParams; const result = await (await customerRuntime()).adminList(new Headers(await headers()), query);
    const href = (page: number) => `/yonetim/musteriler?${new URLSearchParams({ ...(query.q ? { q: query.q } : {}), ...(query.kind ? { kind: query.kind } : {}), page: String(page) })}`;
    return <><div className="admin-page-heading"><div><h1>Müşteriler</h1><p>Üye ve misafir kayıtları ayrı tutulur. E-posta adresi veya telefon tek başına sahiplik kanıtı değildir.</p></div></div>
      <Panel title="Müşteri kayıtları"><form method="get" className="customer-filter"><label>Ad veya e-posta<input name="q" defaultValue={query.q ?? ""} maxLength={100} /></label><label>Tür<select name="kind" defaultValue={query.kind ?? ""}><option value="">Tümü</option><option value="member">Üye</option><option value="guest">Misafir</option></select></label><button type="submit">Filtrele</button></form>
        {result.items.length ? <CustomerList items={result.items.map(r=>({...r,paidMinusRefundedMinor:context.permissions.includes("finance.read")?r.paidMinusRefundedMinor:undefined}))} finance={context.permissions.includes("finance.read")}/> : <DataState title="Bu filtrede müşteri yok" />}
        <p>{result.total} kayıt · Sayfa {result.page}</p><div className="customer-pagination">{result.page > 1 && <Link href={href(result.page - 1)}>Önceki</Link>}{result.page * result.pageSize < result.total && <Link href={href(result.page + 1)}>Sonraki</Link>}</div>
      </Panel>{context.permissions.includes("customers.write") && <Panel title="Misafir kaydı ekle"><GuestCreate /></Panel>}</>;
  });
}
