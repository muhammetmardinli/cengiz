"use client";

import { useEffect, useRef } from "react";

export type LoginEntry = { mode: "activate" | "reset"; token: string };

export function useLoginInitialization(enter: (entry: LoginEntry) => void, restoreSession: () => Promise<void>, showLogin: () => void) {
  const started = useRef(false);
  useEffect(() => {
    // Strict Mode replays effects after the fragment has already been removed.
    // Keep the same initialization instead of replacing it with a guest login.
    if (started.current) return;
    started.current = true;
    const start = async () => {
      const address = new URL(window.location.href);
      const fragment = new URLSearchParams(address.hash.slice(1));
      const activation = fragment.get("activation");
      const reset = fragment.get("reset");
      if (activation || reset) {
        window.history.replaceState(null, "", address.pathname);
        enter({ mode: activation ? "activate" : "reset", token: activation ?? reset ?? "" });
        return;
      }
      try { await restoreSession(); } catch { showLogin(); }
    };
    void start();
  }, [enter, restoreSession, showLogin]);
}
