"use client";
import { AdminNotifications } from "./admin-notifications";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Badge, Button, DataState, Dialog, Dropdown, Icon, ToastProvider, buttonClass, useToast } from "@cengiz/ui";
import { allDestinations, initials, moduleEnabled, navigationFor, roleLabels, shouldRefreshPanelContext, type AdminContext } from "@/lib/admin-model";

function Sidebar({ context, onNavigate }: { context: AdminContext; onNavigate?: () => void }) {
  const pathname = usePathname(); const items = navigationFor(context.permissions, context.modules);
  const activeGroup = items.find((item) => item.path === pathname || item.children?.some((child) => child.path === pathname));
  const [expanded, setExpanded] = useState<string | null>(activeGroup?.path ?? null);
  return <div className="admin-sidebar">
    <div className="admin-store"><Link prefetch={false} href="/yonetim" className="admin-store__mark" aria-label={`${context.storeName} genel bakış`} onClick={onNavigate}>{context.logoId ? <Image src={`/api/settings/logo/${context.logoId}`} alt="" width={56} height={56} unoptimized /> : initials(context.storeName)}</Link><div className="admin-store__details"><strong title={context.storeName}>{context.storeName}</strong><span>{context.name}</span><small>{roleLabels[context.role]}</small></div></div>
    {context.permissions.includes("providers.manage") && <Link prefetch={false} href="/yonetim/ayarlar" className="admin-setup" onClick={onNavigate}><Icon name="check" size={16} /><span>Kurulumu tamamla</span><Icon name="arrow" size={16} /></Link>}
    <nav aria-label="Yönetim menüsü" className="admin-navigation">{items.map((item) => {
      const active = activeGroup?.path === item.path; const open = expanded === item.path;
      return <div key={item.path} className={`admin-nav-group ${active ? "is-active" : ""}`}>
        <div className="admin-nav-row"><Link prefetch={false} href={item.path} aria-label={item.label} aria-current={pathname === item.path ? "page" : undefined} title={item.label} onClick={onNavigate}><Icon name={item.icon} /><span className="admin-nav-text">{item.label}</span></Link>{!!item.children?.length && <button className="admin-nav-expand" aria-label={`${item.label} alt menüsü`} aria-expanded={open} onClick={() => setExpanded(open ? null : item.path)}><Icon name={open ? "down" : "chevron"} size={15} /></button>}</div>
        {open && !!item.children?.length && <ul className="admin-subnav">{item.children.map((child) => <li key={child.path}><Link prefetch={false} href={child.path} aria-current={pathname === child.path ? "page" : undefined} onClick={onNavigate}>{child.label}</Link></li>)}</ul>}
      </div>;
    })}</nav>
    <div className="admin-sidebar__footer"><span className="admin-avatar">{initials(context.name)}</span><div><strong>{context.name}</strong><small>{roleLabels[context.role]}</small></div><Icon name="lock" size={16} /></div>
  </div>;
}

function PanelSearch({ context, onNavigate, mobile = false }: { context: AdminContext; onNavigate?: () => void; mobile?: boolean }) {
  const router = useRouter(); const [query, setQuery] = useState(""); const [debounced, setDebounced] = useState(""); const [open, setOpen] = useState(false); const [active, setActive] = useState(-1);
  const [recordMatches, setRecordMatches] = useState<{ path: string; label: string; icon: "search" }[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const matches = debounced.trim().length < 2 ? [] : [...allDestinations.filter((item) => context.permissions.includes(item.permission) && moduleEnabled(item.path, context.modules) && item.label.toLocaleLowerCase("tr-TR").includes(debounced.trim().toLocaleLowerCase("tr-TR"))).slice(0, 5), ...recordMatches].slice(0, 10);
  const listId = mobile ? "mobile-panel-search-results" : "panel-search-results";
  useEffect(() => { const timer = setTimeout(() => setDebounced(query), 300); return () => clearTimeout(timer); }, [query]);
  useEffect(() => { if (debounced.trim().length < 2) return; const controller = new AbortController(); void fetch(`/api/admin-search?q=${encodeURIComponent(debounced)}`, { signal: controller.signal, cache: "no-store" }).then(async response => { if (response.ok) setRecordMatches((await response.json() as { path: string; title: string; kind: string }[]).map(item => ({ path: item.path, label: `${item.kind}: ${item.title}`, icon: "search" }))); }).catch(() => {}); return () => controller.abort(); }, [debounced]);
  const navigate = (path: string) => { setOpen(false); setQuery(""); setDebounced(""); onNavigate?.(); router.push(path); };
  function search(event: FormEvent) { event.preventDefault(); setDebounced(query); setOpen(true); setActive(-1); }
  return <form className={`admin-search ${mobile ? "admin-search--mobile" : ""}`} role="search" onSubmit={search} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <label className="ui-sr-only" htmlFor={`${listId}-input`}>Panelde ara</label><div className="admin-search__field"><Icon name="search" size={18} /><input id={`${listId}-input`} ref={input} data-autofocus={mobile ? "true" : undefined} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={open ? listId : undefined} aria-activedescendant={open && active >= 0 && matches[active] ? `${listId}-${active}` : undefined} placeholder="Ürün, sipariş veya müşteri ara" value={query} maxLength={100} autoComplete="off" onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setActive(-1); setOpen(true); }} onKeyDown={(event) => {
      if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); input.current?.focus(); }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); setActive((index) => matches.length ? (index + (event.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length : -1); }
      if (event.key === "Enter" && open && active >= 0 && matches[active]) { event.preventDefault(); navigate(matches[active].path); }
    }} /><button type="submit">Ara</button></div>
    {open && <div className="admin-search__results"><div id={listId} role="listbox" aria-label="Panel ve kayıt sonuçları">{debounced.trim().length < 2 ? <p>En az iki karakter yazın.</p> : matches.length ? matches.map((item, index) => <button type="button" role="option" id={`${listId}-${index}`} aria-selected={active === index} key={item.path} onClick={() => navigate(item.path)}><Icon name={item.icon} /><span>{item.label}</span><Icon name="arrow" size={16} /></button>) : <p role="status">Eşleşen sayfa veya kayıt bulunamadı.</p>}</div></div>}
  </form>;
}

