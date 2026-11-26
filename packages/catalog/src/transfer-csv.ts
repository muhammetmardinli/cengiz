import { createHash } from "node:crypto";
import { z } from "zod";
import { parseMoney } from "./contracts";

export const csvColumns = ["version", "product_key", "product_id", "sku", "title", "slug", "description", "brand", "price_try", "vat_percent", "stock", "barcode", "options_json", "values_json", "category_id", "media_asset_id"] as const;
export type CsvRow = Record<typeof csvColumns[number], string> & { line: number };
export type CsvGroup = { key: string; productId: string | null; rows: CsvRow[]; title: string; slug: string; description: string; brand: string; vatBasisPoints: number; options: { name: string; values: string[] }[]; categoryId: string | null; mediaAssetId: string | null };
export type CsvProblem = { line: number; field: string; message: string };
const uuid = z.uuid();
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const sku = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const int = /^(0|[1-9]\d*)$/;

/** Strict RFC 4180 style parser with semicolon separator and quoted newlines. */
export function csvCells(text: string): { line: number; cells: string[] }[] {
  const rows: { line: number; cells: string[] }[] = []; let cells: string[] = []; let cell = ""; let quoted = false; let ended = false; let line = 1; let rowLine = 1;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) { if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (char === '"') { quoted = false; ended = true; } else { cell += char; if (char === "\n") line++; } continue; }
    if (char === '"') { if (cell || ended) throw new Error(`CSV_QUOTE:${line}`); quoted = true; continue; }
    if (char === ";") { cells.push(cell); cell = ""; ended = false; continue; }
    if (char === "\n" || char === "\r") { if (char === "\r" && text[i + 1] === "\n") i++; cells.push(cell); if (cells.some((entry) => entry.length)) rows.push({ line: rowLine, cells }); cells = []; cell = ""; ended = false; line++; rowLine = line; continue; }
    if (ended) throw new Error(`CSV_QUOTE:${line}`);
    cell += char;
  }
  if (quoted) throw new Error(`CSV_QUOTE:${line}`);
  if (cell || cells.length) { cells.push(cell); rows.push({ line: rowLine, cells }); }
  return rows;
}

