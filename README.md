# Yeniden kullanılabilir e-ticaret altyapısı

Bu depo ilk mağaza için geliştirilen, daha sonra farklı işletmelere ayrı kurulumlarla uygulanabilecek e-ticaret çekirdeğinin başlangıcıdır. Şu an yalnız IP-01 uygulama iskeleti vardır; ürün, sipariş, ödeme ve yönetici işlevleri henüz uygulanmadı. Kapsam ve sıra [iş paketleri](Yönetim/work-packages.md) dosyasındadır.

## Gereksinimler

- Node.js 24 LTS ve npm 11
- Windows PowerShell'de `npm` yerine `npm.cmd` kullanın; bu makinede `npm.ps1` yürütme ilkesiyle engelleniyor.
- IP-01 web iskeleti için PostgreSQL gerekmez. IP-02 projeye ayrılmış yerel veritabanını kuracaktır.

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

`.env.example` başlangıç şablonudur. `env:check` şablonu ve varsa süreçte tanımlı `PORT`/`APP_ORIGIN` değerlerinin biçimini doğrular; bu değerler henüz web çalışma zamanına bağlanmaz. Gerçek anahtar ve parolalar kaynak koda veya Git'e eklenmez.

## Kalite komutları

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run test
```

`test` üretim build'ini başlatıp ana sayfa ve `/api/health` uçlarını HTTP üzerinden doğrular; önce `build` çalışmalıdır. Tek komutla bütün kontroller için `npm.cmd run check` kullanılır. Sonuçlar [test kaydında](test/final.md) tutulur.

## Depo düzeni

| Yol | Sorumluluk |
| --- | --- |
| `apps/web` | Next.js App Router web uygulaması ve HTTP uçları |
| `apps/worker` | IP-06'da eklenecek kalıcı arka plan işleri |
| `packages/commerce` | Ticaret kuralları |
| `packages/db` | PostgreSQL şema, erişim ve migration |
| `packages/contracts` | Veri ve API sözleşmeleri |
| `packages/integrations` | Harici sağlayıcı adaptörleri |
| `packages/config` | Doğrulanmış işletme yapılandırması |
| `packages/ui` | Ortak erişilebilir arayüz bileşenleri |

Gelişmemiş çalışma alanlarında başarı dönen sahte script yoktur. Uzak Git deposu henüz bağlı değildir; `.github/workflows/ci.yml` yerel `check` zincirini çalıştırmak için hazırdır, uzakta çalıştırılmamıştır.
