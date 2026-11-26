"use client";

import { useEffect, useRef, useState, type Dispatch, type DragEvent, type SetStateAction } from "react";
import { Button } from "@cengiz/ui";
import { acceptedImageTypes, maxProductImages, validateImageSelection } from "./media-client";

export type DraftImage = { id: string; file: File; preview: string; altText: string };

export function DraftProductMedia({ items, setItems, disabled, uploadedIds = [], reservedCount=0 }: { items: DraftImage[]; setItems: Dispatch<SetStateAction<DraftImage[]>>; disabled: boolean; uploadedIds?: string[];reservedCount?:number }) {
  const input = useRef<HTMLInputElement>(null);
  const dragIndex = useRef<number | null>(null);
  const urls = useRef<string[]>([]);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  useEffect(() => () => { urls.current.forEach((url) => URL.revokeObjectURL(url)); }, []);
  function add(files: FileList | File[]) {
    const incoming = Array.from(files);
    const problem = validateImageSelection(incoming, items.length+reservedCount);
    if (problem) { setError(problem); return; }
    setError("");
    setItems((current) => [...current, ...incoming.map((file) => { const preview = URL.createObjectURL(file); urls.current.push(preview); return { id: crypto.randomUUID(), file, preview, altText: "" }; })]);
    if (input.current) input.current.value = "";
  }
  function move(from: number, to: number) {
    if (from < 0 || to < 0 || to >= items.length || from === to) return;
    setItems((current) => { const next = [...current]; const [item] = next.splice(from, 1); next.splice(to, 0, item); return next; });
  }
  function drop(event: DragEvent, index?: number) {
    event.preventDefault(); setOver(false);
    if (event.dataTransfer.files.length) { add(event.dataTransfer.files); return; }
    if (dragIndex.current !== null && index !== undefined) move(dragIndex.current, index);
    dragIndex.current = null;
  }
  return <section className="catalog-media-panel catalog-media-panel--first" aria-labelledby="draft-media-title">
    <div className="catalog-panel-heading"><div><span className="catalog-section-kicker">1. adım</span><h2 id="draft-media-title">Ürün görselleri</h2><p>İlk görsel kapak olur. Yüklemeden önce önizleyebilir, sıralayabilir ve alt metin ekleyebilirsiniz.</p></div><span className="catalog-media-count">{items.length+reservedCount}/{maxProductImages}</span></div>
    <div className={`catalog-media-dropzone ${over ? "is-over" : ""}`} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(event) => drop(event)}>
      <div className="catalog-dropzone-copy"><strong>Görselleri buraya sürükleyin</strong><span>JPEG, PNG veya WebP · görsel başına en fazla 10 MB</span></div>
      <Button type="button" disabled={disabled} onClick={() => input.current?.click()}>Görsel seç</Button>
      <input ref={input} id="draft-media-input" className="catalog-file-input" type="file" accept={acceptedImageTypes.join(",")} multiple disabled={disabled} aria-label="Ürün görsellerini seç" onChange={(event) => { if (event.target.files) add(event.target.files); }} />
    </div>
    {error && <p role="alert" className="admin-form-error">{error}</p>}
    {items.length > 0 && <div className="catalog-media-grid">{items.map((item, index) => <article className="catalog-media-card" key={item.id} draggable={!disabled && !uploadedIds.length} onDragStart={() => { dragIndex.current = index; }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => drop(event, index)} onDragEnd={() => { dragIndex.current = null; }}>
      {/* Blob previews are browser-local and never sent to Next image optimization. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="catalog-media-preview"><img src={item.preview} alt={item.altText || `${index + 1}. görsel önizlemesi`} /></div>
      <strong>{index === 0 ? "Kapak" : `Görsel ${index + 1}`} {uploadedIds.includes(item.id) ? "· Yüklendi" : ""}</strong>
      <label className="catalog-image-alt">Alt metin<input value={item.altText} maxLength={250} disabled={disabled || uploadedIds.includes(item.id)} onChange={(event) => setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, altText: event.target.value } : entry))} /></label>
      <div className="catalog-media-actions"><button type="button" aria-label={`${index + 1}. görseli sola taşı`} disabled={disabled || !!uploadedIds.length || index === 0} onClick={() => move(index, index - 1)}>←</button><button type="button" aria-label={`${index + 1}. görseli sağa taşı`} disabled={disabled || !!uploadedIds.length || index === items.length - 1} onClick={() => move(index, index + 1)}>→</button><button type="button" disabled={disabled || uploadedIds.includes(item.id)} onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}>Kaldır</button></div>
    </article>)}</div>}
    <p className="catalog-muted">Sıralama düğmeleri klavyeyle de kullanılabilir. Görseller kaydetmeden önce yalnızca bu tarayıcıda bekler.</p>
  </section>;
}
