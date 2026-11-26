"use client";
import {AdminListTable} from "@/components/admin-list-table";
import {DataTable} from "@cengiz/ui";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, DataState, Panel } from "@cengiz/ui";

type Message = { message: { id: string; kind: string; body: string; authorRef: string; createdAt: Date }; delivery: string | null; error: string | null };
type Ticket = { id: string; subject: string; status: string; orderId: string | null; profile: { id: string; name: string; email: string } | null; messages: Message[] };
type Privacy = { id: string; subjectRef: string; requestRef: string; status: string; receivedAt: Date };
export function SupportScreen({ tickets, privacy, selectedId, canWrite, canExport }: { tickets: Ticket[]; privacy: Privacy[]; selectedId?: string; canWrite: boolean; canExport: boolean }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const errors: Record<string, string> = { CUSTOMER_NOT_FOUND: "Müşteri bulunamadı.", ORDER_OWNER_MISMATCH: "Sipariş seçilen müşteriye ait değil.", TICKET_NOT_FOUND: "Talep bulunamadı.", TICKET_RESOLVED: "Çözülmüş talep yeniden açılmalı.", RECIPIENT_NOT_FOUND: "Yanıt alıcısı bulunamadı.", REPLY_DAILY_LIMIT: "Bu talep için günlük yanıt sınırına ulaşıldı.", REPLY_NOT_DELIVERED: "Yanıt teslim edilmeden talep kapatılamaz.", REQUEST_NOT_ACTIVE: "Hak talebi etkin değil.", GUEST_ONLY: "Bu işlem yalnız misafir profilde uygulanır.", ORDER_RETENTION_REVIEW_REQUIRED: "Sipariş geçmişi için manuel inceleme gerekiyor.", SUPPORT_RETENTION_REVIEW_REQUIRED: "Destek geçmişi için manuel inceleme gerekiyor." };
  const selected = tickets.find(x => x.id === selectedId) ?? tickets[0];
  async function send(value: Record<string, string>) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/support/admin", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(value) });
      const result = await response.json() as { id?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? "İşlem tamamlanamadı");
      router.refresh(); if (value.action === "create" && result.id) router.push(`/yonetim/destek?id=${result.id}`);
    } catch (failure) { setError(failure instanceof Error ? errors[failure.message] ?? "İşlem tamamlanamadı." : "İşlem tamamlanamadı."); }
    finally { setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>, action: string, extras: Record<string, string> = {}) {
    event.preventDefault(); const form = event.currentTarget; const entries = Object.fromEntries(new FormData(form).entries());
    void send({ ...Object.fromEntries(Object.entries(entries).filter(([, value]) => String(value).trim()).map(([key, value]) => [key, String(value)])), ...extras, action });
    if (action === "message") form.reset();
  }
  return <div className="support-page"><div className="admin-page-heading"><div><h1>Destek ve hak talepleri</h1><p>Yanıt teslimi, iç notlar ve çözüm durumu ayrı izlenir.</p></div></div>
    {error && <p role="alert" className="admin-connection-warning">{error}</p>}
    <div className="support-grid">
      <Panel title={`Destek talepleri (${tickets.length})`}><DataTable caption="Destek talepleri" rows={tickets} rowKey={r=>r.id} onComplete={()=>router.refresh()} bulkActions={canWrite?['resolved','open'].map(status=>({id:status,label:status==='resolved'?'Seçilenleri kapat':'Seçilenleri yeniden aç',eligible:(r:Ticket)=>status==='open'?r.status==='resolved':r.status!=='resolved',run:async(r:Ticket)=>{const response=await fetch('/api/support/admin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'status',ticketId:r.id,status})});if(!response.ok){const d=await response.json();throw Error(errors[d.error]??'İşlem tamamlanamadı.');}}})):[]} columns={[
 {id:'subject',title:'Konu',cell:r=><Link href={'/yonetim/destek?id='+r.id}>{r.subject}</Link>},
 {id:'customer',title:'Müşteri',cell:r=>r.profile?.name??'Müşteri yok'},
 {id:'status',title:'Durum',cell:r=>({open:'Açık',resolved:'Çözüldü',answered:'Yanıtlandı'}[r.status]??r.status)}
 ]}/>
 </Panel>
      <Panel title={selected?.subject ?? "Talep seçin"}>{selected ? <><p>{selected.profile ? <Link href={`/yonetim/musteriler/${selected.profile.id}`}>{selected.profile.name} · {selected.profile.email}</Link> : "Müşteri eşleşmesi yok"}{selected.orderId && <> · <Link href={`/yonetim/siparisler?id=${selected.orderId}`}>Sipariş</Link></>}</p>
        <ol>{selected.messages.map(({ message, delivery, error: deliveryError }) => <li key={message.id}><strong>{message.kind === "note" ? "İç not" : message.kind === "reply" ? "Yanıt" : "Müşteri"}</strong> · {new Date(message.createdAt).toLocaleString("tr-TR")}<p style={{ whiteSpace: "pre-wrap" }}>{message.body}</p>{message.kind === "reply" && <small>Teslim: {delivery ?? "kuyrukta"}{deliveryError ? ` (${deliveryError})` : ""}</small>}</li>)}</ol>
        {canWrite && selected.status !== "resolved" && <><form onSubmit={event => submit(event, "message", { ticketId: selected.id })}><label>Yanıt / iç not<select name="kind" defaultValue="reply"><option value="reply">Müşteriye yanıt</option><option value="note">İç not</option></select></label><label>Metin<textarea name="body" required maxLength={5000} rows={5} /></label><Button type="submit" disabled={busy}>Kaydet</Button></form><p>Yanıt yalnız teslim doğrulanınca “yanıtlandı” görünür.</p></>}
        {canWrite && <div style={{ display: "flex", gap: 8 }}>{selected.status !== "resolved" ? <Button disabled={busy} onClick={() => void send({ action: "status", ticketId: selected.id, status: "resolved" })}>Çözüldü olarak kapat</Button> : <Button disabled={busy} onClick={() => void send({ action: "status", ticketId: selected.id, status: "open" })}>Yeniden aç</Button>}</div>}</> : <DataState title="Talep seçin" />}</Panel>
    </div>
    {canWrite && <Panel title="Müşteri adına talep aç"><form onSubmit={event => submit(event, "create")}><label>Müşteri kimliği<input name="profileId" type="text" required placeholder="Müşteri kaydındaki UUID" /></label><label>Sipariş kimliği (isteğe bağlı)<input name="orderId" type="text" /></label><label>Konu<input name="subject" required minLength={3} maxLength={160} /></label><label>İlk iç not<textarea name="body" required maxLength={5000} rows={3} /></label><Button type="submit" disabled={busy}>Talep aç</Button></form></Panel>}
    <Panel title={`Hak talepleri (${privacy.length})`}>{canWrite && <form onSubmit={event => submit(event, "privacy-create")}><label>Müşteri kimliği<input name="profileId" required /></label><Button type="submit" disabled={busy}>Hak talebi kaydet</Button></form>}{privacy.length ? <AdminListTable caption="Hak talepleri"><table><thead><tr><th>Müşteri</th><th>Referans</th><th>Durum</th><th>Tarih</th><th>İşlemler</th></tr></thead><tbody>{privacy.map(request => <tr key={request.id}><td>{request.subjectRef}</td><td>{request.requestRef}</td><td>{request.status}</td><td>{new Date(request.receivedAt).toLocaleString("tr-TR")}</td><td> {canExport && <a href={`/api/support/export?id=${request.id}`}>Sınırlı veri çıktısı</a>} {canWrite && request.status !== "resolved" && <><Button disabled={busy} onClick={() => void send({ action: "privacy", id: request.id, status: "reviewing" })}>İncelemede</Button><Button disabled={busy} onClick={() => void send({ action: "privacy", id: request.id, status: "resolved" })}>Çözüldü</Button><Button disabled={busy} onClick={() => void send({ action: "anonymize", id: request.id })}>Uygunsa misafiri anonimleştir</Button>{request.subjectRef.startsWith("customer:") && <Button disabled={busy} onClick={() => void send({ action: "withdraw", profileId: request.subjectRef.slice(9) })}>Pazarlama iznini geri çek</Button>}</>}</td></tr>)}</tbody></table></AdminListTable> : <DataState title="Hak talebi yok" />}</Panel>
  </div>;
}
