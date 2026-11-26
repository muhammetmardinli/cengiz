import { headers } from "next/headers";
import { catalogRuntime } from "@cengiz/catalog/runtime";
import type { StockList } from "@cengiz/catalog/inventory-contracts";
import { settingsPage } from "@/components/settings/page-access";
import { StockScreen } from "@/components/catalog/stock-screen";
export const metadata = { title: "Stok" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return settingsPage("products.read", async (context) => {
    const search = await searchParams;
    const input = Object.fromEntries(Object.entries(search).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
    const initial = await (await catalogRuntime()).inventory.list(new Headers(await headers()), input) as StockList;
    return <StockScreen key={JSON.stringify(input)} initial={initial} canWrite={context.permissions.includes("stock.adjust")} />;
  });
}
