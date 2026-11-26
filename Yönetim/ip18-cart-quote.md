# IP-18 — Sepet, teklif ve checkout çekirdeği

## Uygulanan çekirdek

`@cengiz/checkout` paketi mağaza kapsamlı sepet, sepet satırı ve teklif
kayıtlarını PostgreSQL'e bağlar:

- Misafir sepetleri token özetiyle, üye sepetleri müşteri kimliğiyle ayrılır.
- Satır adetleri 1–1000 aralığında tutulur.
- Her değişiklik optimistic version ile korunur; eski sürüm `STALE_CART` ile reddedilir.
- Teklif, istemci toplamını kabul etmez; yayınlanmış/etkin varyantı, güncel fiyatı,
  vergi oranını ve kullanılabilir stoğu veritabanından yeniden okur.
- Teklif snapshot'ı TRY kuruşlarını string olarak taşır ve sınırlı süreyle geçerlidir.
- Ürün, fiyat veya stok değişmişse teklif `CART_CHANGED` ile fail-closed davranır.
- Kargo, mağazanın sürümlü ayarları ve adres/ürün ölçülerinden sunucuda hesaplanır.
- Kupon hesabı `@cengiz/promotions` adapter'ından alınır; istemci indirimi kabul edilmez.

## Kapsam dışı

Sipariş kaydı IP-19, ödeme kesinleştirme IP-20 kapsamındadır.
PayTR çağrısı IP-20'de yapılacaktır; bu çekirdek ödeme olmuş gibi davranmaz.

## IP-18.3 başlangıç sözleşmesi

Checkout başlatma komutu idempotency anahtarı, teklif kimliği, adres snapshot'ı
ve iki ayrı kanıt ister: aydınlatma metni ile mesafeli sözleşmenin belirli
revizyonları. Intent önce `started` olarak kaydedilir; stok rezervasyonu
başarılı olmadan `reserved` durumuna geçmez. Rezervasyon adapter'ı yoksa
`STOCK_RESERVATION_UNAVAILABLE` döner ve ödeme/sipariş oluşturulmaz.

## Kanıt

- `npm.cmd run test -w @cengiz/checkout`: 2/2 geçti.
- `npm.cmd run lint -w @cengiz/checkout`: başarılı.
- `npm.cmd run typecheck -w @cengiz/checkout`: başarılı.
- `npm.cmd run db:migrate:test`: başarılı.
- `npm.cmd run test -w @cengiz/checkout`: 3/3 geçti.
- `npm.cmd run typecheck`: repository genelinde başarılı.
- `apps/web/src/app/api/checkout/route.ts`: aynı-origin kontrolü, create/get/mutate/quote/begin aksiyonları ve açık hata dönüşleriyle bağlandı.
- `packages/checkout/src/runtime.ts`: mağaza kapsamlı runtime ve katalog stok rezervasyon adapter'ı eklendi.

## Tamamlanan 18.4 / 18.5

- Teklif üretimi güncel ürün, fiyat, vergi, stok, kargo ayarı ve kampanyayı yeniden okur.
- Eski sepet sürümü, eski veya süresi dolmuş teklif checkout başlangıcında reddedilir.
- Aynı idempotency anahtarı aynı istek için aynı intent'i döndürür; farklı içerik `IDEMPOTENCY_CONFLICT` olur.
- Stok ve kupon rezervasyonları checkout kaynağıyla tutulur; sonraki rezervasyon başarısızlığında daha önce yapılan tutma geri bırakılır.
- Rezervasyon süresi 15 dakikadır; ödeme/sipariş kesinleştirme yapılmaz.

## Açık sınırlar

- Sipariş oluşturma IP-19, gerçek ödeme veya PayTR çağrısı IP-20 kapsamındadır.
- Müşteri checkout arayüzü IP-29 kapsamındadır.

## 3 Kasım 2026 hızlı denetim

- Müşteri sepeti API işlemlerinde oturum profili ile gönderilen müşteri kimliği eşleştiriliyor.
- Kargo ayarı her teklifte DB’den okunuyor; checkout başlatılırken ayar sürümü, ürün fiyatı/vergi/yayın durumu ve hukuki metin sürümü yeniden doğrulanıyor.
- Ücretsiz kargo eşiği indirim sonrası ürün tutarıyla hesaplanıyor.
- JSONB alan sırası nedeniyle oluşan yanlış eski teklif ve idempotency çakışması düzeltildi.
- Uygulama rolünün checkout tabloları için eksik izinleri tamamlandı.
- Gerçek PostgreSQL regresyonu eski fiyat/ayar, yabancı sahiplik, başarılı intent ve tekrarlı komutu doğruladı. Gerçek stok/kupon adapter bütünleşmesi ayrıca açık.
