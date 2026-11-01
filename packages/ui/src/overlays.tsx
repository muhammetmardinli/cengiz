"use client";

import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button, type Tone } from "./components";
import { Icon } from "./icons";
const focusable = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

export function Dialog({ open, onClose, title, children, variant = "modal", side = "right" }: { open: boolean; onClose: () => void; title: string; children: ReactNode; variant?: "modal" | "drawer"; side?: "left" | "right" }): React.ReactPortal | null {
  const ref = useRef<HTMLDialogElement>(null); const id = useId();
  useEffect(() => {
    if (!open || !ref.current) return;
    const element = ref.current; const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    element.showModal();
    (element.querySelector<HTMLElement>('[data-autofocus="true"]') ?? element.querySelector<HTMLElement>(focusable))?.focus();
    return () => { element.close(); document.body.style.overflow = overflow; if (previous?.isConnected) previous.focus(); };
  }, [open]);
  if (!open) return null;
  return createPortal(<dialog ref={ref} className={`ui-theme ui-dialog ui-dialog--${variant} ui-dialog--${side}`} aria-labelledby={id} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} onKeyDown={(event) => {
    if (event.key !== "Tab") return;
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>(focusable)].filter((item) => !item.closest("[hidden]") && getComputedStyle(item).display !== "none");
    const first = items[0]; const last = items.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }}><div className="ui-dialog__surface"><header className="ui-dialog__header"><h2 id={id}>{title}</h2><Button variant="icon" aria-label={`${title} penceresini kapat`} onClick={onClose}><Icon name="close" /></Button></header><div className="ui-dialog__body">{children}</div></div></dialog>, document.body);
}

export function Dropdown({ label, trigger, children }: { label: string; trigger: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false); const ref = useRef<HTMLDivElement>(null); const triggerRef = useRef<HTMLButtonElement>(null); const id = useId();
  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
    const outside = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const close = () => { setOpen(false); triggerRef.current?.focus(); };
  return <div ref={ref} className="ui-dropdown" onKeyDown={(event) => {
    if (event.key === "Escape") { event.stopPropagation(); close(); }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault(); if (!open) { setOpen(true); return; }
      const items = [...(ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])];
      const index = items.indexOf(document.activeElement as HTMLElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (index + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
      items[next]?.focus();
    }
  }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <button ref={triggerRef} type="button" className="ui-dropdown__trigger" aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>{trigger}</button>
    {open && <div id={id} className="ui-dropdown__menu" role="menu" aria-label={label} onClick={(event) => { if ((event.target as HTMLElement).closest('[role="menuitem"]')) close(); }}>{children}</div>}
  </div>;
}

type Notice = { id: number; message: string; tone: Tone };
const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null); const counter = useRef(0);
  const notify = useCallback((message: string, tone: Tone = "info") => setNotice({ id: ++counter.current, message, tone }), []);
  useEffect(() => { if (!notice || notice.tone === "danger") return; const timer = setTimeout(() => setNotice(null), 6_000); return () => clearTimeout(timer); }, [notice]);
  return <ToastContext.Provider value={notify}>{children}<div className="ui-toast-region ui-theme" aria-live="polite" aria-atomic="true">{notice && <div className={`ui-toast ui-toast--${notice.tone}`} key={notice.id}><Icon name={notice.tone === "danger" ? "alert" : "check"} /><span>{notice.message}</span><Button variant="icon" aria-label="Bildirimi kapat" onClick={() => setNotice(null)}><Icon name="close" size={16} /></Button></div>}</div></ToastContext.Provider>;
}
export const useToast = () => useContext(ToastContext);
