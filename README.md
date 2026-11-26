# Yeniden kullanılabilir e-ticaret altyapısı

Bu depo ilk mağaza için geliştirilen, daha sonra farklı işletmelere ayrı kurulumlarla uygulanabilecek e-ticaret çekirdeğinin başlangıcıdır. IP-01–IP-03 yerel temeli, IP-05 yönetici kimliği ve IP-06 worker/outbox hazırdır. IP-07 yönetim çerçevesi uygulandı; ayrıntılı ekran boyutu matrisi incelemededir. IP-04 hosting denemesi erişim bekler; ürün, sipariş ve ödeme modülleri sonraki paketlerdedir. Kapsam ve sıra [iş paketleri](Yönetim/work-packages.md) dosyasındadır.

## Gereksinimler

- Node.js 24 LTS ve npm 11
- Windows PowerShell'de `npm` yerine `npm.cmd` kullanın; bu makinede `npm.ps1` yürütme ilkesiyle engelleniyor.
- Yerel veritabanı için PostgreSQL 17 ikilileri gerekir. Bu bilgisayarda `C:\Program Files (x86)\PostgreSQL\17\bin` altında kurulu; başka konumdaysa `PG_BIN` ortam değişkenini o `bin` klasörüne ayarlayın.

## Yerel çalışma

Proje kökünde:

```powershell
npm.cmd ci
npm.cmd run env:check
npm.cmd run dev
```

Web: <http://127.0.0.1:3000>

Canlılık kontrolü: <http://127.0.0.1:3000/api/health>

Başlangıç portu doluysa `npm.cmd run dev -- --port 3001` yerine web çalışma alanını doğrudan çalıştırın:

```powershell
npm.cmd run dev -w @cengiz/web -- --port 3001
```

`.env.example` başlangıç şablonudur. `env:check` şablonu ve varsa süreçte tanımlı `PORT`/`APP_ORIGIN` değerlerinin biçimini doğrular; bu iki değer henüz web çalışma zamanına bağlanmaz. Veritabanı adresleri ve rastgele parolalar `db:init` ile Git dışında kalan `.env.local` dosyasına yazılır. Gerçek anahtar ve parolalar kaynak koda veya Git'e eklenmez.

Canlı SMTP için `AUTH_MAIL_MODE=smtp`, `INTEGRATIONS_MODE=remote` ve HTTPS kök adresi tanımlanır. Posta sunucusu, port, gönderici ve parola `/yonetim/ayarlar/baglantilar` ekranındaki SMTP ayarlarında saklanır; SMTP parolası şifreli envelope içinde tutulur ve arayüzde gösterilmez.

## Yerel PostgreSQL

Docker gerekli değildir. Aşağıdaki komut projeye özel kümeyi `local-data/postgres` altında kurar, yalnız `127.0.0.1:5432` adresinde başlatır ve farklı `cengiz_dev` / `cengiz_test` veritabanlarını hazırlar. Mevcut Windows PostgreSQL servisini veya onun verilerini değiştirmez.

```powershell
npm.cmd run db:setup
```

`db:setup` sırasıyla kurulumu, geliştirme/test migration'larını, en az yetkili tablo izinlerini, sentetik seed'i ve doğrulamayı çalıştırır. Bu paketteki ilk migration ve sentetik seed tekrar çalıştırıldığında mevcut kayıtları değiştirmez. Sonraki migration'ların etkisini uygulamadan önce üretilen SQL üzerinden ayrıca inceleyin. Ayrı komutlar:

```powershell
npm.cmd run db:status
npm.cmd run db:stop
npm.cmd run db:start
npm.cmd run db:generate
npm.cmd run db:migrate
npm.cmd run db:migrate:test
npm.cmd run db:grants
npm.cmd run db:seed
npm.cmd run db:verify
npm.cmd run db:test
```

Şema `packages/db/src/schema.ts`, sürümlü SQL ve snapshot `packages/db/drizzle` altındadır. Yeni şema değişikliğinde `db:generate` ile SQL'i üretip inceleyin, sonra iki migration ve izin adımlarını uygulayın. `db:test` yalnız yerel PostgreSQL çalışırken gerçek veritabanında çalışır. Normal `check` zinciri CI'da veritabanı servisi gerektirmez; DB testleri ayrıca yürütülür.

