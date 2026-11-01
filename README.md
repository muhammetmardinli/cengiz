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
| `packages/ui` | Ortak erişilebilir arayüz bileşenleri |

Gelişmemiş çalışma alanlarında başarı dönen sahte script yoktur. Uzak Git deposu henüz bağlı değildir; `.github/workflows/ci.yml` yerel `check` zincirini çalıştırmak için hazırdır, uzakta çalıştırılmamıştır.
