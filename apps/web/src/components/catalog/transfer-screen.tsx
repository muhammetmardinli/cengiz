"use client";
import {DataTable} from "@cengiz/ui";
import { useState } from "react";
import { Button, Panel, SelectField } from "@cengiz/ui";

type Problem = { line: number; field: string; message: string };
type Preview = { fingerprint: string; rowCount: number; groupCount: number; problems: Problem[]; sample: { key: string; title: string; variants: number; action: string }[] };
type Applied = { applied: boolean; jobId: string; total: number; complete: number; failed: number; pending: number; errors: { line: number; key: string; code: string }[] };
type Export = { downloadUrl: string; expiresAt: string; rows: number };
type Job = { id: string; kind: string; state: string; result: Record<string, unknown>; createdAt: string };
const messages: Record<string, string> = { SLUG_TAKEN: "URL parçası başka bir üründe kullanılıyor.", SKU_TAKEN: "SKU başka bir üründe kullanılıyor.", PRODUCT_NOT_FOUND: "Güncellenecek ürün bulunamadı.", INSUFFICIENT_STOCK: "Stok, ayrılmış miktarın altına inemez.", MEDIA_NOT_READY: "Görsel bulunamadı veya işlenmesi tamamlanmadı.", CATEGORY_NOT_FOUND: "Kategori bulunamadı.", CSV_HEADER: "Şablon başlığı veya sütun sırası geçersiz.", CSV_SIZE: "Dosya boş veya 5 MB sınırından büyük.", CSV_ROWS: "En fazla 1000 veri satırı yükleyebilirsiniz.", CSV_CHANGED: "Önizlenen dosya değişti; tekrar önizleyin.", ORIGIN_FORBIDDEN: "İstek doğrulanamadı." };

