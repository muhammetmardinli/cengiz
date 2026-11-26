"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import Image from "next/image";
import { Button, TextField } from "@cengiz/ui";
import { acceptedImageTypes, imageUploadError, maxProductImages, mediaEndpoint, validateImageSelection } from "./media-client";

import {MediaPicker,libraryCommand} from "./media-library";
type MediaItem = {
  id: string;
  assetId: string;
  status: string;
  role: "cover" | "gallery";
  position: number;
  altText: string;
  width: number | null;
  height: number | null;
  errorCode: string | null;
};

export function ProductMedia({ productId, canWrite }: { productId: string; canWrite: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [alt, setAlt] = useState("");
  const dragIndex = useRef<number | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function refresh() {
    const response = await fetch(mediaEndpoint(productId), { credentials: "same-origin" });
    if (!response.ok) throw new Error("Görseller yüklenemedi.");
    setItems((await response.json()).items);
  }
  useEffect(() => {
    void fetch(mediaEndpoint(productId), { credentials: "same-origin" }).then(async (response) => {
      if (!response.ok) throw new Error("Görseller yüklenemedi.");
      setItems((await response.json()).items);
    }).catch((error) => setMessage(error instanceof Error ? error.message : "Görseller yüklenemedi."));
  }, [productId]);
  async function upload(files: File[]) {
    if (!files.length || busy) return;
    const problem = validateImageSelection(files, items.length);
    if (problem) { setMessage(problem); return; }
    setBusy(true); setMessage("");
    try {
      for (const file of files) {
        const body = new FormData(); body.set("productId", productId); body.set("file", file); body.set("altText", alt);
        const response = await fetch(mediaEndpoint(productId), { method: "POST", body, credentials: "same-origin" });
        if (!response.ok) throw new Error(await imageUploadError(response, file.name));
      }
      setAlt(""); if (input.current) input.current.value = ""; await refresh(); setMessage("Görseller galeriye eklendi.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Görsel yüklenemedi."); }
    finally { setBusy(false); }
  }
  async function move(from: number, to: number) {
    if (from < 0 || to < 0 || to >= items.length) return;
    setBusy(true); setMessage("");
    try {
      const step = from < to ? 1 : -1;
      let current = [...items];
      for (let index = from; index !== to; index += step) {
        const item = current[index];
        const response = await fetch(`/api/media?productId=${encodeURIComponent(productId)}`, { method: "PATCH", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ mediaId: item.id, position: current[index + step].position }) });
        if (!response.ok) throw new Error("Görsel sırası kaydedilemedi.");
        current = (await response.json() as { items: MediaItem[] }).items;
      }
      if (current[0] && current[0].role !== "cover") {
        const response = await fetch(`/api/media?productId=${encodeURIComponent(productId)}`, { method: "PATCH", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ mediaId: current[0].id, role: "cover" }) });
        if (!response.ok) throw new Error("Kapak görseli güncellenemedi.");
        current = (await response.json() as { items: MediaItem[] }).items;
      }
      setItems(current);
    } catch (error) { setMessage((error as Error).message); await refresh(); }
    finally { setBusy(false); }
  }
  function drop(event: DragEvent, index?: number) {
    event.preventDefault(); setOver(false);
    if (event.dataTransfer.files.length) { void upload(Array.from(event.dataTransfer.files)); return; }
    if (dragIndex.current !== null && index !== undefined) void move(dragIndex.current, index);
    dragIndex.current = null;
  }
  async function remove(item: MediaItem) {
    if (!window.confirm("Görsel üründen ayrılacak. Kaynak dosya başka yerde kullanılıyorsa korunur. Devam edilsin mi?")) return;
    const response = await fetch(`/api/media?productId=${encodeURIComponent(productId)}&mediaId=${encodeURIComponent(item.id)}`, { method: "DELETE", credentials: "same-origin" });
    if (!response.ok) { setMessage("Görsel ayrılamadı."); return; }
    setItems((await response.json()).items);
  }
  return <section className="catalog-media-panel catalog-media-panel--first" aria-labelledby="media-title">
    <div className="catalog-panel-heading"><div><span className="catalog-section-kicker">Medya</span><h2 id="media-title">Ürün görselleri</h2><p>İlk sıradaki görsel kapaktır ve ürün listesinde gösterilir. Kartları sürükleyerek veya oklarla sıralayabilirsiniz.</p></div><span className="catalog-media-count">{items.length}/{maxProductImages}</span></div>
    {canWrite && <div className={`catalog-media-dropzone ${over ? "is-over" : ""}`} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(event) => drop(event)}><div className="catalog-dropzone-copy"><strong>Görselleri buraya sürükleyin</strong><span>JPEG, PNG veya WebP · en fazla 10 MB ve 40 milyon piksel</span></div><Button type="button" disabled={busy} onClick={() => input.current?.click()}>Görsel seç</Button><input ref={input} className="catalog-file-input" type="file" multiple accept={acceptedImageTypes.join(",")} disabled={busy} onChange={(event) => void upload(Array.from(event.target.files ?? []))} aria-label="Ürün görsellerini seç" /><div className="catalog-media-alt"><TextField label="Yeni görsellerin alt metni" value={alt} maxLength={250} onChange={(event) => setAlt(event.target.value)} /><small>İsteğe bağlıdır; erişilebilirlik ve arama için görseli kısa biçimde tarif edin.</small></div></div>}
    {canWrite&&<MediaPicker disabled={busy||items.length>=maxProductImages} onSelect={async a=>{setBusy(true);try{await libraryCommand({action:"attach",id:a.id,productId});await refresh();setMessage("Kütüphanedeki görsel ürüne bağlandı.");}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}}/>}
    {message && <p className="catalog-notice">{message}</p>}
    <div className="catalog-media-grid" aria-live="polite">
      {items.length === 0 && <p>Henüz görsel eklenmedi.</p>}
      {items.map((item, index) => <article className="catalog-media-card" key={item.id} tabIndex={0} draggable={canWrite && !busy} onDragStart={() => { dragIndex.current = index; }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => drop(event, index)} onDragEnd={() => { dragIndex.current = null; }} aria-label={`${item.role === "cover" ? "Kapak" : "Galeri"} görseli ${index + 1}`}>
        <div className="catalog-media-preview">{item.status === "ready" ? <Image src={`/api/media?assetId=${item.assetId}`} width={180} height={130} alt={item.altText || `${item.role === "cover" ? "Kapak" : "Galeri"} görseli`} unoptimized /> : <span>{item.status === "processing" ? "İşleniyor..." : `Hata: ${item.errorCode ?? "işleme"}`}</span>}</div>
        <strong>{item.role === "cover" ? "Kapak" : "Galeri"} · {index + 1}</strong>
        {canWrite && <div className="catalog-media-actions"><Button disabled={busy || index === 0} onClick={() => void move(index, index - 1)} aria-label="Görseli sola taşı">←</Button><Button disabled={busy || index === items.length - 1} onClick={() => void move(index, index + 1)} aria-label="Görseli sağa taşı">→</Button><Button disabled={busy || index === 0 && item.role === "cover"} onClick={() => void move(index, 0)}>Kapak yap</Button><Button disabled={busy} onClick={() => void remove(item)}>Kaldır</Button></div>}
      </article>)}
    </div>
    {items.length > 0 && <p className="catalog-muted">Klavye ile kartlar arasında gezebilir, ok düğmeleriyle sıralamayı değiştirebilirsiniz.</p>}
  </section>;
}
