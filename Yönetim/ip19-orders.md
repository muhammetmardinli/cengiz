# IP-19 — Sipariş kayıtları

## Tamamlanan kapsam (3 Kasım 2026)

- `orders`, `order_items` ve `order_events` mağaza kapsamlı migration 0017/0018 ile eklendi. Sipariş, ödeme, hazırlama, gönderi ve iade durumları ayrı alanlarda; başlangıç ödeme durumu `pending`.
- `createOrderService.fromCheckout` yalnız ayrılmış ve süresi dolmamış stok rezervasyonu olan niyeti siparişe çevirir. Mağaza kilidi, niyet kilidi ve tekil indeks çift komutu tek siparişte toplar.
- Adres, hukuki teyit, teklif tutarı/satırları ve ürün adı/SKU anlık kopyalanır; satırlar geçmiş katalog değişikliğinden etkilenmez.
- `/yonetim/siparisler` liste, arama/durum filtresi, ayrıntı, teslimat adresi, iç not ve değişmez zaman çizelgesini sunar. API aynı mağaza ve personel oturumu sınırlarıyla korunur.
- Sipariş, ödeme, hazırlama, gönderi ve iade durumları ayrı tutulur. Yalnız açıkça izin verilen geçişler çalışır; `Ödendi`, gönderildi veya iade sonucu yönetim ekranından taklit edilemez.
- Adres yalnız gönderi beklerken düzeltilebilir; eski ve yeni değer zaman çizelgesine yazılır.
- Manuel sipariş ürün/adet/adres girdisini gerçek sepet, güncel fiyat/kargo/kupon, hukuki metin ve stok rezervasyonu hattından geçirir. Ödeme durumu `pending` başlar.
- Sipariş CSV çıktısı ayrı `customers.export` izni, özel/no-store yanıtı ve formül enjeksiyonu korumasıyla indirilir.
- Gerçek PostgreSQL testi aynı niyetin tekrarını, anlık kopyayı, not/adres/durum geçişlerini, CSV’yi ve manuel siparişi doğruladı. Üretim sunucusu testi anonim erişim, Origin ve dışa aktarma yetkisini doğruladı.

## Sonraki paket sınırı

Gerçek PayTR ödeme kesinleştirmesi IP-20; paket/gönderi ve takip IP-21; iptal, ürün/para iadesi IP-22 kapsamındadır.

## Hızlı yeniden inceleme (4 Kasım 2026)

IP-19 kabul maddeleri kod ve gerçek DB testi üzerinden yeniden kontrol edildi. Tarihsel teklif/ürün/adres/sözleşme kopyaları, ayrı durum alanları, izinli geçişler, yönetim ekranı, gerçek fiyat/stok hattını kullanan manuel sipariş ve korumalı CSV mevcut; ödeme hâlâ yönetici tarafından taklit edilemiyor. IP-20 ödeme olayları ve IP-21 paket/gönderi olayları aynı zaman çizelgesine eklenerek sınırlar korundu. Yeni kritik IP-19 kusuru bulunmadı; durum **Doğrulandı**.
