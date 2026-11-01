import { SystemScreen } from "@/components/settings/status-audit";
import { settingsPage } from "@/components/settings/page-access";
export const metadata = { title: "Sistem durumu" };
export default async function Page() { return settingsPage("providers.manage", (context) => <SystemScreen permissions={context.permissions} />); }
