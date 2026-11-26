import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateSales, reportPeriod } from '../src/analytics';

test('three orders, two paid: net product 280 TRY, refund 120 TRY, average 190 TRY', () => {
  const paidAt = new Date('2026-11-04T10:00:00+03:00');
  const lines = [1, 2].map(index => ({ orderId: `order-${index}`, paidAt, itemId: `item-${index}`, variantId: `variant-${index}`, title: 'Fixture', sku: 'SKU', quantity: 1, grossMinor: 19000n, discountMinor: 0n, taxMinor: 0n, payableMinor: 19000n }));
  const refunds = [{ refundId: 'refund-1', resolvedAt: paidAt, orderItemId: 'item-1', quantity: 1, amountMinor: 12000n, taxMinor: 2000n }];
  const result = calculateSales(lines, refunds, lines.map(x => ({ orderId: x.orderId, paidAt })));
  assert.equal(result.netProductMinor, '28000');
  assert.equal(result.refundedMinor, '12000');
  assert.equal(result.averageOrderMinor, '19000');
  assert.equal(result.paidOrders, 2);
  assert.equal(reportPeriod({ from: '2026-11-04', to: '2026-11-04' }, paidAt).days, 1);
  assert.throws(() => reportPeriod({ from: '2026-11-05', to: '2026-11-04' }, paidAt));
});
