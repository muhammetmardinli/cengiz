# IP-05 — Yönetici kimliği ve erişim sözleşmesi

**Tarih:** 1 Kasım 2026. Kod `packages/auth`, kimlik/staff şeması `packages/db`, yerel giriş `/yonetim/giris` altındadır. Ayrıntılı ekip ekranları IP-08, yönetici paneli çerçevesi IP-07 kapsamındadır. Bu paket mevcut işlemleri ve sonraki servislerin kullanacağı ortak sunucu kontrolünü sağlar.

## Giriş ve etkinleştirme

**IP-08 eki:** Ekip ekranları ve ayarlar uygulanmıştır. Kritik komut kapsamı `member.update`, `member.sessions.revoke`, `settings.update` ve `connection.update` içerir. Aynı oturum/komut/süre bağlı tek kullanımlı kanıt modeli kullanılır. Üye/davet listeleme, bekleyen daveti iptal ve üyenin bütün oturumlarını kapatma uçları mağaza ve yetki denetimlidir; liste yanıtları token, MFA sırrı veya ham oturum kimliği içermez. Ayrıntılar [IP-08 kaydındadır](ip08-settings.md). Aşağıdaki IP-05 kanıtı ilk uygulama kapsamını anlatır.

- İlk sahip yalnız yerel `auth:bootstrap` komutuyla davet edilir. Web'de açık kayıt veya sahip oluşturma ucu yoktur. Bir sahip ya da geçerli sahip daveti varken bootstrap ikinci davet oluşturmaz.
- Davet 24 saat geçerlidir; DB'de yalnız SHA-256 özeti saklanır. Token işlem içinde kilitlenip bir kez tüketilir. Davetteki e-posta, isim ve rol sunucuda kayıtlıdır; etkinleştiren tarayıcı rol/e-posta değiştiremez. Mevcut hesap davetinde o hesabın parolası da doğrulanır. Başka mağazanın tokenı, süresi dolmuş veya tüketilmiş token reddedilir.
- E-posta/parola girişinden sonra aktif staff üyeliği, doğrulanmış e-posta ve oturuma bağlı MFA güvencesi aranır. Yalnız `twoFactorEnabled` bayrağı yönetici erişimi vermez. Müşteri hesabı staff sayılmaz. TOTP uygulaması ve tek kullanımlı kurtarma kodları vardır; telefon/SMS eklenmedi.
- TOTP'nin başarılı kullanımı, gizli anahtarla HMAC özeti üzerinden 90 saniye tekrar engeline tabidir. Kurtarma kodları Better Auth tarafından şifreli saklanır ve atomik olarak tüketilir. Aynı kodla iki eşzamanlı denemeden yalnız biri geçer. Kurtarma kodlarını listeleyen veya MFA'yı kapatan genel API açılmadı.
- Oturum 8 saat geçerlidir; 15 dakikalık yenileme aralığı ve her korunan istekte DB doğrulaması vardır. HttpOnly / SameSite=Lax çerezleri kullanılır; HTTPS ortamında Secure eklenir. İlk MFA kurulumu tamamlanınca önceki yalnız parola oturumları silinir; gizli anahtarı yeniden almak da tam MFA güvencesi ister. Rol veya erişim değişiminde kullanıcının bütün oturumları silinir. Çıkış ve kişinin kendi oturumunu iptal etme çalışır.
- Parola en az 12 karakterdir. Parola kurtarma tokenı 15 dakika geçerlidir, tekrar kullanılamaz ve başarılı yenileme bütün önceki oturumları iptal eder. Davet ve kurtarma bağlantıları URL fragment'inde taşınır; tarayıcı okuduktan sonra adres çubuğundan kaldırılır. Tokenlar HTTP yoluna, audit'e veya kaynak koda yazılmaz.

## Yetki ve kritik komut

`requireStaff(headers, permission, resourceStoreId)` aynı mağaza bağlamını, gerçek oturumu, aktif üyeliği, e-postayı, MFA güvencesini ve istenen izni denetler. Yeni route/action bu ortak kontrolü kullanır; kaynak mağaza kimliğini kayıt üzerinden geçirir. İstemcinin bildirdiği role güvenilmez. Maliyet, finans, dışa aktarma, stok düzeltme ve para iadesi ayrı izinlerdir.

