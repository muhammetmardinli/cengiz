# IP-36 — Yönetim bildirimleri ve ürün işlemleri

9 Kasım 2026. **Yerel uygulama tamamlandı; görsel kullanıcı incelemesi açık.** Üç ek paketten ilkidir; medya/yayın yönetimi IP-37, arama/SEO IP-38 olarak planlandı.

## Bildirim merkezi

- Paneldeki zil, çekmece açılmadan da okunmamış sayısını gösterir. Panel görünürken 30 saniyede bir ve pencereye dönüldüğünde yenilenir. Arka planda sorgu durur; üst üste istek ve eski yanıtların yeni filtreye yazılması önlenir.
- Yeni sipariş ile ödeme doğrulanması ayrı olaylardır. Ödemesi beklenen sipariş ödendi gibi sunulmaz. Ödeme incelemesi, gerçek iptal, ürün/para iadesi, destek kaydı/yeni müşteri mesajı, mahremiyet talebi ve ileti teslim hataları kapsanır. İptal isteği destek üzerinden geliyorsa talep konu başlığıyla destek bildiriminde görünür; gerçekleşen iptal ayrıca bildirilir.
- Olaylar kaynak yazımıyla aynı PostgreSQL transaction'ında kalıcılaşır. Başarısız/geri alınan işlem bildirim bırakmaz. Aynı sipariş/ödeme callback'i tekrarlandığında kayıt çoğalmaz. Aynı destek kaydındaki yeni müşteri mesajları tek bildirimde gruplanır, sürümü artırıp yeniden okunmamış olur. İç not/yönetici yanıtı yeni müşteri mesajı sayılmaz.
- Sipariş için `operations.read`, stok için `products.read`, destek için `customers.read`, hak talebi için `customers.write`, ürün iadesi için `returns.review`, finansal inceleme/para iadesi için `finance.read`, teslim hatası için `providers.manage` gerekir. Liste, sayaç ve okundu komutları aynı mağaza/yetki filtresini uygular.
- Okundu/okunmadı bilgisi ekip üyelerinin kendi hesaplarına aittir; sayfa yenilemesiyle kaybolmaz. Komut, görülen bildirim sürümünü taşır. Bu sırada yeni mesaj gelirse eski sürümle yeni mesaj okunmuş sayılamaz. Toplu işlem yalnız mevcut sayfadaki en fazla 30 kaydı işler; diğer sayfalara dokunmaz.
- Okunmamış/tümü, tür ve önem filtreleri, tarih, ilgili kayda bağlantı ve 30 satırlık sayfalama vardır. Eski 50 kayıt sınırının arkasındaki bildirimler ulaşılmaz kalmaz. Hata görünür uyarı ve yeniden deneme verir; bağlantı hatası sıfır bildirim gibi gösterilmez.

Bu paket panel içi bildirimdir. İşletim sistemi push bildirimi, ses, SMS veya yöneticiye dış e-posta gönderimi eklenmedi. İlk yükleme mevcut bildirimleri yeni olaymış gibi pop-up yağmuruna dönüştürmez.

## Stok uyarıları ve ilk giriş

Kullanılabilir stok fiziksel − satılamaz − rezervedir. Tükenen stok “Önemli”, eşik altı stok “Dikkat” olarak ayrılır. Mağaza varsayılanı 5 adettir; stok düzenleme yetkisiyle merkezden değiştirilebilir. 0 yalnız tükenen stoğu uyarır. Varyantta ayrıca tanımlanmış pozitif eşik varsa o önceliklidir. Arşivlenmiş, kaldırılmış veya satışa kapalı varyant uyarı üretmez; taslak ürün açıkça etiketlenir.

