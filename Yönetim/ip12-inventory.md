# IP-12 — Stok hareketleri ve rezervasyonlar

**Tarih:** 2 Kasım 2026. Veritabanı geçişi `0008_lying_skin`, hizmet `packages/catalog/src/inventory.ts`, yönetim ekranı `/yonetim/stok`, süre denetimi `apps/worker/src/worker.ts` içindedir.

## Ürün ve stok akışı

Ürün oluştururken stok miktarı istenmez. Ürün ve SKU/varyant kaydedildikten sonra ayrı **Stok** ekranında gerekçeli Ekle, Azalt, Sayım sonucu, Satılamaza ayır ve Satılabilir yap işlemleri yapılır. Kritik eşik varyant başınadır. İlk stok sıfırdır. Ürün listesi etkin varyantların kullanılabilir stok toplamını, hazır kapağı varsa küçük görselini gösterir; ürün ayrıntısı stok ekranına bağlanır.

Her varyant için fiziksel toplam, bunun içindeki satılamaz miktar ve aktif rezerve miktar saklanır. **Kullanılabilir = fiziksel − satılamaz − rezerve.** Veritabanı fiziksel, satılamaz, rezerve ve eşiğin negatif olmasını ve kullanılabilir miktarın sıfırın altına inmesini engeller. Rezervasyon altında sayım/azaltma zorlanamaz. Stok hareketleri önce/sonra değerleri, gerekçe, aktör, kaynak ve zamanla ekleme kayıtlarıdır; uygulama rolü bunları güncelleyemez veya silemez.

## Rezervasyon sözleşmesi

`reserve` yalnız yayındaki ürünün etkin, kaldırılmamış varyantını kabul eder; sepet aşamasında çağrılmaz. Çağıran ödeme denemesi veya sipariş hizmeti tekil `sourceRef`, rezervasyon UUID'si, varyant/miktar listesi ve süre verir. Süre en fazla 24 saattir; gerçek ödeme sağlayıcısı için oturum sonu + güvenli pay IP-18/20'de kesinleştirilecek. Aynı kaynak/kimlik ve içerik tekrarında tek sonuç döner; değişmiş içerik reddedilir. Çok varyantlı işlemler UUID sırasıyla kilitlenir. PostgreSQL deadlock/serialization hatalarında en fazla üç deneme yapılır.

`release` ve worker'ın `expireDue` işlemi aktif rezervasyonu yalnız bir kez çözer. Worker açılışta ve her beş saniyede kalıcı DB'deki süresi dolan rezervasyonları tarar; süreç kapalıyken süre kaybolmaz. `settle`, etkin rezervasyonun stoktan satışa kesinleşmesini sağlar. Süresi dolmuş/çözülmüş rezervasyona geç tahsilat gelirse stok yeniden kontrol edilir. Yeterliyse ayrı `late_sale` hareketiyle karşılanır; yetmezse rezervasyon `review` durumuna girer ve `needsRefundReview` döner. Bu durum iade veya müşteri çözümü iş akışına IP-20/22'de bağlanmalıdır; gizli fazla satış üretilmez.

Para iadesi tek başına stok artırmaz. Fiziksel iade kabulü için ayrı `acceptReturn` çağrısı vardır; aynı kaynak tekrarlandığında ikinci stok artışı olmaz. Satışa uygun olmayan kabul fiziksel ve satılamaz miktarı birlikte artırır. İade talebi veya ödeme iptali bu çağrının yerine geçmez.

## Erişim ve sınırlar

`GET /api/inventory` ve hareket geçmişi `products.read`, stok düzeltme/eşik yazması `stock.adjust`, MFA ve mağaza kapsamı ister. Yazma Origin, boyut, hız ve sürüm denetimiyle korunur. İlk stok adedi yeni ürün ekranında SKU başına girilir; sonraki gerekçeli işlemler stok sayfasındaki pencerede yapılır. Rezervasyon/kesinleşme/iade kabulü istemci API'sine açık değildir; checkout ve ödeme hizmetlerinin kullanacağı güvenilir sunucu çağrılarıdır. Ekip rolleri ve maliyet alanları bu sorguyla genişletilmez.

IP-12 otomatik testleri 1 stok/20 eşzamanlı talep, iki varyantta ters giriş sırası, süre dolumu/tekrar çözme, geç tahsilatta inceleme, rezervasyon altına sayım reddi, fiziksel iade kabulü, ekleme defteri ve medya küçük görselini kapsar. Ayrı worker testinde yeniden başlangıçta süresi dolan rezervasyon çözülür. Üretim HTTP ve kullanıcı ekran kontrolü sonuçları [test kaydındadır](../test/final.md).