| Rol | Varsayılan | Sahip tarafından eklenebilen |
| --- | --- | --- |
| Sahip | Bütün tanımlı izinler | — |
| Admin | Operasyon, ürün, stok düzeltme, finans görme, kampanya, ürün iadesi inceleme, müşteri görme, içerik, audit | Maliyet, para iadesi, müşteri dışa aktarma, ekip yönetimi |
| Müdür | Operasyon, ürün, stok düzeltme, ürün iadesi inceleme, müşteri görme | Kampanya ve içerik |
| Eleman | Operasyon, ürün görme, sipariş hazırlama, ürün iadesi teslim alma | Yok |

Henüz sipariş/görev modeli yoktur; elemanın izinleri başka modüllerde sınırsız müşteri/finans verisi okuma hakkı vermez. İşlem ve alan kapsamı ilgili sipariş servisinde uygulanacaktır. Süreli teknik destek verme izni tanımlıdır; gerçek destek daveti/ekranı bu paketle uygulanmış sayılmaz.

Mevcut kritik komut `member.update` için yeniden doğrulama parola + yeni TOTP ister. Onay rastgele bir tokenla **oturum + komutun bütün içeriğinin özeti + 5 dakikalık süreye** bağlanır. Hedef, rol, izin, durum veya sürüm değişirse token geçmez. Kullanım ve üyelik değişimi aynı transaction'dadır. Üyelik sürümü eskiyse işlem reddedilir. Son aktif sahip kontrolü mağaza satırı kilidi altında yapılır; iki sahip aynı anda kendisini kaldırdığında bir aktif sahip korunur. Para iadesi ve sağlayıcı modülü geldiğinde kendi komut sözleşmeleri bu kurala bağlanacaktır.

Denetim kaydı aynı transaction'da aktör, mağaza, hedef, sonuç, rol/izin farkı ve sunucunun ürettiği UUID ilişki kimliğini tutar. E-posta maskelidir. Parola, TOTP, kurtarma kodu, davet/reset tokenı ve oturum belirteci audit'e girmez. Uygulama rolü `audit_events` UPDATE/DELETE yapamaz. Audit okuma ayrı izinlidir; son 50 kayıt döner.

## Komutlar ve API

```powershell
npm.cmd run db:setup
npm.cmd run auth:init
npm.cmd run auth:bootstrap -- --email adres@example.com --name "Görünen Ad"
npm.cmd run auth:status
npm.cmd run auth:test
npm.cmd run dev
```

`auth:init` rastgele sunucu sırrını Git dışındaki, Windows erişimi daraltılmış `.env.local` içinde oluşturur. Çalışma zamanı `STORE_CODE` ile tek mağazaya bağlanır. IP-06 ile davet ve kurtarma iletileri şifreli talep/outbox üzerinden ayrı worker'a bağlandı; yeni yerel posta kutusu `local-data/mailbox` dizinidir. IP-05 döneminin `local-data/auth-mail` dosyaları geçmiş yakalamalardır. Gerçek alıcıya ileti gönderilmez; uzak alan adında yerel adaptörle çalışma reddedilir. Üretim e-posta teslimi henüz doğrulanmadı. İlk sahip kendi parolasını ve MFA kurulumunu tamamladı. Eski `local-data/owner-activation.html` tüketilen davetin özel kısayoludur; Git'e girmez. İşlem ve kurtarma token'ı sınırları [IP-06 işletim kaydında](ip06-operations.md) açıklanır.

