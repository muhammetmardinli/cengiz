"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
export type IconName = "arrow" | "chevron" | "search" | "user" | "bag" | "menu" | "close" | "minus" | "plus" | "check" | "truck" | "return" | "mail" | "lock" | "sliders" | "pause" | "play" | "info";
const paths: Record<IconName, ReactNode> = {
  arrow: <><path d="M4 12h15M13 5l7 7-7 7" /></>,
  chevron: <path d="m8 4 8 8-8 8" />,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  user: <><circle cx="12" cy="7.5" r="3.5" /><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2" /></>,
  bag: <><path d="M5 7h14l1 14H4L5 7Z" /><path d="M8 8V6a4 4 0 0 1 8 0v2" /></>,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  minus: <path d="M5 12h14" />,
  plus: <path d="M5 12h14M12 5v14" />,
  check: <path d="m4 12 5 5L20 6" />,
  truck: <><path d="M2 4h12v12H2ZM14 8h4l4 4v4h-8" /><circle cx="6" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></>,
  return: <><path d="m8 3-5 5 5 5M3 8h11a7 7 0 0 1 0 14h-3" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="1" /><path d="m3 6 9 7 9-7" /></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="1" /><path d="M8 10V6a4 4 0 0 1 8 0v4" /></>,
  sliders: <><path d="M4 4v16M12 4v16M20 4v16" /><path d="M1 8h6M9 16h6M17 9h6" /></>,
  pause: <path d="M8 5v14M16 5v14" />,
  play: <path d="m8 4 12 8-12 8Z" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7v1" /></>,
};
export function Icon({ name, size = 22 }: { name: IconName; size?: number }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>; }
export function Photo({ name, alt, priority = false, large = false, className = "" }: { name: string; alt: string; priority?: boolean; large?: boolean; className?: string }) {
  return <Image unoptimized src={"/storefront-demo/" + name + (large ? "-1440.webp" : "-720.webp")} width={name === "hero" ? 1536 : 1086} height={name === "hero" ? 1024 : 1448} sizes={large ? "(max-width: 767px) 100vw, 65vw" : "(max-width: 767px) 50vw, 25vw"} alt={alt} priority={priority} className={className} />;
}
export function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [closing, setClosing] = useState(false);
  const closeCallback = useRef(onClose);
  useEffect(() => { closeCallback.current = onClose; }, [onClose]);
  const dismiss = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) closeCallback.current();
    else setClosing(true);
  };
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => closeCallback.current(), 180);
    return () => window.clearTimeout(timer);
  }, [closing]);
  useEffect(() => {
    const d = dialog.current; const previous = document.activeElement as HTMLElement | null;
    d?.showModal(); const old = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { d?.close(); document.body.style.overflow = old; if(previous?.isConnected) previous.focus({preventScroll:true}); };
  }, []);
  return <dialog ref={dialog} className={"sf-dialog" + (wide ? " sf-dialog-wide" : "") + (closing ? " is-closing" : "")} aria-labelledby={titleId} onCancel={e => { e.preventDefault(); dismiss(); }} onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss(); } }}>
    <div className="sf-dialog-heading"><h2 id={titleId}>{title}</h2><button className="sf-icon-button" aria-label="Kapat" onClick={dismiss}><Icon name="close" /></button></div>{children}
  </dialog>;
}
export function Disclosure({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) { return <details className="sf-disclosure" open={open}><summary>{title}<Icon name="plus" size={18} /></summary><div>{children}</div></details>; }
