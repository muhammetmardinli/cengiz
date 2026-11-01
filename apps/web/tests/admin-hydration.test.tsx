import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act, createElement } from "react";
import { renderToString } from "react-dom/server";
import { Window } from "happy-dom";
import { permissionsFor } from "@cengiz/auth";
import { AdminDashboard } from "../src/components/admin-dashboard";
import { dashboardView } from "../src/lib/admin-data";
const dom = new Window({ url: "http://127.0.0.1:3000/yonetim" });
Object.assign(globalThis, { window: dom, self: dom, document: dom.document, HTMLElement: dom.HTMLElement, Node: dom.Node, IS_REACT_ACT_ENVIRONMENT: true });
after(async () => { await dom.happyDOM.close(); });
test("sample dashboard hydrates its SVG title and metric text without recovery", async () => {
  const view = dashboardView([...permissionsFor("owner")], true);
  const container = document.createElement("div"); document.body.append(container);
  container.innerHTML = renderToString(createElement(AdminDashboard, { view }));
  const failures: unknown[] = [];
  const { hydrateRoot } = await import("react-dom/client");
  let root: ReturnType<typeof hydrateRoot> | undefined;
  try {
    await act(async () => { root = hydrateRoot(container, createElement(AdminDashboard, { view }), { onRecoverableError: (error) => failures.push(error) }); });
    assert.equal(failures.length, 0, "Dashboard must hydrate without replacing server HTML");
    assert.equal(container.querySelector("svg[role='img'] title")?.textContent, "Net ürün satışı · Örnek Ekim 2026");
    const button = [...container.querySelectorAll<HTMLButtonElement>("button")].find((item) => item.textContent?.includes("Ödenen sipariş"))!;
    await act(async () => button.dispatchEvent(new dom.MouseEvent("click", { bubbles: true }) as unknown as Event));
    assert.equal(container.querySelector("svg[role='img'] title")?.textContent, "Ödenen sipariş · Örnek Ekim 2026");
  } finally { await act(async () => root?.unmount()); container.remove(); }
});
