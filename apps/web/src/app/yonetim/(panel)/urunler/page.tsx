import { headers } from "next/headers";
import Link from "next/link";
import { catalogRuntime } from "@cengiz/catalog/runtime";
import { listQuerySchema } from "@cengiz/catalog/contracts";
import { DataState } from "@cengiz/ui";
import { settingsPage } from "@/components/settings/page-access";
import { ProductListScreen } from "@/components/catalog/product-list";
import type { CategoryRow, CollectionRow } from "@/components/catalog/grouping-common";
export const metadata = { title: "Ürünler" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return settingsPage("products.read", async (context) => {
    const search = await searchParams; const parsed = listQuerySchema.safeParse(search);
    if (!parsed.success) return <><h1>Ürünler</h1><DataState kind="error" title="Filtreler geçersiz" action={<Link href="/yonetim/urunler">Filtreleri temizle</Link>}><p>Fiyat aralığını, sayfayı ve sıralamayı kontrol edin.</p></DataState></>;
    const queryString = new URLSearchParams(Object.entries(search).filter((pair): pair is [string, string] => typeof pair[1] === "string")).toString();
    const runtime = await catalogRuntime();
    const [initial, categories, collections] = await Promise.all([runtime.list(new Headers(await headers()), parsed.data), runtime.grouping.categories(), runtime.grouping.collections()]);
    return <ProductListScreen key={new URLSearchParams(Object.entries(parsed.data).filter(([k])=>!["page","size","sort"].includes(k)).map(([k,v])=>[k,String(v)])).toString()} initial={initial} categories={categories as CategoryRow[]} collections={collections as CollectionRow[]} canWrite={context.permissions.includes("products.write")} queryString={queryString} />;
  });
}
