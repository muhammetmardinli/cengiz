import { createDatabaseClient } from '@cengiz/db';
import { createAnalyticsService, reportPeriod } from '@cengiz/checkout/analytics';
import type { AdminContext } from './admin-model';

export async function liveAnalytics(context: AdminContext, input: { from?: string; to?: string }) {
  const period = reportPeriod(input);
  const client = createDatabaseClient('development');
  try { return await createAnalyticsService({ client, storeId: context.storeId }).load(context.permissions, period); }
  finally { await client.close(); }
}
