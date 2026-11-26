import { headers } from 'next/headers';
import { orderRuntime } from '@cengiz/checkout/order-runtime';
import { settingsPage } from '@/components/settings/page-access';
import { OrderScreen } from '@/components/orders/order-screen';

export const metadata = { title: 'Siparişler' };
type Props = { searchParams: Promise<{ id?: string; q?: string; status?: string; from?: string; to?: string }> };
export default async function Page({ searchParams }: Props) {
  return settingsPage('operations.read', async (context) => {
    const service = await orderRuntime(); const query = await searchParams; const h = new Headers(await headers());
    const initial = await service.list(h, query); const selected = query.id ? await service.detail(h, query.id) : null;
    return <OrderScreen initial={initial} selected={selected} canPrepare={context.permissions.includes('orders.prepare')} canExport={context.permissions.includes('customers.export')} canReview={context.permissions.includes('returns.review')} canReceive={context.permissions.includes('returns.receive')} canRefund={context.permissions.includes('refund.issue')} canFinance={context.permissions.includes('finance.read')} canFinanceManage={context.permissions.includes('finance.manage')} />;
  });
}
