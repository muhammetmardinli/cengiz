"use client";
import React, { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, DataState, Dialog, Skeleton, TextField } from "@cengiz/ui";
import type { Permission } from "@cengiz/auth";
const messages: Record<string, string> = {
  INVALID_INPUT: "Alanları kontrol edin. Geçersiz bilgi kaydedilmedi.", PERMISSION_DENIED: "Bu işlem için yetkiniz yok.", RESOURCE_FORBIDDEN: "Bu kayda erişilemiyor.",
  AUTHENTICATION_REQUIRED: "Oturumunuz sona erdi. Yeniden giriş yapın.", MFA_REQUIRED: "İki aşamalı doğrulamayı tamamlayın.",
  REAUTHENTICATION_FAILED: "Parola veya doğrulama kodu doğrulanamadı. Uygulamadaki yeni kodu kullanın.", MFA_CODE_REUSED: "Bu kod daha önce kullanıldı. Uygulamadaki yeni kodu bekleyin.",
  REAUTHENTICATION_REQUIRED: "Onay süresi dolmuş veya işlem değişmiş. Yeniden doğrulayın.", STALE_COMMAND: "Kayıt başka bir işlemle değişti. Güncel bilgileri yükleyip değişikliklerinizi tekrar inceleyin.",
  LAST_OWNER_PROTECTED: "Son aktif mağaza sahibi kaldırılamaz veya pasifleştirilemez.", CURRENT_ORIGIN_REQUIRED: "Şu an kullandığınız uygulama adresi izinli adreslerde kalmalıdır.",
  LOGO_TOO_LARGE: "Logo en fazla 1 MB olabilir.", LOGO_INVALID: "Geçerli bir PNG, JPEG veya WebP seçin. Hareketli ve 4 megapikseli aşan dosyalar kabul edilmez.",
  RATE_LIMITED: "Çok fazla deneme yapıldı. Bir süre bekleyin.", OWNER_INVITATION_FORBIDDEN: "Sahip rolüyle davet oluşturulamaz.", MEMBERSHIP_EXISTS: "Bu hesap zaten ekipte bulunuyor.",
  NETWORK_ERROR: "Sonuç doğrulanamadı. Yeniden kaydetmeden önce güncel bilgileri kontrol edin.",
};
export class SettingsApiError extends Error { constructor(public code: string, public status = 0) { super(messages[code] ?? "İşlem tamamlanamadı. Yeniden deneyin."); } }
export async function settingsApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController(); const abort = () => controller.abort();
  const timer = setTimeout(abort, 20_000); if (options.signal?.aborted) abort(); options.signal?.addEventListener("abort", abort, { once: true });
  let response: Response; let data: { error?: string };
  try { response = await fetch(path, { ...options, cache: "no-store", credentials: "same-origin", signal: controller.signal }); data = await response.json() as { error?: string }; }
  catch { throw new SettingsApiError("NETWORK_ERROR"); }
  finally { clearTimeout(timer); options.signal?.removeEventListener("abort", abort); }
  if (!response.ok) throw new SettingsApiError(data.error ?? "INTERNAL_ERROR", response.status);
  return data as T;
}
export const postSettings = <T,>(path: string, body: object) => settingsApi<T>(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
export function useResource<T>(path: string) {
  const [nonce, setNonce] = useState(0); const [state, setState] = useState<{ data: T | null; error: string; loading: boolean }>({ data: null, error: "", loading: true });
  useEffect(() => {
    const controller = new AbortController();
    void settingsApi<T>(path, { signal: controller.signal }).then((data) => { if (!controller.signal.aborted) setState({ data, error: "", loading: false }); }).catch((error: Error) => { if (!controller.signal.aborted) setState({ data: null, error: error.message, loading: false }); });
    return () => controller.abort();
  }, [path, nonce]);
  const refresh = useCallback(() => { setState((previous) => ({ ...previous, error: "", loading: true })); setNonce((value) => value + 1); }, []);
  return { ...state, refresh };
}
export function ResourceState({ loading, error, retry }: { loading: boolean; error: string; retry: () => void }) {
  return loading ? <Skeleton rows={4} /> : <DataState kind="error" title="Bilgiler alınamadı" action={<Button onClick={retry}>Yeniden dene</Button>}><p>{error}</p></DataState>;
}
export function SettingsNav({ permissions }: { permissions: readonly Permission[] }): React.JSX.Element {
  const pathname = usePathname();
  const tabs: { path: string; label: string; permission: Permission }[] = [
    { path: "/yonetim/ayarlar", label: "Mağaza bilgileri", permission: "providers.manage" }, { path: "/yonetim/ayarlar/baglantilar", label: "Bağlantılar", permission: "providers.manage" }, { path: "/yonetim/ayarlar/ekip", label: "Ekip ve yetkiler", permission: "staff.manage" }, { path: "/yonetim/ayarlar/sistem", label: "Sistem durumu", permission: "providers.manage" }, { path: "/yonetim/islem-gecmisi", label: "İşlem geçmişi", permission: "audit.read" },
  ];
  return <nav className="admin-settings-tabs" aria-label="Ayar bölümleri">{tabs.filter((tab) => permissions.includes(tab.permission)).map((tab) => <Link prefetch={false} key={tab.path} href={tab.path} aria-current={pathname === tab.path ? "page" : undefined}>{tab.label}</Link>)}<Link prefetch={false} href="/yonetim/giris?security=1">Hesap güvenliği</Link></nav>;
}
export function CriticalConfirmation({ command, title, summary, onClose, execute }: { command: object | null; title: string; summary: ReactNode; onClose: () => void; execute: (token: string) => Promise<void> }) {
  const [password, setPassword] = useState(""); const [code, setCode] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const close = () => { if (!busy) { setPassword(""); setCode(""); setError(""); onClose(); } };
  async function submit(event: FormEvent) {
    event.preventDefault(); if (busy || !command) return; setBusy(true); setError("");
    try { const grant = await postSettings<{ token: string }>("/api/admin/reauthenticate", { command, password, code: code.replaceAll(" ", "") }); await execute(grant.token); }
    catch (failure) { setError((failure as Error).message); }
    finally { setPassword(""); setCode(""); setBusy(false); }
  }
  return <Dialog open={!!command} title={title} onClose={close}><form className="admin-settings-form" onSubmit={submit} aria-busy={busy}>
    <div className="admin-critical-summary">{summary}</div><p>Bu değişiklik için parolanızı ve doğrulama uygulamanızdaki yeni kodu girin.</p>
    {error && <p className="admin-form-error" role="alert">{error}</p>}
    <TextField label="Mevcut parolanız" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required maxLength={128} />
    <TextField label="6 haneli doğrulama kodu" value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" pattern="[0-9 ]{6,12}" autoComplete="one-time-code" required maxLength={12} hint="Daha önce kullandığınız kod geçmez; yeni kodu bekleyin." />
    <div className="admin-form-actions"><Button onClick={close} disabled={busy}>Vazgeç</Button><Button variant="primary" type="submit" busy={busy}>{busy ? "Doğrulanıyor ve kaydediliyor…" : "Doğrula ve uygula"}</Button></div>
  </form></Dialog>;
}
export function useUnsavedChanges(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    const click = (event: MouseEvent) => {
      const link = (event.target as HTMLElement)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0 || link.href === window.location.href) return;
      if (!window.confirm("Kaydedilmemiş değişiklikler var. Bu sayfadan ayrılmak istiyor musunuz?")) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener("beforeunload", unload); document.addEventListener("click", click, true);
    return () => { window.removeEventListener("beforeunload", unload); document.removeEventListener("click", click, true); };
  }, [dirty]);
}
