import type { Permission, StaffRole } from "@cengiz/auth";
import type { IconName } from "@cengiz/ui";
import type { StoreModule } from "@cengiz/config/store";
export type AdminContext = { storeId: string; storeName: string; name: string; email: string; role: StaffRole; permissions: Permission[]; logoId: string | null; modules: StoreModule[]; settingsVersion: number };
export const roleLabels: Record<StaffRole, string> = { owner: "Mağaza sahibi", admin: "Yönetici", manager: "Müdür", employee: "Ekip üyesi" };
export function shouldRefreshPanelContext(context: Pick<AdminContext, "role" | "name" | "permissions" | "settingsVersion">, current: { role: string; name: string; permissions: string[]; settingsVersion: number }, unsavedSettings: boolean) {
  const identityChanged = current.role !== context.role || current.name !== context.name || [...current.permissions].sort().join() !== [...context.permissions].sort().join();
  return identityChanged || (current.settingsVersion !== context.settingsVersion && !unsavedSettings);
}
export type AdminDestination = { path: string; label: string; icon: IconName; permission: Permission; description: string; children?: AdminDestination[] };
const destination = (path: string, label: string, icon: IconName, permission: Permission, description: string): AdminDestination => ({ path: `/yonetim${path}`, label, icon, permission, description });
export const adminNavigation: AdminDestination[] = [
  destination("", "Genel bakış", "home", "operations.read", "Mağazanızın satış ve operasyon özeti."),
  { ...destination("/siparisler", "Siparişler", "orders", "operations.read", "Sipariş ve hazırlama işlemleri bu alanda yer alacak."), children: [destination("/iadeler", "Ürün iadeleri", "refund", "returns.review", "Ürün kabul ve inceleme işlemleri bu alanda yer alacak."), destination("/gonderiler", "Gönderiler", "products", "orders.prepare", "Paket ve gönderi işlemleri bu alanda yer alacak.")] },
  { ...destination("/urunler", "Ürünler", "products", "products.read", "Ürün ve varyant yönetimi bu alanda yer alacak."), children: [destination("/stok", "Stok", "products", "products.read", "Stok ve hareket geçmişi bu alanda yer alacak."), destination("/kategoriler", "Kategoriler", "tag", "products.read", "Ürün kategorileri bu alanda yer alacak."), destination("/koleksiyonlar", "Koleksiyonlar", "products", "products.read", "Ürün koleksiyonları bu alanda yer alacak."), destination("/medya", "Medya", "content", "products.write", "Ürün görselleri bu alanda yönetilecek."), destination("/aktarimlar", "İçe / dışa aktarma", "content", "products.write", "Toplu ürün işlemleri bu alanda yer alacak.")] },
  { ...destination("/musteriler", "Müşteriler", "users", "customers.read", "Müşteri ve üyelik kayıtları bu alanda yer alacak."), children: [destination("/destek", "Destek talepleri", "help", "customers.read", "Müşteri destek talepleri bu alanda yer alacak.")] },
  destination("/indirimler", "İndirimler", "tag", "campaigns.manage", "Kampanya ve kuponlar bu alanda yönetilecek."),
  destination("/raporlar", "Analiz ve raporlar", "chart", "finance.read", "Satış ve operasyon raporları bu alanda yer alacak."),
  destination("/icerik", "İçerik", "content", "content.publish", "Sayfa ve mağaza içerikleri bu alanda yönetilecek."),
  { ...destination("/odemeler", "Ödemeler ve faturalar", "payment", "finance.read", "Doğrulanmış ödeme ve fatura kayıtları bu alanda yer alacak."), children: [destination("/para-iadeleri", "Para iadeleri", "refund", "finance.read", "Para iadelerinin sonuçları bu alanda izlenecek."), destination("/mutabakat", "Mutabakat", "payment", "finance.read", "Ödeme sonuçlarının karşılaştırılması bu alanda yer alacak."), destination("/faturalar", "Faturalar", "content", "finance.read", "Fatura ve belge referansları bu alanda izlenecek.")] },
  { ...destination("/ayarlar", "Ayarlar", "settings", "providers.manage", "Mağaza ve bağlantı ayarlarını yönetin."), children: [destination("/ayarlar/ekip", "Ekip ve yetkiler", "users", "staff.manage", "Ekip davetlerini ve erişim ayarlarını yönetin."), destination("/ayarlar/baglantilar", "Bağlantılar", "globe", "providers.manage", "Ödeme, e-posta ve kargo bağlantılarını inceleyin."), destination("/ayarlar/sistem", "Sistem durumu", "chart", "providers.manage", "Ölçülen sistem ve kuyruk durumunu inceleyin."), destination("/islem-gecmisi", "İşlem geçmişi", "lock", "audit.read", "Yetkili işlem kayıtlarını inceleyin.")] },
];
export const otherDestinations = [destination("/urunler/yeni", "Ürün ekle", "plus", "products.write", "Ürün oluşturma ekranı hazırlanıyor. Bu görünümde henüz ürün kaydedilemez.")];
export const allDestinations = [...adminNavigation.flatMap((item) => [item, ...(item.children ?? [])]), ...otherDestinations];
export function moduleForPath(path: string): StoreModule | null {
  if (path === "/yonetim/indirimler") return "promotions";
  if (path === "/yonetim/icerik") return "content";
  if (path === "/yonetim/raporlar") return "reports";
  if (path === "/yonetim/destek") return "support";
  return null;
}
export function moduleEnabled(path: string, modules?: readonly StoreModule[]) { const feature = moduleForPath(path); return !feature || !modules || modules.includes(feature); }
export function navigationFor(permissions: readonly Permission[], modules?: readonly StoreModule[]) {
  return adminNavigation.flatMap((item) => {
    const children = item.children?.filter((child) => permissions.includes(child.permission) && moduleEnabled(child.path, modules));
    if (permissions.includes(item.permission) && moduleEnabled(item.path, modules)) return [{ ...item, children }];
    // A parent is never linked when its own permission is absent.
    return children?.length ? [{ ...item, path: children[0].path, permission: children[0].permission, children }] : [];
  });
}
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toLocaleUpperCase("tr-TR");

export type Metric = { id: string; label: string; value: string | null; money: boolean; icon: IconName; color: "orders" | "sales" | "refunds" | "members"; detail: string; trend: number[] };
export type ChartMetric = { id: string; label: string; value: string; money: boolean; points: string[] };
export type DashboardView = { sample: boolean; range: string; metrics: Metric[]; chart?: ChartMetric[]; topProducts: { id: string; name: string; sku: string; sold: number; stock: number; amount?: string; shape: "shirt" | "bag" | "shoe"; color: string }[]; recentOrders: { id: string; time: string; customer?: string; amount?: string; paid: boolean; ready: boolean }[]; work: { label: string; count: number; path: string; icon: IconName }[] };