Yerel kurulumda `cengiz_admin` yalnız küme/rol hazırlığına, `cengiz_migrator` şema geçişine, `cengiz_app` uygulama sorgularına ayrılmıştır. `audit_events` uygulama rolü için ekleme/okuma izni taşır; değiştirme/silme izni yoktur. Windows'ta `db:init`, `.env.local` ve `local-data` erişimini mevcut kullanıcı, SYSTEM ve yöneticilerle sınırlar. `/api/health` yalnız web canlılığını bildirir, PostgreSQL hazır olduğunu iddia etmez. Yerel PostgreSQL 17.6 ile doğrulandı; desteklenen en yeni 17.x yamasına yükseltme, mevcut sistem kurulumuna müdahale etmeden ayrıca planlanmalıdır.

## Yönetici girişi

Veritabanı kurulumundan sonra:

```powershell
npm.cmd run worker:setup
npm.cmd run auth:bootstrap -- --email adres@example.com --name "Görünen Ad"
npm.cmd run auth:status
npm.cmd run dev
```

Giriş: <http://127.0.0.1:3000/yonetim/giris>. Ayrı terminalde `npm.cmd run worker` açık olmalıdır. İlk sahibin davet bağlantısı worker tarafından `local-data/mailbox` altında, Git dışında ve daraltılmış Windows erişimiyle saklanır. `npm.cmd run mailbox` maskeli listeyi gösterir; ilgili HTML dosyasını Dosya Gezgini'nden açıp en az 12 karakterlik parolanızı belirleyin. Girişten sonra doğrulama uygulamasını kurup kurtarma kodlarını güvenli saklayın. Yerel yakalayıcı gerçek e-posta göndermez. Mevcut sahip veya geçerli sahip daveti varsa bootstrap ikinci sahip oluşturmaz.

Bu bilgisayarda ilk sahip parolasını ve MFA kurulumunu tamamladı. Eski ilk parola kısayolları tüketilmiş davete aittir; yeniden bootstrap gerekli değildir. Normal girişte kendi belirlediğiniz parola ve doğrulama uygulamanızdaki kod kullanılır. Parola kurtarma iletileri de yeni yerel posta kutusuna kuyruk üzerinden gelir. Token/parola/anahtar dosyalarını paylaşmayın veya Git'e eklemeyin. `auth:status` aktif sahip, MFA ve bekleyen davet sayısını gösterir. Kimlik ve entegrasyon ayarları `worker:setup` ile mevcut değerler korunarak hazırlanır. Yerel yakalayıcı uzak alan adına açılmaz; üretim e-posta sağlayıcısı henüz bağlanmadı.

Worker kurulumu, yeniden deneme, posta kutusu, şifreleme ve dosya sınırları [IP-06 işletim kaydındadır](Yönetim/ip06-operations.md). `npm.cmd run worker:probe`, gerçek alıcıya gönderilmeyen tekil sentetik bir teslim üretir; `worker:status` kuyruk/outbox sonucunu gösterir. Worker kapalıyken yeni işler kalıcı kuyrukta bekler.

Sunucu izinleri, kısa süreli yeniden doğrulama, oturum iptali, API sözleşmesi ve sürüm kararları [IP-05 güvenlik kaydındadır](Yönetim/ip05-security.md). Sonraki route/action, `@cengiz/auth` hizmetinin `requireStaff` kontrolünü kullanır.

## Yönetim paneli

Panel: <http://127.0.0.1:3000/yonetim>. Başarılı MFA sonrasında bu sayfa açılır. Hesap menüsündeki “Güvenlik ve oturumlar”, gerçek oturum iptali ekranına döner. Mevcut sahip hesabını yeniden oluşturmak gerekmez.

272 px menü, üst çubuk, izinli gezinme ve ortak bileşenler `design.md` temelindedir. Geliştirme sunucusunda grafik ve kartlar açık etiketli örnek Ekim 2026 verisini gösterir; üretim build'inde bu örnekler verilmez. Gerçek raporlar IP-24'te bağlanır. Henüz hazır olmayan modüller “Hazırlanıyor” sayfasına gider; kayıt veya finansal işlem yapılmış gibi davranmaz. Arama şimdilik yetkili panel sayfalarını bulur, bildirimler ve canlı dönem filtreleri henüz bağlı değildir.

Finans ve müşteri alanları role göre sunucuda çıkarılır. Her korunan sayfa gerçek oturum/MFA kontrolü yapar. Ortak `packages/ui` bileşenleri, responsive ölçüler ve açık doğrulama sınırları [IP-07 kaydındadır](Yönetim/ip07-ui.md).

İşletme bilgileri ve logo <http://127.0.0.1:3000/yonetim/ayarlar> adresinden yönetilir. Bağlantılar, ekip, sistem durumu ve işlem geçmişi aynı menüdedir. Kritik kayıtta mevcut parola ve doğrulama uygulamasındaki yeni kod gerekir. Sağlayıcı bilgisi kaydetmek canlı hizmeti etkinleştirmez; e-posta halen yerel kutuya gider. Kurulum, sınırlar ve komutlar [IP-08 kaydındadır](Yönetim/ip08-settings.md).

