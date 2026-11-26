import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AccessError } from "@cengiz/auth";
import { catalogRuntime } from "@cengiz/catalog/runtime";
import { settingsPage } from "@/components/settings/page-access";
import { ProductEditor } from "@/components/catalog/product-editor";
import { ProductMedia } from "@/components/catalog/product-media";
export const metadata = { title: "Ürün bilgileri" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return settingsPage("products.read", async (context) => {
    const { id } = await params; const search = await searchParams;
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    try {
      const initial = await (await catalogRuntime()).detail(new Headers(await headers()), id);
      return <>{search.saved === "1" && <p role="status" className="catalog-notice">Ürün kaydedildi.</p>}<ProductEditor key={id} id={id} initial={initial} empty={initial.product} canWrite={context.permissions.includes("products.write")} canCost={context.permissions.includes("cost.read")} canStock={context.permissions.includes("stock.adjust")} returnTo={typeof search.returnTo === "string" ? search.returnTo : undefined} mediaSection={<ProductMedia productId={id} canWrite={context.permissions.includes("products.write")} />} /></>;
    } catch (error) { if (error instanceof AccessError && error.status === 404) notFound(); throw error; }
  });
}
