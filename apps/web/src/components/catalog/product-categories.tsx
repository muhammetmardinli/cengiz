"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, DataState, Panel } from "@cengiz/ui";
import { useResource } from "@/components/settings/common";
import { groupingPost, type CategoryRow } from "./grouping-common";
type Assigned = { categoryId: string; primary: boolean };
export function ProductCategories({ productId, version, canWrite, dirty }: { productId: string; version: number; canWrite: boolean; dirty: boolean }) {
  const router = useRouter(); const catalog = useResource<{ items: CategoryRow[] }>("/api/grouping/categories"); const assigned = useResource<{ items: Assigned[] }>(`/api/grouping/product-categories?productId=${productId}`);
  const [selection, setSelection] = useState<string[] | null>(null); const [primary, setPrimary] = useState<string | null | undefined>(undefined); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [saved, setSaved] = useState(false);
  const ids = selection ?? assigned.data?.items.map((row) => row.categoryId) ?? []; const selectedPrimary = primary === undefined ? assigned.data?.items.find((row) => row.primary)?.categoryId ?? null : primary;
  async function save() {
    if (busy || dirty) return; setBusy(true); setError("");
    try { await groupingPost({ action: "category.assign", productId, productVersion: version, categoryIds: ids, primaryId: selectedPrimary && ids.includes(selectedPrimary) ? selectedPrimary : null }); setSaved(true); router.refresh(); assigned.refresh(); }
    catch (failure) { setError((failure as Error).message); } finally { setBusy(false); }
  }
  return <Panel title="Kategoriler" action={<Link href="/yonetim/kategoriler">Kategorileri yönet</Link>}><p>Birincil kategori ürünün sınıflandırma bağlantısıdır; kategori yayını müşteri menüsüne otomatik eklenmez.</p>{catalog.loading || assigned.loading ? <p>Yükleniyor…</p> : catalog.error || assigned.error ? <DataState kind="error" title="Kategori bilgileri alınamadı" action={<Button onClick={() => { catalog.refresh(); assigned.refresh(); }}>Yeniden dene</Button>} /> : catalog.data!.items.length === 0 ? <DataState title="Henüz kategori yok" /> : <fieldset disabled={!canWrite || busy} className="catalog-fieldset"><legend>Kategori bağlantıları</legend>{catalog.data!.items.map((row) => <div key={row.id} className="catalog-actions"><label><input type="checkbox" checked={ids.includes(row.id)} onChange={(e) => { setSelection(e.target.checked ? [...ids, row.id] : ids.filter((id) => id !== row.id)); setSaved(false); }} />{row.name} · {row.status}</label><label><input type="radio" name="primary-category" checked={selectedPrimary === row.id} disabled={!ids.includes(row.id)} onChange={() => { setPrimary(row.id); setSaved(false); }} />Birincil</label></div>)}<div className="catalog-actions"><Button disabled={dirty || busy} onClick={save} variant="primary">Kategorileri kaydet</Button>{dirty && <small>Önce ürün formundaki değişiklikleri kaydedin.</small>}</div>{error && <p role="alert" className="admin-form-error">{error}</p>}{saved && <p role="status">Kategori bağlantıları kaydedildi.</p>}</fieldset>}</Panel>;
}