export function TransferScreen({ canWrite, canExport, initialJobs }: { canWrite: boolean; canExport: boolean; initialJobs: Job[] }) {
  const [file, setFile] = useState<File | null>(null); const [preview, setPreview] = useState<Preview | null>(null); const [applied, setApplied] = useState<Applied | null>(null); const [download, setDownload] = useState<Export | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const [exportStatus, setExportStatus] = useState<"all" | "draft" | "published" | "archived">("all");
  const [jobs, setJobs] = useState(initialJobs);
  async function refreshJobs() { const response = await fetch("/api/catalog/transfers", { credentials: "same-origin" }); if (response.ok) setJobs((await response.json() as { items: Job[] }).items); }
  async function send(action: "preview" | "apply", fingerprint?: string) {
    if (!file) throw new Error("Önce bir CSV dosyası seçin.");
    const body = new FormData(); body.set("action", action); body.set("file", file); if (fingerprint) body.set("fingerprint", fingerprint);
    const response = await fetch("/api/catalog/transfers", { method: "POST", credentials: "same-origin", body }); const data = await response.json();
    if (!response.ok) throw new Error(messages[data.error] ?? data.error ?? "CSV işlemi tamamlanamadı."); return data;
  }
  async function inspect() { setBusy(true); setError(""); setPreview(null); setApplied(null); try { setPreview(await send("preview") as Preview); } catch (failure) { setError((failure as Error).message); } finally { setBusy(false); } }
  async function apply() {
    if (!preview || preview.problems.length) return; setBusy(true); setError("");
    try { let result = await send("apply", preview.fingerprint) as Applied; let attempts = 0; while (result.pending > 0 && attempts++ < 50) result = await send("apply", preview.fingerprint) as Applied; setApplied(result); await refreshJobs(); }
    catch (failure) { setError((failure as Error).message); } finally { setBusy(false); }
  }
  async function exportCsv() {
    setBusy(true); setError("");
    try { const response = await fetch("/api/catalog/transfers", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "export", status: exportStatus }) }); const data = await response.json(); if (!response.ok) throw new Error(messages[data.error] ?? "Dışa aktarma oluşturulamadı."); setDownload(data as Export); await refreshJobs(); }
    catch (failure) { setError((failure as Error).message); } finally { setBusy(false); }
  }
  return <><div className="admin-page-heading"><div><h1>İçe / dışa aktarma</h1><p>Ürünleri sürümlü CSV ile toplu yönetin; hataları uygulamadan önce inceleyin.</p></div></div>
    {error && <p role="alert" className="admin-form-error">{error}</p>}
    {canWrite && <Panel title="Ürünleri içe aktar"><div className="admin-settings-form"><p>Önce <a href="/api/catalog/transfers?template=1" download>CSV şablonunu indirin</a>. UTF-8, noktalı virgül ayırıcı ve TL fiyat için virgüllü ondalık kullanın. Ürün güncellemek için dışa aktarımdaki ürün kimliğini doldurun. Harici görsel URL’si yerine mağazaya yüklenmiş medya kimliği kullanın.</p><label className="ui-field">CSV dosyası<input type="file" accept=".csv,text/csv" disabled={busy} onChange={(event) => { setFile(event.target.files?.[0] ?? null); setPreview(null); setApplied(null); }} /></label><Button onClick={() => void inspect()} disabled={!file || busy}>Ön doğrula ve önizle</Button></div>
      {preview && <div className="catalog-transfer-result"><p><strong>{preview.rowCount} satır · {preview.groupCount} ürün</strong></p>{preview.problems.length ? <><p role="alert">Düzeltilecek {preview.problems.length} hata var; dosya uygulanmadı.</p><ul>{preview.problems.map((problem, index) => <li key={`${problem.line}-${index}`}>Satır {problem.line}, {problem.field}: {problem.message}</li>)}</ul></> : <><p>Ön doğrulama geçti. İlk ürünler:</p><ul>{preview.sample.map((item) => <li key={item.key}>{item.title} · {item.variants} SKU · {item.action === "create" ? "Yeni" : "Güncelleme"}</li>)}</ul><Button variant="primary" disabled={busy} onClick={() => void apply()}>{busy ? "Uygulanıyor…" : "Aktarımı uygula"}</Button></>}</div>}
      {applied && <div className="catalog-transfer-result" role="status"><p>İş {applied.jobId}: {applied.complete}/{applied.total} ürün tamamlandı, {applied.failed} hata.</p>{applied.errors.length > 0 && <ul>{applied.errors.map((entry) => <li key={`${entry.key}-${entry.line}`}>Satır {entry.line} ({entry.key}): {messages[entry.code] ?? entry.code}</li>)}</ul>}{applied.failed > 0 && <Button onClick={() => void apply()} disabled={busy}>Hatalı satırları yeniden dene</Button>}</div>}
    </Panel>}
    {canExport && <Panel title="Ürünleri dışa aktar"><p>CSV yalnızca yetkili hesap için, özel depoda hazırlanır. İndirme bağlantısı 10 dakika geçerlidir; oturum yeniden doğrulanır.</p><div className="catalog-actions"><SelectField label="Ürün durumu" value={exportStatus} onChange={(event) => { setExportStatus(event.target.value as typeof exportStatus); setDownload(null); }}><option value="all">Tüm durumlar</option><option value="draft">Taslak</option><option value="published">Yayında</option><option value="archived">Arşiv</option></SelectField><Button onClick={() => void exportCsv()} disabled={busy}>CSV hazırla</Button></div>{download && <p role="status">{download.rows} varyant hazır. <a href={download.downloadUrl} download>CSV dosyasını indir</a> · Bağlantı {new Date(download.expiresAt).toLocaleTimeString("tr-TR", { timeZone: "Europe/Istanbul" })}’e kadar geçerli.</p>}</Panel>}
    <Panel title="Son aktarım işleri"><p>İş kayıtları sayfa yenilense de korunur. İçe aktarma dosyasını yeniden seçip uyguladığınızda tamamlanan ürünler atlanır.</p><DataTable caption="Aktarım işleri" rows={jobs} rowKey={r=>r.id} columns={[{id:'kind',title:'Tür',cell:r=>r.kind==='import'?'İçe aktarma':'Dışa aktarma'},{id:'time',title:'Oluşturulma',cell:r=>new Date(r.createdAt).toLocaleString('tr-TR')},{id:'status',title:'Durum',cell:r=>r.state==='complete'?'Tamamlandı':r.state==='failed'?'Hata var':'Devam ediyor'},{id:'result',title:'Sonuç',cell:r=>r.kind==='import'?`${r.result.complete??0}/${r.result.total??0} ürün`:`${r.result.rows??0} varyant`}]}/></Panel>
  </>;
}
