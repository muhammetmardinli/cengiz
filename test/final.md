# Doğrulama ve teslim kanıtı

Bu dosya paketler ilerledikçe gerçek çalıştırma sonuçlarıyla güncellenir. Bir paketin burada kaydı bulunması uygulamanın veya diğer paketlerin doğrulandığı anlamına gelmez.

## IP-00 — Yerel bilgisayar ve araçlar

| Alan | Sonuç |
| --- | --- |
| Kayıt tarihi | 1 Kasım 2026 (Europe/Istanbul) |
| Durum | Doğrulandı; IP-01 için yerel ortam engeli yok |
| Proje kökü | `D:\İŞ\CEngiz` |
| Başlangıç içeriği | `Yönetim/` içinde `intent.md`, `roadmap.md`, `arch.md`, `design.md`, `work-packages.md`; uygulama kodu ve Git deposu yok |
| İşletim sistemi | Windows 10 Home, 64 bit, sürüm 22H2 / build 19045 |
| İşlemci | Intel Core i5-1135G7, 8 mantıksal işlemci |
| Bellek | 7,78 GiB kullanılabilir fiziksel bellek; ölçüm anında 1,14 GiB boş |
| Disk | C: 19,68 GiB boş / 238,36 GiB toplam; D: 66,31 GiB boş / 465,42 GiB toplam |
| Git | `git version 2.55.0.windows.4` |
| Node.js | `v24.19.0`; Node 24 LTS serisinde |
| npm | `npm.cmd --version` → `11.17.0` |
| VS Code CLI | `code.cmd` PATH'te; `1.144.0` sürüm çıktısı alındı |
| Docker / Compose | Kurulu değil; daemon ve Compose doğrulanmadı |
| PostgreSQL | `C:\Program Files (x86)\PostgreSQL\17\bin` altında `initdb`, `postgres`, `pg_ctl`, `psql`, `pg_isready` sürüm `17.6` |
| Mevcut PostgreSQL servisi | `postgresql-17` durumu `Stopped`, başlangıç türü `Disabled`; servis ayarı ve mevcut veri dizini değiştirilmedi |
| 3000 / 5432 | İlk kontrolde ikisi de `127.0.0.1` üzerinde boştu; PostgreSQL provası 5432'de çalıştı ve durduruldu |

### Seçilen yerel yol

