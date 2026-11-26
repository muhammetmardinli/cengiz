import { randomUUID } from "node:crypto";
import { catalogRuntime } from "@cengiz/catalog/runtime";
import { settingsPage } from "@/components/settings/page-access";
import { CollectionsScreen } from "@/components/catalog/collections-screen";
import type { CollectionRow } from "@/components/catalog/grouping-common";
export const metadata = { title: "Koleksiyonlar" };
export default async function Page() {
  return settingsPage("products.read", async (context) => {
    const initial = await (await catalogRuntime()).grouping.collections();
    return <CollectionsScreen initial={initial as CollectionRow[]} newId={randomUUID()} canWrite={context.permissions.includes("products.write")} />;
  });
}
