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
