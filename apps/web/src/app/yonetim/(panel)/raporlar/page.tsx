import { DataState } from '@cengiz/ui';
import { adminPageAccess } from '@/lib/admin-session';
import { liveAnalytics } from '@/lib/live-analytics';
import { ReportsView, reportLabels, type ReportType } from '@/components/reports/reports-view';
import './reports.css';

export const metadata = { title: 'Analiz ve raporlar' };
type Query = { from?: string; to?: string; type?: string };
export default async function Reports({ searchParams }: { searchParams: Promise<Query> }) {
  const { context, allowed } = await adminPageAccess('finance.read');
  if (!allowed) return <DataState kind="denied" title="Rapor erişim izni yok" />;
  const query = await searchParams;
  let data: Awaited<ReturnType<typeof liveAnalytics>>;
  try { data = await liveAnalytics(context, query); }
  catch { return <DataState title="Rapor verisi alınamadı"><p>Tarih aralığını kontrol edip tekrar deneyin.</p></DataState>; }
  const requestedType = query.type && query.type in reportLabels ? query.type as ReportType : 'sales';
  return <ReportsView context={context} data={data} requestedType={requestedType} />;
}
