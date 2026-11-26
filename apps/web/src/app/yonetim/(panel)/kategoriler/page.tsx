import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { catalogRuntime } from "@cengiz/catalog/runtime";
import { settingsPage } from "@/components/settings/page-access";
import { CategoriesScreen } from "@/components/catalog/categories-screen";
import type { CategoryRow, MediaChoice } from "@/components/catalog/grouping-common";
export const metadata = { title: "Kategoriler" };
export default async function Page() {
  return settingsPage("products.read", async (context) => {
    const grouping = (await catalogRuntime()).grouping;
    const initial = await grouping.categories();
    const mediaResponse = await grouping.handle(new Request("http://127.0.0.1:3000/api/grouping/media", { headers: new Headers(await headers()) }));
    const media = mediaResponse.ok ? (await mediaResponse.json() as { items: MediaChoice[] }).items : [];
    return <CategoriesScreen initial={initial as CategoryRow[]} media={media} newId={randomUUID()} canWrite={context.permissions.includes("products.write")} />;
  });
}
