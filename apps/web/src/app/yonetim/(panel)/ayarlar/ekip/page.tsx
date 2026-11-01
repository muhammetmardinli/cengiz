import { TeamScreen } from "@/components/settings/team";
import { settingsPage } from "@/components/settings/page-access";
export const metadata = { title: "Ekip ve yetkiler" };
export default async function Page() { return settingsPage("staff.manage", (context) => <TeamScreen context={context} />); }
