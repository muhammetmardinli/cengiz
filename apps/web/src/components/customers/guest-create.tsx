"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, TextField } from "@cengiz/ui";
export function GuestCreate() {
  const router = useRouter(); const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(""); try { const response = await fetch("/api/customers/admin", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "guest.create", guest: { name, email } }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error ?? "Kayıt oluşturulamadı"); router.push(`/yonetim/musteriler/${data.id}`); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } };
  return <form onSubmit={submit} className="customer-filter"><TextField label="Ad veya kayıt etiketi" value={name} maxLength={160} onChange={(e) => setName(e.target.value)} /><TextField label="E-posta" type="email" value={email} maxLength={254} onChange={(e) => setEmail(e.target.value)} /><Button type="submit" variant="primary" busy={busy}>Misafir kaydı ekle</Button>{error && <p role="alert">{error}</p>}<p>Bu işlem e-postayı doğrulamaz, üyelik veya pazarlama izni oluşturmaz.</p></form>;
}
