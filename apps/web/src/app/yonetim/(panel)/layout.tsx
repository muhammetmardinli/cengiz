import "./catalog.css";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin-shell";
import { adminContext } from "@/lib/admin-session";
import "./panel.css";
import "./settings.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Mağaza Yönetimi", template: "%s · Mağaza Yönetimi" }, robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const context = await adminContext();
  return <AdminShell context={context}>{children}</AdminShell>;
}
