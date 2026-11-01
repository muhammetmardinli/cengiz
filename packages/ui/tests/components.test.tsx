import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { act, StrictMode, useState } from "react";
import { Window } from "happy-dom";
import { Button, DataTable, Dialog, Dropdown, TextField, ToastProvider, formatTry, useToast } from "../src/index";
const dom = new Window({ url: "http://127.0.0.1:3000/" });
Object.assign(globalThis, { window: dom, document: dom.document, HTMLElement: dom.HTMLElement, Node: dom.Node, getComputedStyle: dom.getComputedStyle.bind(dom), IS_REACT_ACT_ENVIRONMENT: true });
after(async () => { await dom.happyDOM.close(); });
async function render(children: React.ReactNode) {
  const container = document.createElement("div"); document.body.append(container);
  const { createRoot } = await import("react-dom/client"); const root = createRoot(container);
  await act(async () => root.render(<StrictMode>{children}</StrictMode>));
  return async () => { await act(async () => root.unmount()); container.remove(); };
}
async function click(element: Element) { await act(async () => element.dispatchEvent(new dom.MouseEvent("click", { bubbles: true }) as unknown as Event)); }
async function key(element: Element, value: string, shiftKey = false) { await act(async () => element.dispatchEvent(new dom.KeyboardEvent("keydown", { key: value, bubbles: true, shiftKey }) as unknown as Event)); }

test("dialog confines keyboard focus, restores opener and releases scroll lock", async () => {
  function Fixture() { const [open, setOpen] = useState(false); return <><Button id="opener" onClick={() => setOpen(true)}>Aç</Button><Dialog open={open} title="Test penceresi" onClose={() => setOpen(false)}><TextField label="Gerekçe" /><Button id="last">Son işlem</Button></Dialog></>; }
  const dispose = await render(<Fixture />);
  try {
    const opener = document.querySelector<HTMLButtonElement>("#opener")!; opener.focus(); await click(opener);
    const dialog = document.querySelector("dialog")!; assert.ok(dialog.open); assert.equal(document.body.style.overflow, "hidden");
    const first = dialog.querySelector<HTMLButtonElement>("button")!; const last = dialog.querySelector<HTMLButtonElement>("#last")!;
    assert.equal(document.activeElement, first); last.focus(); await key(last, "Tab"); assert.equal(document.activeElement, first);
    await key(first, "Tab", true); assert.equal(document.activeElement, last);
    await act(async () => dialog.dispatchEvent(new dom.Event("cancel", { cancelable: true }) as unknown as Event));
    assert.equal(document.querySelector("dialog"), null); assert.equal(document.activeElement, opener); assert.equal(document.body.style.overflow, "");
    await click(opener); await click(document.querySelector("dialog")!); assert.equal(document.querySelector("dialog"), null);
  } finally { await dispose(); }
});

test("menu supports arrows, boundaries and Escape while skipping disabled entries", async () => {
  const dispose = await render(<Dropdown label="İşlemler" trigger="Aç"><button role="menuitem" id="first">Bir</button><button role="menuitem" disabled>Kapalı</button><button role="menuitem" id="second">İki</button></Dropdown>);
  try {
    const trigger = document.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')!; trigger.focus(); await key(trigger, "ArrowDown");
    assert.equal(document.activeElement?.id, "first"); await key(document.activeElement!, "ArrowDown"); assert.equal(document.activeElement?.id, "second");
    await key(document.activeElement!, "Home"); assert.equal(document.activeElement?.id, "first");
    await key(document.activeElement!, "End"); assert.equal(document.activeElement?.id, "second");
    await key(document.activeElement!, "Escape"); assert.equal(document.activeElement, trigger); assert.equal(trigger.getAttribute("aria-expanded"), "false");
  } finally { await dispose(); }
});

test("field errors and sortable table preserve accessible associations", async () => {
  function Fixture() { const [ascending, setAscending] = useState(true); return <><TextField label="Ürün adı" hint="Müşteriye görünür" error="Ad gereklidir" required /><DataTable caption="Örnek ürünler" rows={[{ id: "1", name: "Tişört" }]} rowKey={(row) => row.id} columns={[{ id: "name", title: "Ürün", cell: (row) => row.name, sort: ascending ? "ascending" : "descending", onSort: () => setAscending(!ascending) }]} /></>; }
  const dispose = await render(<Fixture />);
  try {
    const input = document.querySelector("input")!;
    assert.equal(document.querySelector("label")?.htmlFor, input.id); assert.equal(input.getAttribute("aria-invalid"), "true");
    for (const id of input.getAttribute("aria-describedby")!.split(" ")) assert.ok(document.getElementById(id));
    assert.equal(document.querySelector("caption")?.textContent, "Örnek ürünler"); await click(document.querySelector("th button")!); assert.equal(document.querySelector("th")?.getAttribute("aria-sort"), "descending");
  } finally { await dispose(); }
});

test("toasts replace previous messages and can be dismissed", async () => {
  function Fixture() { const notify = useToast(); return <><Button id="notify" onClick={() => notify("Bağlantı kopyalandı")}>Duyur</Button><Button id="failure" onClick={() => notify("İşlem tamamlanmadı", "danger")}>Hata</Button></>; }
  const dispose = await render(<ToastProvider><Fixture /></ToastProvider>);
  try {
    await click(document.querySelector("#notify")!); assert.match(document.querySelector('[aria-live="polite"]')!.textContent!, /Bağlantı kopyalandı/);
    await click(document.querySelector("#failure")!); assert.equal(document.querySelectorAll(".ui-toast").length, 1); assert.ok(!document.body.textContent!.includes("Bağlantı kopyalandı"));
    await click(document.querySelector('[aria-label="Bildirimi kapat"]')!); assert.equal(document.querySelectorAll(".ui-toast").length, 0);
  } finally { await dispose(); }
});

test("money formatting retains exact cents beyond JavaScript safe integers", () => {
  assert.equal(formatTry("1245075"), "₺12.450,75"); assert.equal(formatTry("-10800"), "−₺108,00");
  assert.equal(formatTry("900719925474099312"), "₺9.007.199.254.740.993,12"); assert.throws(() => formatTry("1.5"), /INVALID_MONEY/);
});

test("actual theme colors meet normal text and control contrast targets", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const color = (name: string) => { const value = css.match(new RegExp(`--color-${name}:\\s*(#[a-f0-9]+)`, "i"))?.[1]; assert.ok(value); return value; };
  const luminance = (hex: string) => { const full = hex.length === 4 ? `#${[...hex.slice(1)].map((part) => part + part).join("")}` : hex; const rgb = [1, 3, 5].map((offset) => parseInt(full.slice(offset, offset + 2), 16) / 255).map((value) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4); return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722; };
  const contrast = (a: string, b: string) => { const x = luminance(a); const y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  for (const background of ["kpi-orders", "kpi-sales", "kpi-refunds", "primary"]) assert.ok(contrast("#fff", color(background)) >= 4.5, background);
  assert.ok(contrast(color("text"), color("kpi-members")) >= 4.5);
  assert.ok(contrast(color("text-muted"), color("surface")) >= 4.5);
  assert.ok(contrast(color("control-border"), color("surface")) >= 3);
});
