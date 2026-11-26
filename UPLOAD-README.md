# BatmanLife — sunucuya aktarım paketi

Bu paket kaynak kod ve kurulum hazırlığıdır. Canlı satışa hazır dağıtım değildir.
Marka BatmanLife, planlanan alan adı https://batmanlife.com. Telefon ve WhatsApp iletişim bilgilerini yalnızca korunan sunucu ortamında tanımlayın.

## Paketin içindekiler

Web uygulaması, worker, ortak paketler, PostgreSQL migration dosyaları, uygulama testleri, statik görseller/video klasörü, package-lock.json, ortam şablonu ve proje belgeleri.
FILES.json her dosyanın SHA-256 özetini içerir; ZIP yanında arşiv özeti bulunur.

## Nasıl yüklenir?

1. ZIP'i cPanel Dosya Yöneticisi veya SFTP ile hesabın uygulamaya ayrılmış **public_html dışında** bir dizinine yükleyin ve çıkarın. Proje kökü package.json bulunan dizindir. Kaynak klasörünü statik web kökü olarak sunmayın.
2. AktifSunucum cPanel hesabında Node 24.22.1, PostgreSQL 15 ve Terminal doğrulandı. Ana dizindeki `app.js`, cPanel Node.js Selector başlangıç dosyasıdır. `BATMANLIFE_PRELAUNCH=0` verilene kadar yalnız hazırlık sayfasını ve `/api/health` durumunu sunar. Gerçek e-posta ve ödeme tamamlanmadan bu değişkeni kapatmayın.
3. Node 24 etkin terminalde proje kökünde `npm ci --include=dev` çalıştırın. Worker tsx ile çalıştığı için mevcut paket yapısında dev bağımlılıklarını sonradan kaldırmayın.
4. Sunucuya özel korunan ortam dosyası hazırlayın. `.env.example` yalnız alan adları için referanstır; içindeki örnek anahtarlar geçersizdir. Gerçek sırları web kökü, Git veya sohbet içine yazmayın. Ortam dosyasının yolunu `CENGIZ_ENV_FILE` ile verin; web ve worker aynı ortamı okumalı. Mağaza kurulum betiği için `BATMANLIFE_PHONE` ve `BATMANLIFE_WHATSAPP` değerlerini de sunucu ortamında tanımlayın.
5. Veritabanı ve yetkiler kurulduktan sonra migration/mağaza kurulumu kontrollü yapılır. Yerel `db:setup` komutunu hosting üzerinde körlemesine çalıştırmayın. Test veritabanı üretim veritabanından ayrı olmalıdır. Mevcut yükleyici dört DB URL alanını da bekliyor.
6. Yeni sunucuda derleme: `npm run build --workspace @cengiz/web -- --webpack`. Windows node_modules veya .next çıktısı sunucuya taşınmaz.
7. Sağlayıcının süreç yönetimi doğrulandıktan sonra web için `npm run start`, worker için `npm run start --workspace @cengiz/worker` temel komutları kullanılabilir. Bunlar aşağıdaki üretim engelleri çözülmeden canlı yayın talimatı değildir.
8. Mevcut mağaza verisi kurulduktan sonra `node --import tsx scripts/configure-batmanlife.mts` önizleme, aynı komuta `--apply` eklemek marka ayarlarını kaydeder. Betik mevcut STORE_CODE kaydını gerektirir; mağaza veya yönetici hesabı oluşturmaz.

## Ayrı taşınacak veriler

Yerel .env.local, veritabanı dökümü, kullanıcı/sipariş verileri, yüklenmiş özel medya, fatura ve yerel posta kutusu bu arşivde yoktur. Yönetimden yüklenmiş görseller `local-data/storage` altında olabilir; bunlar DB kayıtlarıyla eşleşen, yetkili ve ayrı güvenli aktarım gerektirir. Statik public görselleri pakettedir.

## Canlıya geçişten önce açık işler

- Next.js ve eslint-config-next 16.4.6 sürümüne güncellendi. npm kurulum denetimi diğer bağımlılıklarda 9 orta seviye bulgu bildiriyor; tamamı temiz olarak değerlendirilmedi.
- Entegrasyon çalışma zamanı şu anda yalnız localhost ve local adaptörleri kabul ediyor. APP_ORIGIN'i tek başına batmanlife.com yapmak yeterli değildir; gerçek ortam adaptörleri ve kalıcı medya yapılandırması tamamlanmalıdır.
- Gerçek e-posta teslimi ve PayTR canlı ödeme/bildirim/iade doğrulanmalıdır.
- İşletme/yasal bilgiler, DNS, TLS, yedekleme/geri yükleme ve erişim kontrolleri tamamlanmalıdır. Arama motoru indekslemesi kontrollerden sonra açılır.

Ayrıntılar: Yönetim/batmanlife-yayin.md. Sunucu bilgileri gelene kadar bu paket hazırlık ve inceleme içindir.

Son hazırlık: `node scripts/release-check.mjs` kaynak kodundaki bilinen yayın engellerini raporlar. Başarılı sonuç bile uzak sunucu kabul testlerinin yerine geçmez. Bu sürümde gerçek e-posta ve canlı ödeme hâlâ engeldir.

Logo: seçilen çağdaş sans-serif yönüne uygun geçici HTML yazı logosu kullanılır. Sunum görselinin orijinal SVG dosyası teslim edilmediği için birebir vektör logo içermez.
