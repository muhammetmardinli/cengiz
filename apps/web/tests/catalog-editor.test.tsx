import assert from "node:assert/strict";
import { after, test } from "node:test";
import { randomUUID } from "node:crypto";
import React, { act } from "react";
import { Window } from "happy-dom";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { ProductEditor } from "../src/components/catalog/product-editor";
import { imageUploadError, mediaEndpoint, validateImageSelection } from "../src/components/catalog/media-client";
import type { ProductInput } from "@cengiz/catalog/contracts";
const dom = new Window({ url: "http://127.0.0.1:3000/yonetim/urunler/yeni" });
Object.assign(globalThis, { window: dom, self: dom, document: dom.document, HTMLElement: dom.HTMLElement, Node: dom.Node, getComputedStyle: dom.getComputedStyle.bind(dom), IS_REACT_ACT_ENVIRONMENT: true });
after(async () => { await dom.happyDOM.close(); });
test("product form preserves a rejected draft and sends exact money without unauthorized cost", async () => {
  const container = document.createElement("div"); document.body.append(container); const { createRoot } = await import("react-dom/client"); const root = createRoot(container); const originalFetch = globalThis.fetch;
  const id = randomUUID(); const product: ProductInput = { title: "Editor fixture", slug: "editor-fixture", description: "Description", brand: "", tags: [], seoTitle: "", seoDescription: "", taxBasisPoints: 2000, options: [], variants: [{ id: randomUUID(), sku: "EDITOR-FIXTURE", barcode: "", values: [], active: true, priceMinor: "12345", compareAtMinor: null, weightGrams: null, lengthMm: null, widthMm: null, heightMm: null }] };
  const writes: { id: string; product: ProductInput }[] = []; const routes: string[] = [];
  const router: AppRouterInstance = { back() {}, forward() {}, refresh() {}, prefetch() {}, push(path) { routes.push(path); }, replace(path) { routes.push(path); }, bfcacheId: "fixture" };
  globalThis.fetch = (async (_input: unknown, init?: RequestInit) => { writes.push(JSON.parse(String(init?.body))); return Response.json({ error: "SKU_TAKEN", fields: { "variants.0.sku": "Duplicate SKU fixture" } }, { status: 409 }); }) as typeof fetch;
  const fill = async (selector: string, value: string) => { await act(async () => { const input = document.querySelector(selector)!; Object.getOwnPropertyDescriptor(dom.HTMLInputElement.prototype, "value")!.set!.call(input, value); input.dispatchEvent(new dom.Event("input", { bubbles: true }) as unknown as Event); }); };
  const submit = async () => { await act(async () => { container.querySelector("form")!.dispatchEvent(new dom.Event("submit", { bubbles: true, cancelable: true }) as unknown as Event); }); };
  try {
    await act(async () => root.render(<AppRouterContext.Provider value={router}><ProductEditor id={id} initial={null} empty={product} canWrite canCost={false} /></AppRouterContext.Provider>));
    assert.equal(container.querySelector('[id$="costMinor"]'), null);
    await fill("#product-taxBasisPoints", "20"); await fill("#product-variants-0-priceMinor", "-10"); await submit(); assert.equal(writes.length, 0);
    await fill("#product-variants-0-priceMinor", "1.234,56"); await submit(); assert.equal(writes.length, 1); assert.equal(writes[0].id, id); assert.equal(writes[0].product.variants[0].priceMinor, "123456"); assert.ok(!("costMinor" in writes[0].product.variants[0]));
    assert.equal((container.querySelector("#product-variants-0-priceMinor") as HTMLInputElement).value, "1.234,56"); assert.ok(container.textContent?.includes("Duplicate SKU fixture")); assert.equal(routes.length, 0);
    await submit(); assert.equal(writes[1].id, id); // A retry uses the same create identity, never a second product.
  } finally { globalThis.fetch = originalFetch; await act(async () => root.unmount()); container.remove(); }
});

