"use client";
import type {ReactNode} from "react";

export function HomeShortcuts({children}:{children:ReactNode}) {
 return <nav className="sf-home-shortcuts sf-container" aria-label="Ana sayfada keşfet" onClick={e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const link=(e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  const target=link&&document.getElementById(link.hash.slice(1));
  if(!target)return;
  e.preventDefault();
  target.focus({preventScroll:true});
  target.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
 }}>{children}</nav>;
}
