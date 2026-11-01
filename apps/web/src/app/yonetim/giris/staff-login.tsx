"use client";

import { useCallback, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./staff-login.module.css";
import { useLoginInitialization, type LoginEntry } from "./use-login-initialization";

type Mode = "loading" | "login" | "activate" | "enroll" | "totp" | "recovery" | "codes" | "forgot" | "reset" | "account";
type Identity = { name: string; role: string };
type SessionItem = { id: string; current: boolean; createdAt: string; expiresAt: string; device: string | null };
const errors: Record<string, string> = {
  AUTHENTICATION_FAILED: "Giriş bilgileri veya doğrulama kodu doğrulanamadı.", MFA_CODE_REUSED: "Bu doğrulama kodu kullanıldı. Uygulamadaki yeni kodu bekleyin.",
  RATE_LIMITED: "Çok fazla deneme yapıldı. Bir süre bekleyip yeniden deneyin.", INVITATION_INVALID: "Etkinleştirme bağlantısı geçersiz, kullanılmış veya süresi dolmuş.",
  INVALID_INPUT: "Alanları kontrol edin. Parolanız en az 12 karakter olmalı.", MFA_REQUIRED: "Yönetici erişimi için iki aşamalı doğrulamayı tamamlayın.",
};

async function api(path: string, body?: object) {
  const response = await fetch(path, { method: body ? "POST" : "GET", headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store", credentials: "same-origin" });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "INTERNAL_ERROR");
  return data;
}

export function StaffLogin() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("loading");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [code, setCode] = useState("");
  const [token, setToken] = useState(""); const [secret, setSecret] = useState(""); const [codes, setCodes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const [identity, setIdentity] = useState<Identity | null>(null); const [sessions, setSessions] = useState<SessionItem[]>([]);

  const showAccount = useCallback(async () => {
    const person = await api("/api/admin/session") as Identity;
    if (new URL(window.location.href).searchParams.get("security") !== "1") { router.replace("/yonetim"); router.refresh(); return; }
    setIdentity(person); setPassword(""); setCode(""); setSecret(""); setCodes([]);
    setSessions(await api("/api/admin/sessions") as SessionItem[]); setMode("account");
  }, [router]);
  const enter = useCallback((entry: LoginEntry) => { setToken(entry.token); setMode(entry.mode); }, []);
  const showLogin = useCallback(() => setMode("login"), []);
  useLoginInitialization(enter, showAccount, showLogin);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return; setBusy(true); setError(""); setNotice("");
    try {
      if (mode === "activate") {
        await api("/api/admin/invitations/accept", { token, password }); setToken(""); setPassword(""); setMode("login"); setNotice("Hesabınız etkinleşti. E-posta ve parolanızla giriş yaparak doğrulama uygulamanızı kurun.");
      } else if (mode === "login") {
        const result = await api("/api/auth/sign-in/email", { email, password });
        if (result.twoFactorRedirect) { setPassword(""); setMode("totp"); }
        else { setMode("enroll"); }
      } else if (mode === "enroll") {
        const result = await api("/api/auth/two-factor/enable", { password });
        setSecret(new URL(result.totpURI).searchParams.get("secret") ?? ""); setCodes(result.backupCodes); setPassword(""); setCode(""); setMode("totp");
      } else if (mode === "totp" || mode === "recovery") {
        await api(`/api/auth/two-factor/${mode === "totp" ? "verify-totp" : "verify-backup-code"}`, { code: code.replaceAll(" ", "") }); setCode("");
        if (codes.length) { setSecret(""); setMode("codes"); } else await showAccount();
      } else if (mode === "forgot") {
        await api("/api/auth/request-password-reset", { email, redirectTo: `${window.location.origin}/yonetim/giris` });
        setNotice("Uygun bir hesap varsa parola yenileme bağlantısı hazırlandı.");
      } else if (mode === "reset") {
        await api("/api/auth/reset-password", { token, newPassword: password }); setPassword(""); setToken(""); setMode("login"); setNotice("Parolanız yenilendi; önceki oturumlar kapatıldı. Yeniden giriş yapın.");
      }
    } catch (failure) { setError(errors[(failure as Error).message] ?? "İşlem tamamlanamadı. Yeniden deneyin."); }
    finally { setBusy(false); }
  }
  const changeMode = (next: Mode) => { setError(""); setNotice(""); setCode(""); setMode(next); };
  async function logout() {
    setBusy(true); setError("");
    try { await api("/api/auth/sign-out", {}); setIdentity(null); setSessions([]); setMode("login"); }
    catch { setError("Çıkış tamamlanamadı. Yeniden deneyin."); } finally { setBusy(false); }
  }
  async function revoke(id: string) {
    setBusy(true); setError("");
    try { await api("/api/admin/sessions/revoke", { id }); const target = sessions.find((entry) => entry.id === id); if (target?.current) { setIdentity(null); setSessions([]); setMode("login"); } else setSessions(await api("/api/admin/sessions") as SessionItem[]); }
    catch { setError("Oturum kapatılamadı. Yeniden giriş yapmanız gerekebilir."); } finally { setBusy(false); }
  }
  const titles: Record<Mode, string> = { loading: "Oturum kontrol ediliyor", login: "Yönetici girişi", activate: "İlk parolanızı oluşturun", enroll: "Hesabınızı güvenceye alın", totp: "Doğrulama kodu", recovery: "Kurtarma kodu", codes: "Kurtarma kodlarını saklayın", forgot: "Parolanızı yenileyin", reset: "Yeni parolanızı belirleyin", account: "Hesap güvenliği" };
  return <main className={styles.page}><section className={styles.card} aria-busy={busy}>
    <Link className={styles.brand} href="/">M<span>Mağaza Yönetimi</span></Link>
    <p className={styles.eyebrow}>YETKİLİ ERİŞİM</p><h1>{titles[mode]}</h1>
    {mode === "login" && <p>Mağazanızı yönetmek için hesabınıza giriş yapın.</p>}
    {mode === "activate" && <p>Davetinizi tamamlamak için bundan sonra girişte kullanacağınız yeni parolayı belirleyin.</p>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    {mode === "loading" && <p role="status">Lütfen bekleyin…</p>}
    {!["loading", "account", "codes"].includes(mode) && <form onSubmit={submit}>
      {(mode === "login" || mode === "forgot") && <label>E-posta<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} /></label>}
      {["login", "activate", "enroll", "reset"].includes(mode) && <label>{mode === "enroll" ? "Mevcut parolanız" : mode === "activate" || mode === "reset" ? "Yeni parola" : "Parola"}<input type="password" autoComplete={mode === "activate" || mode === "reset" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={mode === "login" ? 1 : 12} maxLength={128} />{(mode === "activate" || mode === "reset") && <small>En az 12 karakterlik, yalnız bu hesapta kullandığınız bir parola seçin.</small>}</label>}
      {mode === "enroll" && <p>Doğrulama uygulamanıza ekleyeceğiniz gizli anahtarı hazırlamak için parolanızı doğrulayın.</p>}
      {mode === "totp" && <>
        {secret && <div className={styles.secret}><p>Doğrulama uygulamanızda yeni hesap ekleyip bu anahtarı girin. Tür: zamana dayalı.</p><code>{secret}</code></div>}
        <label>6 haneli doğrulama kodu<input value={code} onChange={(event) => setCode(event.target.value)} autoComplete="one-time-code" inputMode="numeric" pattern="[0-9 ]{6,12}" required maxLength={12} /></label>
      </>}
      {mode === "recovery" && <label>Kurtarma kodu<input value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" required maxLength={64} /><small>Her kurtarma kodu yalnız bir kez kullanılabilir.</small></label>}
      <button className={styles.primary} disabled={busy} type="submit">{busy ? "İşlem sürüyor…" : mode === "login" ? "Giriş yap" : mode === "enroll" ? "Anahtarı hazırla" : mode === "forgot" ? "Yenileme bağlantısı iste" : mode === "activate" ? "Parolamı oluştur" : mode === "reset" ? "Parolayı yenile" : "Doğrula"}</button>
    </form>}
    {mode === "login" && <button className={styles.link} onClick={() => changeMode("forgot")} disabled={busy}>Parolamı unuttum</button>}
    {mode === "login" && <p className={styles.setupHelp}>İlk girişiniz mi? Önce davet bağlantısını açıp hesabınızın ilk parolasını oluşturun.</p>}
    {mode === "totp" && !secret && <button className={styles.link} onClick={() => changeMode("recovery")} disabled={busy}>Kurtarma kodu kullan</button>}
    {mode === "recovery" && <button className={styles.link} onClick={() => changeMode("totp")} disabled={busy}>Doğrulama uygulamasını kullan</button>}
    {mode === "forgot" && <button className={styles.link} onClick={() => changeMode("login")} disabled={busy}>Girişe dön</button>}
    {mode === "codes" && <><p>Bu kodlar doğrulama uygulamanıza erişemediğinizde hesabınızı kurtarır. Güvenli bir yere kaydedin; başkalarıyla paylaşmayın.</p><pre className={styles.codes}>{codes.join("\n")}</pre><button className={styles.primary} onClick={() => { setBusy(true); void showAccount().catch(() => setError("Oturum doğrulanamadı.")).finally(() => setBusy(false)); }} disabled={busy}>Kodları kaydettim, devam et</button></>}
    {mode === "account" && identity && <><p><strong>{identity.name}</strong> · {{ owner: "Sahip", admin: "Admin", manager: "Müdür", employee: "Eleman" }[identity.role]}</p><p className={styles.notice}>Hesabınız ve iki aşamalı doğrulama hazır.</p><Link href="/yonetim">Yönetim panelini aç</Link><h2>Açık oturumlar</h2><ul className={styles.sessions}>{sessions.map((entry) => <li key={entry.id}><div><strong>{entry.current ? "Bu oturum" : "Diğer oturum"}</strong><small>{entry.device ?? "Bilinmeyen cihaz"}</small><small>{new Date(entry.createdAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</small></div><button className={styles.link} disabled={busy} onClick={() => void revoke(entry.id)}>Kapat</button></li>)}</ul><button className={styles.primary} disabled={busy} onClick={() => void logout()}>Çıkış yap</button></>}
    <footer>Güvenli yönetim · İki aşamalı doğrulama</footer>
  </section></main>;
}
