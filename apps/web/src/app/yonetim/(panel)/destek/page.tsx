import { settingsPage } from "@/components/settings/page-access";
import { SupportScreen } from "@/components/support/support-screen";
import { supportOverview } from "@/lib/support-admin";
export const metadata = { title: "Destek ve hak talepleri" };
export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return settingsPage("customers.read", async context => {
    const data = await supportOverview(context); const { id } = await searchParams;
    return <SupportScreen {...data} selectedId={id} canWrite={context.permissions.includes("customers.write")} canExport={context.permissions.includes("customers.export")} />;
  });
}