`npm.cmd run settings:test`, yerel test PostgreSQL'inde ayar/bağlantı sürüm yarışları, gerçek yeniden doğrulama, logo ve ekip akışlarını sınar. `check` zincirindeki settings testleri DB gerektirmeyen şema/görsel çözümleme kontrolleridir. Şema güncellemesi için `db:migrate`, `db:migrate:test` ve `db:grants` sırasıyla çalıştırılır; bu bilgisayarda IP-08 geçişi uygulandı. Mevcut sahip için yeniden bootstrap yapılmaz.

## Ürün kataloğu

<http://127.0.0.1:3000/yonetim/urunler> üzerinden ürün, fiyat, seçenek/varyant ve arşiv durumu yönetilir. Fiyatlar KDV dahil TL'dir; ürünün vergi oranını işletme belirler. Maliyet ayrı yetki gerektirir. Yeni ürün ekranında görseller, kategori ve SKU başına ilk stok aynı Kaydet akışında girilir; görseller sürükle bırakla sıralanır. Hazır kapak ürün listesinde küçük görünür. Kategoriler <http://127.0.0.1:3000/yonetim/kategoriler>, koleksiyonlar <http://127.0.0.1:3000/yonetim/koleksiyonlar> adresindedir. Sonraki stok hareketleri <http://127.0.0.1:3000/yonetim/stok> ekranında gerekçeli işlemle yönetilir. Sürümlü CSV içe/dışa aktarma <http://127.0.0.1:3000/yonetim/aktarimlar> adresindedir. [IP-09 ürün sözleşmesi](Yönetim/ip09-catalog.md), [IP-10 medya kaydı](Yönetim/ip10-media.md), [IP-11 gruplama kaydı](Yönetim/ip11-groups.md), [IP-12 stok kaydı](Yönetim/ip12-inventory.md) ve [IP-13 CSV kaydı](Yönetim/ip13-csv.md) sınırları açıklar.

`npm.cmd run checkout:test` ayrılmış checkout niyeti, eski teklif reddi ve tekil sipariş anlık kopyasını gerçek test DB üzerinde doğrular.

`npm.cmd run catalog:test` gerçek test DB'sinde fiyat/izin/SKU/sürüm, kategori/koleksiyon, 500/1.000 ürün sayfalama ve stok/rezervasyon yarışlarını çalıştırır. `0005`–`0008` migration'ları bu makinede geliştirme ve test ortamına uygulanmıştır; başka kurulumda `db:migrate`, `db:migrate:test`, `db:grants` gerekir. `GET /api/catalog/visible` yayındaki ürünler için müşteri kataloğu sorgu sözleşmesidir; müşteri arayüzü IP-27 kapsamındadır. Normal `check` zinciri DB gerektirmeyen katalog testlerini de içerir.

