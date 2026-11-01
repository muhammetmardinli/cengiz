import assert from "node:assert/strict";
import { after, test } from "node:test";
import { StrictMode, act, createElement, useCallback, useState } from "react";
import { Window } from "happy-dom";
import { useLoginInitialization, type LoginEntry } from "../src/app/yonetim/giris/use-login-initialization";

const browserWindow = new Window({ url: "http://127.0.0.1:3000/yonetim/giris" });
Object.assign(globalThis, { window: browserWindow, document: browserWindow.document, HTMLElement: browserWindow.HTMLElement, Node: browserWindow.Node, IS_REACT_ACT_ENVIRONMENT: true });
after(async () => { await browserWindow.happyDOM.close(); });

async function initialize(fragment: string, authenticated = false) {
  browserWindow.history.replaceState(null, "", `/yonetim/giris${fragment}`);
  const container = document.createElement("div"); document.body.append(container);
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(container);
  let sessionChecks = 0;
  function Fixture() {
    const [mode, setMode] = useState("loading");
    const enter = useCallback((entry: LoginEntry) => setMode(`${entry.mode}:${entry.token}`), []);
    const restore = useCallback(async () => {
      sessionChecks += 1;
      if (!authenticated) throw new Error("No session");
      setMode("account");
    }, []);
    const guest = useCallback(() => setMode("login"), []);
    useLoginInitialization(enter, restore, guest);
    return createElement("p", null, mode);
  }
  try {
    await act(async () => { root.render(createElement(StrictMode, null, createElement(Fixture))); });
    return { mode: container.textContent, sessionChecks, hash: browserWindow.location.hash };
  } finally { await act(async () => root.unmount()); container.remove(); }
}

test("Strict Mode etkinleştirme tokenını okuyunca giriş ekranına geri dönmez", async () => {
  const result = await initialize("#activation=test-invitation-token");
  assert.equal(result.mode, "activate:test-invitation-token");
  assert.equal(result.sessionChecks, 0);
  assert.equal(result.hash, "");
});
test("Strict Mode parola yenileme ekranını korur", async () => {
  const result = await initialize("#reset=test-reset-token");
  assert.equal(result.mode, "reset:test-reset-token");
  assert.equal(result.sessionChecks, 0);
  assert.equal(result.hash, "");
});
test("bağlantıda token yoksa oturum yalnız bir kez kontrol edilir", async () => {
  assert.deepEqual(await initialize(""), { mode: "login", sessionChecks: 1, hash: "" });
});
test("geçerli oturumda hesap ekranı korunur", async () => {
  assert.deepEqual(await initialize("", true), { mode: "account", sessionChecks: 1, hash: "" });
});
