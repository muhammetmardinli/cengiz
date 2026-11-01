import { headers } from "next/headers";
import { settingsRuntime } from "@cengiz/settings/runtime";
import { StoreSettingsScreen } from "@/components/settings/store-settings";
import { settingsPage } from "@/components/settings/page-access";
export const metadata = { title: "Mağaza ayarları" };
export default async function Page() {
  return settingsPage("providers.manage", async (context) => { const initial = await (await settingsRuntime()).read(new Headers(await headers())); return <StoreSettingsScreen key={initial.version} initial={initial} permissions={context.permissions} />; });
}
