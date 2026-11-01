import { AuditScreen } from "@/components/settings/status-audit";
import { settingsPage } from "@/components/settings/page-access";
export const metadata = { title: "İşlem geçmişi" };
export default async function Page() { return settingsPage("audit.read", (context) => <AuditScreen permissions={context.permissions} />); }
