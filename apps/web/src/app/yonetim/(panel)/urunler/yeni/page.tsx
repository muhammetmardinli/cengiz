import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AccessError } from "@cengiz/auth";
import { catalogRuntime } from "@cengiz/catalog/runtime";
import type { ProductInput } from "@cengiz/catalog/contracts";
import { settingsPage } from "@/components/settings/page-access";
import { ProductEditor } from "@/components/catalog/product-editor";
export const metadata = { title: "Ürün ekle" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return settingsPage("products.write", async (context) => {
    const search = await searchParams; const canCost = context.permissions.includes("cost.read");
    let empty: ProductInput = { title: "", slug: "", description: "", brand: "", tags: [], seoTitle: "", seoDescription: "", taxBasisPoints: 0, options: [], variants: [{ id: randomUUID(), sku: "", barcode: "", values: [], active: true, priceMinor: "0", compareAtMinor: null, ...(canCost ? { costMinor: null } : {}), weightGrams: null, lengthMm: null, widthMm: null, heightMm: null }] };
    let source: { id: string; version: number } | undefined;
    if (typeof search.copy === "string") {
      if (!/^[0-9a-f-]{36}$/i.test(search.copy)) notFound();
      try { const original = await (await catalogRuntime()).detail(new Headers(await headers()), search.copy); source = { id: original.id, version: original.version }; empty = { ...original.product, title: `${original.product.title.slice(0, 190)} (kopya)`, slug: "", variants: original.product.variants.map((v) => ({ ...v, id: randomUUID(), sku: "" })) }; }
      catch (error) { if (error instanceof AccessError && error.status === 404) notFound(); throw error; }
    }
    const categoryOptions = await (await catalogRuntime()).grouping.categories();
    return <ProductEditor id={randomUUID()} initial={null} empty={empty} canWrite canCost={canCost} canStock={context.permissions.includes("stock.adjust")} categoryOptions={categoryOptions} source={source} returnTo={typeof search.returnTo === "string" ? search.returnTo : undefined} />;
  });
}
