import assert from "node:assert/strict";
import { test } from "node:test";
import { csvColumns, csvFormulaSafe, csvHeader, csvLine, csvTemplate, parseTransferCsv } from "../src/transfer-csv";

const bytes = (value: string) => new TextEncoder().encode(value);
function row(overrides: Partial<Record<typeof csvColumns[number], string>> = {}) {
  const values = { version: "1", product_key: "first", product_id: "", sku: "SKU-1", title: "Örnek ürün", slug: "ornek-urun", description: "Açıklama", brand: "", price_try: "129,90", vat_percent: "20", stock: "3", barcode: "", options_json: "[]", values_json: "[]", category_id: "", media_asset_id: "", ...overrides };
  return csvLine(csvColumns.map((column) => values[column]));
}
test("versioned UTF-8 semicolon CSV accepts quoted newlines and preserves price/stock", () => {
  const parsed = parseTransferCsv(bytes(`\uFEFF${csvHeader}\r\n${row({ description: "Birinci satır\nİkinci; satır", price_try: "1.234,56" })}\r\n`));
  assert.equal(parsed.problems.length, 0); assert.equal(parsed.rowCount, 1); assert.equal(parsed.groups[0].rows[0].description, "Birinci satır\nİkinci; satır"); assert.equal(parsed.groups[0].rows[0].price_try, "1.234,56");
  assert.equal(parseTransferCsv(bytes(csvTemplate)).problems.length, 0);
});
test("duplicate SKU, mixed product groups and external media URLs are rejected before writes", () => {
  const parsed = parseTransferCsv(bytes(`${csvHeader}\n${row({ media_asset_id: "http://127.0.0.1/private" })}\n${row({ sku: "sku-1", title: "Başka başlık" })}\n`));
  assert.ok(parsed.problems.some((problem) => problem.field === "media_asset_id"));
  assert.ok(parsed.problems.some((problem) => problem.field === "sku"));
  assert.ok(parsed.problems.some((problem) => problem.field === "product_key"));
});
test("CSV formula guard and strict quoting reject spreadsheet injection or malformed cells", () => {
  assert.equal(csvFormulaSafe("=1+1"), "'=1+1"); assert.equal(csvFormulaSafe("\t@cmd"), "'\t@cmd"); assert.equal(csvFormulaSafe("Ürün"), "Ürün");
  assert.throws(() => parseTransferCsv(bytes(`${csvHeader}\n${row().slice(0, -1)}"\n`)), /CSV_QUOTE/);
  assert.throws(() => parseTransferCsv(bytes("sku;title\n")), /CSV_HEADER/);
  assert.throws(() => parseTransferCsv(new Uint8Array([0xff, 0xfe])), TypeError);
});
