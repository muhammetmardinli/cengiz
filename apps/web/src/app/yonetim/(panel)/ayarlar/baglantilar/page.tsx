import { ConnectionsScreen } from "@/components/settings/connections";
import { settingsPage } from "@/components/settings/page-access";
export const metadata = { title: "Bağlantılar" };
export default async function Page() { return settingsPage("providers.manage", (context) => <ConnectionsScreen permissions={context.permissions} />); }
