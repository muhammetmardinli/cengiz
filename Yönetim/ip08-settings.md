# IP-08 — İşletme ayarları, bağlantılar ve ekip

**Tarih:** 1 Kasım 2026. Uygulama `packages/settings`, ortak şemalar `packages/config/src/store-settings.ts`, ekranlar `apps/web/src/components/settings` altındadır. Migration `0004_wise_morlun`, geliştirme ve test veritabanlarına uygulandı.

## Kullanım ve kapsam

- `/yonetim/ayarlar`: mağaza adı/logo, firma ve iletişim bilgileri, etkin isteğe bağlı modüller ve izinli uygulama adresleri. TRY, Türkçe ve Europe/Istanbul sabittir. Bilinmeyen firma bilgileri boş bırakıldı.
- `/yonetim/ayarlar/baglantilar`: e-posta, ödeme ve kargo yapılandırması; dosya ve Google bağlantılarının mevcut durumu. Kaydedilen test/canlı tercihi, çalışan adaptör, yetenekler ve son kontrol ayrı gösterilir.
- `/yonetim/ayarlar/ekip`: en fazla 100 üyede rol, ek izinler, erişim durumu ve MFA özeti; en fazla 50 bekleyen davet ve teslim durumu; davet iptali ve üyenin oturumlarını kapatma. Rol özeti varsayılan ve ek izinleri ayırır. Son aktif sahip korunur.
- `/yonetim/ayarlar/sistem`: gerçek DB sorgu süresi, mağaza outbox sayıları, son yerel teslim ve mevcut worker denetim zamanı. Ölçülmemiş yedek/geri dönüş/medya durumu sağlıklı gösterilmez.
- `/yonetim/islem-gecmisi`: son 50 denetim olayı ve bu kayıtlar içinde eylem filtresi. Tam geçmiş arama/dışa aktarma aracı değildir.

Mağaza/bağlantı ayarları `providers.manage`, ekip `staff.manage`, rol değişimi `roles.manage`, geçmiş `audit.read` ile sunucuda korunur. Ayarlar, bağlantı, rol/erişim değişimi ve toplu oturum kapatma parola + yeni TOTP ile onaylanır. Bu kod telefona SMS olarak gönderilmez; mevcut doğrulama uygulamasından alınır. Kullanıcının mevcut hesabı ve MFA kurulumu değiştirilmedi.

## Veri ve güvenlik sınırları

Mağaza satırı kilitlenir; beklenen sürüm eşleşirse yeni, değişmez config kopyası eklenir. Eski sürümlü yazma 409 verir. Yeniden doğrulama kanıtı oturuma, bütün komuta ve beş dakikaya bağlıdır; kanıt tüketimi, değişiklik ve audit aynı transaction içindedir. Alan izinleri istemci menüsüne bırakılmaz.

Genel config yalnız marka, logo kimliği, para/dil/saat ve modülleri içerir. Firma/iletişim/izinli adresler özel JSON alanındadır; yetkisiz HTML/RSC yanıtına verilmez. İzinli adresler kanonik HTTPS origin veya yerel HTTP origin olabilir; joker, kullanıcı bilgisi, alt yol ve query kabul edilmez. Mevcut çalışma adresi listeden çıkarılamaz. Listeyi değiştirmek yeni hostingi, DNS'i veya auth çalışma zamanı origin'ini otomatik kurmaz.

Bağlantı sırları mevcut entegrasyon anahtarıyla AES-256-GCM şifrelenir; bağlam mağaza, bağlantı türü ve sürüme bağlıdır. Okuma yanıtı yalnız alanların dolu olup olmadığını bildirir. Aynı sağlayıcıda boş anahtar alanı mevcut değeri korur; silme açık seçimdir, sağlayıcı değişince eski sırlar kaldırılır. Audit ham anahtar, parola, firma alanı veya token içermez. Yeni anahtar üretimi/anahtar döndürme bu paketin işlemi değildir.

Logo yükleme en fazla 1 MiB PNG/JPEG/WebP kabul eder; gerçek çözümleme ve 4.194.304 piksel sınırı ardından en fazla 256×256 PNG'ye dönüştürülür, metadata çıkarılır. SVG/hareketli/bozuk dosya reddedilir. Dosya mağazaya bağlı değişmez depoda tutulur; panelde herkese açık dosya yolu yerine yetkili uçtan sunulur. Yönetici kaydetmeden önizleyebilir; diğer staff yalnız mevcut logoyu okuyabilir. Kullanılmayan yüklemelerin otomatik temizliği henüz yoktur.

İstekler 20 saniyede sonlandırılır; sonuç belirsizse yeniden yazmadan önce güncel veriyi yükleme uyarısı vardır. Ayar taslağı açıkken yalnız config sürümüne bağlı otomatik yenileme bekler; rol/izin değişimi beklemez. Sayfadan bağlantıyla ayrılırken ve pencere kapanırken kayıp uyarısı vardır. Taslak kalıcı depolanmaz; tarayıcı Geri hareketinde taslak koruması vaat edilmez. “Güncel bilgileri yükle” açık yenileme sağlar. Onay penceresi kapanınca parola/kod temizlenir.

## Sağlayıcılar ve yayın

Aktif e-posta adaptörü yerel posta kutusudur; gerçek alıcıya ileti gönderilmez. Resend/PayTR bilgilerini saklamak uzak adaptörü çalıştırmaz. Ödeme/kargo çalışma zamanı henüz yapılandırılmamıştır. Son sağlayıcı kontrolü yapılmadığı için boş, yetenekler doğrulanmamış gösterilir. Google müşteri girişi IP-15, PayTR sandbox IP-20, gönderi entegrasyonu sonraki paketlerdedir.

Kurulum listesi gerçek eksikleri gösterir; tüm alanları doldurmak yayın hazır durumunu açmaz. Hosting H01, gerçek sağlayıcı testleri, katalog/checkout ve yayın kapıları tamamlanmalıdır. Müşteri vitrin tasarımı IP-26 kapsamındadır.

## Kontroller

`npm.cmd run check` ortak lint/typecheck/build, birim/DOM ve HTTP smoke kontrollerini çalıştırır. `npm.cmd run settings:test` gerçek test PostgreSQL'inde sürüm yarışını, reauth, özel veri/sır sınırlarını, logo sahipliğini ve ekip akışlarını sınar. `npm.cmd run admin:test` üretim build'ini ve test DB'sini gerektirir; yetkisiz sayfaların özel ayarları içermediğini doğrular. Auth ve DB regresyonları ayrı komutlarla çalışır. Testler geçici mağaza/kullanıcı/dosya oluşturup kendi kayıtlarını temizler.

Sonuçlar [test/final.md](../test/final.md) içinde tutulur. Kullanıcı yeni ayar/bağlantı/ekip sayfalarının sorunsuz açıldığını bildirdi. Uygulama içi Browser bağlantısı yoktur; DOM/HTTP testleri gerçek tarayıcı görsel ve klavye matrisi yerine geçmez. IP-07'nin açık boyut/zoom kontrolü korunur.
