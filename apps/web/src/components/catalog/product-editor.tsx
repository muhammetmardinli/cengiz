"use client";
import React, { useState, useRef, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Button, Dialog, Panel, TextField } from "@cengiz/ui";
import { combinations, moneyInput, parseMoney, productInputSchema, optionsSchema, statusLabels, type ProductDetail, type ProductInput, type VariantInput, type ProductStatus } from "@cengiz/catalog/contracts";
import { useUnsavedChanges } from "@/components/settings/common";
import { CatalogApiError, saveProduct, safeReturn } from "./common";
import {SeoHints} from "./seo-hints";
import { ProductDescription } from "./description";
import { ProductCategories } from "./product-categories";
import { DraftProductMedia, type DraftImage } from "./draft-product-media";
import { groupingPost } from "./grouping-common";
import { imageUploadError, mediaEndpoint } from "./media-client";
import {MediaPicker,libraryCommand,type LibraryAsset} from "./media-library";
type DraftVariant = Omit<VariantInput, "priceMinor" | "compareAtMinor" | "costMinor"> & { price: string; compare: string; cost?: string };
type Draft = Omit<ProductInput, "variants" | "taxBasisPoints" | "tags"> & { variants: DraftVariant[]; tax: string; tagsText: string };
function draftOf(product: ProductInput): Draft { return { ...product, tax: String(product.taxBasisPoints / 100).replace(".", ","), tagsText: product.tags.join(", "), variants: product.variants.map(({ priceMinor, compareAtMinor, costMinor, ...v }) => ({ ...v, price: moneyInput(priceMinor), compare: moneyInput(compareAtMinor), ...(costMinor !== undefined ? { cost: moneyInput(costMinor) } : {}) })) }; }
const fieldId = (path: string) => `product-${path.replaceAll(".", "-")}`;
export function ProductEditor({ id, initial, empty, canWrite, canCost, canStock = false, categoryOptions = [], source, returnTo, mediaSection }: { id: string; initial: ProductDetail | null; empty: ProductInput; canWrite: boolean; canCost: boolean; canStock?: boolean; categoryOptions?: { id: string; name: string }[]; source?: { id: string; version: number }; returnTo?: string; mediaSection?: React.ReactNode }) {
  const router = useRouter(); const original = initial?.product ?? empty;
  const [draft, setDraft] = useState<Draft>(() => { const value = draftOf(original); if (!initial && !source) value.tax = ""; return value; });
  const [optionDraft, setOptionDraft] = useState(() => original.options.map((o) => ({ name: o.name, values: o.values.join(", ") })));
  const [dirty, setDirty] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [fields, setFields] = useState<Record<string, string>>({}); const [confirm, setConfirm] = useState<ProductStatus | null>(null); const [preview, setPreview] = useState(false);
  const [libraryImages,setLibraryImages]=useState<LibraryAsset[]>([]);
  const [images, setImages] = useState<DraftImage[]>([]);
  const [uploadedIds, setUploadedIds] = useState<string[]>([]);
  const [stock, setStock] = useState<Record<string, string>>({});
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [primaryCategory, setPrimaryCategory] = useState<string | null>(null);
  const progress = useRef<{ version: number; categories: boolean; images: Set<string> } | null>(null);
  const saveLock = useRef(false);
  const [hasProgress, setHasProgress] = useState(false);
  const errorsRef = useRef<HTMLDivElement>(null); useUnsavedChanges(dirty);
  const back = safeReturn(returnTo);
  function update<K extends keyof Draft>(key: K, value: Draft[K]) { setDraft((previous) => ({ ...previous, [key]: value })); setDirty(true); }
  function variant<K extends keyof DraftVariant>(index: number, key: K, value: DraftVariant[K]) { update("variants", draft.variants.map((v, i) => i === index ? { ...v, [key]: value } : v)); }
  const newOptions = optionDraft.map((o) => ({ name: o.name.trim(), values: o.values.split(",").map((v) => v.trim()).filter(Boolean) }));
  const optionResult = optionsSchema.safeParse(newOptions); const count = newOptions.reduce((n, o) => n * o.values.length, 1);
  function showError(message: string, entries: Record<string, string> = {}) { setError(message); setFields(entries); setTimeout(() => errorsRef.current?.focus(), 0); }
  function generate() {
    if (!optionResult.success) { showError(optionResult.error.issues[0].message); return; }
    const rows = combinations(optionResult.data); const retained = rows.filter((values) => draft.variants.some((v) => JSON.stringify(v.values) === JSON.stringify(values))).length;
    if (draft.variants.length > retained && !window.confirm(`${draft.variants.length - retained} satır formdan kaldırılacak. Kaydettiğinizde eski kimlik/SKU ve fiyat kaydı korunacak, satır satışa kapatılacak. Devam edilsin mi?`)) return;
    update("options", optionResult.data);
    update("variants", rows.map((values) => draft.variants.find((v) => JSON.stringify(v.values) === JSON.stringify(values)) ?? { id: crypto.randomUUID(), sku: "", barcode: "", values, active: true, price: "", compare: "", ...(canCost ? { cost: "" } : {}), weightGrams: null, lengthMm: null, widthMm: null, heightMm: null })); setError(""); setFields({});
  }
  async function save(event: FormEvent) {
    event.preventDefault(); if (busy || saveLock.current || !canWrite) return;
    const problems: Record<string, string> = {};
    if (!optionResult.success || JSON.stringify(optionResult.data) !== JSON.stringify(draft.options)) problems.options = "Seçenekleri düzenledikten sonra birleşimleri oluşturun.";
    let tax = 0; try { tax = Number(parseMoney(draft.tax)); if (tax > 10_000) throw new Error(); } catch { problems.taxBasisPoints = "KDV oranını %0–100 arasında, örneğin 20 veya 10,5 biçiminde girin."; }
    const variants = draft.variants.map(({ price, compare, cost, ...v }, index) => {
      const amount = (value: string, key: string) => { try { return parseMoney(value); } catch { problems[`variants.${index}.${key}`] = "1234,56 veya 1.234,56 biçiminde, negatif olmayan tutar girin."; return "0"; } };
      return { ...v, priceMinor: amount(price, "priceMinor"), compareAtMinor: compare.trim() ? amount(compare, "compareAtMinor") : null, ...(canCost ? { costMinor: cost?.trim() ? amount(cost, "costMinor") : null } : {}) };
    });
    const { tax: _tax, tagsText, ...base } = draft; void _tax;
    const result = productInputSchema.safeParse({ ...base, variants, taxBasisPoints: tax, tags: tagsText.split(",").map((t) => t.trim()).filter(Boolean) });
    if (!result.success) for (const issue of result.error.issues) problems[issue.path.join(".")] = issue.message;
    if (!initial && canStock) for (const [index, row] of draft.variants.entries()) { const value = stock[row.id] ?? "0"; if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) > 1_000_000_000) problems[`variants.${index}.initialStock`] = "İlk stok 0 ile 1.000.000.000 arasında tam sayı olmalı."; }
    if (Object.keys(problems).length || !result.success) { showError("Alanları kontrol edin; girilen bilgiler korunuyor.", problems); return; }
    saveLock.current = true; setBusy(true); setError(""); setFields({});
    try {
      if (initial) await saveProduct({ action: "update", id, version: initial.version, product: result.data });
      else {
        if (!progress.current) { const created = await saveProduct({ action: "create", id, product: result.data, ...(canStock ? { initialStock: Object.fromEntries(draft.variants.map(v => [v.id, Number(stock[v.id] ?? "0")])) } : {}), ...(source ? { source } : {}) }); progress.current = { version: created.version, categories: false, images: new Set() }; setHasProgress(true); }
        const saved = progress.current;
        if (!saved.categories && categoryIds.length) { const assignment = await groupingPost<{ version: number }>({ action: "category.assign", productId: id, productVersion: saved.version, categoryIds, primaryId: primaryCategory && categoryIds.includes(primaryCategory) ? primaryCategory : categoryIds[0] }); saved.version = assignment.version; saved.categories = true; }
        for(const image of libraryImages){await libraryCommand({action:"attach",id:image.id,productId:id});}
        for (const image of images) { if (saved.images.has(image.id)) continue; const body = new FormData(); body.set("productId", id); body.set("file", image.file); body.set("altText", image.altText);
          const response = await fetch(mediaEndpoint(id), { method: "POST", body, credentials: "same-origin" });
          if (!response.ok) throw new Error(`${await imageUploadError(response, image.file.name)} Ürün oluşturuldu; Kaydet ile tekrar deneyin.`);
          saved.images.add(image.id); setUploadedIds((current) => [...current, image.id]);
        }
      }
      setDirty(false); router.replace(`/yonetim/urunler/${id}?saved=1&returnTo=${encodeURIComponent(back)}`); router.refresh();
    }
    catch (failure) { showError((failure as Error).message, failure instanceof CatalogApiError ? failure.fields : {}); }
    finally { saveLock.current = false; setBusy(false); }
  }
  async function changeStatus() {
    if (!initial || !confirm || busy) return; setBusy(true);
    try { await saveProduct({ action: "status", id, version: initial.version, status: confirm }); setConfirm(null); router.refresh(); }
    catch (failure) { setConfirm(null); showError((failure as Error).message, failure instanceof CatalogApiError ? failure.fields : {}); } finally { setBusy(false); }
  }
  const textField = (label: string, key: "title" | "slug" | "brand" | "seoTitle" | "seoDescription" | "tagsText" | "tax", maxLength: number) => <TextField label={label} id={fieldId(key === "tax" ? "taxBasisPoints" : key)} value={draft[key]} maxLength={maxLength} error={fields[key === "tax" ? "taxBasisPoints" : key]} onChange={(e) => update(key, e.target.value)} />;
  return <>
    <div className="admin-page-heading catalog-editor-heading"><div className="catalog-editor-heading__copy"><Link className="catalog-back-link" href={back}>← Ürünlere dön</Link><h1>{initial ? initial.product.title : source ? "Ürünü çoğalt" : "Yeni ürün"}</h1><p>{initial ? `Son kayıt: ${new Intl.DateTimeFormat("tr-TR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Istanbul" }).format(new Date(initial.updatedAt))}` : "Bilgileri tamamlayın; ürün önce taslak olarak kaydedilir."}</p></div><div className="catalog-editor-heading__tools"><Badge tone={dirty ? "warning" : "neutral"}>{dirty ? "Kaydedilmemiş değişiklikler" : initial ? statusLabels[initial.status] : "Yeni taslak"}</Badge><div className="catalog-editor-quick-actions"><Button type="button" onClick={() => setPreview(true)}>Önizle</Button>{canWrite && initial && <><Button type="button" disabled={dirty || busy} onClick={() => setConfirm(initial.status === "archived" ? "draft" : "archived")}>{initial.status === "archived" ? "Taslağa al" : "Arşivle"}</Button><Button type="button" disabled={dirty || busy} onClick={() => setConfirm("published")}>Yayınla</Button></>}</div></div></div>
    {mediaSection}
    {source && <p className="catalog-notice">Yeni URL ve her satır için yeni SKU girin. Stok, medya ve satış geçmişi kopyalanmaz.</p>}
    {!initial && <p className="catalog-notice">Görselleri, ürün bilgilerini, kategoriyi ve ilk stok miktarını doldurun. Tek bir Kaydet işlemiyle taslak ürün oluşturulur.</p>}
    <div ref={errorsRef} tabIndex={-1}>{error && <div className="admin-form-error" role="alert"><p>{error}</p>{Object.keys(fields).length > 0 && <ul>{Object.entries(fields).map(([key, message]) => <li key={key}><a href={`#${fieldId(key)}`}>{message}</a></li>)}</ul>}<Button onClick={() => { if (!dirty || window.confirm("Kaydedilmemiş değişiklikler bırakılıp güncel kayıt yüklensin mi?")) { setDirty(false); window.location.reload(); } }}>Güncel kaydı yükle</Button></div>}</div>
    {hasProgress && <p role="status" className="catalog-notice">Ürün oluşturuldu. Eksik ekleri tamamlamak için tekrar Kaydet’e basın veya <Link href={`/yonetim/urunler/${id}`}>ürün sayfasını açın</Link>.</p>}
    <form id="product-editor-form" onSubmit={save} data-unsaved-settings={dirty ? "true" : undefined}>
      {!initial&&<div className="catalog-actions"><MediaPicker disabled={busy||libraryImages.length+images.length>=20} onSelect={a=>{setLibraryImages(v=>v.some(x=>x.id===a.id)?v:[...v,a]);setDirty(true);}}/>{libraryImages.map(a=><span key={a.id}>{a.fileName}<Button disabled={busy} onClick={()=>{setLibraryImages(v=>v.filter(x=>x.id!==a.id));setDirty(true);}}>Çıkar</Button></span>)}</div>}
      {!initial && <DraftProductMedia reservedCount={libraryImages.length} items={images} setItems={(value) => { setImages(value); setDirty(true); }} disabled={busy} uploadedIds={uploadedIds} />}
      <fieldset disabled={!canWrite || busy || hasProgress} className="catalog-fieldset"><div className="catalog-editor-layout"><div className="catalog-main">
        <Panel title={initial ? "Ürün bilgileri" : "2. Ürün bilgileri"}><div className="admin-settings-form">{textField("Ürün adı *", "title", 200)}{textField("URL parçası *", "slug", 160)}<p className="catalog-muted">Küçük İngilizce harf, rakam ve tire. Önceki URL’ler ürüne ayrılmış kalır; vitrin yönlendirmesi müşteri mağazasıyla bağlanacak.</p><div className="ui-field"><label htmlFor={fieldId("description")}>Açıklama</label><textarea id={fieldId("description")} value={draft.description} maxLength={10000} rows={6} onChange={(e) => update("description", e.target.value)} /><small>Metin güvenle gösterilir; HTML çalıştırılmaz.</small></div>{initial?.previousSlugs.length ? <p>Önceki URL: {initial.previousSlugs.join(", ")}</p> : null}</div></Panel>
        <Panel title="Müşteri mağazası"><div className="admin-settings-form"><fieldset><legend>Mağaza bölümü</legend>{(["kadin","erkek"] as const).map(d=><label key={d}><input type="checkbox" checked={(draft.storefront?.departments??["kadin"]).includes(d)} onChange={e=>{const current=draft.storefront??{departments:["kadin"],fabric:"",fit:"",care:"",sizeGuide:""};update("storefront",{...current,departments:e.target.checked?[...current.departments,d]:current.departments.filter(x=>x!==d)});}}/>{d==="kadin"?"Kadın":"Erkek"}</label>)}</fieldset>{(["fabric","fit","care","sizeGuide"] as const).map(key=><label className="admin-textarea-field" key={key}>{{fabric:"Kumaş",fit:"Kalıp",care:"Bakım önerisi",sizeGuide:"Beden rehberi"}[key]}<textarea rows={key==="sizeGuide"?5:2} maxLength={{fabric:500,fit:200,care:1000,sizeGuide:3000}[key]} value={draft.storefront?.[key]??""} onChange={e=>update("storefront",{...(draft.storefront??{departments:["kadin"],fabric:"",fit:"",care:"",sizeGuide:""}),[key]:e.target.value})}/></label>)}</div></Panel>
        <Panel title={initial ? "Fiyat ve seçenekler" : "3. Fiyat, seçenekler ve ilk stok"}><p>Tek ürün için aşağıdaki SKU ve fiyat satırı yeterlidir. Renk/beden gibi seçenekler varsa ekleyip birleşimleri oluşturun.</p><div id={fieldId("options")} tabIndex={-1}>{optionDraft.map((option, index) => <div className="catalog-option" key={index}><TextField label={`Seçenek ${index + 1}`} value={option.name} maxLength={40} onChange={(e) => { setOptionDraft(optionDraft.map((o, i) => i === index ? { ...o, name: e.target.value } : o)); setDirty(true); }} /><TextField label="Değerler (virgülle ayırın)" value={option.values} maxLength={820} onChange={(e) => { setOptionDraft(optionDraft.map((o, i) => i === index ? { ...o, values: e.target.value } : o)); setDirty(true); }} /><Button onClick={() => { setOptionDraft(optionDraft.filter((_, i) => i !== index)); setDirty(true); }}>Seçeneği kaldır</Button></div>)}<div className="catalog-actions"><Button disabled={optionDraft.length >= 3} onClick={() => { setOptionDraft([...optionDraft, { name: "", values: "" }]); setDirty(true); }}>Seçenek ekle</Button><span>{newOptions.map((o) => o.values.length).join(" × ") || "1"} = {count} birleşim</span><Button onClick={generate} disabled={!optionResult.success}>Birleşimleri oluştur</Button></div>{!optionResult.success && <p>{optionResult.error.issues[0].message}</p>}</div>
        <p className="catalog-muted">Satış fiyatları TL ve KDV dahildir. Tutar örneği: 1.234,56. Devre dışı satırlar fiyat aralığına dahil edilmez. Kaydederken kaldırılan satırların kimliği/SKU’su korunur.</p>
        <div className="catalog-variants">{draft.variants.map((v, index) => { const prefix = `variants.${index}`; return <fieldset className="catalog-variant" key={v.id}><legend>{v.values.length ? v.values.join(" / ") : "Fiyat ve ürün kodu"}</legend><div className="catalog-fields">
          <div className="catalog-sku-stock"><TextField label="SKU *" id={fieldId(`${prefix}.sku`)} value={v.sku} maxLength={64} error={fields[`${prefix}.sku`]} onChange={(e) => variant(index, "sku", e.target.value)} />
          {!initial && canStock && <TextField label="Başlangıç stok adedi" id={fieldId(`${prefix}.initialStock`)} type="number" min={0} max={1_000_000_000} step={1} value={stock[v.id] ?? "0"} error={fields[`${prefix}.initialStock`]} onChange={(e) => { setStock((current) => ({ ...current, [v.id]: e.target.value })); setDirty(true); }} />}
          {initial && <p className="catalog-muted">Güncel stok: {initial.stock?.[v.id]?.physical ?? 0} · Kullanılabilir: {initial.stock?.[v.id]?.available ?? 0}. <Link href={`/yonetim/stok?q=${encodeURIComponent(v.sku)}`}>Stok hareketleri</Link></p>}</div>
          <TextField label="Barkod" id={fieldId(`${prefix}.barcode`)} value={v.barcode} maxLength={64} error={fields[`${prefix}.barcode`]} onChange={(e) => variant(index, "barcode", e.target.value)} />
          <TextField label="Satış fiyatı (TL) *" id={fieldId(`${prefix}.priceMinor`)} value={v.price} inputMode="decimal" maxLength={20} error={fields[`${prefix}.priceMinor`]} onChange={(e) => variant(index, "price", e.target.value)} /><TextField label="Karşılaştırma fiyatı (TL)" id={fieldId(`${prefix}.compareAtMinor`)} value={v.compare} inputMode="decimal" maxLength={20} error={fields[`${prefix}.compareAtMinor`]} onChange={(e) => variant(index, "compare", e.target.value)} />
          {canCost && <TextField label="Maliyet (TL)" id={fieldId(`${prefix}.costMinor`)} value={v.cost ?? ""} inputMode="decimal" maxLength={20} error={fields[`${prefix}.costMinor`]} onChange={(e) => variant(index, "cost", e.target.value)} />}
          <label className="catalog-check"><input type="checkbox" checked={v.active} onChange={(e) => variant(index, "active", e.target.checked)} />Satışa açık varyant</label>
          <details className="catalog-variant-details"><summary>Kargo ölçüleri (isteğe bağlı)</summary><div className="catalog-fields">{([['weightGrams', 'Ağırlık (g)'], ['lengthMm', 'Uzunluk (mm)'], ['widthMm', 'Genişlik (mm)'], ['heightMm', 'Yükseklik (mm)']] as const).map(([key, label]) => <TextField key={key} label={label} id={fieldId(`${prefix}.${key}`)} type="number" min={0} step={1} value={v[key] ?? ""} error={fields[`${prefix}.${key}`]} onChange={(e) => variant(index, key, e.target.value === "" ? null : Number(e.target.value))} />)}</div></details>
        </div></fieldset>; })}</div>{initial?.retiredCount ? <p>{initial.retiredCount} eski satırın kimliği ve kayıtları korunuyor.</p> : null}</Panel>
      </div><aside className="catalog-side"><Panel title="Vergi ve sınıflandırma"><div className="admin-settings-form">{textField("KDV oranı (%) *", "tax", 6)}<p className="catalog-muted">Satış fiyatı KDV dahildir. Oranı işletmenizin vergi sınıfına göre girin.</p>{textField("Marka", "brand", 100)}{textField("Etiketler (virgülle ayırın)", "tagsText", 820)}{!initial && <div className="catalog-category-picker"><strong>Kategoriler</strong>{categoryOptions.length ? categoryOptions.map((row) => <div key={row.id} className="catalog-category-choice"><label><input type="checkbox" checked={categoryIds.includes(row.id)} onChange={(event) => { setCategoryIds((current) => event.target.checked ? [...current, row.id] : current.filter((value) => value !== row.id)); setDirty(true); }} />{row.name}</label><label><input type="radio" name="draft-primary-category" disabled={!categoryIds.includes(row.id)} checked={primaryCategory === row.id} onChange={() => { setPrimaryCategory(row.id); setDirty(true); }} />Birincil</label></div>) : <p>Henüz kategori yok. Ürünü kaydettikten sonra kategori ekleyebilirsiniz.</p>}</div>}</div></Panel><Panel title="Arama görünümü"><div className="admin-settings-form">{textField("SEO başlığı", "seoTitle", 70)}{textField("SEO açıklaması", "seoDescription", 160)}<SeoHints title={draft.seoTitle} description={draft.seoDescription}/></div></Panel></aside></div></fieldset>
    </form>
    <section className={`catalog-editor-support ${initial ? "catalog-editor-support--split" : ""}`} aria-label="Ürün yönetimi özeti">
      {initial && <div className="catalog-after-save"><ProductCategories productId={id} version={initial.version} canWrite={canWrite} dirty={dirty} /><p className="catalog-stock-shortcut">Stok giriş ve düzeltmelerini <Link href={`/yonetim/stok?q=${encodeURIComponent(initial.product.variants[0]?.sku ?? initial.product.title)}`}>Stok yönetiminde açın</Link>.</p></div>}
      <Panel title="Yayın durumu"><p>Taslak kayıt müşterilere gösterilmez. Yayın için ürün bilgilerinin ve kapak görselinin hazır olması gerekir.</p><ul className="catalog-publication-list">{initial?.publicationIssues.length ? initial.publicationIssues.map((issue) => <li key={issue}>{issue}</li>) : <li>{initial ? "Ürün yayın koşullarını karşılıyor." : "Önce ürünü kaydedin; ardından yayın durumunu buradan yönetin."}</li>}</ul></Panel>
    </section>
    <Dialog open={!!confirm} title={confirm === "published" ? "Yayın önkoşulları" : "Ürün durumunu değiştir"} onClose={() => { if (!busy) setConfirm(null); }}>{confirm === "published" && initial?.publicationIssues.length ? <><ul>{initial.publicationIssues.map((issue) => <li key={issue}>{issue}</li>)}</ul><Button onClick={() => setConfirm(null)}>Anladım</Button></> : <><p>Ürün {confirm === "published" ? "yayın durumuna alınacak" : confirm === "archived" ? "arşivlenecek; varyant ve geçmiş kayıtları korunacak" : "taslağa alınacak"}.</p><Button disabled={busy} onClick={() => setConfirm(null)}>Vazgeç</Button><Button variant="primary" busy={busy} onClick={changeStatus}>Uygula</Button></>}</Dialog>
    <Dialog open={preview} title="İçerik önizlemesi" onClose={() => setPreview(false)}><p>Bu görünüm müşteri mağazası tasarımı değildir.</p><h2>{draft.title || "Ürün adı"}</h2><ProductDescription text={draft.description} /><p>{draft.variants.length} satılabilir birim · {draft.brand}</p></Dialog>
  </>;
}
