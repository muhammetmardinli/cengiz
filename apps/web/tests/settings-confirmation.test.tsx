import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act, createElement, useState } from "react";
import { Window } from "happy-dom";
import { CriticalConfirmation, settingsApi } from "../src/components/settings/common";
const dom = new Window({ url: "http://127.0.0.1:3000/yonetim/ayarlar" });
Object.assign(globalThis, { window: dom, document: dom.document, HTMLElement: dom.HTMLElement, Node: dom.Node, getComputedStyle: dom.getComputedStyle.bind(dom), IS_REACT_ACT_ENVIRONMENT: true });
after(async () => { await dom.happyDOM.close(); });
async function click(element: Element) { await act(async () => element.dispatchEvent(new dom.MouseEvent("click", { bubbles: true }) as unknown as Event)); }
async function fill(input: HTMLInputElement, value: string) {
  await act(async () => { Object.getOwnPropertyDescriptor(dom.HTMLInputElement.prototype, "value")!.set!.call(input, value); input.dispatchEvent(new dom.Event("input", { bubbles: true }) as unknown as Event); });
}
test("critical confirmation clears password/code on cancellation and never mutates before proof", async () => {
  const container = document.createElement("div"); document.body.append(container); const { createRoot } = await import("react-dom/client"); const root = createRoot(container);
  const original = globalThis.fetch; const calls: { path: string; body: Record<string, unknown> }[] = []; let executions = 0;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => { calls.push({ path: String(input), body: JSON.parse(String(init?.body)) }); return Response.json({ token: "synthetic-command-proof" }); }) as typeof fetch;
  function Fixture() { const [open, setOpen] = useState(false); return createElement("div", null, createElement("button", { id: "open", onClick: () => setOpen(true) }, "Aç"), createElement(CriticalConfirmation, { command: open ? { action: "settings.update", version: 1 } : null, title: "Doğrula", summary: "Ayar değişikliği", onClose: () => setOpen(false), execute: async (token: string) => { assert.equal(token, "synthetic-command-proof"); executions++; setOpen(false); } })); }
  try {
    await act(async () => root.render(createElement(Fixture))); await click(document.querySelector("#open")!);
    const password = document.querySelector<HTMLInputElement>('input[type="password"]')!; const code = document.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!;
    await fill(password, "synthetic-password"); await fill(code, "123 456");
    const cancel = [...document.querySelectorAll("dialog button")].find((button) => button.textContent === "Vazgeç")!; await click(cancel);
    assert.equal(calls.length, 0); assert.equal(executions, 0); await click(document.querySelector("#open")!);
    assert.equal(document.querySelector<HTMLInputElement>('input[type="password"]')!.value, ""); assert.equal(document.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!.value, "");
    await fill(document.querySelector<HTMLInputElement>('input[type="password"]')!, "synthetic-password"); await fill(document.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!, "123 456");
    await act(async () => document.querySelector("dialog form")!.dispatchEvent(new dom.Event("submit", { bubbles: true, cancelable: true }) as unknown as Event));
    assert.equal(calls.length, 1); assert.equal(calls[0].path, "/api/admin/reauthenticate"); assert.equal(calls[0].body.password, "synthetic-password"); assert.equal(calls[0].body.code, "123456"); assert.equal(executions, 1);
  } finally { globalThis.fetch = original; await act(async () => root.unmount()); container.remove(); }
});
test("settings requests time out even with an external abort signal", async (t) => {
  const original = globalThis.fetch;
  globalThis.fetch = (async (_input: string | URL | Request, options?: RequestInit) => new Promise((_resolve, reject) => { options?.signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true }); })) as typeof fetch;
  t.mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const request = settingsApi("/api/settings", { signal: new AbortController().signal });
    const rejected = assert.rejects(request, /Sonuç doğrulanamadı/);
    t.mock.timers.tick(20_001); await rejected;
  } finally { t.mock.timers.reset(); globalThis.fetch = original; }
});