test("one save creates a product, assigns its category and records initial stock", async () => {
  const container = document.createElement("div"); document.body.append(container); const { createRoot } = await import("react-dom/client"); const root = createRoot(container); const originalFetch = globalThis.fetch;
  const id = randomUUID(); const variantId = randomUUID(); const categoryId = randomUUID();
  const product: ProductInput = { title: "Single save fixture", slug: "single-save-fixture", description: "Description", brand: "", tags: [], seoTitle: "", seoDescription: "", taxBasisPoints: 2000, options: [], variants: [{ id: variantId, sku: "SINGLE-SAVE", barcode: "", values: [], active: true, priceMinor: "12345", compareAtMinor: null, weightGrams: null, lengthMm: null, widthMm: null, heightMm: null }] };
  const writes: { path: string; command: Record<string, unknown> }[] = []; const routes: string[] = [];
  const router: AppRouterInstance = { back() {}, forward() {}, refresh() {}, prefetch() {}, push(path) { routes.push(path); }, replace(path) { routes.push(path); }, bfcacheId: "fixture" };
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => { const path = String(input); const command = JSON.parse(String(init?.body)); writes.push({ path, command }); if (path === "/api/catalog") return Response.json({ id, version: 1 }); if (path === "/api/grouping") return Response.json({ version: 2 }); if (path === "/api/inventory") return Response.json({ version: 2 }); throw new Error(path); }) as typeof fetch;
  try {
    await act(async () => root.render(<AppRouterContext.Provider value={router}><ProductEditor id={id} initial={null} empty={product} canWrite canCost={false} canStock categoryOptions={[{ id: categoryId, name: "Fixture category" }]} /></AppRouterContext.Provider>));
    await act(async () => { const tax = container.querySelector("#product-taxBasisPoints") as HTMLInputElement; Object.getOwnPropertyDescriptor(dom.HTMLInputElement.prototype, "value")!.set!.call(tax, "20"); tax.dispatchEvent(new dom.Event("input", { bubbles: true }) as unknown as Event); const stock = container.querySelector("#product-variants-0-initialStock") as HTMLInputElement; Object.getOwnPropertyDescriptor(dom.HTMLInputElement.prototype, "value")!.set!.call(stock, "7"); stock.dispatchEvent(new dom.Event("input", { bubbles: true }) as unknown as Event); });
    await act(async () => { (container.querySelector('.catalog-category-choice input[type="checkbox"]') as HTMLInputElement).click(); });
    await act(async () => { container.querySelector("form")!.dispatchEvent(new dom.Event("submit", { bubbles: true, cancelable: true }) as unknown as Event); });
    assert.deepEqual(writes.map((entry) => entry.path), ["/api/catalog", "/api/grouping"]);
    assert.equal(writes[1].command.productVersion, 1); assert.deepEqual(writes[1].command.categoryIds, [categoryId]);
    assert.deepEqual(writes[0].command.initialStock,{[variantId]:7});
    assert.ok(container.querySelector(".catalog-sku-stock #product-variants-0-initialStock"),"initial stock belongs directly below SKU");
    assert.equal(routes.length, 1);
  } finally { globalThis.fetch = originalFetch; await act(async () => root.unmount()); container.remove(); }
});

test("media uploads keep the product identity in the API URL and explain server errors", async () => {
  const id = randomUUID();
  assert.equal(mediaEndpoint(id), `/api/media?productId=${id}`);
  assert.equal(validateImageSelection([{ name: "fixture.gif", type: "image/gif", size: 10 } as File], 0), "fixture.gif: Yalnızca JPEG, PNG veya WebP yükleyebilirsiniz.");
  assert.equal(await imageUploadError(Response.json({ error: "PRODUCT_NOT_FOUND" }, { status: 404 }), "fixture.png"), "fixture.png: Ürün kaydı bulunamadı.");
});
