# IP-20 — PayTR test entegrasyonu altyapısı

## Uygulanan kapsam (4 Kasım 2026)

- PayTR iFrame API 1. ve 2. adım sözleşmesi güncel resmî dokümana göre uygulandı. Token isteği sunucu tarafında `https://www.paytr.com/odeme/api/get-token` adresine form olarak gider; `merchant_key` ve `merchant_salt` dış isteğe alan olarak eklenmez.
- Oturum token'ı ve callback hash'i resmî birleştirme sırasıyla HMAC-SHA256/base64 üretir. Callback karşılaştırması sabit zamanlıdır.
- `payment_attempts` benzersiz `merchant_oid`, istek tutarı, sağlayıcı durumu ve tekrar güvenli komut anahtarını saklar. `payment_notifications` ilk doğrulanmış bildirimi `merchant_oid` temelinde kalıcılaştırır.
- Bildirim ucu `/api/payments/paytr/callback` oturum istemez, yalnız URL-encoded POST kabul eder, gövde/tekrar alan sınırı uygular ve yalnız işlem tamamlandıktan sonra düz metin `OK` döndürür.
- Tarayıcı dönüşü siparişi ödemez. Yalnız geçerli imzalı callback; sipariş, stok rezervasyonu, kupon hakkı, ödeme denemesi, zaman çizelgesi ve `commerce_outbox` olayını kesinleştirir.
- İstek tutarı, TRY/TL ve test modu denetlenir. Fark, geç stok veya kapalı kupon sonucu `paid` yapılmaz; sipariş/deneme incelemeye alınır ve outbox olayı oluşur.
- Başarısız bildirim aktif stok/kupon rezervasyonlarını tekrar güvenli çözer. Ödeme alınmış siparişe sonradan gelen başarısız bildirim sonucu geri çevirmez.
- PayTR mağaza numarası/key/salt mevcut şifreli Bağlantılar ekranından test ortamı olarak girilebilir. Canlı bağlantı kod tarafından kapalıdır.

## Doğrulama

- Sabit hash vektörü, form alanları ve sırların gönderilmemesi için 2 yeni sözleşme testi eklendi; entegrasyon paketi toplam 6/6 test geçti.
- Gerçek PostgreSQL testinde token oturumu, aynı komutla iki sekme yarışı, imzalı callback, 100 eşzamanlı callback tekrarı, tek stok kesinleştirme, tek outbox olayı ve yanlış imza reddi doğrulandı.
- Migration 0019 geliştirme ve test veritabanlarına uygulandı; en-az-yetki tablo izinleri güncellendi.

## Açık engel

PayTR başvurusu/test hesabı, `merchant_id`, `merchant_key`, `merchant_salt` ve PayTR'nin erişebileceği HTTPS bildirim adresi henüz yoktur. Bu nedenle gerçek sandbox misafir/üye işlemi yapılmadı; IP-20'nin altyapısı hazır, paket H02/H06 nedeniyle **Engelli** ve G2 geçilmiş sayılmaz. Bilgiler geldiğinde Bağlantılar ekranından test ayarı girilecek, bildirim URL'si PayTR paneline kaydedilecek ve gerçek sandbox kanıtı bu dosyaya eklenecektir.

Resmî protokol kaynakları: <https://dev.paytr.com/iframe-api/iframe-api-1-adim>, <https://dev.paytr.com/iframe-api/iframe-api-2-adim>.