Projeye ayrılmış **doğrudan PostgreSQL 17** kurulumu/çalıştırması kullanılacak. Kurulu PostgreSQL ikilileri ile geçici, ayrı bir veri kümesi başarıyla çalıştırıldı. IP-02, geliştirme ve test veritabanlarını ayrı kuracak; kapalı sistem servisi veya içindeki olası mevcut veriler projeye bağlanmayacak. Docker Desktop bu makinede kurulu değildir. [Docker'ın güncel Windows kurulum koşulları](https://docs.docker.com/desktop/setup/install/windows-install/) Windows 10 için Enterprise/Pro/Education sürümlerini ve 8 GB RAM'i listeliyor; bu nedenle Docker kurulumu IP-00 çıkışı için gerekli görülmedi.

PostgreSQL 17 desteklenen ana sürümdür. Kurulu `17.6`, [PostgreSQL sürüm tablosundaki](https://www.postgresql.org/support/versioning/) güncel `17.11` yama sürümünün gerisindedir. Kalıcı proje kümesi kurulmadan önce IP-02'de güvenli yama güncellemesi değerlendirilecek; mevcut sistem verisi üzerine kör kurulum yapılmayacak. Node 24 LTS serisi geçerlidir; [Node.js yayınlarında](https://nodejs.org/en/blog) daha yeni 24.x yaması vardır. IP-01 bağımlılık uyumluluğu kontrolünde yama yükseltme ihtiyacını değerlendirecek.

PowerShell'in yürütme ilkesi `npm.ps1` dosyasını engelliyor; `npm.cmd` sorunsuz çalıştı. Proje komutlarında Windows PowerShell için `npm.cmd` kullanılacak. Sistem genelindeki PowerShell yürütme ilkesi değiştirilmedi.

### Gerçek kontroller

| Kontrol | Sonuç |
| --- | --- |
| `git --version`, `node --version`, `npm.cmd --version` | Sürüm çıktıları alındı |
| `docker --version`, `docker compose version` | Komut bulunamadı; doğrudan PostgreSQL yolu seçildi |
| `initdb.exe --version`, `postgres.exe --version`, `pg_ctl.exe --version`, `psql.exe --version` | Hepsi `17.6` |
| Geçici klasörde `initdb -U ip00_probe -A trust --locale=C --encoding=UTF8` | Başarılı; `trust` yalnız tek kullanımlık yerel provada kullanıldı |
| `pg_ctl -o '-h 127.0.0.1 -p 5432' -w start` | Geçici sunucu başladı |
| `pg_isready -h 127.0.0.1 -p 5432` | `accepting connections` |
| `psql -h 127.0.0.1 -p 5432 -U ip00_probe -d postgres -Atqc 'SHOW server_version'` | `17.6` |
| `pg_ctl -m fast -w stop` ve geçici klasör temizliği | Sunucu durdu; prova verisi temizlendi |

İlk `initdb` denemesi sandbox kısıtlaması ve Windows'un Türkçe yerel ayar adındaki ASCII dışı karakterler nedeniyle başarısız oldu. Aynı prova, geçici küme için açık `C` yerel ayarıyla ve sistem yürütme izniyle yeniden çalıştırıldığında geçti. Bu, kalıcı proje veritabanının kurulmuş olduğu anlamına gelmez.

### Açık işler ve sınır

- IP-01: Git deposu, uygulama iskeleti, `README.md` ve kalite komutları.
- IP-02: Kalıcı, projeye özel PostgreSQL geliştirme/test veritabanları, kimlik bilgileri, migration ve gerekirse 17.x yama güncellemesi.
- Uygulama testleri henüz çalıştırılmadı; uygulama kodu yok.
- IP-00 için kullanıcıdan ek işlem gerekmiyor.

## IP-01 — Git, uygulama iskeleti ve kalite komutları

| Alan | Sonuç |
| --- | --- |
| Kayıt tarihi | 1 Kasım 2026 (Europe/Istanbul) |
| Durum | Doğrulandı; IP-02 hazır |
| Sürüm | Kök ve web çalışma alanı `0.1.0`; Next.js `16.4.3`, React `19.3.1`, TypeScript `5.9.3` |
| Paket yöneticisi | npm 11; tek kök `package-lock.json` |
| Depo | `D:\İŞ\CEngiz` içinde yerel Git deposu, `main` dalı; uzak depo yok |
| Çalışan alan | `apps/web` Next.js App Router; `/` ve `/api/health` |
| Ayrılmış sınırlar | `apps/worker`, `packages/commerce`, `db`, `contracts`, `integrations`, `config`, `ui`; henüz çalışır işlev veya sahte başarı scriptleri yok |
| CI | `.github/workflows/ci.yml` `npm ci` ve `npm run check` için hazır; uzak depo olmadığı için GitHub üzerinde çalıştırılmadı |

### Gerçek kontroller

| Komut / kontrol | Sonuç |
| --- | --- |
| `npm.cmd ci --no-audit --no-fund` | Temiz lockfile kurulumu başarılı; 379 paket |
| `npm.cmd run env:check` | Şablon ve varsa süreç `PORT`/`APP_ORIGIN` biçimi geçerli |
| `npm.cmd run lint` | Başarılı; yalnız kaynak ve ESLint yapılandırması tarandı |
| `npm.cmd run typecheck` | Başarılı |
| `npm.cmd run build` | Başarılı; `/` statik, `/api/health` dinamik |
| `npm.cmd run test` | Üretim sunucusu geçici portta açıldı; ana sayfa ve sağlık HTTP smoke testi geçti |
| `npm.cmd run check` | Temiz kurulum ve lint düzeltmesi sonrasında bütün zincir başarılı |
| `npm.cmd run dev` | `127.0.0.1:3000` üzerinde açıldı; ana sayfa HTTP 200 ve beklenen başlık |
| `GET /api/health` geliştirme sunucusunda | HTTP 200, `{"status":"ok","service":"web"}`, `Cache-Control: no-store` |
| Test sonrası port kontrolü | `3000` ve smoke testinin geçici portu yeniden boş |
| `git check-ignore` | `debug.log`, `node_modules`, `.next`, `tsconfig.tsbuildinfo` izleme dışında |

İlk ESLint 10 denemesi daha önce üretilmiş `.next` ve `node_modules` dosyalarını taradığı için başarısız oldu. Lint hedefi kaynak dosyalarına indirildi; son `lint` ve `check` başarılıdır. Doğrudan ESLint 10 kullanılıyor, fakat `eslint-config-next@16.4.3` bağımlılık ağacında ESLint 9 da bulunuyor ve npm temiz kurulumda onun için destek süresi uyarısı veriyor. Bu uyarı saklanmadı; ileride Next yapılandırma paketi güncellenirken yeniden değerlendirilecek.

Git deposu sandbox hesabıyla oluştuğundan Windows kullanıcı hesabı sahiplik uyarısı verdi. Kullanıcının Git yapılandırmasına yalnız `D:/İŞ/CEngiz` güvenli dizini eklendi; normal hesapla `git status` çalışıyor. Var olan `debug.log` korunup Git dışında tutuldu.

### Sınır ve sıradaki iş

- Sağlık ucu yalnız web sürecinin canlılığını bildirir; veritabanı veya harici sağlayıcı hazır olduğunu iddia etmez.
- IP-02 projeye özgü kalıcı PostgreSQL geliştirme/test kümelerini, migration ve şema temelini kuracak.
- Gerçek ürün, ödeme, sipariş ve yönetici işlemleri henüz yoktur.

## IP-02 — Yerel PostgreSQL, migration ve veri temeli

| Alan | Sonuç |
| --- | --- |
| Kayıt tarihi | 1 Kasım 2026 (Europe/Istanbul) |
| Durum | Doğrulandı; IP-03 hazır |
| Yerel sunucu | PostgreSQL 17.6; projeye özel `local-data/postgres`; yalnız `127.0.0.1:5432` üzerinde çalışıyor |
| Veri ayrımı | `cengiz_dev` ve `cengiz_test` ayrı DB; uygulama, migration ve hazırlık rolleri ayrı |
| Şema | Drizzle ile üretilmiş ilk sürümlü SQL: `stores`, `store_config_versions`, `audit_events` |
| Kimlik bilgileri | Rastgele parolalar yalnız Git dışındaki `.env.local` içinde; Windows ACL dosya ve `local-data` için mevcut kullanıcı, SYSTEM ve yöneticilerle sınırlı |
| Yerel servis | Önceden var olan `postgresql-17` Windows servisi `Stopped` / `Disabled`; değiştirilmedi |

### Gerçek kontroller

| Komut / kontrol | Sonuç |
| --- | --- |
| `npm.cmd ci --no-audit --no-fund` | Temiz lockfile kurulumu başarılı; 374 paket |
| `npm.cmd run check` | Ortam doğrulama, lint, typecheck, Next üretim build ve iki HTTP smoke testi geçti |
| `npm.cmd run db:generate` | İlk şema için SQL ve Drizzle snapshot üretildi |
| `npm.cmd run db:init` | Boş projeye özel küme, iki DB ve üç rol kuruldu; tekrar çalıştırma da geçti |
| `npm.cmd run db:migrate` / `db:migrate:test` | Her iki boş DB'ye ilk migration uygulandı; tekrar çalıştırma geçti |
| `npm.cmd run db:grants` | Uygulama rolü tablo izinleri uygulandı; `audit_events` UPDATE/DELETE reddediliyor |
| `npm.cmd run db:seed` | `demo-local` sentetik mağaza ve yapılandırma v1 eklendi; tekrar çalıştırmada ikinci kayıt oluşmadı |
| `npm.cmd run db:setup` | Belgelenen bütün kurulum zinciri mevcut veri üzerinde tekrar geçti; her DB'de bir migration, geliştirmede bir seed, testte sıfır seed |
| `npm.cmd run db:test` | Gerçek PostgreSQL üzerinde 5/5 geçti: DB/rol ayrımı, transaction rollback, unique ve CHECK kısıtları, test verisi yalıtımı, audit UPDATE reddi |
| `npm.cmd run db:stop`, `db:start`, `db:verify` | Yeniden başlatma sonrası mağaza ve migration kayıtları yerinde; yanlış parola PostgreSQL `28P01` ile reddedildi |
| Ağ / kimlik doğrulama | Dinleme yalnız `127.0.0.1:5432`; `pg_hba.conf` yerel TCP kuralları `scram-sha-256` |
| `git check-ignore` | `.env.local` ve `local-data/postgres/PG_VERSION` izleme dışında |

İlk `db:init` denemesinde Windows'ta alt süreçten devralınan çıktı borusu komutun bitmesini geciktirdi; `pg_ctl` başlatma/durdurma çağrıları düzeltildi ve tekrar sınandı. İlk doğrulama denemesinde PostgreSQL IP gösterimi `127.0.0.1/32` döndüğü için adres karşılaştırması düzeltildi; son `db:verify` geçti. Dosyaların ilk Windows ACL'leri proje dizininden geniş izinler devralıyordu; mevcut kurulum daraltıldı ve `db:init` bu izinleri otomatik uygular hale getirildi.

Yerel küme 17.6 ikilileriyle çalışır. Daha yeni 17.x yamasına geçiş, sistemdeki mevcut PostgreSQL kurulumuna ve olası verisine müdahale gerektirdiği için bu pakette yapılmadı. Uzak Git deposu bağlı olmadığı için CI çalışması yereldeki `check` kanıtıyla sınırlıdır; CI henüz gerçek PostgreSQL testi çalıştırmaz. Canlı veritabanı, gerçek müşteri verisi, ürün, sipariş ve ödeme bu paketin kapsamı dışındadır.

## IP-03 — Kritik teknik denemeler ve ticari hesap sözleşmeleri

| Alan | Sonuç |
| --- | --- |
| Kayıt tarihi | 1 Kasım 2026 (Europe/Istanbul) |
| Durum | Doğrulandı; IP-04 gerçek hosting denemesi H01 erişimi bekliyor, bağımsız IP-05 hazır |
| Ortam | Node 24.19.0, npm 11.17.0, PostgreSQL 17.6; test DB `cengiz_test` |
| Denenen sürümler | Better Auth / `auth` CLI 1.6.33, Drizzle ORM 0.45.4, node-postgres 8.23.1, pg-boss 12.38.0, sharp 0.35.5 |
| Kullanıcı kararı | İlk mağazada müşteriye KDV dahil fiyat; ürün indirimi ve sepet kuponu birleşmez |
| Ayrıntı | [IP-03 teknik ve para kararı](../Yönetim/ip03-technical-evidence.md) |

### Gerçek kontroller

| Komut / kontrol | Sonuç |
| --- | --- |
| `npm.cmd ci --no-audit --no-fund` | Temiz lockfile kurulumu başarılı; 473 paket |
| `npm.cmd run check` | Ortam, lint, bütün TypeScript çalışma alanları, Next üretim build, 6 para testi ve iki HTTP smoke testi geçti |
| `npm.cmd run spike:ip03` | 6 alt deneme geçti: Better Auth/Drizzle/PG TOTP, stok 1/20, kupon 1/20 ve hak geri açma, 20 tekrarlı olayda tek etki, Drizzle transaction içi pg-boss iş commit/rollback, transactional worker ilk hata/tekrar |
| `npm.cmd run db:test` | IP-02 gerçek PG testleri 5/5 yeniden geçti |
| `npm.cmd run db:verify` | Geliştirme/test ayrımı ve migration/seed kayıtları korundu |
| `npm.cmd run spike:media` | 10 sentetik 2400×1600 kaynak; 3 WebP boyutu; toplam kaynak 29.767.637 byte, türev 4.606.322 byte, 4.017 ms duvar, 3.703 ms CPU, 139 MB tepe RSS |
| Geçici şema temizliği | Deneme sonu `pg_namespace` içinde `ip03_%` sayısı sıfır olarak testte doğrulandı |
| Saat sınırı | `2025-12-31T22:30:00.000Z`, `Europe/Istanbul` için `1.01.2026 01:30` |

`better-auth@1.7.14` normal npm çözümlemesinde opsiyonel SvelteKit 3 / TypeScript 6 eş bağımlılığı yüzünden `ERESOLVE` verdi; `1.6.33` paketi ve resmî Drizzle adaptörü temiz kuruldu. İlk pg-boss çağrısında varsayılan export yerine adlandırılmış `PgBoss` export'u kullanıldı; Better Auth TOTP HTTP denemesinde `Origin` başlığı eklendi. Son tam denemeler geçti. Para tutarları `bigint` kuruş/string API ile, vergi ve oransal indirimler tam sayı aritmetiğiyle hesaplanır. Kısmi iade payı örneği geçmiştir; gerçek iade ledger'ı ve mükerrer iade engeli IP-22 kapsamındadır.

Gerçek 10–20 ürün fotoğrafı, ödeme/kargo/e-posta sandbox erişimi ve hosting denemesi yoktur. Sentetik görsel ölçümü gerçek görüntülerin dosya boyutu veya kalite dağılımı olarak yorumlanmaz. Gerçek vergi sınıfları, kargo/kupon/iade politikası ve mali sınırlar işletme/uzman onayında açıktır; `roadmap.md` G1 veya yayın kapıları geçmiş sayılmaz.

## IP-05 — Yönetici kimliği, MFA, yetki ve denetim

| Alan | Sonuç |
| --- | --- |
| Kayıt tarihi | 1 Kasım 2026 (Europe/Istanbul) |
| Durum | İncelemede — uygulama ve teknik testler geçti; ilk sahibin kişisel parola/MFA etkinleştirmesi bekleniyor |
| Sürüm | Better Auth ve CLI/adapter ailesi **1.7.14**; mevcut Next 16.4.3, Drizzle 0.45.4, PG 17.6 |
| Uygulama | `packages/auth`; `auth_*`, staff/davet/MFA güvencesi/reauth tabloları; maskeli audit; yerel `/yonetim/giris` |
| Migration | `0001_short_calypso.sql` kimlik/staff/audit; `0002_past_norman_osborn.sql` kimlik zamanlarını timestamptz'ye geçirir; iki DB'de toplam üç migration |
| Sahip kurulumu | Kullanıcının verdiği e-posta ve “master admin” adıyla bir yerel sahip daveti; `auth:status` son kontrolde aktif sahip 0, MFA 0, bekleyen davet 1 |
| Gizli dosyalar | `.env.local`, `local-data/auth-mail` ve özel etkinleştirme HTML'i yalnız mevcut Windows kullanıcısı, SYSTEM ve yöneticilere açık; Git dışında |
| Ayrıntı | [IP-05 güvenlik sözleşmesi](../Yönetim/ip05-security.md) |

### Gerçek kontroller

| Komut / kontrol | Sonuç |
| --- | --- |
| `npm.cmd ci --no-audit --no-fund` | Güvenlik yamalı tek lockfile temiz kuruldu; 466 paket; force/legacy-peer-deps kullanılmadı |
| `npm.cmd run check` | Ortam, web/config/db/commerce/auth lint ve tür kontrolü, üretim build, 6 para testi ve iki HTTP smoke testi geçti |
| `npm.cmd run auth:test` | 12 alt güvenlik senaryosu geçti (TAP parent dahil 13/13); gerçek test DB ve uygulama rolü kullanıldı |
| `npm.cmd run db:setup` / `db:verify` | Kimlik migration'ları iki DB'ye uygulandı, tekrar kurulum ve seed kayıtları korundu; journal uzunluğu üzerinden migration sayısı doğrulandı |
| `npm.cmd run db:test` | IP-02 PG testleri 5/5 yeniden geçti |
| `npm.cmd run spike:ip03` | Yükseltilen Better Auth ile IP-03'ün 6 alt senaryosu yeniden geçti |
| Resmî `auth generate` karşılaştırması | Better Auth 1.7 varsayılan şeması ile önceki resmî şema arasında alan farkı yok; auth tablo adları ve timestamptz proje uyarlamasıdır |
| `npm.cmd run db:generate` | esbuild override sonrası çalıştı; şema geçişleri üretildi ve incelendi |
| Gerçek Next HTTP — geliştirme ve üretim | `/yonetim/giris` 200; `/api/admin/session` 401 ve `Cache-Control: no-store`; açık kayıt 404 |
| Tarayıcı dosyaları gizli değer kontrolü | Üretimdeki 13 JS/CSS dosyasında gerçek yerel auth/PG sırları bulunmadı; değerler çıktıya yazılmadı |
| `npm audit --omit=dev` | **0 bulgu** |
| Tam `npm audit` | Yüksek/kritik 0; minimatch <11 kaynaklı geliştirme aracı zincirlerinde 15 orta düzey bildirim; uyumlu upstream güncellemesi açık |
| Uygulama içi tarayıcı | Bağlantı kuruldu, kullanılabilir tarayıcı listesi boş; görsel/mobil/klavye etkileşim QA'sı çalıştırılmadı |

Güvenlik senaryoları: anonim/açık kayıt/Origin reddi; dört rol ve ayrı maliyet/finans/iade/dışa aktarma/stok izinleri; tek kullanımlı ve mağazaya bağlı davet; parola sonrası MFA zorunluluğu ve oturum güvencesi; TOTP tekrarı; kurtarma kodunun tekrar ve eşzamanlı tüketimi; kişinin kendi oturumunu kapatması ve başka oturumu kapatamaması; komut içeriği/sürüm/süreye bağlı reauth; erişim kaldırıldığında bütün oturumların iptali; son sahip ve iki sahip yarışı; müşteri kimliğinin staff olmaması; hesap oran sınırı; tek kullanımlı parola kurtarma; audit maskeleme; PG saat dilimi değişince oturum anının korunması.

IP-03'te seçilen Better Auth 1.6.33, bu paketin npm taramasında bildirilen güvenlik açıkları nedeniyle 1.7.14'e yükseltildi. Opsiyonel SvelteKit peer çözümü 2.x'e sınırlandı ve eski Drizzle araç zincirinin esbuild'i 0.28.2'ye yönlendirildi. Üretim bulguları kapandı; uyumsuz minimatch 11 major geçişi zorlanmadı. Kaynak ve sınırlar IP-05 güvenlik belgesindedir.

İlk MFA kurulumunda önceki yalnız parola oturumlarının iptal edilmesi ve MFA güvencesi olmayan oturumun gizli anahtarı alamaması da test edildi. Gerçek alıcıya ileti gönderilmedi; davet/kurtarma mesajları yerel yakalayıcıyla sınandı. Üretim göndericisi/outbox IP-06'da, panel çerçevesi IP-07'de, ayrıntılı ekip ekranı IP-08'de. Kişisel parolayı ve fiziksel doğrulama uygulamasını kullanıcı kurmalıdır; hesap etkinleşmiş gibi raporlanmadı. Bu adım tamamlanınca `auth:status` ve gerçek giriş ile IP-05 durum kaydı kapatılabilir. Test web sunucuları durduruldu; kullanıcı `npm.cmd run dev` ile giriş ekranını açabilir. IP-04 sağlayıcı denemesi H01 erişimi bekler; bağımsız IP-06 hazırdır.

### IP-05 düzeltmesi — İlk parola ekranına geçiş

1 Kasım 2026'da kullanıcı normal girişte parolasının olmadığını ve denemelerin geçersiz döndüğünü bildirdi. Gönderilen logda `User not found` var, davet kabul isteği yoktu. Gerçek DB kontrolünde aktif sahip 0, MFA 0 ve kullanılmamış/geçerli sahip daveti 1 bulundu. Davet bağlantısı ve kayıtlı rol/mağaza eşleşmesi değerleri göstermeden doğrulandı; mevcut kullanıcı parolası sıfırlanmadı veya tahmin edilmedi.

Başlangıç effect'i fragment tokenını okuyup URL'den kaldırdıktan sonra React Strict Mode effect tekrarı normal oturum kontrolünü çalıştırabiliyordu. Sonuçta etkinleştirme/parola yenileme ekranı normal girişle eziliyordu. Gerçek React Strict Mode ve DOM testinde bu davranış **düzeltme öncesi 4/4 başarısızlıkla** yeniden üretildi; etkinleştirme ve reset ekranı `login` oluyordu, normal oturum iki kez kontrol ediliyordu.

- Başlangıç akışı aynı mount içinde bir kez çalışır; token URL'den kaldırılırken doğru ekran korunur.
- Etkinleştirme ekranı “İlk parolanızı oluşturun”, “Yeni parola” ve “Parolamı oluştur” metinleriyle düzenlendi. Normal girişe ilk davet adımı açıklaması eklendi.
- `npm.cmd run test:auth-ui -w @cengiz/web`: düzeltme sonrası **4/4 geçti**; etkinleştirme, reset, anonim ve geçerli oturum başlangıcı sınandı. Bu testler kök `test`/`check` zincirine eklendi.
- Web lint ve typecheck geçti. Yeni test bağımlılığı sonrası npm audit yüksek/kritik 0; önceki 15 orta düzey geliştirme aracı kaydı değişmedi.
- Geçerli sahip daveti için yalnız bu bilgisayarda kullanılan `local-data/Ilk-parolami-olustur.url` Windows kısayolu hazırlandı. Git dışında ve `local-data` erişim sınırı altında; token çıktıya veya bu kayda eklenmedi.
- Kullanıcı logundaki `data-extension-*` hydration farkı tarayıcı eklentisinin HTML'e eklediği alanları gösteriyor. Kök HTML'e genel uyarı gizleme eklenmedi. Bu oturumda uygulama içi tarayıcı listesi yine boştu; DOM regresyon testleri gerçek Chrome etkileşim testi olarak raporlanmaz.
- `npm.cmd run check`: lint/typecheck, üretim build, 6 para testi, 4 yeni React başlangıç testi ve HTTP smoke geçti. Düzeltilmiş geliştirme uygulamasında giriş sayfası 200 ve korunan API 401/no-store olarak yeniden doğrulandı. Yerel sunucu, kullanıcının kişisel etkinleştirmeyi tamamlayabilmesi için açıldı.

Düzeltme sonrası kullanıcının gerçek `POST /api/admin/invitations/accept` isteği **200** döndü. Ardından `auth:status` aktif sahip **1**, MFA **0**, bekleyen davet **0** gösterdi. İlk parola oluşturma adımı tamamlandı; kişisel MFA kurulumu açık kaldı. Parola veya gizli token kayda alınmadı. Kullanıcıya, normal girişte davetteki e-posta ile kendisinin az önce oluşturduğu parolayı kullanacağı açıklandı.

### IP-05 kapanışı — Gerçek sahip MFA kurulumu

Kullanıcı kurulumun çalıştığını bildirdi. `npm.cmd run auth:status` yeniden çalıştırıldı: aktif sahip **1**, MFA açık staff **1**, bekleyen davet **0**. Kişisel parola/MFA adımı tamamlandığı için IP-05 **Doğrulandı** olarak kapatıldı. İlk teknik testler ve görsel tarayıcı QA sınırı yukarıdaki kayıtlarda korunur. IP-06'ya başlandı.

### IP-06 — Kalıcı işler ve yerel entegrasyonlar

1 Kasım 2026'da IP-06 tamamlandı. `0003_material_starfox` migration'ı geliştirme ve test DB'lerine uygulandı. pg-boss 12.38.0 `cengiz_jobs` şeması migration rolüyle kuruldu; uygulama ve ayrı worker `cengiz_app` rolüyle çalıştı. `worker:setup` mevcut sahip hesabını ve gizli anahtarları değiştirmeden tamamlandı.

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run check` | Geçti: ortam, tüm workspace lint/typecheck, Next üretim build, 6 para + 4 React + 4 entegrasyon testi ve HTTP smoke |
| Son yaşam döngüsü düzenlemelerinden sonra auth/worker typecheck ve auth/integrations/worker lint | Geçti |
| `npm.cmd run worker:test` | **7/7** geçti; gerçek PG ve ayrı zorla kapatılan worker süreci |
| `npm.cmd run auth:test` | **13/13** geçti; mevcut kimlik güvenliği regresyonları |
| `npm.cmd run db:test` | **5/5** geçti; rol, migration ve veri ayrımı |
| `npm.cmd audit --omit=dev` | **0** bulgu; tüm bağımlılıklarda önceki 15 orta düzey geliştirme aracı bulgusu sürüyor |
| Geliştirme worker/probe/status/mailbox | Sentetik `example.invalid` ileti tek denemede delivered/completed; yerel maskeli kutuda tek ileti |
| Geliştirme ve üretim kimlik/queue çalışma zamanı | Anonim korunan API **401/no-store**; üretim denemesi geçici ayrı sunucuda |
| Üretim istemci dosyası taraması | 13 genel dosyada ortam sırrı/entegrasyon anahtarı/DB parola eşleşmesi **0**; değerler yazdırılmadı |
| `npm.cmd run auth:status` | Gerçek aktif sahip **1**, MFA **1**, bekleyen davet **0** |

Worker testleri domain/şifreli talep/outbox/iş atomik geri almasını ve gerçek davet kuyruğu hatasında davetin geri alınmasını doğruladı. 20 eşzamanlı aynı komut tek olay/işe dönüştü; aynı anahtarla farklı içerik reddedildi. Posta kesintisinde davet korundu; ilk deneme + bir test tekrarı sonrasında failed kaydı oluştu, kontrollü yeniden denemede teslim tamamlandı. Bozulmuş şifreli talep bir denemeden sonra review/cancelled oldu; teslim etkisi oluşmadı.

Ayrı child worker, posta dosyasını yazdıktan sonra DB teslim kaydı öncesinde bekletildi. 12 saniyelik bekleyişte heartbeat yenilemesi ve ilk aktif deneme gözlendi; yalnız testin oluşturduğu süreç zorla kapatıldı. Yerine başlayan worker işi yeniden aldı. Outbox attempts **2**, tek `integration_effects` kaydı ve olay kimliği altında yalnız tek HTML/JSON çifti bulundu. Senaryo yaklaşık **61 saniyede** tamamlandı; eski denemenin yeni sahiplenilmiş işi tamamlaması ayrıca reddedildi. Üç başarılı çalıştırma sonrasında son suite 7/7 geçti; geçici test şeması ve sentetik kayıtlar temizlendi.

Entegrasyon testleri şifreli içeriğin bağlam/tag değiştirilince açılmamasını, günlüklerin sır/ham hata taşımamasını, 20 eşzamanlı değişmez dosya yazımını ve farklı içeriğin ezememesini sınadı. Dosya mağaza/özel erişim, genel PDF reddi, MIME başlangıç imzası, boyut, yol kaçışı ve sürüm sınırları geçti. Yapılandırılmayan ödeme/kargo sağlayıcıları başarı üretmedi.

Staff daveti domain/audit/outbox/işle aynı transaction'dadır. Better Auth kurtarma token'ının kendi transaction'ı ile callback'in kuyruk transaction'ı ayrı sınırlardır; tek atomik işlem olarak raporlanmaz. [IP-06 işletim kaydı](../Yönetim/ip06-operations.md) kurulum, yeniden deneme, anahtar ve dosya sınırlarını açıklar. Gerçek alıcıya ileti gönderilmedi; üretim sağlayıcısı, hostingde süreç kurtarma, ödeme ve kargo sandbox'ları henüz doğrulanmadı. IP-06 **Doğrulandı**, sıradaki IP-07 **Hazır**. IP-04 H01 erişim engeli sürüyor.

### IP-07 — Yönetim çerçevesi ve ortak UI

1 Kasım 2026'da `/yonetim` çerçevesi ve `packages/ui` uygulandı. Ortak tasarım tokenları, sidebar/üst çubuk, responsive menü, izinli gezinme, panel sayfası araması, bildirim yüzeyi, gerçek hesap/güvenlik bağlantıları ve açık etiketli örnek dashboard eklendi. Üretimde sentetik değerler verilmez; gerçek raporlar henüz bağlı değildir. Canlı dönem filtresi ve kayıt araması bu paketin çalışan ticari özelliği olarak sunulmaz.

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run check` | Geçti: ortam, bütün workspace lint/typecheck, üretim build, 6 para + 5 React + 4 entegrasyon + 6 ortak UI + 4 panel veri testi ve HTTP smoke |
| Son grafik/etiket düzenlemesi sonrası web lint ve yeniden üretim build | Geçti; son kaynakların genel çıktıda bulunduğu ayrıca doğrulandı |
| `npm.cmd run admin:test` | **5/5** geçti; gerçek `cengiz_test`, Better Auth imzalı oturum ve üretim HTTP sayfaları |
| `npm.cmd run auth:test` | **13/13** geçti; mevcut davet, gerçek TOTP, oturum/izin ve son sahip koruması regresyonları |
| UI bileşenleri | **6/6** geçti; odak sınırı/geri dönüş, scroll kilidi, menü ok/Home/End/Escape, alan hata ilişkileri, sıralama semantiği, toast, kesin tutar ve gerçek CSS token kontrastı |
| Panel veri sözleşmesi | **4/4** geçti; rol menüleri, finans/müşteri alanlarını çıkarma, üretimde örnek/sahte sıfır olmaması, örnek grafik toplamları |
| SSR → hydrate | **1/1** geçti; grafik başlığı ve metrik değişimi. Düzeltme öncesi **1/1 başarısızlık** ile uyuşmazlık üretildi |
| Son üretim çıktısında HTTP smoke | Ana sayfa ve `/api/health` geçti; geçici sunucular kapatıldı |
| Genel çıktı/sır taraması | 18 dosyada gerçek ortam sırrı/DB parola eşleşmesi **0**, sunucu örnek sipariş işareti **0**; değerler yazdırılmadı |
| `npm.cmd audit --omit=dev` | **0** bulgu; önceki 15 orta düzey geliştirme aracı bulgusu sürüyor |
| `npm.cmd run auth:status` | Gerçek sahip **1**, MFA **1**, bekleyen davet **0**; hesap/parola/MFA değiştirilmedi |
| Kullanıcı kontrolü | Panel açılıyor; masaüstü ve pencere daraltma görünümü kullanıcı tarafından düzgün bildirildi |
| Tam boyut/zoom ve gerçek tarayıcı odak matrisi | **Çalıştırılmadı**; Browser listesi boş. 1.400/1.440 ve 390/768/1.024 px otomatik görsel/taşma kanıtı yok |

Üretim erişim testinde anonim ve yalnız parola oturumu girişe yönlendirildi. Yetkili sahip gerçek test mağazasını gördü; eleman HTML/RSC yanıtında finans kartları/tutarları ve başka kullanıcının e-postası bulunmadı. Elemanın ödeme ve ürün oluşturma doğrudan URL girişimleri erişim kısıtlı görünümüne gitti. Başka mağazanın, iptal edilmiş ve süresi dolmuş oturumları paneli açamadı. Bu suite MFA güvencesini güvenilen DB fixture'ı olarak hazırlar; fiziksel kod girilmiş gibi raporlanmaz. Gerçek TOTP akışı ayrı IP-05 suite'inde tekrar geçti. Geçici test mağazaları, kullanıcılar ve oturumlar temizlendi.

Geliştirme tarayıcı hata günlüğünde SVG `title` için çoklu metin düğümü kaynaklı React 19 hydration uyuşmazlığı bulundu. Sunucu çıktısının gerçek React ile DOM üzerinde yeniden kullanıldığı testte, düzeltme öncesinde bir kurtarma hatası oluştu. Tek başlık string'iyle hata kapandı; metrik değişimi ve kesin veri tablosu korundu. Grafik eksenleri dar ekranda SVG ile küçülmemesi için 12 px HTML metnine taşındı. Son üretim paketinde bu yeni kaynakların bulunduğu doğrulandı.

Kullanıcının olumlu görünüm geri bildirimi ve DOM testleri, tam genişlik/zoom/Chrome-Edge matrisinin yerine geçirilmedi. Bu nedenle IP-07 **İncelemede** tutuldu: uygulama ve otomatik işlev/yetki kanıtları hazır, ayrıntılı görsel matris açık. [IP-07 uygulama kaydı](../Yönetim/ip07-ui.md) bu sınırı ve ortak bileşen kullanımını açıklar. Sonraki paket IP-08 işletme/ekip ayarlarıdır; müşteri mağazası tasarımı IP-26'da kalır. IP-04 H01 engeli değişmedi.

### IP-08 — İşletme ayarları, bağlantılar ve ekip

1 Kasım 2026'da mağaza ayarları, bağlantılar, ekip, sistem gözlemleri ve işlem geçmişi ekranları uygulandı. `0004_wise_morlun` geliştirme/test DB'lerine uygulandı, uygulama rolü izinleri güncellendi ve `db:verify` geçti. Firma bilgileri uydurulmadı; gerçek sahip parolası/MFA ve entegrasyon anahtarı değiştirilmedi.

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run check` | Geçti: ortam, tüm workspace lint/typecheck, üretim build, 6 para + 7 React + 4 entegrasyon + 6 ortak UI + 5 panel + 3 settings sözleşme testi ve HTTP smoke |
| `npm.cmd run settings:test` | **8/8** geçti; gerçek test DB'si, geçici mağazalar ve yerel dosyalar; son servis düzenlemeleriyle tekrar geçti |
| `npm.cmd run auth:test` | **13/13** geçti; genişleyen kritik komut sözleşmesiyle kimlik regresyonları |
| `npm.cmd run db:test` | **5/5** geçti; migration/izin/veri ayrımı |
| Ayar şeması/logo birim kontrolleri | **3/3** geçti; adres/para/modül sınırları, bağlantı komutları ve Sharp ile gerçek çözümleme/metadata temizliği |
| React onay ve istek sınırı | **2/2** geçti; vazgeçince parola/kod temizliği, onay öncesi yazma olmaması, harici sinyalle birlikte zaman aşımı |
| Son taslak koruması sonrası web lint ve panel modeli | Geçti; **6/6** model testi: config yenilemesinde taslağı koruma, izin değişiminde eski görünümü yenileme dahil |
| Son kaynaklarla üretim build/TypeScript | Geçti; ayar, bağlantı, ekip, sistem ve geçmiş route'ları üretim çıktısında |
| Son üretim build'iyle `npm.cmd run admin:test` | **6/6** geçti; sahip/eleman/anonim/MFA/mağaza sınırları, ayar ve ekip sayfası izinleri, özel firma verisinin yetkisiz HTML/API'ye çıkmaması |
| Genel istemci çıktısı taraması | 23 dosyada gerçek yerel sır/DB parola eşleşmesi **0**, özel test firma adresi **0**; son taslak koruma işareti mevcut |
| Geliştirme HTTP kontrolü | Anonim `/api/settings` **401**, `Cache-Control: no-store` |
| `npm.cmd audit --omit=dev` | **0** bulgu; önceki 15 orta düzey geliştirme aracı bulgusu sürüyor |
| `npm.cmd run auth:status` | Gerçek aktif sahip **1**, MFA **1**, bekleyen davet **0** |
| Kullanıcı kontrolü | Mağaza bilgileri, Bağlantılar ve Ekip sayfaları açılıyor; kullanıcı sorun olmadığını bildirdi |
| Gerçek tarayıcı boyut/zoom/klavye matrisi | **Çalıştırılmadı**; bağlı Browser listesi boş, IP-07 açık kontrolü korunuyor |

Ayar DB suite'i anonim/rol/MFA/Origin/mağaza sınırlarını, config genel/özel ayrımını, değişmez sürüm kaydını, aynı sürüme eşzamanlı iki yazmadan yalnız birinin geçmesini, eski veya değiştirilmiş komut/kanıt reddini sınadı. Ayar ve bağlantı kaydı için gerçek parola + TOTP ile yeni reauth uçları kullanıldı. Diğer kanıt senaryolarında güvenilen DB fixture'ları kullanılır; her senaryoda fiziksel kullanıcı kod girmiş gibi raporlanmaz.

Bağlantı sırlarının şifreli tutulması, okuma/audit yanıtlarında anahtar bulunmaması, boş girişle koruma ve açık silme doğrulandı. Logo sahipliği, kaydetmeden önizleme sınırı, SVG/bozuk/aşırı boyut/piksel reddi ve normalize PNG gerçek dosyalarla sınandı. Ekip davetinin kuyruk kaydı, iptalden sonra tokenın geçmemesi, oturum kapatma ve son sahip koruması geçti. Sentetik mağaza/kullanıcı/dosyalar test sonunda temizlendi; gerçek alıcıya ileti gönderilmedi.

Aktif e-posta yerel yakalayıcıdır. Kaydedilen uzak e-posta/ödeme/kargo tercihleri doğrulanmış bağlantı sayılmaz; yetenek/son kontrol ve yayın eksikleri açık gösterilir. Gerçek yedek, geri dönüş ve medya kapasitesi ölçülmedi. [IP-08 kaydı](../Yönetim/ip08-settings.md) API/veri sınırlarını, komutları ve ekran kullanımını açıklar.

IP-08 **Doğrulandı**; sıradaki IP-09 ürün/fiyat/varyant işinin teknik temeli hazır. IP-07 tam görsel matris kontrolü **İncelemede**, IP-04 H01 erişimi **Engelli** olarak korunur. Yerel geliştirme sunucusu ve worker açık bırakıldı; test üretim sunucusu kapandı. Tam tarayıcı matrisi veya uzak sağlayıcı testi yapılmış gibi raporlanmaz.

### IP-11 — Kategori, koleksiyon ve katalog sorguları

2 Kasım 2026'da `0007_neat_infant_terrible` geliştirme ve test DB'lerine uygulandı; `db:grants` ile uygulama rolü izinleri verildi. Kategori hiyerarşisi/URL geçmişi/ürün ilişkileri, elle sıralanan ve AND/OR kurallı koleksiyonlar, taslak önizlemesi ve yayın görünürlüğü uygulandı. Ürün formu kategori ataması; ürün listesi kategori/koleksiyon filtresi sunar. Açık müşteri katalog sorgusu `/api/catalog/visible` üzerinden yalnız yayın koşullarını sağlayan ürünleri verir. [IP-11 uygulama kaydı](../Yönetim/ip11-groups.md) sözleşmeleri açıklar.

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run check` | Geçti: tüm workspace lint/typecheck, Next üretim build, mevcut birim/DOM testleri ve HTTP smoke |
| `npm.cmd run catalog:test` | **17/17** geçti; gerçek PostgreSQL'de IP-09 regresyonları ve IP-11 erişim, döngü, sürüm, kategori, koleksiyon, filtre, görünürlük, sayfalama testleri |
| `npm.cmd run db:test` | **5/5** geçti; rol, transaction ve geliştirme/test ayrımı |
| `npm.cmd run db:verify` | Güncel migration, yerel bağlantı, rol ve parola reddi geçti |
| `npm.cmd run admin:test` | **8/8** geçti; üretim sunucusunda kategori/koleksiyon sayfaları, alt API yolları, anonim/yetkili erişim ve halka açık katalog sınırı |
| Son HTTP test eklemesinden sonra web lint | Geçti |
| `git diff --check` | Geçti |

Sentetik 500 ürün/500 varyant setinde 450 yayımlanabilir ürün 50'lik **9** sayfada, 1.000 ürün/1.000 varyant setinde 900 ürün **18** sayfada tarandı; atlama/çoğaltma olmadı. Son yerel ölçümler sırasıyla **786 ms** ve **5.202 ms**; gerçek hosting veya çok varyantlı ürün yükü olarak yorumlanmaz. Ayrı test marka/fiyat filtreli fiyat sırasının ardışık sayfalarını, taslak ve arşiv ürünlerin gizlenmesini, maliyetin açık yanıtı terk etmemesini, yönetim filtrelerini, eski URL'nin başkasına verilememesini ve taslak ata üzerinden görünürlüğün kapanmasını sınadı.

Üretim erişim testi, açık katalogda hazır kapağı olmayan taslak ürünün görünmediğini ve maliyetin yanıtlanmadığını doğruladı. Next üretim çıktısında `/api/grouping/[[...section]]`, `/yonetim/kategoriler` ve `/yonetim/koleksiyonlar` bulunuyor. Testin geçici mağazaları, kullanıcıları ve oturumları temizlendi; gerçek sahip hesabının parolası veya MFA'sı değiştirilmedi.

Kullanıcı 2 Kasım 2026'da Kategoriler ve Koleksiyonlar ekranlarının düzgün çalıştığını bildirdi. Bu geri bildirim ve otomatik kanıtlarla IP-11 **Doğrulandı**. Sipariş/kampanya anlık kopyalarının gerçek tabloları IP-16/19'da eklenecek; koleksiyon değişimiyle birlikte uçtan uca kopya regresyonu o paketlerde sınanacak. IP-09/10 önceki açık maddeleri ve IP-07 geniş boyut/zoom matrisi bu paketle kapatılmış sayılmaz.

## IP-17.1 — Türkiye adres uygunluğu (2 Kasım 2026)

IP-17, kargo hesabını adres uygunluğu, tarife hesabı ve yönetim/taşıyıcı sözleşmesi
olmak üzere üç alt pakete ayrıldı. İlk alt pakette `@cengiz/shipping` oluşturuldu:
adres alanları Türkçe normalleştiriliyor, ülke/il/posta kodu doğrulanıyor ve
sürüm numarası taşıyan il, ilçe ve posta kodu izin/engel kuralları
deterministik neden kodlarıyla uygulanıyor. Ücret, desi, taşıyıcı ve gönderi
işlemleri bu alt pakete eklenmedi.

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run test -w @cengiz/shipping` | 4/4 geçti |
| `npm.cmd run lint` | Başarılı; yeni shipping workspace'i dahil |
| `npm.cmd run typecheck` | Başarılı; yeni shipping workspace'i dahil |
| `git diff --check` | Başarılı |

Kural haritası şema seviyesinde normalize edilir; `İstanbul` ve `İSTANBUL`
ayrışması bu nedenle mümkün değildir. İlçe listesi varsayılan olarak tahmin
edilmez; işletme `allowedDistricts` ile açıkça sınırlandırabilir. Bu alt paket
henüz veritabanı veya yönetim ekranı kullanmaz; sürümlü kalıcı ayar ve önizleme
IP-17.3'te, ücret teklifi IP-17.2'de yapılacaktır. [IP-17.1 uygulama kaydı](../Yönetim/ip17-address-eligibility.md).

## IP-17.2 — Kargo tarife ve ücret hesabı (2 Kasım 2026)

IP-17.1 uygun adres sonucuna bağlı sunucu tarafı tarife çekirdeği eklendi.
Sabit ücret, indirim sonrası ürün toplamına göre ücretsiz kargo eşiği, gram
tarifesi, desi tarifesi ve gerçek gram/desi büyüğünü kullanan billable tarife
uygulanıyor. Ölçüler milimetre, ağırlık gram, para TRY kuruşudur; fiziksel veri
veya tarife kademesi eksikse hesap düşük ücretle devam etmiyor.

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run test -w @cengiz/shipping` | 7/7 geçti |
| `npm.cmd run lint` | Başarılı; yeni shipping workspace'i dahil |
| `npm.cmd run typecheck` | Başarılı; yeni shipping workspace'i dahil |
| `npm.cmd run test` | Başarılı; tüm paket testleri ve HTTP smoke geçti |
| `git diff --check` | Başarılı |

Tarife yönetim ekranı, kalıcı tarife revizyonu ve taşıyıcı yetenekleri bu
alt pakete dahil edilmedi; bunlar IP-17.3'te tamamlandı. [IP-17.2 uygulama kaydı](../Yönetim/ip17-shipping-tariffs.md).

## IP-17.3 — Yönetim ayarları ve taşıyıcı yetenek sözleşmesi (2 Kasım 2026)

Kargo uygunluk kuralları ve tarifeler mevcut mağaza ayarlarının sürümlü özel
kısmına bağlandı. Eski ayar sürümlerinde kargo alanı yoksa güvenli varsayılan
uygulanır; geçersiz JSON, tarife ve stale sürüm reddedilir. Yönetim formu
değişiklikleri kaydetmeden önce şema doğrulamasından geçirir ve yetkili
yeniden kimlik doğrulaması olmadan kayıt yapılmaz.

Manuel kargo yöntemi yalnız `manual` adaptörü ve yerel gönderi kaydı olarak
raporlanır; etiket, takip ve gerçek taşıyıcı çağrısı desteklenmiş gibi
gösterilmez. Gerçek taşıyıcı/etiket/takip operasyonları IP-21 kapsamındadır.

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run test:db -w @cengiz/settings` | 8/8 geçti |
| `npm.cmd run typecheck -w @cengiz/config` | Başarılı |
| `npm.cmd run typecheck -w @cengiz/settings` | Başarılı |
| `npm.cmd run typecheck -w @cengiz/web` | Başarılı |
| `npm.cmd run lint -w @cengiz/settings` | Başarılı |
| `npm.cmd run lint -w @cengiz/web` | Başarılı |

IP-17 bu üç alt paketle kapsam açısından tamamdır. Checkout fiyat teklifine
bağlama IP-18'de; gönderi, etiket ve takip IP-21'de yapılacaktır.

## IP-18.1 / IP-18.2 / IP-18.3 / IP-18.4 / IP-18.5 — Sepet, teklif ve checkout çekirdeği (2 Kasım 2026)

`@cengiz/checkout` paketi mağaza kapsamlı, sürümlü sepet ve sunucu tarafı
teklif çekirdeğini ekledi. Misafir token özeti ve üye müşteri kimliği
ayrıştırılır; eski sepet sürümü reddedilir. Teklifte istemci fiyatına
güvenilmez, yayınlanmış etkin varyant/fiyat/vergi/stok tekrar okunur ve
TRY kuruşları snapshot olarak saklanır. Ürün veya stok değişirse teklif
fail-closed biçimde reddedilir. Kargo tutarı mağazanın sürümlü kargo ayarları
ve adres/ürün ölçülerinden sunucuda hesaplanır; kupon hesabı promotion
adapter'ından gelir. İstemcinin gönderdiği toplam, kargo veya indirim tutarı
sunucu teklifinde kullanılmaz.

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run test -w @cengiz/checkout` | 3/3 geçti |
| `npm.cmd run lint -w @cengiz/checkout` | Başarılı |
| `npm.cmd run typecheck -w @cengiz/checkout` | Başarılı |
| `npm.cmd run db:migrate:test` | Başarılı |

Checkout intent tablosu, tekrar güvenli idempotency anahtarı, adres snapshot'ı
ve zorunlu metin revizyonu kanıtları eklendi. Aynı anahtar farklı içerikle
gelirse `IDEMPOTENCY_CONFLICT` döner. Stok ve varsa kupon rezervasyonu
başarılı olmadan intent `reserved` olmaz; hata halinde yapılan rezervasyonlar
serbest bırakılır. Teklif süresi, sepet sürümü ve yayın/stok/fiyat değişimleri
kontrol edilir. Bu aşama ödeme veya sipariş oluşturmaz.

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run test -w @cengiz/checkout` | 3/3 geçti |
| `npm.cmd run lint -w @cengiz/checkout` | Başarılı |
| `npm.cmd run typecheck -w @cengiz/checkout` | Başarılı |
| `npm.cmd run db:migrate:test` | Başarılı |
| `npm.cmd run test -w @cengiz/shipping` | 7/7 geçti |
| `npm.cmd run test -w @cengiz/promotions` | 4/4 geçti |
| `npm.cmd run test:db -w @cengiz/promotions` | 1/1 geçti |
| `npm.cmd run typecheck` | Repository genelinde başarılı |
| `npm.cmd run lint -w @cengiz/web` | Başarılı |
| `npm.cmd run build -w @cengiz/web` | Başarılı; `/api/checkout` dinamik route üretildi |

### IP-18’in açık sınırları

Sipariş kaydı IP-19’a, gerçek ödeme/PayTR IP-20’ye bırakılmıştır. Müşteri
checkout görsel ekranı IP-29 kapsamındadır. Rezervasyonlar ödeme oturumuna
bağlanana kadar 15 dakikalık checkout tutma sözleşmesiyle çalışır.

### Ürün ekranı geri bildirimi ve IP-12 — Stok hareketleri

Kullanıcı Kategoriler/Koleksiyonlar ekranlarını düzgün buldu; ürün listesinde küçük görsel, ürün ekleme formunda daha açık hiyerarşi ve stok girişinin yerini istedi. Ürün listesine yetkili küçük WebP kapak, görsel yok durumu ve kullanılabilir stok eklendi. Liste filtreleri ana/ek alanlara ayrıldı. Ürün formunda temel bilgi ve fiyat sırası belirlendi, kargo ölçüleri isteğe bağlı bölüme alındı; gerçek görsel/kategori bileşenleri kayıt sonrası aynı akışta gösterildi. Kategori/koleksiyon formu dar sağ sütundan daha geniş alana taşındı. Ürün oluştururken stok miktarı istenmez; ayrı `/yonetim/stok` ekranında varyantın SKU'suna bağlanır.

IP-10 medya testinde iki önceki hata bulundu ve düzeltildi: uygulama rolünün medya tablolarında eksik izinleri verildi; API'de görsel bağlantı kimliği ile kaynak dosya kimliği ayrıldı. Böylece yükleme yanıtı, kapak yapma/sıralama/ayırma düğmeleri ve küçük görsel aynı kayıtları doğru kullanır. Gerçek PNG işlenip WebP küçük türevi okundu; yetkisiz istek 401, bağlantı ayrıldıktan sonra 404 döndü. Kaynak dosya kimliğiyle özel dosya yolu istemciye verilmez.

`0008_lying_skin` geliştirme ve test DB'lerine uygulandı; uygulama rolü izinleri güncellendi. İlk Drizzle SQL sıralamasında rezervasyon benzersiz indeksi FK'den sonra geldiği için geçiş transaction içinde geri alındı; indeks FK öncesine taşındı ve iki migration yeniden başarıyla çalıştı.

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run check` | Geçti: ortam, tüm lint/typecheck, Next üretim build, genel testler ve HTTP smoke; yeni stok ve medya route'ları çıktıda |
| `npm.cmd run catalog:test` | **23/23** geçti: IP-09/11 regresyonları ve IP-12 gerçek PG stok/medya testleri; son `inventory.test.ts` ek senaryolarla **6/6** geçti |
| `npm.cmd run worker:test` | **8/8** geçti; açılışta süresi dolmuş rezervasyon çözümü ve önceki süreç ölümü/yeniden teslim regresyonları |
| `npm.cmd run admin:test` | **8/8** geçti; üretim oturumu, stok sayfası/API, anonim reddi ve yetkisiz stok yazması dahil |
| `npm.cmd run db:test`, `npm.cmd run db:verify` | **5/5** ve güncel migration/rol ayrımı geçti |
| `git diff --check` | Geçti |

Stok 1 için 20 eşzamanlı rezervasyondan yalnız biri geçti. İki varyant ters sırayla istendiğinde tek kazanan ve kilit hatası olmaması doğrulandı. Fiziksel 20, satılamaz 2, rezerve 3 örneği kullanılabilir 15 verdi. Rezervasyonun altına sayım reddedildi; süre dolumu ve ikinci çözme tek etki bıraktı. Süresi geçmiş tahsilatta stok varsa yeniden ayrılıp satışa kesinleşti; yoksa `review`/iade çözüm işareti döndü. Para iadesi otomatik stok artırmadı; ayrı fiziksel iade kabulü tekrarlandığında çift artış yapmadı. Hareket defteri uygulama rolüyle değiştirilemedi.

IP-12 ekranının kullanıcının tarayıcısındaki son görünüm incelemesi henüz alınmadığından paket **İncelemede**. Gerçek ödeme/sipariş tablolarıyla uçtan uca bağ IP-18/20/22 kapsamındadır; burada güvenilir stok hizmeti ve açık geç tahsilat sözleşmesi hazırlandı. [IP-12 uygulama kaydı](../Yönetim/ip12-inventory.md) kullanım ve sınırları açıklar.

## IP-12 arayüz düzeltmesi ve IP-13 CSV aktarımı (2 Kasım 2026)

- Yeni ürün formunda görsel seçimi üstte; 20 görsele kadar sürükle bırak ve klavye düğmeleriyle sıra değişiyor. Kategori ve SKU başına ilk stok Kaydet öncesi giriliyor. Tek Kaydet işlemi ürün, kategori, ilk stok ve görselleri sırayla işler; kısmi hata tekrarında ürün kimliğini yeniden oluşturmaz. Düzenleme ekranında ürün kimliğine sabitlenen bileşen, kategori kaydında medya galerisinin yeniden kurulmasını önler. Stok düzeltme ve hareket geçmişi açılır pencereye alındı.
- `apps/web/tests/catalog-editor.test.tsx` iki test geçti; yeni test ürün, kategori ve ilk stok yazım sırasını doğruluyor. Üretim Next derlemesi yeni ürün/stok arayüzüyle geçti. Kullanıcı yeni görünümü henüz denemedi; son ekran kontrolü açık.
- IP-13 şablon/önizleme, satır ve alan hatası, kalıcı iş/kısmi devam, tek işlemlik ürün grubu, stok sayım defteri, yalnız iç medya UUID bağlantısı ve ayrı `products.export` izniyle 10 dakikalık özel CSV indirmesi eklendi.
- `packages/catalog/tests/transfer-csv.test.ts` biçim, bozuk dosya, yinelenen SKU, harici adres ve formül koruması senaryolarında geçti. `packages/catalog/tests/transfer.test.ts` gerçek PostgreSQL üzerinde referans hatasıyla yarıda kalan aktarımın tekrarını, stok tekilliğini, özel dosyayı, durum filtresini ve süre sonunu geçti.

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run check` | Geçti: ortam, tüm lint/typecheck, Next üretim build, genel testler ve HTTP smoke |
| `npm.cmd run catalog:test` | **24/24** geçti; IP-13 kısmi tekrar ve özel indirme dahil |
| `npm.cmd run admin:test` | **9/9** geçti; IP-13 sayfa/şablon/izinsiz dışa aktarma üretim HTTP kontrolü dahil |
| `npm.cmd run db:verify` | Geçti; migration 0009 ve rol ayrımı güncel |

IP-12/13'ün yeni ekranlarında kullanıcı kullanım denemesi henüz yapılmadı. Kullanıcı bu sırada geliştirmeye devam edilmesini istedi. Yerel uygulama içi tarayıcı bu oturumda bağlı olmadığından otomatik görsel inceleme yapılamadı; üretim HTTP, bileşen, gerçek PostgreSQL ve derleme kontrolleri kullanıldı.

## IP-14 — İçerik, sözleşme sürümleri ve izin temeli (2 Kasım 2026)

`/yonetim/icerik` içinde kurumsal sayfa ve sabit hukuki metin türleri için taslak, inceleyip yayınlama, sürüm geçmişi ve sayfa menüsü yönetimi eklendi. Yayındaki sayfa güvenli düz metin olarak `/sayfa/{slug}` yolunda açılır. `0010_whole_jubilee.sql` geliştirme/test DB'lerine uygulandı. `content_revisions`, `checkout_text_snapshots` ve `consent_decisions` uygulama rolünde ekleme/okuma ile sınırlı; güncelleme/silme izni yok. Checkout ve kimlik paketleri için güvenilen `snapshotForCheckout`, `recordConsent`, `consentHistory` ve hak talebi adaptörleri hazırlandı. Gerçek sözleşme metni üretilmedi veya yayınlanmadı; müşteri tema yerleşimi IP-26/27'ye bırakıldı. [Uygulama kaydı](../Yönetim/ip14-content-legal.md).

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run check` | Geçti: ortam, tüm lint/typecheck, Next üretim build, genel testler, HTTP smoke |
| `npm.cmd run test -w @cengiz/content` | 3/3 geçti; gerçek PostgreSQL'de eski checkout kopyası/yeni yayın, ret kararı, yanlış menü hedefi; birim düzeyinde script ve URL reddi |
| `npm.cmd run admin:test` | 10/10 geçti; IP-14 panel/API anonim ve yetkisiz erişim, yayınlanmamış sayfa 404 dahil |
| `npm.cmd run db:verify` | Geçti: migration 0010 ve rol/veritabanı ayrımı |
| `git diff --check` | Geçti |

IP-12/13/14 yeni ekranlarının kullanıcı incelemesi açık. İşletme bilgileri ve gerçek hukuki metinler uzman onayı olmadan yayına alınmayacak; mevcut metin kayıtları sentetik test verileridir.

## IP-15 — Müşteri kimliği, e-posta doğrulaması ve CRM (2 Kasım 2026)

Müşteri oturumu yönetici çerezinden ayrıldı; e-posta/parola kaydı, 15 dakika ve tek kullanım sınırındaki doğrulama, yeniden gönderim, parola kurtarma ve iki adımlı e-posta değişimi eklendi. Profil ve adresler mağaza kapsamında tutuluyor. Üyelik tarihi ilk doğrulanmış müşteri oturumunda yazılıyor. Misafir kaydı yalnızca güvenilir checkout akışının ürettiği tek kullanımlık kanıtla sahiplenilebiliyor; ad, e-posta veya telefon eşleşmesi yeterli değil. Yönetim panelinde sayfalı müşteri listesi, kart ve misafir kayıt alanı var. Sipariş/harcama verileri gerçek kayıtlar gelene kadar boş gösteriliyor. [IP-15 uygulama kaydı](../Yönetim/ip15-customers.md).

| Kontrol | Sonuç |
| --- | --- |
| `npm.cmd run db:migrate`, `db:migrate:test`, `db:grants`, `db:verify` | Geçti; 0011/0012 migration'ları geliştirme ve test PostgreSQL'e uygulandı, rol izinleri doğrulandı |
| `npm.cmd run test:db -w @cengiz/customers` | Geçti; gerçek PostgreSQL'de doğrulama süresi/tekrarı, oturum ayrımı, e-posta değişimi, kurtarma, oran sınırı, posta kesintisi, adres ve misafir sahiplik kanıtı |
| `npm.cmd run check` | Geçti; tüm lint/typecheck, Next üretim derlemesi, genel testler ve HTTP smoke |
| `npm.cmd run admin:test` | **11/11** geçti; CRM sayfası/API yetkisi ve yönetici oturumunun müşteri profiline erişememesi dahil |
| `git diff --check` | Geçti |

Gerçek Google OAuth denemesi için H04 kimlik bilgileri henüz yok; sağlayıcı kapalı ve bu alt akış **Engelli**. Sahte OAuth state/callback reddi test edildi. Müşteri giriş/hesap görsel tasarımı ve IP-12/13/14/15 ekranlarının kullanıcı incelemesi açık; müşteri oturumunun işlevsel akışları otomatik testlerde doğrulandı.

## IP-17/18 hızlı denetim ve IP-19 sipariş temeli (3 Kasım 2026)

Ortam: Windows, Node 24.19.0, yerel PostgreSQL 17; proje geliştirme/test DB ayrımı korundu. İlk `db:status` küme yok dedi; `db:init` korumalı klasör ACL nedeniyle normal oturumda başarısız oldu. Yetkili çalıştırmada `db:setup` geçti; sırlar yalnız `.env.local` içinde kaldı.

| Komut | Gerçek sonuç |
| --- | --- |
| `npm.cmd run db:setup` | Geçti; geliştirme/test migration, grant, sentetik seed ve verify |
| `npm.cmd run settings:test` | 8/8 gerçek PostgreSQL testi geçti |
| `npm.cmd run test -w @cengiz/shipping` | 7/7 geçti |
| `npm.cmd run test -w @cengiz/checkout` | 3/3 geçti |
| `npm.cmd run db:migrate:test`, `npm.cmd run db:migrate`, `npm.cmd run db:grants`, `npm.cmd run db:verify` | 0017/0018 migration ve rol ayrımı geçti |
| `npm.cmd run test:db -w @cengiz/checkout` | 1/1 gerçek PostgreSQL senaryosu geçti: eski fiyat/ayar reddi, sahiplik, tekrarlı intent ve tekil sipariş/kopya |
| `npm.cmd run check` | Geçti: ortam, repo lint/typecheck, Next üretim build, tüm genel testler ve HTTP smoke |
| `git diff --check` | Geçti; yalnız önceden değişmiş team.tsx için CRLF uyarısı |

Kod incelemesi ve gerçek DB testiyle IP-18’de istemci `customerId` sahipliği, bellekte kalan kargo ayarı, eski fiyat/ayar/hukuki sürüm, indirim sonrası ücretsiz kargo eşiği, JSONB sırası nedeniyle yanlış reddetme ve checkout tablo izinleri düzeltildi. IP-17 gerçek taşıyıcı/tarife girdisi H03 ve IP-18 gerçek stok/kupon adapter bütünleşmesi açık olduğundan ikisi **İncelemede**. Bu kayıttaki IP-19 başlangıcı aşağıdaki tamamlama kaydıyla genişletildi. Ödeme gerçekleşti sonucu üretilmedi.

## IP-19 tamamlama — sipariş yönetimi (3 Kasım 2026)

Sipariş liste/filtre/ayrıntısı, ayrı sipariş-ödeme-hazırlama-gönderi-iade durumları, izinli geçişler, iç not, kontrollü adres düzeltme ve zaman çizelgesi `/yonetim/siparisler` altında tamamlandı. Manuel sipariş aynı sepet, güncel teklif, kargo/kupon, hukuki metin ve stok rezervasyon hattını kullanır; yönetici tutar veya `paid` durumu yazamaz. Sipariş CSV’si yetki, özel önbellek ve formül korumasıyla sunulur.

| Kontrol | Gerçek sonuç |
| --- | --- |
| `npm.cmd run checkout:test` | **1/1** gerçek PostgreSQL senaryosu geçti; eski teklif/sahiplik yanında tekil sipariş, anlık kopya, not, adres, izinli/yasak geçiş, CSV ve manuel sipariş doğrulandı |
| `npm.cmd run check` | Geçti: repo lint/typecheck, Next üretim build, genel testler ve HTTP smoke; `/api/orders` ile `/yonetim/siparisler` build çıktısında |
| `npm.cmd run admin:test` | **13/13** geçti; sipariş paneli/API anonim reddi, CSV dışa aktarma izni ve yanlış Origin reddi dahil |
| `npm.cmd run build` | Son yetki düzeltmesiyle üretim build geçti |

IP-19 **Doğrulandı**. Gerçek ödeme kesinleştirmesi yapılmadı; IP-20 PayTR test entegrasyonuna bırakıldı.

## IP-25 tamamlama — bildirimler ve destek yönetimi (4 Kasım 2026)

İşlemsel sipariş e-postaları, destek talebi/yanıtı/iç notu, teslim durumu, çözüm-yeniden açma, bildirim okundu kayıtları, mahremiyet hak talepleri, sınırlı veri dışa aktarımı ve misafir anonimleştirme yönetici paneline bağlandı. Yanıt, posta kuyruğuna teslim edilmeden “yanıtlandı” sayılmıyor; çözülmemiş teslim hataları varken talep kapatılamıyor. İade, gönderi, ödeme, mutabakat, fatura ve medya menüleri gerçek mağaza kayıtlarını listeliyor; genel arama ürün, müşteri ve sipariş sonuçlarını yetkiye göre döndürüyor.

| Kontrol | Gerçek sonuç |
| --- | --- |
| `npm.cmd run db:migrate`, `npm.cmd run db:migrate:test` | Geliştirme ve test PostgreSQL migration’ları geçti; 0022/0023 güncel |
| `npm.cmd run db:grants`, `npm.cmd run db:verify` | Uygulama rolü izinleri ve geliştirme/test ayrımı doğrulandı; IP-25 tabloları için grant listesi tamamlandı |
| `npm.cmd exec -- tsx --test apps/web/tests/support-admin.test.ts` | **1/1** geçti; müşteri/sipariş sahipliği, iç not, yanıt durumu, mahremiyet dışa aktarımı ve anonimleştirme |
| `npm.cmd run test:db -w @cengiz/worker` | **9/9** geçti; kuyruk, retry, process-death, envanter/kampanya expiry ve posta teslim akışları |
| `npm.cmd run test -w @cengiz/integrations` | **6/6** geçti |
| `npm.cmd run typecheck` kapsamı | Web, integrations, worker ve db geçti |
| `npm.cmd run lint` kapsamı | Web, integrations, worker ve db geçti |
| `npm.cmd run build` | Next.js üretim build’i geçti; `/yonetim/destek`, `/api/support/admin` ve ilgili yönetim ekranları üretim çıktısında |
| `npm.cmd run test` | **Geçti**; tüm paket testleri ve HTTP smoke geçti, `/api/health` HTTP 200 |
| `git diff --check` | Geçti |

IP-25 **Yerel uygulama tamamlandı**. Gerçek e-posta gönderen alan adı ve sağlayıcı hesabı H04/IP-31’e, gerçek PayTR olayları H02/H06’ya, müşteri tarafı destek ekranı IP-28’e bırakıldı. Yerel posta yakalayıcı üretim gönderimi yapmaz.

## IP-19 hızlı kontrol, IP-20 altyapı ve IP-21 manuel gönderi (4 Kasım 2026)

IP-19 yeniden gözden geçirildi. Değişmez sipariş/satır/adres/teklif/sözleşme kopyaları, ayrı sipariş-ödeme-hazırlama-gönderi-iade durumları, izinli geçişler, yönetim ekranı, gerçek fiyat/stok hattındaki manuel sipariş ve korumalı CSV mevcut; yeni kritik kusur bulunmadı. IP-19 **Doğrulandı** durumunu korur.

IP-20 için güncel resmî PayTR iFrame API 1/2 protokolüne göre HMAC token üretimi, sunucu tarafı token isteği, sabit zamanlı callback imza doğrulaması, benzersiz `merchant_oid`, kalıcı ödeme denemesi/bildirimi, ilk-bildirim idempotency'si, tutar/para birimi/test modu kontrolü, stok-kupon kesinleştirme ve commerce outbox eklendi. Tarayıcı dönüşü siparişi ödemez; yalnız doğrulanmış callback `paid` üretebilir. Yanlış imza reddi, aynı oturumla iki sekme yarışı, 100 eşzamanlı callback tekrarı, tek stok kesinleştirme ve tek outbox olayı gerçek DB testinde geçti. Ancak PayTR başvurusu/test kimlikleri ve erişilebilir HTTPS bildirim adresi yoktur. Gerçek sandbox kanıtı bulunmadığından IP-20 **Engelli**, G2 **Geçilmedi**; mock/sözleşme testi sandbox yerine sayılmadı. Ayrıntı: [IP-20 kaydı](../Yönetim/ip20-paytr.md).

IP-21 için migration 0019/0020 ile paket, paket satırı, gönderi kayıtları ve kısmi gönderi durumu eklendi. Ödenmemiş sipariş hazırlama/gönderiye kapalıdır; toplam paket adedi sipariş adedini aşamaz; komutlar tekrar güvenlidir. Kısmi gönderi, tam gönderi, teslim ve teslimat sorunu ayrı durumlara yansır. Seçili yöntem açıkça manueldir: taşıyıcı adı gerekir, takip kodu+HTTPS bağlantısı operatör girişi olarak saklanır; otomatik etiket veya API doğrulaması gösterilmez. Gerçek DB testi ödeme callback'i → hazırlama → iki paket → kısmi gönderi → tam gönderi → sorun → teslim zincirini `fulfilled`/`delivered` sonucu ile doğruladı. IP-21 **Tamamlandı (manuel yöntem)**. Ayrıntı: [IP-21 kaydı](../Yönetim/ip21-fulfillment.md).

Kanıt özeti: entegrasyon testleri 6/6, checkout DB testi 1/1, settings sözleşme testleri 3/3; ilgili checkout/integrations/settings/web typecheck ve lint kontrolleri geçti. Gerçek PayTR/taşıyıcı ağına istek yapılmadı ve gerçek tahsilat oluşturulmadı.

## IP-23 ve IP-24 uygulama kontrolü (4 Kasım 2026)

IP-23'te satış/iade belgesi referansı, özel PDF ve korumalı muhasebe CSV'si mevcut. Gerçek e-belge üretimi ve örnek belge için mali müşavir onayı H05 bekliyor; bu nedenle işletme kabulü engelli kalır. [IP-23 kaydı](../Yönetim/ip23-invoicing-accounting.md).

IP-24'te ana ekranın canlı veri kaynağı ve beş rapor türü eklendi. `npm.cmd run test -w @cengiz/checkout` **4/4**, `npm.cmd run test:db -w @cengiz/checkout` **1/1**, web UI testleri **10/10** geçti. Web ve checkout typecheck/lint ile Next üretim build geçti; `/yonetim/raporlar` ve `/api/reports` build çıktısında. Üç sipariş/iki ödeme için 280 TRY net ürün, 120 TRY iade, 190 TRY ortalama örneği ve gerçek ödeme/iade/vergisiz tutar DB senaryosu doğrulandı. Davranış hunisi IP-27–29 olay kaynağı bekliyor. [IP-24 kaydı](../Yönetim/ip24-analytics.md).

## Analiz ve raporlar arayüzü yenilemesi (6 Kasım 2026)

Yönetici rapor ekranı özet kartları, seçilebilir zaman grafiği, ürün/müşteri sıralaması, kampanya dağılımı ve operasyon iş listesiyle yenilendi. Yetkisiz sekmeler gösterilmez; boş dönemlerde grafik uydurma veri üretmez. Haftalık kova etiketi hafta başlangıç tarihi oldu. `npm.cmd run test -w @cengiz/checkout` **4/4**, web lint ve Next üretim derlemesi geçti. Üretim sunucusu `127.0.0.1:3000` üzerinde açıldı; sağlık uç noktası HTTP **200**, oturumsuz rapor isteği beklenen giriş yönlendirmesi **307** döndürdü. Bu oturumda tarayıcı otomasyonu kullanılabilir pencere sunmadığı için son görsel kontrol kullanıcı ekranında yapılacak.

## IP-26 — Örnek görselli müşteri mağazası tasarımı (8 Kasım 2026)

Ortam: Windows, Node 24.19.0, Next.js 16.4.3. Temel HEAD **cac2658**; önceden değişmiş çalışma ağacı korunarak yerel dosyalar eklendi. Kapsam [IP-26 kaydında](../Yönetim/ip26-storefront-design.md).

**Davranış:** /magaza-tasarim altında espresso/ekru/gül vizonu paletli, kadın öncelikli etkileşimli prototip kuruldu. Sekiz imagegen fotoğrafı 360/720/1440 WebP türevleriyle projeye kaydedildi. Ana vitrin, bölüm/katalog/arama/ürün, mini/tam sepet, iki adımlı misafir checkout, sonuçlar, kısa kayıt/hesap, destek/içerik ve boş/hata örnekleri gezilebilir. Gerçek katalog veya müşteri bilgisi kullanılmaz; sipariş, ödeme, hesap, e-posta veya izin kaydı oluşturulmaz. Sepet rota değişiminde korunur, tam yenilemede sıfırlanır.

| Gerçek kontrol | Sonuç |
| --- | --- |
| Doğrudan Next CLI üretim build'i (cwd apps/web) | **Geçti**; son kaynakta Turbopack derlemesi 81 sn, TypeScript 40 sn; /magaza-tasarim/[[...segments]] dinamik route üretildi |
| ESLint: yeni storefront-demo bileşenleri, magaza-tasarim route/CSS kapsamı, kök page ve yeni testler | **Geçti**; ESLint TSX/TS/MJS kaynaklarını denetledi, CSS üretim derlemesinde işlendi |
| Tüm web .test.tsx dosyaları, tsx --test | **16/16 geçti**; mevcut dashboard/katalog/giriş/ayar testleri ve beş yeni tasarım testi |
| Son başlık/menü düzenlemelerinden sonra storefront-preview.test.tsx | **5/5 tekrar geçti**; tek ürün H1, beden seçmeden ekleme reddi, tükenen beden, doğru M varyantı, modal/odak dönüşü, sepet adedi/toplamı ve bölüm geçişi, erkek menüsünde kadın kategorilerinin bulunmaması |
| Filtre / checkout / kayıt etkileşimleri | **Geçti**; mobil panelde vazgeçince uygulanmama, URL'ye uygulama, boş sonuç; misafir adresinin adımlar arasında korunması; ayrı/boş pazarlama izni; gerçek servis çağrısı olmaması |
| node apps/web/tests/storefront-preview-http.mjs | **Önizleme geçti**: 37 tasarım adresi HTTP 200, 24 WebP HTTP 200 ve image/webp, 2 CSS dosyası HTTP 200, noindex ve azaltılmış hareket stili mevcut; yedi ürünün her birinde tek H1; bilinmeyen iki yol 404 |
| Kök sayfa ve /api/health | **200**; kök geliştirme metni ve tasarım bağlantısı korundu; health beklenen JSON |
| Ek /yonetim gözlemi | **Doğrulanamadı — HTTP 500 / EPERM**; aşağıdaki ortam sınırı |
| git diff --check | **Geçti**; önceden değişmiş settings/team.tsx için mevcut CRLF uyarısı dışında sorun yok |

İlk kod kontrolünde saptanan eksik option açılış etiketleri düzeltildi. Yeni route ile eski .next/dev/types arasındaki üretilmiş tip çakışması, yalnız yolu doğrulanmış bu önbellek kaldırılarak giderildi. Kısa süreli bağımsız tsc/lint denemeleri zaman aşımında geçti sayılmadı; son üretim TypeScript geçişi ve son lint başarıyla tamamlandı.

**Ortam sınırı:** Ek yönetim isteğinin sunucu günlüğünde EPERM görüldü. local-data dizini bu oturumda listelenemiyor (EPERM); db:status kümenin mevcut olmadığını bildirdiği için erişim kısıtı altında bu sonuç kurulum yokluğu kanıtı sayılmadı. PostgreSQL yeniden kurulmadı, veri/izinler veya yönetim uygulaması değiştirilmedi. Tasarım HTTP betiği bu gözlemi adminCheck: unverified olarak ayrı raporlar; IP-26 kabulü için yönetimin sağlıklı olduğu iddia edilmez.

**Görsel doğrulama sınırı:** Sekiz fotoğrafın dosyaları görsel olarak incelendi. Browser keşfi boş liste döndürdüğü için çalışan sayfanın ekran görüntüsü, gerçek 320–1920 px yeniden akışı, klavye/ekran okuyucu ve gerçek cihaz kontrolü yapılamadı. Happy DOM testi bunların yerine sayılmadı. Manrope ağ kısıtı nedeniyle alınamadı; şartnamedeki Arial yedeği kullanılıyor. Performans/hukuki/gerçek ödeme/üretim SEO kabulü yapılmadı. HTTP kontrollerinin açtığı geçici üretim sunucuları kapatıldı.

IP-26 **İncelemede**: belge, sentetik prototip ve otomatik kanıt hazır; kullanıcının görsel/görev incelemesi açık. IP-27–29 gerçek katalog/CMS, müşteri hesabı ve satın alma servis bağlantıları ayrı kapsamda kalır.

## IP-26 mağaza açılış düzeltmesi (8 Kasım 2026)

Kullanıcı `/magaza-tasarim` sayfasının dönerek açılmadığını bildirdi. Port 3000'deki eski geliştirme sunucusu önce HTTP 200 verse de dosya değişikliğinde kilitlendi. Kaynak incelemesinde `useSearchParams` kullanan bütün önizlemenin `Suspense` yükleme perdesi içinde olduğu görüldü. Arama parametresi sunucu route'unda okunup serileştirildi; `ListingScreen` artık hazır query değerini prop olarak alıyor. Böylece ana mağaza JavaScript bağlanmasını beklemeden ilk HTML içinde geliyor.

| Kontrol | Sonuç |
| --- | --- |
| Kilitli port 3000 süreci | Yalnız doğrulanmış PID 1992 ve daha sonra geliştirme PID 6180 işlem ağacı kapatıldı |
| Temiz geliştirme ölçümü | İlk `/api/health` derlemesi yavaş diskte yaklaşık 44 sn; mağaza ilk açılışı 1,4 sn, sonraki arama sayfası 94 ms |
| Son üretim build | Geçti: Next derleme 56 sn, TypeScript 50 sn, route üretimi tamamlandı |
| Üretim önizleme başlangıcı | 2,2 sn; `http://127.0.0.1:3000/magaza-tasarim` HTTP 200 ve yaklaşık 294 ms |
| İlk HTML | Hero ve “Tasarım önizlemesi” mevcut; “Mağaza görünümü hazırlanıyor” yok |
| Arama ve hero görseli | `/magaza-tasarim/arama?q=triko` HTTP 200; `hero-1440.webp` HTTP 200 `image/webp` |
| Etkileşim testi | **5/5 geçti** |
| İlgili ESLint | Geçti |

In-app Browser bu oturumda kullanılabilir tarayıcı döndürmedi; doğrulama HTTP, üretim build ve bileşen etkileşim testleriyle yapıldı. Üretim önizleme sunucusu port 3000'de çalışır durumda bırakıldı; stdout/stderr çalışma günlükleri proje kökündeki `.storefront-preview.*.log` dosyalarına yönlendirildi.

## 8 Kasım 2026 — IP-27 / IP-28 tamamlanması

Yerel müşteri mağazası gerçek katalog, güvenli tema düzenleyicisi/taslak/yayın, sunucu filtreleri ve sayfalama, ürün varyantı/stok/fiyat, gerçek sepete ekleme ve teknik SEO ile bağlandı. Hesap doğrulama/kurtarma/değişim, profil/adresler, sahip olunan sipariş/kargo/iade/kuponlar, güvenli misafir takibi, destek ve iletişim tercihleri gerçek servisleri kullanır. [Ayrıntılı kayıt](../Yönetim/ip27-28-storefront-account.md).

| Kontrol | Sonuç |
| --- | --- |
| Migration 0024, geliştirme/test ve dar tablo yetkileri | Uygulandı; `npm.cmd run db:verify` geçti |
| Gerçek PostgreSQL katalog/CMS/müşteri/misafir/kupon/iade testi | 5/5 geçti; örnekler işlem sonunda geri alındı |
| Mevcut müşteri PostgreSQL testi | 1/1 geçti; doğrulama, e-posta değişimi, reset ve tekrarlama/posta kesintisi/Google reddi |
| Web bileşen etkileşim testleri | 19/19 geçti; 3 yeni gerçek mağaza testi dahil |
| Genel test zincirindeki testler | 70/70 geçti; eski ana sayfa metnini bekleyen sağlık kontrolü ayrıca güncellenip yeniden geçti |
| Tüm paketlerin tip kontrolü ve genel lint | Geçti; son değişen kaynaklar ayrıca kontrol edildi |
| Üretim build | `npm.cmd run build -w @cengiz/web -- --webpack` geçti |
| Gerçek mağaza HTTP | 20 sayfa 200; anonim hesap/yönetim/taslak medya/fatura reddi; yabancı Origin 403; geçersiz doğrulama 303; robots/sitemap ve 404 kontrolleri geçti |
| Tasarım önizleme HTTP | 37 ekran, 24 görsel ve 2 CSS geçti; yönetim yönlendirmesi 307 |
| Sağlık kontrolü | Ana sayfa ve `/api/health` geçti |

Mevcut mağazada yayımlanmış ürün **0**: genel mağaza katalog boşluğunu açıklar; ana sayfa kapak fotoğrafı temsilidir. Bu HTTP çalıştırmasında gerçek ürün URL/JSON-LD örneği kontrol edilmedi; DB ve arayüz testleri yayın görünürlüğünü, fiyat/stok/varyant sözleşmesini ve 24+2 sayfalamayı örnekledi. Sentetik ürünler gerçek kataloğa eklenmedi. Tarayıcı görüntüsüyle görsel kabul, Google/üretim posta sağlayıcısı kanıtı ve IP-30 matrisi açık olarak izlenir.

IP-27 ve IP-28 **yerel uygulama tamamlandı**. Sonraki paket IP-29 müşteri sepeti düzenleme, checkout ve ödeme sonuç arayüzüdür. Mağaza `http://127.0.0.1:3000/`, düzenleyici `/yonetim/icerik/magaza`; üretim sunucusu açık bırakıldı. Günlükler `local-data/storefront-web.stdout.log` ve `local-data/storefront-web.stderr.log` altındadır.

## 9 Kasım 2026 — IP-29 müşteri satın alma arayüzü

Gerçek sepet satır/adet/silme/kupon ve girişte birleştirme; adres, uygun kargo, fatura, ayrı sürümlü metin teyitleri; güvenli PayTR test alanı ve sunucudan ödeme sonucu bağlandı. İzinli huni Raporlar → Operasyon altında bulunur. [Ayrıntılı kayıt](../Yönetim/ip29-customer-checkout.md).

| Kontrol | Sonuç |
| --- | --- |
| Migration 0025 | Geliştirme/teste uygulandı; `db:verify` geçti |
| Yeni gerçek PostgreSQL IP-29 testi | 11/11; ana test ve 10 senaryo |
| Eski checkout ve promosyon DB regresyonları | 2/2; ilk birleşik koşu 12/12 geçti, son iade durumu ayrıca test edildi |
| Web etkileşim testleri | 22/22; son ilgili mağaza grubu 6/6; yenilemede adres/fatura ve ayrı onaylar dahil |
| Tip ve lint | Web/checkout/promosyon tip; DB tip; web/checkout/promosyon/DB/içerik lint geçti. Son hesap değişikliği ayrıca kontrol edildi |
| Üretim build | Webpack ile geçti |
| Gerçek mağaza HTTP | 22 sayfa; satın alma başlangıcı, güvenli sonuç, yetki ve Origin reddi; yanıltıcı başarı URL'si ödeme doğrulamadı |
| Önizleme HTTP | 37 ekran, 24 görsel, 2 CSS; yönetim 307 |
| Sağlık kontrolü | Ana sayfa ve `/api/health` geçti |

İki sekme, stale sürüm/fiyat, değişen kupon, aynı teklif/ödeme oturumu tekrarı, kesintiden sonra aynı siparişi bulma, yanlış ve tekrarlı callback, geç tahsilat/bitmiş stok rezervasyonu, kesin sağlayıcı reddi, başarısız işlemi bir kez sepete alma, ölçüm iznini geri çekme, geçmiş iade durumu ve aynı kimlikle admin/kargo/müşteri iadesi doğrulandı. Kimlik, fiyat veya Ödendi kararı istemciden alınmaz. Tamamlanmış iade ve iptal geçmişi yeni ödeme bekliyor gibi gösterilmez. Test örnekleri yalnız izole test veritabanında oluşturulup temizlendi.

**Açık kabul kanıtı:** Yerel mağazada `paymentReady=false`, yayımlanmış ürün 0. Gerçek PayTR hesabıyla kart/3D Secure sandbox alışverişi yapılmadı; kontrollü adaptör HTTP yanıtları ve test imzaları gerçek sağlayıcı kabulü yerine sayılmadı. H02/H06/IP-31 gerçek test bağlantısı ve erişilebilir callback bekler. Kullanılabilir tarayıcı bulunmadığından ekran görüntüsü/mobil/gerçek iframe görsel kabulü de IP-30 kapsamında açıktır.

IP-29 **yerel uygulama doğrulandı, gerçek sandbox kabulü açık**. Sonraki yerel paket IP-30'dur. Gerçek sepet `/sepet`, checkout `/odeme`, sonuç `/odeme/sonuc`; örnek ürünlerle tasarım `/magaza-tasarim/odeme` altındadır. Günlükler `local-data/storefront-web.*.log` altında tutulur; yerel site 3000 portunda açık bırakılır.

## IP-30 — Bütünsel kalite ve kapasite — 9 Kasım 2026

Durum: **İncelemede**. [Uygulama/kapasite raporu](../Yönetim/ip30-quality-capacity.md), [AT-01–34 / UI01–24 / SF01–48 matrisi](../Yönetim/ip30-acceptance.md) ve [manuel kabul formu](ip30/manual-checklist.md).

| Kontrol | Gerçek sonuç |
| --- | --- |
| Ortam / tüm lint / tüm typecheck | Geçti; ölçüm araçları da kapsamda |
| Servis / arayüz paketleri | 79 test kaydı geçti |
| Gerçek PostgreSQL paketleri | 85 test kaydı geçti; yetki, sahiplik, finans, medya, CSV, hesap ve checkout |
| Worker | 9 test kaydı geçti; uzun iş heartbeat, zorla süreç ölümü, geri alma, tekrar ve karantina |
| Finansal eşzamanlılık | 7 test kaydı geçti; son stok, kupon ve tekrar güvenliği |
| Son katalog sorgusu regresyonu | İlgili 5 DB testi yeniden geçti; typecheck/lint geçti |
| Son üretim derlemesi | Webpack ile geçti |
| Üretim güvenlik HTTP | 6 kontrol geçti; nonce-script eşleşmesi/değişimi, güvenilmeyen header, cache, yetki/Origin ve varlıklar |
| Yerel mağaza HTTP | 22 sayfa geçti; yayımlanmış gerçek ürün 0 olduğundan ürün HTML/görsel döngüsü 0 kez çalıştı |
| Kapasite | Son ölçüm ve ham örnekler `test/ip30/capacity.json`, `samples-500.json`, `samples-1000.json` |

Toplam 180 otomatik test kaydı geçti; sonraki katalog değişikliği için ilgili 5 test ayrıca tekrarlandı. İlk HTTP alt çalıştırıcısı `npm exec node` nedeniyle desteklenmeyen Node 27 alpha seçmişti. Çalıştırıcı `process.execPath` ile Node 24’e sabitlendi; gerçek tekrar geçti. İlk hata ve tekrar `checks.json` içinde ayrı tutuldu; uygulama hatası gibi kaydedilmedi.

Medya yetki/Origin/akış boyutu/format ve hata sınırları düzeltildi. Dolu havuzda beş paralel teklif ile beş staff transaction regresyonu eklendi; güncel MFA/oturum denetimi korunuyor. Teklif hesaplanırken değişen fiyat ve sepet reddediliyor. 100 seçenek sınırı eski sepeti kurtarmaya ve kontrollü birleşmeye izin veriyor. Katalog sayım/kart/filtreleri aynı snapshot içinde tek SQL’e alındı; tekrarlı satış geçmişi taramaları kaldırıldı.

**Ölçüm özeti:** Son yüklü okuma p95’i 500 üründe 671,9 ms, 1.000 üründe 1.184,4 ms; teklif 466,6 / 924,0 ms, submit 1.488,7 / 1.040,9 ms. İki ölçekte de 20 checkout tamamlandı; tutar farkı, negatif stok ve işlem hatası 0. Fonksiyonel kabul geçti, önerilen hız bütçeleri geçmedi. Ham sonuç ve önceki sorgu karşılaştırması IP-30 raporundaki tabloda. A/B verisi yalnız test DB’de, 500/2.500 ve 1.000/5.000 fiziksel kaynak, 4.000/8.000 varyant, 10.000/50.000 sentetik geçmiş sipariş ile üretildi. Sekiz örnek fotoğraf ailesi çoğaltıldı; benzersiz gerçek ürün fotoğrafı iddiası yok. Her ölçekte 50 eşzamanlı okuma ve 20 checkout; sekiz gerçek görsel işlemi, 4.000/8.000 satır export ve sınıra uygun 1.000 satır/125 grup/5 batch import birlikte çalıştı. Gerçek sağlayıcı çağrısı yapılmadı.

Önerilen hız bütçeleri, fonksiyonel geçiş ve ölçülen değer ayrı tutulur. Gerçek tarayıcı/cihaz, ekran okuyucu, işletme/alıcı görev oturumu, Web Vitals ve sağlayıcı/hosting kabulü açık. İki kez sorgulanan Browser bağlantı listesi boştu. Bu işler tamamlanmadan IP-30 Doğrulandı veya genel yayın adayı hazır yazılmadı. Son kapasite komutu çıkış kodu 0; `fixtureCleanup=true`, IP-30 test ürün/sipariş sayıları 0 ve web sağlık yanıtı `ok` doğrulandı. Son web sunucusu 127.0.0.1:3000 üzerinde açık bırakıldı.

## IP-30 — Yarım kalan yerel doğrulamanın tamamlanması — 9 Kasım 2026

182 otomatik test kaydı geçti: 79 birim, 87 PostgreSQL, 9 worker, 7 finansal eşzamanlılık. Ortam, lint ve types geçti; son tek SELECT katalog değişikliği için katalog lint de tekrarlandı. Üretim build kimliği `2mDmyWewO-q4UxI4Da_f-`.

İlk toplu komutun çıkışı 1 idi: bütün birim testleri geçti, fakat açılış/sağlık ve güvenlik HTTP adımları benim eşzamanlı başlattığım build ile çakıştı. İlk sonuçlar `test/ip30/checks.json` içinde korundu. Build tamamlanıp yalnız projeye ait sunucu yenilendikten sonra smoke, 6 güvenlik kontrolü ve 22 sayfa sırayla çıkış 0 verdi; kanıt `test/ip30/rechecks.json`. Yayımlanmış gerçek ürün 0 olduğundan ürün HTML/görsel kontrolü 0 kez çalıştı; ödeme bağlantısı hazır değil.

Katalog satış/varyant toplulaştırmaları ve seçenek tekilleştirmesi, 5 saniyelik mağazaya özel sıralama puanı belleği, tek SELECT için gereksiz transaction turlarının kaldırılması ve migration 0026 uygulandı. Fiyat/stok/yayın canlı; ödeme/izin/özel hesap verisi cache edilmez. Checkout hazırlığı ve sipariş dönüşümünde ortak mağaza SHARE kilidi, sepet/intent/rezervasyonda yazma kilidi korundu. Tekrarlı 8 submit/dönüşüm tek sipariş ve tek stok tutuşu oluşturdu.

| Veri seti A | Geçmiş sipariş | Soğuk 50 istek p95 | Yalnız 50 okuma p95 | Okuma + işler p95 | Teklif p95 | Submit p95 | Hata / tutar / negatif stok |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 500 ürün / 2500 kaynak / 4000 varyant | 10.000 | 396,1 ms | 206,1 ms | 293,2 ms | 432,5 ms | 822,2 ms | 0 / 0 / 0 |
| 1000 ürün / 5000 kaynak / 8000 varyant | 50.000 | 693,7 ms | 359,3 ms | 498,0 ms | 509,1 ms | 1.067,8 ms | 0 / 0 / 0 |

İki ölçekte 40 yeni pending sipariş doğru tutarla oluştu; tahsilat veya gerçek sağlayıcı çağrısı yapılmadı. Her fazda 8 upload/24 türev, 4.000/8.000 satır export ve sınır içindeki 1.000 satırlık import tamamlandı. Sekiz A/B/rol/token negatif kontrolü geçti. Yalnız test DB’de hazırlık sonunda VACUUM (ANALYZE) yapıldı; seeding, bakım, HTTP/SSR/hosting ve dosya envanteri istek p95’i değildir.

Fonksiyonel kabul geçti, bütün önerilen hız sınırları geçmedi (`proposedBudgetsMet=false`). 1.000 ürün soğuk sıralama/submit P2 kaydı açık. Gerçek tarayıcı bağlantısı yine boş; gerçek cihaz, ekran okuyucu, işletme/alıcı görevleri, Web Vitals ve H01–H06 sağlayıcı/hosting kanıtları açık. Paket İncelemede kalır. Son kapasite komutu çıkış 0, `fixtureCleanup=true`; test ürün/sipariş sayıları 0, geçici medya klasörü ve manifest kaldırıldı. Web sağlık yanıtı `ok`, sunucu 127.0.0.1:3000 üzerinde açık. Sonuçlar `test/ip30/summary.json` ve [IP-30 raporu](../Yönetim/ip30-quality-capacity.md) içinde kaydedildi.

## IP-36 — Üç ek paket ve ilk paketin yerel uygulaması — 9 Kasım 2026

Kullanıcının ek talepleri IP-36 (bildirim/ilk stok/sıralama), IP-37 (medya + kategori/koleksiyon/ana sayfa + sözleşme görünürlüğü) ve IP-38 (gelişmiş arama + SEO) olarak kapsam/kabul ölçütleriyle work-packages.md dosyasına eklendi. IP-31–35 yeniden numaralanmadı. İlk paket uygulandı; diğer ikisi planlı kaldı.

Kalıcı bildirim kaynakları ve transaction sonu stok uyarıları migration 0027/0028 ile geliştirme/test DB’lerine uygulandı. Zil sayacı 30 saniyelik görünür pencere yenilemesi, filtre/sayfalama, kullanıcıya özel okundu ve sürümlü toplu işlem kullanır. Yeni müşteri mesajı yeniden okunmamış olur; iç not/callback tekrarları çoğalmaz. Rol/A-B kapsamı ve stok 6→5→0→10→0 yaşam döngüsü doğrulandı.

Başlangıç stoğu SKU altına taşındı ve ürün oluşturmayla atomikleşti. Tekrar deneme tek stok hareketi bıraktı; ikinci varyant çakışması ürün ve daha önce yazılan ilk stoğu birlikte geri aldı. Mevcut stok korunur, çoğaltılan ürünün stoğu kopyalanmaz. Ürün/durum/fiyat/stok/güncelleme başlıkları iki yönde, bütün filtreli veri setinde sıralar; filtre/boyut korunur, sayfa 1 olur.

59 otomatik test kaydı geçti: ilgili DB/UI/checkout/stok 42, kontrollü HTTP güvenlik 1, worker 9, finansal eşzamanlılık 7. Web/katalog/DB lint ve tip kontrolleri, değişen scriptlerin lint denetimi ve webpack üretim buildi geçti. Son build ile sunucu yenilendikten sonra 5 gerçek HTTP kapısı ve 22 mağaza sayfası geçti. Test mağaza/ürün sayıları kapanışta 0; dış alıcıya ileti veya gerçek ödeme yok. İlk test hazırlığındaki kimlik/SKU/export/tsconfig hataları düzeltilip tekrarlandı, başarılı sonuçlara eklenmedi.

Kanıt: test/ip36/checks.json, test/ip36/http.json ve [IP-36 raporu](../Yönetim/ip36-admin-operations.md). Browser bağlantı listesi boştu; gerçek görsel/mobil kabul yapılmış sayılmadı. IP-30’un önceki p95’leri kendi kaynak/build koşusuna aittir; yeni triggerlarla kapasite bu pakette tekrar ölçülmedi. Yerel site 127.0.0.1:3000 üzerinde çalışır bırakıldı.

## IP-37 — Medya, vitrin yayını ve bağlı il–ilçe seçimi — 9 Kasım 2026

Kullanıcının IP-37 ve il–ilçe ek talebi uygulandı. Migration 0029 geliştirme ve test DB’lerine veri silmeden uygulandı. Ortak medya kütüphanesi; grid/liste, arama/tür/ay/kullanım filtreleri, 24’lü sayfa, 20 dosyalı ilerlemeli yükleme/başarısızları tekrar deneme, detay/alt metin/kadraj ve kullanım korumalı mantıksal kaldırma sunar. Ürün, kategori, koleksiyon ve ana sayfa aynı dosyayı yeniden yüklemeden seçer. Ürün bağını kaldırma ortak dosyayı bozmaz; geçmiş tema referansı ve eşzamanlı bağlama/kaldırma korunur. Ürün başına kütüphane + yeni yükleme toplamı 20 ile sınırlıdır. Seçicide tek dialog ve kapanınca kaydırmanın geri gelmesi test edildi.

Kategori/koleksiyonda yayın/menü/ana sayfa ayrı; yayımlanmış boş kategorilerin count > 0 nedeniyle gizlenmesi kaldırıldı. Departman/sıra/kapak/alt metin/kadraj yönetilir. İki koleksiyona uygun büyüyebilir grid; çok kategori ve mobil menü desteği var. Kategori için 3:4, öneri 900×1200/minimum 450×600; koleksiyon için 16:9, öneri 1600×900/minimum 800×450. Ana sayfa editörü seç/sırala/önizle/yayın kullanır; ana sayfa bayrağı kapalı veya kapağı uygun olmayan seçimi sessizce kaybetmez, yayın hatası verir.

İçerikte yayın etkinliği, footer ve checkout görünürlüğü, etiket/sıra ayrıldı. Zorunlu metin kapalıysa yeni satın alma hem ekranda hem sunucuda engellenir; pazarlama ayrı, eski metin/sipariş kopyası değişmez. Footer yayımlanmamış taslak başlığını kullanmaz.

TurkiyeAPI’den alınan sürümlü 81 il/973 ilçe, müşteri teslimat/fatura/adresleri ve yönetim manuel sipariş/adres düzeltmesinde aynı bağlı seçimdir. İl değişince ilçe sıfırlanır; yanlış veya uydurma eşleşme kayıt, checkout, fatura, kargo ve yönetim servislerinde reddedilir. Türkçe/ASCII normalizasyonu ve geçersiz eski adresi yeniden seçtirme var. Çalışma anında dış servis çağrısı/müşteri verisi aktarımı yok. Kaynak, lisans ve güncelleme yolu veriyle belgelendi; ikamet/bina doğrulaması iddiası yok.

Son toplu komut 67/67 test kaydı ve sıfır hata ile çıkış 0 verdi. Gerçek PostgreSQL, medya çözümleme/işleme hatası, A/B/rol/Origin, 30+ boş kategori ve bayrak kombinasyonları, iki koleksiyon, geçmiş referans, yarış/sınır ve sözleşme kopyası; mevcut katalog/kargo/checkout/UI regresyonları dahildir. İlk test hazırlığında geçersiz rol adı ve aynı asset’i çoğaltan sınır fixture’ı düzeltildi; başarılı sayıya yalnız son koşu alındı.

Web/katalog/içerik/shipping lint, ilgili paket tip kontrolleri ve son webpack üretim build geçti. Son build `zfaIaU9yu6jQKN7HXwkjO` ile sunucu yeniden açıldı; 16 HTTP erişim kapısı, 22 müşteri rotası ve mevcut gerçek katalogdaki 1 ürün sayfası geçti. Anonim/Origin olumsuzları korundu; ödeme bağlantısı hazır değil. Test mağazaları kapanışta 0. Gerçek mağazaya sentetik kayıt eklenmedi; dış alıcıya ileti veya ödeme çağrısı yapılmadı.

Kanıt: [IP-37 raporu](../Yönetim/ip37-media-publishing.md), [kontroller](ip37/checks.json), [HTTP](ip37/http.json), [temizlik/durum](ip37/state.json). Günlükler local-data/ip37-* altındadır. PowerShell UTF-16 günlükleri kanıt komutunda BOM ile doğru okunur. Browser keşfi boştu; gerçek tarayıcı görüntüsü/mobil/ekran okuyucu kabulü ve kapasite tekrar ölçümü yapılmış sayılmadı. IP-37 yerel uygulaması tamam, görsel kullanıcı kabulü açık olduğundan İncelemede; IP-38 planlı. Yerel site 127.0.0.1:3000 üzerinde çalışır bırakıldı.

## IP-38 — Gelişmiş arama, SEO ve müşteri arayüzü eksikleri — 9 Kasım 2026

IP-38 ve kullanıcının kayan şerit/dalga ek talebi yerelde tamamlandı. Türkçe/Unicode normalizasyonu, tam SKU/ad önceliği, kontrollü typo eşleşmesi, 250 ms beklemeli 6 öneri ve mobil arama eklendi. PostgreSQL pg_trgm arama belgesi ürün/varyant/kategori değişiklikleriyle aynı transaction içinde güncellenir; kamuya yalnız canlı fiyat/stok/yayın koşullarını sağlayan ürünler çıkar. Migration 0030/0031 geliştirme ve test DB’lerine uygulandı. SKU sayısına bulanık eşleşme uygulanmaz; mağaza/rol/sorgu sınırları korunur.

Ürün/kategori/koleksiyon/sayfa SSR metadata, canonical/pagination/noindex, Product/Offer/Organization/BreadcrumbList/ItemList, yalnız güncel yayından sitemap/robots, responsive görseller ve korumalı yönetim SEO raporu uygulandı. Kurumsal sayfanın SEO alanları değişmez yayın sürümünden gelir. Varsayılan indeksleme kapalı; gerçek HTTPS yayında ayrıca STOREFRONT_INDEXING=enabled gerekir. Yerel ayar dosyası ve gerçek alan adı yayını değiştirilmedi.

Ana sayfanın kaybolan kayan şeridi geri getirildi. Footer dalgası kullanıcı talebiyle 16 saniyeden 6 saniyeye çekildi. Ortak durdur/başlat tercihi oturumda kalır; ekran dışı/sekme/modal/checkout ve reduced-motion davranışı vardır. Mobil arama, seçili filtreleri tek/toplu kaldırma, gerçek ikinci kart fotoğrafı, kategori merkezi kapak/ürünleri ve tek mobil hero kaynağı tamamlandı. Ana ürün fotoğrafının gerçek türev ölçüleri/srcset bağlantısı son HTTP kontrolünde bulunup düzeltildi.

Toplu 90 kayıt ve sonraki 5 UI/politika kaydı geçti; bunlardan 1’i yeni olduğundan toplam **91 farklı test kaydı** var. Son fiyat/stok sorgu değişikliğinden sonra ayrıca 6 arama, 13 katalog/medya/yayın ve 13 checkout kaydı geçti; tekrarlar toplamı şişirmez. Test DB istatistiklerinin tetiklediği fiyat/medya birleşimi yavaşlığı tekil indeksli erişimle düzeltildi. Son 1.000 ürün/999 yayında kalite 5/5; 20 örnekte arama p95 **175,3 ms**, öneri p95 **65,9 ms**. Bu servis ölçümüdür; HTTP/SSR/Web Vitals/hosting kapasitesi değildir. Önceki derleme yükündeki ara sürüm ölçümü ayrı etiketlendi; zaman aşımı ve ilk HTTP test kurulum hataları başarılı sonuca eklenmedi.

Web/katalog/içerik lint, değişen script lint, web/katalog/içerik/DB tipleri ve webpack üretim build geçti. Son build **WQSp8O46_Su4SEbZx_UMN** ile sunucu yenilendi; 8 IP-38 HTTP kontrol grubu, 22 müşteri sayfası ve mevcut gerçek katalogdaki 1 ürün sayfası geçti. Canonical/sitemap/robots, yalnız localhost’ta açılan kısa ömürlü ek süreçte HTTPS politika ayarıyla da doğrulandı; bu gerçek DNS/TLS yayını değildir. Test mağazası kalıntısı 0; gerçek geliştirme kataloğunda 1 yayımlanmış ürün ve 1 arama belgesi var. Gerçek mağazaya sentetik katalog, dış alıcıya ileti veya ödeme çağrısı yok.

Kanıt: [IP-38 raporu](../Yönetim/ip38-search-seo-motion.md), [kontroller/kaynak hashleri](ip38/checks.json), [arama ölçümü](ip38/search-benchmark.json), [HTTP](ip38/http.json), [temizlik/durum](ip38/state.json). Yeniden çalıştırma komutları rapordadır. Browser bağlantısı bulunamadığından gerçek tarayıcı görsel/mobil/ekran okuyucu ve LCP/INP/CLS kabulü yapılmış sayılmadı. IP-38 yerel uygulaması tamam; görsel kullanıcı ve canlı alan adı/Search Console kabulü açık olduğundan İncelemede. IP-30 açıkları korunur; IP-31 otomatik başlatılmadı. Yerel site **http://127.0.0.1:3000** üzerinde çalışır bırakıldı.

## IP-38 ek revizyon — Kategori vitrini, katalog UX, toplu ürünler ve iletişim — 9 Kasım 2026

Kullanıcının ekran görüntüleri ve ek talebi uygulandı. Ana sayfada hero/kayan şerit sonrasında kategori keşif alanı ayrıldı. Yayında/ana sayfada/kapak koşullarını karşılayan kategoriler kart olur; yoksa açıkça temsili görsel ve çalışan tüm ürünler/yeni gelenler bağlantılarıyla alan görünür kalır. İnceleme anındaki mevcut kategori taslaktı; yayın tercihi kendiliğinden değiştirilmedi. Header araması esneyerek sağ boşluğu doldurur; mobil/tablette beş öğeli düzen menü/logo/arama/hesap/sepeti yerleştirir. İletişim tercihlerinde durum kartı, uygun tek izin/geri çekme eylemi, ayrı metin/sipariş/hak talebi alanı ve yayında metin yoksa güvenli kullanılabilirlik davranışı vardır.

Kategori/koleksiyonlarda görselli aranabilir/durum filtreli kitaplık, özetler, hiyerarşi, görünürlük rozetleri, bölümlü editör, belirgin menü/ana sayfa/yayın seçenekleri, URL önerisi, kapak/üst kategori hata açıklamaları ve sabit kaydetme alanı eklendi. Kategori düzenlemede sunucu metadata'sının strict komuta sızması önlendi; tam yol/üst kategori seçimleri tutarlı. Ürünlerde satır/sayfa/filtrenin tüm sayfaları/tüm mağaza seçimi ve hariç tutma, marka/etiket/stok koşulları, önizlemeli toplu durum/kategori/elle koleksiyon/etiket işlemleri eklendi. Liste ve toplu kapsam aynı sunucu filtresinden gelir. Seçim sürümleri/kapsam/hedef değişirse tekrar önizleme gerekir; yayın eksikliği işlemi atomik engeller. Yetki commit'te mağaza kilidi altında doğrulanır; başarılı tekrar kalıcı denetim kaydından tek etkiyle tanınır. Migration gerekmedi.

Son toplu komut **59/59 test kaydı**, sıfır hata ve çıkış 0 verdi. Yeni bulk PostgreSQL, yeni UX testleri ve gerçek auth/MFA/rol/Origin/A-B katalog kontrolleri; mevcut gruplama, medya/yayın, arama/hareket, sepet/checkout regresyonları dahildir. İlk fixture hazırlığındaki eksik kimlik/seçenek alanları düzeltildi; başarısız hazırlık ve tekrarlar başarılı toplamına eklenmedi. Web/katalog/UI lint ve tipleri, değişen script lint ve webpack üretim derlemesi geçti.

Son build **9zrxovGaXWg5HGMqPkE9_** ile sunucu yenilendi. **11 HTTP kontrol grubu**, **22 müşteri rotası** ve mevcut gerçek katalogdaki **2 ürün sayfası** geçti. Ana sayfa kategorileri, eski şerit/dalga, responsive ürün kaynakları/SEO, yerel HTTPS politika süreci, yönetim kapıları ve anonim/yabancı Origin toplu işlem olumsuzları denetlendi. İzole bulk test mağazası kalıntısı **0**. Gerçek mağazaya sentetik veri eklenmedi, yayın durumu değiştirilmedi; dış ileti veya gerçek ödeme çağrısı yok.

Kanıt: [ek revizyon raporu](../Yönetim/ip38-catalog-ui-followup.md), [kontroller/kaynak hashleri](ip38-followup/checks.json), [HTTP](ip38-followup/http.json), [temizlik/durum](ip38-followup/state.json). Günlükler local-data/followup-* altındadır. Browser keşfi boştu; gerçek piksel/mobil/ekran okuyucu ve Web Vitals kabulü yapılmış sayılmadı. Önceki IP-30/sağlayıcı/canlı alan adı açıkları korunur. Site **http://127.0.0.1:3000** üzerinde çalışır bırakıldı.

### 14 Kasım 2026 — Ana sayfa ve sosyal bağlantılar

- Web ve content TypeScript kontrolleri geçti.
- `node --import tsx --test --test-concurrency=1 tests/storefront-social.test.tsx tests/catalog-ux.test.tsx tests/ip38-ui.test.tsx tests/storefront-live.test.tsx` (apps/web): 12/12 geçti.
- Yeni testler eski belge uyumunu, güvenli platform URL doğrulamasını, dört simgeyi, eksik hesapları ve WhatsApp/destek hedeflerini kapsar.
- Windows sandbox ilk test çalışmasını uv_os_get_passwd/ENOMEM ile engelledi; izinli tekrar başarılı. Gerçek tarayıcı görsel kontrolü yapılmadı.

Üretim derlemesi (`npm run build -w @cengiz/web`) başarıyla tamamlandı; kayıt: `test/storefront-build-check.log`. Canlı dağıtım yapılmadı.

### 16 Kasım 2026 — IP-40 mağaza etkileşimleri

Node 24.11.1: 42/42 web arayüzü testi başarılı. Değişen dosyalarda ESLint, web TypeScript ve son webpack üretim derlemesi geçti (`aZb17osz2lFLmXidCcXDU`). HTTP: 22 müşteri rotası ve 2 mevcut ürün sayfası başarılı. Chrome 1440×1000 / 390×844: yatay taşma ve yakalanan JS istisnası yok; görseller, mini sepet, kaydırma kilidi, odak dönüşü, reduced-motion kontrol edildi. Son değişiklikler ile tarayıcı/HTTP doğrulaması tekrarlandı. Kayıt ve yerel kanıt yolları: [IP-40](../Yönetim/ip40-storefront-interactions.md). PostgreSQL ve mağaza localhost:3000 üzerinde çalışır. Gerçek cihaz/ekran okuyucu, Web Vitals ve canlı sağlayıcı kabulü tamamlanmış sayılmaz.
