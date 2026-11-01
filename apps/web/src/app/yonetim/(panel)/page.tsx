import type { Metadata } from "next";
import { DataState } from "@cengiz/ui";
import { AdminDashboard } from "@/components/admin-dashboard";
import { adminPageAccess } from "@/lib/admin-session";
import { dashboardView } from "@/lib/admin-data";
export const metadata: Metadata = { title: "Genel bakış" };
export default async function Overview() {
  const { context, allowed } = await adminPageAccess("operations.read");
  if (!allowed) return <DataState kind="denied" title="Bu sayfa için yetkiniz yok" />;
  return <AdminDashboard view={dashboardView(context.permissions, process.env.NODE_ENV !== "production")} />;
}