function Shell({ context, children }: { context: AdminContext; children: ReactNode }) {
  const pathname = usePathname(); const router = useRouter(); const notify = useToast();
  const productEditorOpen = /^\/yonetim\/urunler\/(?:yeni|[0-9a-f-]{36})$/i.test(pathname);
  const [surface, setSurface] = useState<"navigation" | "search" | "help" | null>(null);
  const [expired, setExpired] = useState(false); const [connectionError, setConnectionError] = useState(false); const [signingOut, setSigningOut] = useState(false);
  useEffect(() => {
    const controller = new AbortController(); let busy = false;
    const check = async () => {
      if (busy || document.visibilityState === "hidden") return; busy = true;
      try {
        const response = await fetch("/api/admin/session", { cache: "no-store", credentials: "same-origin", signal: controller.signal });
        if (response.status === 401 || response.status === 403) { setExpired(true); setSurface(null); router.replace("/yonetim/giris"); router.refresh(); return; }
        if (!response.ok) throw new Error("SESSION_CHECK_FAILED");
        const current = await response.json() as { permissions: string[]; role: string; name: string; settingsVersion: number };
        if (shouldRefreshPanelContext(context, current, !!document.querySelector('[data-unsaved-settings="true"]'))) { setExpired(true); setSurface(null); router.refresh(); }
        setConnectionError(false);
      } catch { if (!controller.signal.aborted) setConnectionError(true); } finally { busy = false; }
    };
    const onVisible = () => { void check(); }; void check(); window.addEventListener("focus", onVisible); document.addEventListener("visibilitychange", onVisible);
    const interval = setInterval(onVisible, 60_000);
    return () => { controller.abort(); clearInterval(interval); window.removeEventListener("focus", onVisible); document.removeEventListener("visibilitychange", onVisible); };
  }, [context, router, pathname]);
  async function logout() {
    if (signingOut) return; setSigningOut(true);
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST", headers: { "content-type": "application/json" }, body: "{}", credentials: "same-origin", cache: "no-store" });
      if (!response.ok) throw new Error("SIGN_OUT_FAILED");
      setExpired(true); setSurface(null); router.replace("/yonetim/giris"); router.refresh();
    } catch { notify("Çıkış tamamlanamadı. Yeniden deneyin.", "danger"); } finally { setSigningOut(false); }
  }
  if (expired) return <div className="ui-theme admin-session-ended"><DataState kind="loading" title="Oturumunuz yeniden doğrulanıyor"><p>Lütfen bekleyin.</p></DataState></div>;
  const quickLinks = ["/yonetim/ayarlar", "/yonetim/destek", "/yonetim/raporlar", "/yonetim/siparisler"].map((path) => allDestinations.find((item) => item.path === path)!).filter((item) => context.permissions.includes(item.permission) && moduleEnabled(item.path, context.modules));
  return <div className="ui-theme admin-app">
    <a className="admin-skip" href="#admin-content">İçeriğe geç</a>
    <aside className="admin-desktop-nav"><Sidebar context={context} key={pathname} /></aside>
    <div className="admin-workspace"><header className="admin-toolbar">
      <Button variant="icon" className="admin-menu-toggle" aria-label="Yönetim menüsünü aç" aria-haspopup="dialog" onClick={() => setSurface("navigation")}><Icon name="menu" /></Button>
      <span className="admin-mobile-title">Mağaza Yönetimi</span>
      {context.permissions.includes("products.write") && (productEditorOpen ? <button type="submit" form="product-editor-form" className={`${buttonClass("primary")} admin-add-product admin-editor-save`}>Kaydet</button> : <Link prefetch={false} href="/yonetim/urunler/yeni" className={`${buttonClass("primary")} admin-add-product`}><Icon name="plus" size={18} />Ürün ekle</Link>)}
      <div className="admin-desktop-search"><PanelSearch context={context} /></div>
      <div className="admin-toolbar__end"><Button variant="icon" className="admin-mobile-search" aria-label="Panelde ara" aria-haspopup="dialog" onClick={() => setSurface("search")}><Icon name="search" /></Button>
        <AdminNotifications key={`${context.storeId}:${context.email}:${context.role}:${context.permissions.join(",")}`} onOpen={() => setSurface(null)} />
        <span className="admin-language" lang="tr"><Icon name="globe" size={17} />Türkçe</span>
        <div className="admin-quick-tools"><Dropdown label="Hızlı erişim" trigger={<Icon name="tools" />}>{quickLinks.map((item) => <Link prefetch={false} role="menuitem" href={item.path} key={item.path}><Icon name={item.icon} />{item.label}</Link>)}</Dropdown></div>
        <Dropdown label="Hesap menüsü" trigger={<><span className="admin-avatar">{initials(context.name)}</span><span className="admin-user-label">{context.name}</span><Icon name="down" size={14} /></>}><div className="ui-dropdown__caption">{context.email}<br />{roleLabels[context.role]}</div><Link prefetch={false} role="menuitem" href="/yonetim/giris?security=1"><Icon name="users" />Hesabım</Link><Link prefetch={false} role="menuitem" href="/yonetim/giris?security=1"><Icon name="lock" />Güvenlik ve oturumlar</Link>{context.permissions.includes("providers.manage") && <Link prefetch={false} role="menuitem" href="/yonetim/ayarlar"><Icon name="settings" />Mağaza ayarları</Link>}<button role="menuitem" onClick={() => setSurface("help")}><Icon name="help" />Yardım</button><button role="menuitem" onClick={() => void logout()} disabled={signingOut}><Icon name="logout" />{signingOut ? "Çıkış yapılıyor…" : "Çıkış yap"}</button></Dropdown>
      </div>
    </header>
    {connectionError && <p className="admin-connection-warning" role="alert">Oturum durumu kontrol edilemedi. Bağlantınızı kontrol edin; yeni işlemler sunucuda yeniden doğrulanır.</p>}
    <main id="admin-content" className="admin-content" tabIndex={-1}>{children}</main>
    <footer className="admin-footer"><span>Mağaza Yönetimi</span><span>Türkçe · TRY · Türkiye saati</span></footer></div>
    <Dialog open={surface === "navigation"} onClose={() => setSurface(null)} title="Yönetim menüsü" variant="drawer" side="left"><Sidebar context={context} key={pathname} onNavigate={() => setSurface(null)} />{context.permissions.includes("products.write") && <Link prefetch={false} href="/yonetim/urunler/yeni" className={buttonClass("primary")} onClick={() => setSurface(null)}><Icon name="plus" />Ürün ekle</Link>}</Dialog>
    <Dialog open={surface === "search"} onClose={() => setSurface(null)} title="Panelde ara" variant="drawer"><PanelSearch context={context} mobile onNavigate={() => setSurface(null)} /></Dialog>

    <Dialog open={surface === "help"} onClose={() => setSurface(null)} title="Yardım"><div className="admin-help"><Badge tone="info">Yönetici yardımı</Badge><p>İşlemler için ilgili menüye geçin. Destek yanıtlarının teslim durumunu destek talebinde izleyin.</p><Link prefetch={false} href="/yonetim/giris?security=1">Hesap güvenliğini ve açık oturumları incele</Link><Button variant="primary" onClick={() => setSurface(null)}>Görünüme dön</Button></div></Dialog>
  </div>;
}
export function AdminShell({ context, children }: { context: AdminContext; children: ReactNode }) { return <ToastProvider><Shell key={JSON.stringify([context.storeId, context.email, context.name, context.role, context.permissions, context.settingsVersion])} context={context}>{children}</Shell></ToastProvider>; }
