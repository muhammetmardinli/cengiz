"use client";
import {ProductBulkActions} from "./product-bulk";
import type {BulkSelection} from "@cengiz/catalog/contracts";
import { productSortColumns, productSortLabels, productSortLink } from "./product-sort";
import React, { useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Badge, Button, DataState, DataTable, Panel, SelectField, TextField, buttonClass, formatTry as formatMoney } from "@cengiz/ui";
import { parseMoney, moneyInput, statusLabels, type ProductList } from "@cengiz/catalog/contracts";
import type { CategoryRow, CollectionRow } from "./grouping-common";
export function ProductListScreen({ initial, categories, collections, canWrite, queryString }: { initial: ProductList; categories: CategoryRow[]; collections: CollectionRow[]; canWrite: boolean; queryString: string }) {
  const router = useRouter(); const [error, setError] = useState(""); const query = initial.query;
  const [selection,setSelection]=useState<BulkSelection>({kind:"ids",items:[]});
  const isSelected=(id:string)=>selection.kind==="ids"?selection.items.some(i=>i.id===id):!selection.excludeIds.includes(id);
  const allPage=initial.items.length>0&&initial.items.every(r=>isSelected(r.id)),somePage=initial.items.some(r=>isSelected(r.id));
  function toggleRow(id:string,version:number,checked:boolean){setSelection(s=>s.kind==="ids"?{kind:"ids",items:checked?[...s.items.filter(i=>i.id!==id),{id,version}]:s.items.filter(i=>i.id!==id)}:{...s,excludeIds:checked?s.excludeIds.filter(i=>i!==id):[...s.excludeIds,id]});}
  function togglePage(checked:boolean){setSelection(s=>s.kind==="ids"?{kind:"ids",items:[...s.items.filter(i=>!initial.items.some(r=>r.id===i.id)),...(checked?initial.items.map(r=>({id:r.id,version:r.version})):[])]}:{...s,excludeIds:checked?s.excludeIds.filter(i=>!initial.items.some(r=>r.id===i)):[...new Set([...s.excludeIds,...initial.items.map(r=>r.id)])]});}
  const returnTo = `/yonetim/urunler${queryString ? `?${queryString}` : ""}`;
  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget); const params = new URLSearchParams();
    try { for (const key of ["q", "status", "size", "sort", "brand", "tag", "stock"]) params.set(key, String(data.get(key))); for (const key of ["categoryId", "collectionId"]) { const id = String(data.get(key) ?? ""); if (id) params.set(key, id); } for (const key of ["min", "max"]) { const value = String(data.get(key) ?? ""); if (value.trim()) params.set(key, parseMoney(value)); } setError(""); router.push(`/yonetim/urunler?${params}`); }
    catch { setError("Fiyatları 1234,56 veya 1.234,56 biçiminde girin."); }
  }
  const columnSort=(column:keyof typeof productSortColumns)=>{const state=productSortLink(queryString,query.sort,column);return {sort:state.direction,onSort:()=>router.push(state.href)};};
  const pageUrl = (page: number) => { const params = new URLSearchParams(queryString); params.set("page", String(page)); return `/yonetim/urunler?${params}`; };
  return <>
    <div className="admin-page-heading"><div><h1>Ürünler</h1><p>Ürünlerinizi, fiyatlarını ve satılabilir seçeneklerini yönetin.</p></div>{canWrite && <Link className={buttonClass("primary")} href={`/yonetim/urunler/yeni?returnTo=${encodeURIComponent(returnTo)}`}>Ürün ekle</Link>}</div>
    <Panel title="Ürün kataloğu"><form className="catalog-filter-form" onSubmit={filter}><div className="catalog-filter-primary">
      <TextField label="Ürün, SKU veya barkod ara" name="q" defaultValue={query.q} maxLength={100} />
      <SelectField label="Durum" name="status" defaultValue={query.status}><option value="all">Tümü</option>{Object.entries(statusLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</SelectField>
      <SelectField label="Kategori" name="categoryId" defaultValue={query.categoryId ?? ""}><option value="">Tüm kategoriler</option>{categories.map((row) => <option value={row.id} key={row.id}>{row.name}</option>)}</SelectField></div>
      <details className="catalog-filter-details" open={Boolean(query.brand || query.tag || query.stock!=="all" || query.collectionId || query.min || query.max || query.sort !== "updated_desc" || query.size !== "25")}><summary>Diğer filtreler ve sıralama</summary><div className="catalog-filters"><SelectField label="Koleksiyon" name="collectionId" defaultValue={query.collectionId ?? ""}><option value="">Tüm koleksiyonlar</option>{collections.map((row) => <option value={row.id} key={row.id}>{row.name}</option>)}</SelectField>
      <TextField label="Marka içerir" name="brand" defaultValue={query.brand} maxLength={100}/><TextField label="Etiket" name="tag" defaultValue={query.tag} maxLength={40}/><SelectField label="Stok koşulu" name="stock" defaultValue={query.stock}><option value="all">Tüm stoklar</option><option value="available">Stokta olanlar</option><option value="out">Stoğu tükenenler</option></SelectField>
      <TextField label="En az fiyat (TL, KDV dahil)" name="min" defaultValue={moneyInput(query.min)} inputMode="decimal" /><TextField label="En çok fiyat (TL, KDV dahil)" name="max" defaultValue={moneyInput(query.max)} inputMode="decimal" />
      <SelectField label="Sıralama" name="sort" defaultValue={query.sort}>{Object.entries(productSortLabels).map(([value,label])=><option value={value} key={value}>{label}</option>)}</SelectField>
      <SelectField label="Sayfadaki kayıt" name="size" defaultValue={query.size}><option value="25">25</option><option value="50">50</option></SelectField></div></details><div className="catalog-filter-actions"><Button type="submit" variant="primary">Filtrele</Button><Link href="/yonetim/urunler">Temizle</Link></div>
    </form>{error && <p role="alert">{error}</p>}<p className="catalog-muted"><Link href="/yonetim/kategoriler">Kategorileri yönet</Link> · <Link href="/yonetim/koleksiyonlar">Koleksiyonları yönet</Link> · <Link href="/yonetim/stok">Stokları yönet</Link>. Başlangıç stoğunu ürün eklerken SKU alanının altında girin; sonraki değişiklikleri stok hareketleriyle kaydedin.</p>
    {canWrite&&<ProductBulkActions selection={selection} setSelection={setSelection} initial={initial} categories={categories} collections={collections}/>}
    {!initial.items.length ? <DataState title={initial.total ? "Bu sayfada kayıt yok" : query.q || query.status !== "all" || query.min || query.max ? "Filtrelere uygun ürün yok" : "Henüz ürün eklenmedi"} action={<Link href="/yonetim/urunler">Ürün listesine dön</Link>} /> : <DataTable caption="Ürün listesi" rows={initial.items} rowKey={(row) => row.id} columns={[
      ...(canWrite?[{id:"select",title:"Seç",header:<input type="checkbox" aria-label="Bu sayfadaki tüm ürünleri seç" checked={allPage} ref={node=>{if(node)node.indeterminate=somePage&&!allPage;}} onChange={e=>togglePage(e.target.checked)}/>,cell:(row:ProductList["items"][number])=><input type="checkbox" aria-label={row.title+" ürününü seç"} checked={isSelected(row.id)} onChange={e=>toggleRow(row.id,row.version,e.target.checked)}/>}]:[]),
      { id: "title", ...columnSort("title"), title: "Ürün", cell: (row) => <div className="catalog-product-cell"><span className="catalog-thumb">{row.coverAssetId ? <Image src={`/api/media?assetId=${row.coverAssetId}`} width={52} height={52} alt="" unoptimized /> : <span aria-hidden="true">Görsel yok</span>}</span><span><Link href={`/yonetim/urunler/${row.id}?returnTo=${encodeURIComponent(returnTo)}`}>{row.title}</Link><small className="catalog-muted">{row.sku ?? `${row.variantCount} varyant`}</small></span></div> },
      { id: "status", ...columnSort("status"), title: "Durum", cell: (row) => <Badge tone={row.status === "published" ? "success" : "neutral"}>{statusLabels[row.status]}</Badge> },
      { id: "price", ...columnSort("price"), title: "Fiyat · KDV dahil", cell: (row) => row.minMinor === null ? "Etkin satır yok" : `${formatMoney(row.minMinor)}${row.minMinor === row.maxMinor ? "" : ` – ${formatMoney(row.maxMinor!)}`}`, numeric: true },
      { id: "stock", ...columnSort("stock"), title: "Kullanılabilir stok", cell: (row) => <Link href={`/yonetim/stok?q=${encodeURIComponent(row.sku ?? row.title)}`}>{row.availableTotal}</Link>, numeric: true },
      { id: "updated", ...columnSort("updated"), title: "Güncelleme", cell: (row) => new Intl.DateTimeFormat("tr-TR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Istanbul" }).format(new Date(row.updatedAt)) },
      { id: "actions", title: "İşlemler", cell: (row) => <div className="catalog-actions"><Link href={`/yonetim/urunler/${row.id}?returnTo=${encodeURIComponent(returnTo)}`}>{canWrite ? "Düzenle" : "Görüntüle"}</Link>{canWrite && <Link href={`/yonetim/urunler/yeni?copy=${row.id}&returnTo=${encodeURIComponent(returnTo)}`}>Çoğalt</Link>}</div> },
    ]} />}
    <nav className="catalog-pagination" aria-label="Ürün sayfaları"><span>{initial.total} ürün · Sayfa {query.page} / {Math.max(1, Math.ceil(initial.total / Number(query.size)))}</span>{query.page > 1 && <Link href={pageUrl(query.page - 1)}>Önceki</Link>}{query.page * Number(query.size) < initial.total && <Link href={pageUrl(query.page + 1)}>Sonraki</Link>}</nav></Panel>
  </>;
}