## Kalite komutları

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run test
npm.cmd run auth:test
npm.cmd run worker:test
npm.cmd run admin:test
npm.cmd run settings:test
npm.cmd run catalog:test
```

`test`, para çekirdeği, React giriş/SSR hydration, entegrasyon, ortak UI odağı/kontrastı ve panel veri/rol testlerini, ardından üretim sunucusunda ana sayfa ile `/api/health` HTTP kontrollerini çalıştırır; önce `build` çalışmalıdır. Tek komutla uygulama kontrolleri için `npm.cmd run check` kullanılır. React regresyonları `npm.cmd run test:auth-ui -w @cengiz/web` ile de çalışır. `auth:test`, `db:test`, gerçek süreç ölümü/yeniden teslimi sınayan `worker:test` ve üretim sayfalarındaki gerçek oturum/izinleri sınayan `admin:test` yerel test PostgreSQL'i gerektirir. `admin:test` önce build ister, geçici test mağazalarını ve sunucusunu sonunda temizler; gerçek sahip hesabını değiştirmez. Teknik denemeler ayrıca yürütülür:

```powershell
npm.cmd run spike:ip03
npm.cmd run spike:media
```

`spike:ip03`, test veritabanında geçici şemalar açar ve sonunda siler. Better Auth/Drizzle/TOTP, 20'li stok ve kupon yarışları, pg-boss transaction ve worker tekrarını sınar. `spike:media` 10 **sentetik** görseli bellekte dönüştürür; gerçek ürün fotoğrafı ölçümü değildir. IP-03 para/zaman kararları, elle örnekler ve açık ticari girdiler [teknik kanıtta](Yönetim/ip03-technical-evidence.md); komut sonuçları [test kaydında](test/final.md) tutulur.

## Depo düzeni

| Yol | Sorumluluk |
| --- | --- |
| `apps/web` | Next.js App Router web uygulaması ve HTTP uçları |
| `apps/worker` | Ayrı pg-boss worker, kurulum/durum/yeniden deneme komutları ve gerçek süreç ölümü testleri |
| `packages/commerce` | İlk kesin para, vergi, indirim dağılımı ve iade payı çekirdeği; diğer ticaret kuralları sonraki paketlerde |
| `packages/db` | PostgreSQL şema, erişim, migration, seed ve gerçek DB testleri |
| `packages/auth` | Yönetici kimliği, MFA, davet, sunucu izinleri, oturum ve audit |
| `packages/contracts` | Veri ve API sözleşmeleri |
| `packages/integrations` | Atomik outbox yayıncısı, şifreli talepler, yerel posta/dosya adaptörleri ve ödeme/kargo sözleşmeleri |
| `packages/config` | Doğrulanmış ortam ve işletme yapılandırması; tarayıcı için saf `/store` şemaları |
| `packages/settings` | Sürümlü işletme ayarları, şifreli bağlantı yapılandırması, logo ve sistem gözlemleri |
| `packages/catalog` | Ürün/varyant/fiyat sözleşmeleri, mağaza kapsamlı katalog/medya servisi ve gerçek DB testleri |
| `packages/ui` | Ortak erişilebilir arayüz bileşenleri |

Gelişmemiş çalışma alanlarında başarı dönen sahte script yoktur. Uzak Git deposu henüz bağlı değildir; `.github/workflows/ci.yml` yerel `check` zincirini çalıştırmak için hazırdır, uzakta çalıştırılmamıştır.

## Müşteri mağazası tasarım önizlemesi (IP-26)

`npm.cmd run dev` sonrasında <http://127.0.0.1:3000/magaza-tasarim> adresini açın. Üstteki **Ekranlar** menüsü katalog, ürün, sepet, iki adımlı misafir ödeme, hesap, destek ve durum örneklerini açar. Sekiz fotoğraf yereldir; fiyatlar ve ürünler sentetiktir. Formlar gerçek hesap, ileti, sipariş veya ödeme oluşturmaz. Sepet rota değişiminde korunur, tam yenilemede sıfırlanır. [IP-26 tasarım kaydı](Yönetim/ip26-storefront-design.md); gerçek servis bağlantıları IP-27–29 kapsamında.

## Müşteri mağazası ve hesabı (IP-27 / IP-28)

Gerçek mağaza <http://127.0.0.1:3000/> adresindedir. İçerik → Mağaza tasarımı altında güvenli bölüm düzenleyicisi, taslak önizleme ve ayrı yayın işlemi bulunur. Ürünler ve kategoriler gerçek katalogdan gelir. Görseller hazır olana kadar varsayılan ana sayfadaki kapak temsili olarak işaretlenir; örnek ürünler gerçek kataloğa eklenmez.

Kayıt/giriş, doğrulama, parola yenileme, profil/adresler, kişiye ait siparişler, kargo/iade, kuponlar ve destek ekranları gerçek servislere bağlıdır. Misafir takibi e-postadaki tek kullanımlık bağlantıyla açılır. Google gerçek testi H04 kapsamında açık olduğundan giriş seçeneği gizlidir. IP-29 ile gerçek sepet düzenleme/birleştirme/kupon, adres/fatura ve ayrı metin teyitleri, güvenli ödeme sonucu ve izinli huni bağlandı. PayTR test hesabıyla gerçek sandbox kabulü ayrıca açıktır; bağlantı hazır değilken ödeme düğmesi kapalıdır.

Windows'ta doğrulanan üretim komutları:

```powershell
npm.cmd run db:start
npm.cmd run build -w @cengiz/web -- --webpack
npm.cmd run start
```

[IP-27/28 uygulama ve test kaydı](Yönetim/ip27-28-storefront-account.md).

[IP-29 satın alma uygulama ve test kaydı](Yönetim/ip29-customer-checkout.md). Gerçek akış `/sepet` ve `/odeme`, örnek ürünlerle görsel önizleme `/magaza-tasarim/odeme` altındadır. Yayımlanan ürünler yönetimdeki gerçek katalogdan gelir; temsili tasarım ürünleri gerçek kataloğa eklenmez.

## Bütünsel kalite ve kapasite (IP-30)

Ek geliştirmeler IP-36–38 olarak [iş paketlerinde](Yönetim/work-packages.md) tanımlandı. [IP-36](Yönetim/ip36-admin-operations.md) bildirim merkezi, SKU altında atomik başlangıç stoğu ve sunucuda sütun sıralamasını içerir. [IP-37](Yönetim/ip37-media-publishing.md) ile ortak medya kütüphanesi, kategori/koleksiyon/ana sayfa ve sözleşme görünürlüğü uygulandı. İl–ilçe alanları 81 il/973 ilçe listesinden seçilir ve sunucuda eşleştirilir. [IP-38](Yönetim/ip38-search-seo-motion.md) ile Türkçe yazım hatalarını karşılayan indeksli arama ve mobil öneriler, teknik/içerik SEO ve yönetim SEO kontrolü (`/yonetim/icerik/seo`) tamamlandı. Ana sayfanın kayan şeridi geri getirildi; footer dalgası 6 saniyeye çekildi.

Üretim build sonrasında `npm.cmd run quality:ip30`, bütün otomatik paketleri ve gerçek PostgreSQL/worker/güvenlik HTTP kontrollerini kayıtlı çalıştırır. `npm.cmd run quality:capacity -- --clean-after`, yalnız test DB'de A/B mağazalarıyla 500/1.000 ürün ve 2.500/5.000 fiziksel kaynak görsel üzerinde eşzamanlı katalog/checkout/görsel/CSV ölçümü yapar. Ölçüm sırasında başka build/test başlatmayın. Yarım kalan izole veriyi `npm.cmd run quality:clean` temizler.

Sonuçlar `test/ip30/`, ayrıntılı yerel günlükler `local-data/ip30/checks/` altındadır. Gerçek katalog ve sağlayıcılar değişmez; e-posta veya gerçek ödeme isteği gönderilmez. Sekiz örnek fotoğraf ailesi ayrı dosyalara çoğaltılır. Yerel servis ölçümü HTTP/SSR, Web Vitals veya hosting kapasitesi garantisi değildir. [IP-30 raporu](Yönetim/ip30-quality-capacity.md), [kabul matrisi](Yönetim/ip30-acceptance.md) ve [açık manuel kontroller](test/ip30/manual-checklist.md).

Tek ölçekli teşhis için `npm.cmd run quality:capacity -- --scale=1000` kullanılabilir. Bu komut izole veriyi tekrar ölçmek için korur ve sonucu `capacity-profile-1000.json` dosyasına yazar; iki ölçekli nihai kabul koşusunun yerine geçmez. Temizlemek için `quality:clean` kullanın. Çok satanlar puanları mağaza bazında 5 saniye tutulur; fiyat, stok ve yayın durumu canlı okunur.

IP-37 son kontrolleri: `node scripts/quality/ip37-http.mjs` çalışan üretim sunucusunda erişimi; `npx tsx scripts/quality/ip37-state.ts` izole test verisinin temizliğini ve gerçek katalog sayısını salt okunur kontrol eder. Yeni kapsamın sonuçları `test/ip37/` altında, kaynak/lisans/güncelleme yolu `packages/shipping/src/tr-locations.source.md` içindedir.

IP-38 kontrolleri: `node scripts/quality/ip38-http.mjs`, çalışan üretim sunucusunda SEO/arama/hareket çıktılarını ve yerel yardımcı süreçle HTTPS indeksleme politikasını sınar. `npx tsx scripts/quality/ip38-state.ts`, izole fixture temizliğini salt okunur kontrol eder. Kanıtlar `test/ip38/` altındadır. Arama indeksi migration 0030/0031 ile kurulur; `db:grants` arama belgesine yalnız okuma verir. **İndeksleme varsayılan kapalıdır**: gerçek HTTPS alan adı yayına hazır olduğunda sunucuda `STOREFRONT_INDEXING=enabled` ayrıca gerekir. Yerel ayarlar değiştirilmedi; Search Console/canlı yayın yapılmadı.

[IP-38 ek katalog/UX revizyonu](Yönetim/ip38-catalog-ui-followup.md): ana sayfada kategori keşfi, esnek header, kategori/koleksiyon çalışma alanları ve iletişim tercihleri yenilendi. Ürünler tablosu tekil/sayfa/filtre sonucu/tüm katalog seçimi, hariç tutma ve önizlemeli toplu durum/kategori/elle koleksiyon/etiket işlemleri sunar. Kontroller: `node scripts/quality/catalog-ux-http.mjs`, `npx tsx scripts/quality/catalog-ux-state.ts`; kanıtlar `test/ip38-followup/` altındadır.
