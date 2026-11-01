import assert from "node:assert/strict";
import { test } from "node:test";
import { permissionsFor } from "@cengiz/auth";
import { allDestinations, moduleEnabled, navigationFor, shouldRefreshPanelContext } from "../src/lib/admin-model";
import { dashboardView } from "../src/lib/admin-data";
test("every role receives only authorized navigation destinations", () => {
  for (const role of ["owner", "admin", "manager", "employee"] as const) {
    const permissions = [...permissionsFor(role)];
    for (const item of navigationFor(permissions).flatMap((parent) => [parent, ...(parent.children ?? [])])) {
      assert.ok(permissions.includes(item.permission)); assert.ok(allDestinations.some((destination) => destination.path === item.path));
    }
  }
});
test("nonfinancial roles receive no financial values, chart or customer names", () => {
  for (const role of ["manager", "employee"] as const) {
    const view = dashboardView([...permissionsFor(role)], true);
    assert.equal(view.metrics.length, 4); assert.ok(view.metrics.every((metric) => !metric.money)); assert.equal(view.chart, undefined);
    assert.ok(view.topProducts.every((product) => !("amount" in product))); assert.ok(view.recentOrders.every((order) => !("amount" in order)));
    if (role === "employee") assert.ok(view.recentOrders.every((order) => !("customer" in order)));
  }
});
test("production view never substitutes sample figures or fake zeros", () => {
  const view = dashboardView([...permissionsFor("owner")], false);
  assert.equal(view.sample, false); assert.ok(view.metrics.every((metric) => metric.value === null && !metric.trend.length)); assert.equal(view.chart, undefined);
  assert.deepEqual([view.topProducts, view.recentOrders, view.work], [[], [], []]);
});
test("disabled optional features disappear from navigation and fail the shared page gate", () => {
  const navigation = navigationFor([...permissionsFor("owner")], []);
  const paths = navigation.flatMap((item) => [item.path, ...(item.children?.map((child) => child.path) ?? [])]);
  for (const path of ["/yonetim/indirimler", "/yonetim/icerik", "/yonetim/raporlar", "/yonetim/destek"]) { assert.ok(!paths.includes(path)); assert.equal(moduleEnabled(path, []), false); }
  assert.equal(moduleEnabled("/yonetim/ayarlar", []), true); assert.equal(moduleEnabled("/yonetim/urunler", []), true);
});
test("a config refresh preserves an open draft while access changes still clear the old view", () => {
  const context = { name: "Owner", role: "owner" as const, permissions: [...permissionsFor("owner")], settingsVersion: 1 };
  assert.equal(shouldRefreshPanelContext(context, { ...context, settingsVersion: 2 }, true), false);
  assert.equal(shouldRefreshPanelContext(context, { ...context, settingsVersion: 2 }, false), true);
  assert.equal(shouldRefreshPanelContext(context, { ...context, role: "employee", permissions: [...permissionsFor("employee")] }, true), true);
  assert.equal(shouldRefreshPanelContext(context, { ...context, name: "Updated name" }, false), true);
});
test("fixture card trends and chart totals share the same sample series", () => {
  const view = dashboardView([...permissionsFor("owner")], true);
  for (const metric of view.metrics) assert.equal(BigInt(metric.trend.reduce((sum, value) => sum + value, 0)), BigInt(metric.value!));
  for (const metric of view.chart!.filter((metric) => metric.id !== "average")) assert.equal(metric.points.reduce((sum, point) => sum + BigInt(point), 0n).toString(), metric.value);
  assert.deepEqual(view.chart![0].points.map(Number), view.metrics.find((metric) => metric.id === "sales")!.trend);
});
