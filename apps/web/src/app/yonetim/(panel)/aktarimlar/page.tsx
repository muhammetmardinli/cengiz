import { settingsPage } from "@/components/settings/page-access";
import { TransferScreen } from "@/components/catalog/transfer-screen";
import { catalogRuntime } from "@cengiz/catalog/runtime";
import { headers } from "next/headers";
export const metadata = { title: "İçe / dışa aktarma" };
export default async function Page() {
  return settingsPage("products.read", async (context) => <TransferScreen canWrite={context.permissions.includes("products.write") && context.permissions.includes("stock.adjust")} canExport={context.permissions.includes("products.export")} initialJobs={(await (await catalogRuntime()).transfers.list(new Headers(await headers()))).items} />);
}