export function csvEscape(value: string) {
  return /[;"\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}
export function csvFormulaSafe(value: string) {
  return /^[\s\t\r]*[=+\-@]/.test(value) ? `'${value}` : value;
}
export function csvLine(values: string[]) { return values.map(csvEscape).join(";"); }
export const csvHeader = csvLine([...csvColumns]);
export const csvTemplate = `\uFEFF${csvHeader}\r\n${csvLine(["1", "urun-anahtari", "", "SKU-001", "Ürün adı", "urun-adi", "Ürün açıklaması", "", "129,90", "20", "0", "", "[]", "[]", "", ""])}\r\n`;

export function parseTransferCsv(bytes: Uint8Array): { fingerprint: string; groups: CsvGroup[]; problems: CsvProblem[]; rowCount: number } {
  if (!bytes.length || bytes.length > 5_000_000) throw new Error("CSV_SIZE");
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes).replace(/^\uFEFF/, "");
  const fingerprint = createHash("sha256").update(bytes).digest("hex");
  const lines = csvCells(text);
  if (!lines.length || lines[0].cells.join(";") !== csvHeader) throw new Error("CSV_HEADER");
  if (lines.length < 2 || lines.length > 1001) throw new Error("CSV_ROWS");
  const problems: CsvProblem[] = []; const groups = new Map<string, CsvGroup>(); const allSkus = new Set<string>(); const slugs = new Map<string, string>(); const productIds = new Map<string, string>();
  for (const { line, cells } of lines.slice(1)) {
    if (cells.length !== csvColumns.length) { problems.push({ line, field: "row", message: `${csvColumns.length} sütun bekleniyor.` }); continue; }
    const row = { ...Object.fromEntries(csvColumns.map((key, i) => [key, cells[i].trim()])), line } as unknown as CsvRow;
    row.sku = row.sku.toUpperCase();
    const issue = (field: string, message: string) => problems.push({ line, field, message });
    if (row.version !== "1") issue("version", "Şablon sürümü 1 olmalı.");
    if (!row.product_key || row.product_key.length > 160) issue("product_key", "Ürün anahtarı 1–160 karakter olmalı.");
    if (row.product_id && !uuid.safeParse(row.product_id).success) issue("product_id", "Geçerli UUID olmalı.");
    if (!sku.test(row.sku) || allSkus.has(row.sku)) issue("sku", "Geçersiz veya tekrar eden SKU."); else allSkus.add(row.sku);
    if (!row.title || row.title.length > 200) issue("title", "Ürün adı 1–200 karakter olmalı.");
    if (!slug.test(row.slug) || row.slug.length > 160) issue("slug", "URL parçası geçersiz.");
    if (slugs.has(row.slug) && slugs.get(row.slug) !== row.product_key) issue("slug", "URL parçası başka bir ürün grubunda kullanılıyor."); else slugs.set(row.slug, row.product_key);
    if (row.product_id && productIds.has(row.product_id) && productIds.get(row.product_id) !== row.product_key) issue("product_id", "Aynı ürün kimliği farklı gruplarda kullanılıyor."); else if (row.product_id) productIds.set(row.product_id, row.product_key);
    if (row.description.length > 10_000 || row.brand.length > 100) issue("description", "Açıklama veya marka çok uzun.");
    try { const value = BigInt(parseMoney(row.price_try)); if (value < 0n || value > 999_999_999_999n) throw new Error(); } catch { issue("price_try", "Fiyat geçersiz; örnek 129,90."); }
    let vatBasisPoints = 0; try { vatBasisPoints = Number(parseMoney(row.vat_percent)); if (vatBasisPoints > 10_000) throw new Error(); } catch { issue("vat_percent", "KDV oranı 0–100 arasında olmalı."); }
    if (!int.test(row.stock) || Number(row.stock) > 1_000_000_000) issue("stock", "Stok adedi 0–1.000.000.000 arasında tam sayı olmalı.");
    if (row.barcode.length > 64) issue("barcode", "Barkod çok uzun.");
    if (row.category_id && !uuid.safeParse(row.category_id).success) issue("category_id", "Kategori kimliği UUID olmalı.");
    if (row.media_asset_id && !uuid.safeParse(row.media_asset_id).success) issue("media_asset_id", "Yalnızca mağazada yüklü medya kimliği kabul edilir; harici URL kullanılamaz.");
    let options: CsvGroup["options"] = []; let values: string[] = [];
    try { options = JSON.parse(row.options_json || "[]"); values = JSON.parse(row.values_json || "[]"); if (!Array.isArray(options) || !Array.isArray(values) || !options.every((item) => typeof item.name === "string" && Array.isArray(item.values) && item.values.every((value: unknown) => typeof value === "string")) || !values.every((value) => typeof value === "string")) throw new Error(); } catch { issue("options_json", "Seçenekler ve değerler geçerli JSON dizisi olmalı."); }
    const existing = groups.get(row.product_key);
    if (existing) {
      if ([existing.productId ?? "", existing.title, existing.slug, existing.description, existing.brand, String(existing.vatBasisPoints), JSON.stringify(existing.options), existing.categoryId ?? "", existing.mediaAssetId ?? ""].join("|") !== [row.product_id, row.title, row.slug, row.description, row.brand, String(vatBasisPoints), JSON.stringify(options), row.category_id, row.media_asset_id].join("|")) issue("product_key", "Aynı ürün grubundaki ürün bilgileri farklı.");
      existing.rows.push(row);
    } else groups.set(row.product_key, { key: row.product_key, productId: row.product_id || null, rows: [row], title: row.title, slug: row.slug, description: row.description, brand: row.brand, vatBasisPoints, options, categoryId: row.category_id || null, mediaAssetId: row.media_asset_id || null });
  }
  return { fingerprint, groups: [...groups.values()], problems, rowCount: lines.length - 1 };
}
