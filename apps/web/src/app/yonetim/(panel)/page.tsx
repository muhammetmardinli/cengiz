import type { Metadata } from "next";
import { DataState } from "@cengiz/ui";
import { AdminDashboard } from "@/components/admin-dashboard";
import { adminPageAccess } from "@/lib/admin-session";
import { liveDashboard } from "@/lib/admin-data";
import { liveAnalytics } from '@/lib/live-analytics';
export const metadata: Metadata = { title: "Genel bakış" };
export default async function Overview({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const { context, allowed } = await adminPageAccess("operations.read");
  if (!allowed) return <DataState kind="denied" title="Bu sayfa için yetkiniz yok" />;
  let view;
  try { view = liveDashboard(await liveAnalytics(context, await searchParams)); }
  catch { return <DataState title="Panel verisi alınamadı"><p>Tarih aralığını kontrol edip sayfayı yenileyin.</p></DataState>; }
  return <AdminDashboard view={view} />;
}
