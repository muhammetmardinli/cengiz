# IP-10 — Kalıcı medya ve ürün görsel yönetimi

**Tarih:** 1 Kasım 2026. Ürün görsel hattı `packages/catalog/src/media.ts`, güvenli dosya adaptörü `packages/integrations/src/storage.ts`, yönetim bileşeni `apps/web/src/components/catalog/product-media.tsx` altındadır.

## Kalıcı dosya ve işleme

Görseller `local-data/storage` altında, Next build/public klasörlerinden ayrı ve mağaza/nesne UUID'siyle sürümlü olarak saklanır. Kaynak JPEG, PNG veya WebP olmalı; üst sınır 10 MB ve 40 milyon pikseldir. MIME türü, gerçek görüntü formatı, boyut ve piksel alanı birlikte doğrulanır. Symlink, yol kaçışı, mağaza dışı okuma ve değişmez dosyanın üzerine yazma `localFileStorage` tarafından reddedilir.

Kaynak orijinal korunur. Üç sınırlı WebP türevi 320, 640 ve 1200 piksel genişlik hedefleriyle, büyütmeden, döndürülmüş ve metadata'sı temizlenmiş olarak üretilir. Veritabanında kaynak/türev referansı, ölçüler, byte, durum ve hata kodu tutulur. `processing`, `ready`, `error` ve `detached` durumları UI'de başarılıymış gibi gizlenmez. İşleme kodu aynı anda tek upload çalıştıracak worker sözleşmesine uygun tutulmalıdır; mevcut yerel web akışında işleme isteği tamamlanmadan ürün bağlantısı hazır sayılmaz.

## Ürün bağlantısı

`product_media` ürün, görsel, isteğe bağlı etkin varyant, kapak/galeri rolü, sıra ve alt metni taşır. İlk görsel otomatik kapak olur; kapak değişiminde önceki kapak galeriye alınır. İlk görsel ayrılırsa kalan ilk görsel kapak yapılır. Varyant ilişkisi mağaza ve ürünle doğrulanır.

Görseli üründen ayırmak kaynak dosyayı silmez. Başka bağlantı yoksa asset `detached` olarak işaretlenir; fiziksel temizlik ayrı, güvenli bir çöp toplama işlemi olarak bırakılır. Böylece ürün geçmişi ve olası yeniden kullanım bozulmaz. Korumalı özel dosya sözleşmesi ürün görselleriyle karıştırılmaz.

## Yönetim ve yayın

Ürün ayrıntısındaki Görseller ve stok bölümü dosya seçme, alt metin, hazır/işleniyor/hata durumları, kapak yapma, ayırma ve klavye erişilebilirliği olan yukarı/aşağı sıralama düğmelerini sunar. Stok işlemi bu pakette yoktur ve sahte miktar gösterilmez. Medya API'si `products.read` ile okur, `products.write` ile yükleme/bağlama/sıralama/ayırma yapar.

`CatalogMediaGateway.hasReadyCover` artık gerçek `media_assets` + `product_media` kayıtlarını kontrol eder. Bu nedenle yayın için ürün açıklaması, pozitif etkin fiyat ve işlenmiş kapak birlikte gerekir. İşlenmemiş veya hatalı görsel yayın önkoşulu değildir.

## Doğrulama ve sınırlar

Geliştirme ve test veritabanlarına `0006_melted_marten_broadcloak` migration'ı uygulandı. `npm.cmd run db:verify`, katalog ve entegrasyon typecheck/lint kontrolleri ile web production build geçti. Mevcut storage sözleşmesi boyut/tür/symlink/mağaza izolasyonu ve checksum kontrollerini korur.

Worker'ın mail kuyruğu tek eşzamanlı çalışır; ağır görsel kuyruğu için aynı lease/idempotency/restart sözleşmesinin ayrı medya işi olarak bağlanması sonraki sertleştirme adımıdır. Otomatik görsel üretme, sabit beş görsel tavanı, stok hareketleri, kategori/koleksiyon ve CSV aktarımı bu paketin dışındadır.
