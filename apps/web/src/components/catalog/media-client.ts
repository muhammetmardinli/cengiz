export const acceptedImageTypes = ["image/jpeg", "image/png", "image/webp"] as const;
export const maxImageBytes = 10_000_000;
export const maxProductImages = 20;

const uploadErrors: Record<string, string> = {
  IMAGE_LIMIT: "Bir ürüne en fazla 20 görsel eklenebilir.",
  FILE_TOO_LARGE: "Dosya 10 MB sınırını aşıyor.",
  PIXELS_TOO_LARGE: "Görsel 40 milyon piksel sınırını aşıyor.",
  INVALID_PAYLOAD: "Dosyanın içeriği uzantısıyla eşleşmiyor veya görsel bozuk.",
  INVALID_INPUT: "Görsel dosyası okunamadı.",
  PRODUCT_NOT_FOUND: "Ürün kaydı bulunamadı.",
  STORAGE_FORBIDDEN: "Görsel depolama alanına yazılamadı.",
};

export function mediaEndpoint(productId: string) {
  return `/api/media?productId=${encodeURIComponent(productId)}`;
}

export function validateImageSelection(files: File[], currentCount: number) {
  if (files.length + currentCount > maxProductImages) return `Bir ürüne en fazla ${maxProductImages} görsel eklenebilir.`;
  const unsupported = files.find((file) => !acceptedImageTypes.includes(file.type as (typeof acceptedImageTypes)[number]));
  if (unsupported) return `${unsupported.name}: Yalnızca JPEG, PNG veya WebP yükleyebilirsiniz.`;
  const oversized = files.find((file) => file.size > maxImageBytes);
  if (oversized) return `${oversized.name}: Dosya 10 MB sınırını aşıyor.`;
  return "";
}

export async function imageUploadError(response: Response, fileName: string) {
  let code = "";
  try { code = String((await response.json() as { error?: unknown }).error ?? ""); } catch { /* Response body may not be JSON. */ }
  const detail = uploadErrors[code] ?? `Görsel yüklenemedi (HTTP ${response.status}).`;
  return `${fileName}: ${detail}`;
}
