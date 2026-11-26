"use client";
import { SettingsApiError } from "@/components/settings/common";
export const catalogMessages: Record<string, string> = { STALE_COMMAND: "Kayıt başka bir işlemle değişti. Güncel kaydı açıp değişikliklerinizi tekrar inceleyin.", SKU_TAKEN: "SKU alanlarını kontrol edin. Aynı SKU tekrar kullanılamaz.", SLUG_TAKEN: "Bu ürün URL'si kullanılıyor.", COST_FORBIDDEN: "Maliyet alanını değiştirme yetkiniz yok.", PRODUCT_NOT_FOUND: "Ürün bulunamadı veya bu mağazaya ait değil.", RECORD_CONFLICT: "SKU, URL veya kayıt kimliği zaten kullanılıyor. Sonucu listeden kontrol edin.", PUBLICATION_BLOCKED: "Yayın önkoşulları tamamlanmadı. Hazır kapak görseli gerekli.", INVALID_INPUT: "İşaretli alanları kontrol edin.", PERMISSION_DENIED: "Bu işlem için yetkiniz yok.", AUTHENTICATION_REQUIRED: "Oturumunuz sona erdi; tekrar giriş yapın.", INTERNAL_ERROR: "İşlem tamamlanamadı. Yeniden deneyin.", RATE_LIMITED: "Çok fazla işlem yapıldı. Bir süre bekleyin." };
export class CatalogApiError extends Error { constructor(public code: string, public fields: Record<string, string> = {}) { super(catalogMessages[code] ?? "İşlem tamamlanamadı."); } }
export async function saveProduct(command: unknown): Promise<{ id: string; version: number }> {
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch("/api/catalog", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(command), signal: controller.signal });
    const data = await response.json(); if (!response.ok) throw new CatalogApiError(data.error, data.fields); return data;
  } catch (error) { if (error instanceof CatalogApiError) throw error; throw new SettingsApiError("NETWORK_ERROR"); }
  finally { clearTimeout(timer); }
}
export const safeReturn = (value?: string) => value && (value === "/yonetim/urunler" || value.startsWith("/yonetim/urunler?")) ? value : "/yonetim/urunler";