Aynı düşük stok durumundaki her adet değişimi yeni bildirim üretmez. Stok normale dönünce uyarı çözülür; yeniden düşerse aynı kayıt yeni sürümle açılır. En son durum/zaman bildirimde, ayrıntılı geçmiş stok hareketlerindedir. Katalog kaydının geçici varyant kapatma/açma adımları sahte uyarı üretmesin diye stok uzlaştırması transaction sonunda son veriyi okur. Zamanlamanın temeli [PostgreSQL 17 deferred trigger sözleşmesidir](https://www.postgresql.org/docs/17/sql-createtrigger.html).

Yeni ürünün her varyantında **SKU'nun hemen altında Başlangıç stok adedi** bulunur. 0–1.000.000.000 arası tam sayı kabul edilir. Pozitif ilk stok için `stock.adjust` gerekir. Ürün, fiyat/varyant, ilk bakiye ve gerekçeli ilk stok hareketi aynı transaction'dadır; tekrar aynı oluşturma isteği stok eklemez. Aynı kimlikle farklı oluşturma içeriği 409 verir. Bir varyant çakışırsa önceki varyantın ilk stok yazımı da geri alınır. Çoğaltma yeni kimlikler ve sıfır başlangıç stoğuyla açılır.

Mevcut ürün formu fiziksel/kullanılabilir stoğu ve stok hareketi bağlantısını gösterir. Ürün düzenleme eski bakiyeyi sıfırlamaz; sonraki değişiklikler mevcut sürümlü/gerekçeli stok işlemlerinden yapılır. Kategori/görsel kaydı sonraki adımda hata verirse oluşturulmuş ürün/ilk stok korunur; ilk stok tekrar eklenmez.

## Ürün tablosu

Ürün, durum, fiyat, kullanılabilir stok ve güncelleme başlıkları iki yönde sıralar. İşlem sütunu sıralanmaz. Başlıklarda `aria-sort` ve klavye ile kullanılabilen butonlar bulunur. Filtre/sayfa boyutu korunur, sayfa 1'e döner. Sıralama yalnız ekrandaki satırlara değil tüm filtreli sorguya sunucuda uygulanır; eşitlikler kimlikle kararlıdır. Fiyat iki yönde de etkin varyantların en düşük fiyatıdır; fiyatı olmayan kayıtlar sonda kalır.

## Veri ve işletim

- `0027_brave_harrier.sql`: kalıcı bildirim/mağaza eşik tabloları, kaynak triggerları, ürün oluşturma tekrar hash'i; mevcut eylem bekleyen kayıtları ve stok durumunu devralma.
- `0028_notification_stock_commit.sql`: stok uzlaştırmasının transaction sonuna taşınması. Uygulanmış 0027 değiştirilmeden ayrı migration kullanıldı.
- Uygulama izinleri `scripts/db/local.mjs` üzerinden geliştirme ve test DB'lerine uygulandı. Bildirim kayıtlarını istemci doğrudan silemez; okundu bilgisi ayrı tutulur.
- `/api/admin-notifications`: özel/no-store GET ve Origin/JSON/boyut/sürüm denetimli POST. GET ve okundu için 120/dakika, eşik ayarı için 10/dakika sınırı. Oturum/yetki her istekte sunucuda doğrulanır.
- `test:admin`, `test:admin-db` ve IP-30 çalıştırıcısı yeni senaryoları içerir. IP-30'un önceki kapasite değerleri kendi SHA/build kayıtlarına aittir; yeni bildirim triggerlarıyla iki ölçekli kapasite bu pakette tekrar ölçülmedi.

## Doğrulama

| Kontrol | Gerçek sonuç |
| --- | --- |
| Bildirim + katalog/ilk stok + stok/checkout + UI regresyonları | 42 test kaydı geçti |
| Kontrollü HTTP Request/Response güvenlik testi | 1 test geçti; oturum, Origin, içerik türü, 12 KB sınırı, şema ve oran sınırı |
| Worker gerçek DB/yeniden deneme/süreç ölümü | 9 test kaydı geçti |
| Finansal stok/kupon eşzamanlılığı | 7 test kaydı geçti |
| Toplam | 59 otomatik test kaydı; tekrar koşuları ikinci kez toplama eklenmedi |
| Lint / types | Web, katalog, DB ve değişen scriptler geçti; üretim derlemesinin TypeScript aşaması da geçti |
| Üretim build | Next 16.4.3, webpack; geçti |
| Gerçek üretim HTTP | 5 kontrol: sağlık, anonim bildirim GET/POST, korumalı ürün listesi, giriş CSP |
| Müşteri mağazası HTTP | 22 sayfa geçti; örnek ve gerçek sağlayıcı kabulünün yerine geçmez |
| Görsel/mobil tarayıcı | Çalıştırılmadı; Browser bağlantı listesi boş. DOM testi görsel kabul sayılmadı |

Kanıtlar: [test/ip36/checks.json](../test/ip36/checks.json), [üretim HTTP](../test/ip36/http.json); ayrıntılı günlükler `local-data/ip36-*.log`. İlk test hazırlığında eksik kimlik/kanonik SKU/yetki export'u ve kökten çalışan UI testinde tsconfig yolu düzeltildi; başarısız ilk denemeler başarılı koşular diye sayılmadı. Fixturelar yalnız test DB'dedir; aktif mağazaya örnek ürün/sipariş eklenmedi, dış alıcıya ileti veya gerçek ödeme yapılmadı.

Yeniden kontrol için proje kökünde:

```powershell
node_modules/.bin/tsx.cmd --tsconfig apps/web/tsconfig.json --test --test-concurrency=1 apps/web/tests/admin-notifications-db.test.ts apps/web/tests/admin-operations.test.tsx apps/web/tests/catalog-editor.test.tsx apps/web/tests/notification-http.test.ts packages/catalog/tests/catalog.test.ts packages/catalog/tests/inventory.test.ts packages/checkout/tests/checkout-db.test.ts packages/checkout/tests/storefront-db.test.ts packages/checkout/tests/pool-db.test.ts
npm.cmd run worker:test
npm.cmd run spike:ip03
```

Üretim build ve sunucu yenilemesi bittikten sonra `node scripts/quality/ip36-http.mjs` ve `node apps/web/tests/storefront-live-http.mjs` çalıştırılır. Build ile HTTP kontrolü aynı anda çalıştırılmaz.
