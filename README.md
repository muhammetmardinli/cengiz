# Yeniden kullanılabilir e-ticaret altyapısı

Bu depo ilk mağaza için geliştirilen, daha sonra farklı işletmelere ayrı kurulumlarla uygulanabilecek e-ticaret çekirdeğinin başlangıcıdır. IP-01 uygulama iskeleti, IP-02 yerel veritabanı temeli ve IP-03 teknik denemeleri hazırdır; ürün, sipariş, ödeme ve yönetici işlevleri henüz uygulanmadı. Kapsam ve sıra [iş paketleri](Yönetim/work-packages.md) dosyasındadır.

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

## Kalite komutları

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run test
```

`test`, para çekirdeğinin birim testlerini ve üretim sunucusunda ana sayfa ile `/api/health` HTTP kontrollerini çalıştırır; önce `build` çalışmalıdır. Tek komutla uygulama kontrolleri için `npm.cmd run check` kullanılır. Gerçek PostgreSQL gerektiren denemeler ayrı yürütülür:

```powershell
npm.cmd run spike:ip03
npm.cmd run spike:media
```

`spike:ip03`, test veritabanında geçici şemalar açar ve sonunda siler. Better Auth/Drizzle/TOTP, 20'li stok ve kupon yarışları, pg-boss transaction ve worker tekrarını sınar. `spike:media` 10 **sentetik** görseli bellekte dönüştürür; gerçek ürün fotoğrafı ölçümü değildir. IP-03 para/zaman kararları, elle örnekler ve açık ticari girdiler [teknik kanıtta](Yönetim/ip03-technical-evidence.md); komut sonuçları [test kaydında](test/final.md) tutulur.

## Depo düzeni

| Yol | Sorumluluk |
| --- | --- |
| `apps/web` | Next.js App Router web uygulaması ve HTTP uçları |
| `apps/worker` | IP-06'da eklenecek kalıcı arka plan işleri |
| `packages/commerce` | İlk kesin para, vergi, indirim dağılımı ve iade payı çekirdeği; diğer ticaret kuralları sonraki paketlerde |
| `packages/db` | PostgreSQL şema, erişim, migration, seed ve gerçek DB testleri |
| `packages/contracts` | Veri ve API sözleşmeleri |
| `packages/integrations` | Harici sağlayıcı adaptörleri |
| `packages/config` | Doğrulanmış veritabanı ortam ayarları; işletme ayarları IP-08'de |
| `packages/ui` | Ortak erişilebilir arayüz bileşenleri |

Gelişmemiş çalışma alanlarında başarı dönen sahte script yoktur. Uzak Git deposu henüz bağlı değildir; `.github/workflows/ci.yml` yerel `check` zincirini çalıştırmak için hazırdır, uzakta çalıştırılmamıştır.