| Uç | Davranış |
| --- | --- |
| `POST /api/auth/sign-in/email`, `sign-out` | Parola girişi / çıkış; oturum tokenı JSON'a eklenmez |
| `POST /api/auth/two-factor/{enable,verify-totp,verify-backup-code,get-totp-uri,generate-backup-codes}` | Kontrollü MFA alt uçları; güvenilen cihazla MFA atlama kapalı |
| `POST /api/auth/{request-password-reset,reset-password}` | Genel yanıtlı istek ve tek kullanımlı parola yenileme |
| `GET /api/admin/session`, `sessions` | Yetkili kimlik / yalnız kişinin kendi oturumları; token ve tam IP dönmez |
| `POST /api/admin/sessions/revoke` | Yalnız kişinin kendi oturumunu kapatma |
| `POST /api/admin/invitations`, `invitations/accept` | Yetkili davet / tokenla etkinleştirme |
| `POST /api/admin/reauthenticate`, `members/change` | Komuta bağlı yeniden doğrulama / üyelik değişimi |
| `GET /api/admin/audit` | İzinli denetim kayıtları |

Durum değiştiren isteklerde tam Origin eşleşmesi ve JSON girdi denetimi vardır; özel yanıtlar `no-store` taşır. Kayıt ve listelenmeyen auth uçları 404 verir. Hesap başına giriş 5/dakika, kurtarma 3/dakika; MFA denemeleri ve ek HTTP sınırları DB üzerinde tutulur. MFA'da 5 başarısız denemede 15 dakika hesap kilidi vardır. Proxy IP'si bu yerel ortamda tanımlı olmadığı için Better Auth ek olarak ortak yol kotasına düşer; hostingte güvenilir proxy başlıkları IP-04/IP-31'de doğrulanmalıdır.

## Sürüm ve doğrulama sınırı

Better Auth **1.7.14** ve aynı sürüm CLI/adapter ailesi kullanılır. IP-03'teki 1.6.33 seçimi güvenlik taraması sonrası kaldırıldı. [OAuth/Magic Link açığı](https://github.com/advisories/GHSA-965c-763c-88jm) ve [PG oran sınırı yarışı](https://github.com/advisories/GHSA-44jh-23m7-hpcf) güncel sürüme geçilerek kapatıldı. Opsiyonel SvelteKit peer çözümü 2.x'e sınırlandı; projede Svelte arayüzü eklenmedi. Eski Drizzle araç zincirinin esbuild'i 0.28.2'ye yönlendirildi; şema üretimi yeniden doğrulandı. `--force` veya `legacy-peer-deps` kullanılmadı. Kimlik tarih alanları projenin UTC anı sözleşmesi için `timestamptz` olarak uyarlanmıştır.

Üretim bağımlılıklarında npm audit **0 bulgu** verdi. Tam geliştirme ağacında [minimatch <11 bildiriminden](https://github.com/advisories/GHSA-g3hv-75wg-m249) kaynaklanan 15 orta düzey zincir kaydı vardır. ESLint/Next eklentilerinin eski çağrı sözleşmesini bozan bir 11.x override'ı uygulanmadı; bu araçlar kullanıcıdan alınan glob çalıştırmaz. Uyumlu upstream güncelleme bakım kaydında açıktır.

Gerçek PG üzerinde anonim erişim, rol yükseltme, MFA/backup tekrar ve yarışı, iptal/başkasına ait oturum, süreli/bağlı yeniden doğrulama, son sahip yarışı, davet süresi/mağaza yalıtımı ve audit maskeleme sınanır. HTTP kontrolleri gerçek Next giriş sayfası ve API'yi doğrular. Uygulama içi tarayıcı bu oturumda bulunmadığı için görsel, mobil ve klavye etkileşim QA'sı çalıştırılmadı; UI18'in bütün görsel kabulü tamamlandı sayılmaz. Komut sonuçları `test/final.md` içindedir.

Kullanıcının ilk giriş denemesi sonrası, React Strict Mode effect tekrarıyla fragment tokenı temizlendikten sonra etkinleştirme/parola yenileme ekranının normal girişle ezildiği hata yeniden üretildi. Başlangıç akışı aynı mount içinde yalnız bir kez çalışacak şekilde düzeltildi; gerçek React + DOM üzerinde dört regresyon testi ortak kontrol zincirine eklendi. İlk parola ekranı yeni parolanın burada oluşturulacağını açıkça söyler; normal giriş ekranı da davetle ilk etkinleştirmeyi açıklar. Açık kayıt veya herkese açık davet tokenı ucu eklenmedi.
