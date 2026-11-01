# arch.md — E-ticaret altyapısı mimari kararları

| Alan | Değer |
| --- | --- |
| Sürüm / tarih | 0.9 — 1 Kasım 2026 |
| Durum | IP-02/03 temel, IP-05 kimlik/izin, IP-06 worker/outbox, IP-07 yönetim çerçevesi ve IP-08 işletme/ekip ayarları uygulandı; IP-07 tam görsel boyut matrisi ve hosting/sağlayıcı doğrulaması açık |
| Kullanıcıdan doğrulananlar | Yaklaşık 15.000 TL kurulum; altyapı+bakım dahil aylık 1.500 TL hedef, 2.000 TL üst sınır; e-posta doğrulama ve hedeflenen Google girişi; telefon OTP yok; V1 Türkiye; müşteriye KDV dahil fiyat; ürün indirimi ve sepet kuponu birleşmez |
| Üst belgeler | [intent.md](intent.md), [roadmap.md](roadmap.md) |
| Tasarım | Yönetici paneli için `design.md` hazır; müşteri mağazası tasarımı IP-26'da hazırlanacak |
| Bu dosyanın sonucu | Teknoloji, kurulum, veri, güvenlik, maliyet ve yayın yaklaşımı; [IP-03 teknik kanıtı](ip03-technical-evidence.md) |
| Yapılmayanlar | Sunucu/hizmet satın alma, sağlayıcı sözleşmesi, gerçek ödeme/kargo, üretim e-posta teslimi ve canlı dağıtım |

## 1. Güncel yaklaşım ve barındırma kararı

**Modüler monolit + Next.js/TypeScript + PostgreSQL + işletme başına ayrı veri/uygulama + yönetilen hizmet önceliği.**

30 Ekim 2026 tarihli son kullanıcı mesajı iki kararı değiştirir: ilk satış pazarı Türkiye'dir; yurt dışı açılışı ertelenebilir. Türkiye pazarı, TL fatura, yerel destek ve toplam maliyet önce değerlendirilir. Önceki Hetzner/VPS önerisi kesin hosting seçimi olmaktan çıkarılmıştır.

Kullanıcının evinde/ofisinde fiziksel sunucu veya sürekli açık bilgisayar gerekmemektedir. PostgreSQL bir veritabanı yazılımıdır; uzak sunucuda çalışıp ağ üzerinden erişilebilir. Sunucuyu kiralamak ile veritabanının bakımını hizmet sağlayıcısına bırakmak ayrı seçeneklerdir. [A21]

Mevcut bilgi ihtiyacı nedeniyle **önce yönetilen uygulama + yönetilen PostgreSQL** seçeneği değerlendirilecektir. Yeni araştırmada ucuz Node.js + PostgreSQL paketleri önceliklidir; Hostal Build/Scale ve AktifSunucum incelenir. Önceki CDN.COM.TR Medium zorunlu taban maliyeti değildir. Clou.TR'nin Supabase paketi ayrı bir backend adayıdır. Bunlar test edilmiş, satın alınmış veya kalite garantisi verilmiş hizmetler değildir; bölüm 9'da teknik ve ticari teyit koşulları vardır.

Yerel VPS/VDS üzerinde kendi PostgreSQL kurulumumuz alternatif olarak korunur. Bu model de uzaktan kiralanır; sunucu işletimi ve DB yedeği için bakım sorumlusu gerekir. Aşağıdaki Docker/Caddy/pgBackRest ve fiziksel disk adımları **VPS alternatifi** içindir. Yönetilen modelde eşdeğer güvenlik ve kurtarma sonuçları sağlayıcıdan doğrulanır.

### 1.1 Karar tablosu

| Alan | Seçim | Gerekçe / sınır |
| --- | --- | --- |
| Uygulama | TypeScript, Next.js App Router, Node.js 24 LTS | Kullanıcının React/TypeScript bilgisiyle tek dil; SSR ve sunucu uçları; desteklenen sürümler [A01, A02] |
| İş kuralları | Framework'ten ayrılmış TypeScript modülleri | Web ekranı ve worker aynı fiyat/sipariş/indirim kurallarını kullanır |
| Yönetim UI | `packages/ui` React bileşenleri + korunan `/yonetim` route grubu | Ortak token/CSS, native dialog, rol bazında sunucuda alan çıkarma; geliştirme örnekleri üretimde kapalı. [IP-07 kaydı](ip07-ui.md) |
| İşletme ayarları | `packages/settings` + `@cengiz/config/store`; sürümlü genel/özel config, şifreli bağlantı kayıtları | Mağaza kilidi, eski sürüm reddi, komuta bağlı yeniden doğrulama ve audit; uzak adaptör aktivasyonu ayrı iştir. [IP-08 kaydı](ip08-settings.md) |
| Veritabanı | Yönetilen PostgreSQL öncelikli; sağlayıcının destekli sürümü doğrulanacak, 17/18 tercih | İlişkiler, kısıtlar, transaction ve raporlama; sürüm/uzantı yetkileri teknik kapı |
| Veri erişimi | Drizzle ORM + node-postgres; gerektiğinde parametreli SQL | Şema/geçişler ve transaction sınırlarının açık olması [A03] |
| Doğrulama | Paylaşılan, sürümlü Zod şemaları | API, form, CSV ve işletme ayarlarında tutarlı girdi denetimi |
| Kimlik | Better Auth 1.7.14 + Drizzle/PG; IP-05 staff/oturum/MFA/yeniden doğrulama doğrulandı | İlk sahip parolasını ve MFA'yı kurdu; gerçek e-posta ve müşteri Google akışı açık; telefon OTP yok. [IP-05 kaydı](ip05-security.md) |
| İşler | PostgreSQL outbox + pg-boss 12.38.0 + ayrı Node worker | IP-06 yerel teslim, süreç ölümü ve tekrar testleri gerçek PG'de geçti; şifreli talepler, deneme kontrolü ve sınırlar [işletim kaydında](ip06-operations.md). [A20] |
| Hosting | Türkiye odaklı, TL fiyatlı yönetilen platform araştırması; henüz kesin firma seçilmedi | Ucuz Node+PG paketi: web/worker, PG yetkileri, yedek ve yenileme doğrulanacak [A29, A30] |
| VPS alternatifi | Türkiye lokasyonunda, Docker destekli 8 GB sınıfı kiralık VDS adayı | Fiziksel cihaz gerekmez; destek kapsamı ve Docker/KVM uyumu doğrulanmadan alınmaz |
| İşletim | Node hostingde sürümlü build/PM2; platformda container image; VPS'te Ubuntu/Docker/Caddy | Uygulama image'ı taşınabilir; host/DB işletimi seçilen hizmet sözleşmesine bağlı [A08] |
| Dosyalar | Düşük hacimde hostingin kalıcı medya diski; gerekirse S3 uyumlu depo | Genel/özel ayrımı, kalıcı disk, kota ve dış yedek doğrulanır; build dizini medya deposu değildir |
| DNS / dağıtım | Sağlayıcı veya bağımsız DNS/CDN; kesin hesap seçilmedi | Hesap, admin, sepet, checkout ve kişiye özel API yanıtları önbelleğe alınmaz |
| Ödeme | Sağlayıcı adaptörü; ilk aday PayTR iFrame | Gerçek hesap, ülke, döviz ve yabancı kart yetenekleri doğrulanacak [A10] |
| E-posta / kargo (SMS V1 dışında) | Adaptör sınırları; sağlayıcılar işletme hesabına göre seçilir | Bu sağlayıcıları değiştirmek sipariş modülünü yeniden yazdırmamalı |
| Kaynak / dağıtım | Özel Git deposu; otomatik kontrol ve sürümlü build/image | Üretime yalnızca test edilmiş, belirli sürüm gider |

Kesin paket/patch sürümleri ve container digest'leri geliştirme başlangıcında uyumluluk/güvenlik kontrolü sonrası kilitlenir. `latest` etiketiyle denetimsiz üretim güncellemesi yapılmaz. Node 24 yerine yeni LTS'ye geçiş de kontrollü sürüm işidir. Python, ilk ticari çekirdekte ikinci backend oluşturmaz; ileride bağımsız analiz ihtiyacı çıkarsa ayrı değerlendirilir.

### 1.2 Alternatifler ve seçim nedeni

| Alternatif | Uygun tarafı | Bu başlangıçta seçilmeme nedeni |
| --- | --- | --- |
| Firestore + Firebase Authentication | Yönetilen kimlik/veri hizmetleri, hızlı başlangıç | İlişkili ticaret kayıtları, yönetici sorguları ve raporlar için PostgreSQL tercih edildi; sorgu/indeks/kopyalama maliyeti ayrıca modellenmeli |
| Supabase Pro + Vercel Pro | Yönetilen PostgreSQL, kimlik, dosya ve kolay dağıtım | İki temel abonelik $45/aydan başlar; $30 sınırını daha ek hizmetler olmadan aşar [A11] |
| Render + yönetilen PostgreSQL + worker | Daha az sunucu işletimi, platform yedekleme araçları | 1 GB DB ve ayrı küçük web/worker örneği yaklaşık $33/ay; workspace, trafik/depolama ayrıca [A12] |
| VPS + Neon yönetilen PostgreSQL | DB işletim yükünü azaltabilir; kullanım bazlı fiyat | Düşük yükte bütçeye sığabilir; sürekli job polling veritabanını uyanık tutar. 0,25 CU × 730 saat × $0,106 ≈ $19,35 sadece compute eder [A13] |
| Django + PostgreSQL | Kullanıcının Python bilgisi ve olgun sunucu araçları | React tabanlı mağaza/admin ile aynı dili paylaşmak ve bir backend işletmek için TypeScript seçildi; Django'nun yetersiz olduğu iddia edilmez |
| Açık kaynak ticaret çekirdeği | Bazı ticaret işlevlerini hazır sunabilir | Kapsam/lisans/uyarlama incelemesi yapılmadan ücretsiz ve bütün rolleri hazır kabul edilemez. Seçilen plan özelleştirilmiş uygulama geliştirmesidir; bunun geliştirme maliyeti hosting hesabına dahil değildir |

Bu karşılaştırma satın alma ve mimari tercihidir; adaylarda eşdeğer yük testi yapılmış değildir. IP-03'te yerel PG üzerinde stok/kupon yarışı, tekrarlı DB etkisi ve worker transaction denemeleri geçti; gerçek ödeme sağlayıcısı ve katalog sorgu bütçesi hâlâ açık. [Ayrıntılı kanıt](ip03-technical-evidence.md). PostgreSQL kullanan iki barındırma modelinin maliyetleri yanında Firestore sorgu prototipi de karar kanıtı için karşılaştırılabilir; üretimde iki veritabanı birlikte çalıştırılmaz.

## 2. Dağıtım topolojisi ve güven sınırları

```mermaid
flowchart TB
    U["Mağaza ve yönetici kullanıcıları"] --> E["HTTPS / platform girişi"]
    E --> W["Next.js web ve API"]
    W --> D[("PostgreSQL")]
    J["Arka plan worker"] --> D
    W --> P["Ödeme sağlayıcısı"]
    P -->|"İmzalı bildirim"| W
    J --> X["Kargo ve ileti sağlayıcıları"]
    W --> M["Medya / özel dosyalar"]
    D --> B["Geri yüklenebilir dış yedek"]
```

Yönetilen modelde web ve worker sağlayıcının ayrı uygulama süreçlerinde, PostgreSQL ise yönetilen veri hizmetinde çalışır. VPS alternatifinde üçü aynı kiralık sunucuda ayrı süreçler olabilir. Ödeme/kargo/ileti ve dosya sağlayıcıları entegrasyon sınırlarıdır. Diyagram kavramsaldır; kurulmuş sistemi göstermez.

| Sınır | Kural |
| --- | --- |
| İnternet → uygulama | HTTPS giriş; yönetilen platformda özel süreç erişimi, VPS'te ayrıca sınırlı SSH/firewall |
| Platform girişi → web | Uygulama portu güvenilir giriş üzerinden; doğrudan origin erişimi kontrol edilir |
| Uygulama → DB | Özel ağ tercih edilir; uzak DB erişimi gerekiyorsa doğrulanmış TLS ve erişim kısıtı; kimlik bilgisi tarayıcıya verilmez |
| Web / worker / migration | Ayrı en az yetkili DB rolleri; uygulama superuser kullanmaz |
| Medya / özel belge | Genel ürün görseli ile sözleşme/kişisel belge farklı bucket/politikada |
| Sağlayıcı bildirimi | Oturum gerektirmeyen ama imza/işlem bağlamı doğrulanan uç; admin API'sinden ayrı |
| Yönetici girişi | İşletmeye özel yapılandırılabilir adres; güçlü oturum, rol ve zorunlu MFA |

Docker port yayını yalnızca UFW ayarlarına güvenilerek korunmaz; yayınlanmış portların Docker firewall davranışı dışarıdan test edilir. Hetzner firewall ve IPv4/IPv6 kuralları birlikte uygulanır. Docker socket uygulamaya bağlanmaz. [A14]

Cloudflare proxy kullanılırsa origin sertifikası geçerli olmalı ve TLS modu Full (strict) olmalıdır. Gerçek istemci IP'si yalnızca güvenilen proxy zincirinden alınır. Webhook yolları JavaScript challenge'a takılmaz; imza denetimi korunur. CDN'nin kapatılması için belgeli DNS/TLS prosedürü vardır.

## 3. Kaynak kod ve modül sınırları

| Mantıksal alan | Sorumluluk |
| --- | --- |
| `apps/web` | Mağaza/admin, route handler, oturum ve girdi katmanı; iş kuralına delegasyon |
| `apps/worker` | Outbox/job tüketimi, zamanlanmış rezervasyon kontrolü, bildirim ve entegrasyon işleri |
| `packages/commerce` | Katalog, fiyat, stok, sepet, kampanya, sipariş, ödeme, iade ve gönderi servisleri |
| `packages/db` | Şema, indeksler, repository erişimi, transaction yardımcıları ve migration |
| `packages/contracts` | API/olay/CSV/yapılandırma şemaları ve para/zaman veri sözleşmeleri |
| `packages/integrations` | Ödeme, kargo, e-posta ve dosya sağlayıcı adaptörleri; SMS V1 dışında |
| `packages/config` | Doğrulanmış işletme, ülke/dil/para birimi ve özellik ayarları |
| `packages/ui` / tema | Ortak erişilebilir bileşenler ve marka alanları; görsel kurallar design.md ile tamamlanır |
| `infra` / `runbooks` | Tekrarlanabilir sunucu/Compose kurulumu, yedek, dağıtım ve kurtarma yönergeleri |

Bu yollar henüz oluşturulmuş depo değildir; uygulanacak düzeni gösterir. UI doğrudan veri tablosunu değiştirip fiyat/ödeme servislerini atlayamaz. Worker, web'e HTTP çağırarak ticari işlem yapmak yerine aynı uygulama servislerini çağırır. Modüller arası DB transaction gerektiğinde ortak uygulama katmanı işlemi koordine eder.

Firma ismine göre kod dalları açılmaz. Yeni müşterinin farklılığı yapılandırma/tema/sağlayıcı adaptörüyle karşılanır. Yeni, ortak bir iş kuralı gerekirse çekirdeğe testli ve sürümlü eklenir. İşletme başına kalıcı farklı kaynak kopyaları bakım yöntemi değildir.

## 4. İşletme başına kurulum ve kimlik

İlk sürüm tek kurulumda tek işletme çalıştırır. B işletmesi ayrı yönetilen proje/uygulama ve DB ile; VPS yolu seçilirse ayrı VPS ile kurulur. Medya alanları, sırlar, gönderen alan adı ve ödeme/kargo hesabı da ayrıdır. Ortak kod ve image sürümü paylaşılır. Böylece teslim, erişim devri ve veri dışa aktarma sınırı açıktır. Bir VPS'e sınırsız işletme koyarak $30 maliyeti bütün müşteriler için sabit tutma sözü yoktur.

Her kurulumda değişmez `store_id`, izinli alan adları, yapılandırma sürümü ve bağlı DB işletme kaydı eşleşir. Tarayıcıdan işletme seçtirilip başka mağazanın verisine geçilemez. Tek işletmeli tasarım, her tabloya `tenant_id` eklenince kendiliğinden ortak SaaS'a dönüşmüş sayılmaz; böyle bir geçiş ayrıca ele alınır.

Better Auth kimlik kanıtını sağlar; katalog/finans/stok yetkilerini uygulamanın izin matrisi uygular. Sahip/admin/müdür/eleman, işlem bazındaki izin kümelerine bağlanır. Maliyet görme, müşteri dışa aktarımı ve para iadesi ayrı yetkilerdir. Aynı kimlik mağazada müşteri de olsa yönetici erişimi için ayrıca staff kaydı, izin ve MFA gerekir.

- Müşteri hesabında e-posta sahipliği doğrulanır. Google OAuth hedeflenen ek yöntemdir; güvenilir sağlayıcı kimliği/e-posta kanıtı ve güvenli bağlama gerekir. Adres eşleşmesi tek başına hesap bağlamaz. [A32]
- E-posta doğrulamasında süre, tek kullanım ve tekrar sınırları vardır. Google callback/state ve token denetimi, kurtarma, e-posta değişimi ve sağlayıcı kesintisi denenir.
- Telefon OTP, SMS adaptörü ve telefonla kurtarma V1'de uygulanmaz. Telefon siparişte teslimat iletişimidir; doğrulanmış hesap kimliği sayılmaz.
- Yönetici MFA'sında TOTP ve kurtarma kodları kullanılır; bu yönetici doğrulaması için SMS gideri gerektirmez. Kurtarma ve rol yükseltme akışı ayrıca denetlenir. [A05]
- DB'de iptal edilebilen güvenli oturumlar ve HttpOnly/Secure cookie kullanılır. Cookie kapsamı, SameSite, CSRF/Origin kontrolleri ve reverse proxy ayarları doğrulanır. Yönetici yetkileri yalnızca uzun ömürlü istemci token'ına emanet edilmez.
- Misafir sipariş hesabı zorunlu değildir. Sipariş sahipliği doğrulanmadan sadece e-posta eşleşmesiyle hesap bağlanmaz.
- İlk sahip bootstrap işlemi herkese açık kayıt formundan yapılamaz. Son sahibin silinmesi ve yetkisiz rol yükseltme engellenir.

## 5. Veri modeli ve bütünlük

### 5.1 Çekirdek kayıtlar

| Grup | Ana kayıtlar | İlişki / kısıt |
| --- | --- | --- |
| İşletme/kimlik | Store, StoreConfig, StaffMembership, RolePermission, CustomerProfile, Auth kayıtları | Bir kurulum bir store; kimlik ile müşteri/çalışan profili ayrı |
| Katalog | Product, Variant, ProductTranslation, ProductMedia, Category, Collection, CollectionProduct | SKU işletme içinde benzersiz; ürün-varyant ve çoktan çoğa koleksiyon ilişkisi |
| Fiyat/vergi | PriceBook, VariantPrice, TaxClass, Market | Varyant + fiyat listesi + para birimi benzersiz; para birimi zorunlu |
| Stok | StockItem, StockMovement, StockReservation | Varyant/lokasyon; kullanılabilir miktar ve hareket referansları tutarlı |
| Sepet/teklif | Cart, CartLine, Checkout, QuoteRevision | Sürüm ve süre; ödeme başladıktan sonra teklif sessizce değişmez |
| Sipariş | Order, OrderLine, OrderAddressSnapshot, OrderAdjustment | Satış anındaki ad/fiyat/vergi/indirim/adres kopyaları korunur |
| Kampanya | Promotion, RuleVersion, Coupon, CouponAssignment, RedemptionHold, Redemption | Kod/kapsam/limit; kesin kullanım ve bekleyen hak ayrı |
| Para hareketi | PaymentAttempt, PaymentReceipt, Refund, RefundLine, ReconciliationItem | Sağlayıcı işlem referansı ve iade kimliği benzersiz; kalan tutar kontrolü |
| Gönderi/iade | Shipment, ShipmentLine, TrackingEvent, ReturnRequest, ReturnLine | Sipariş satırından gönderilen/iade edilen adet sınırı |
| İçerik/hukuk | Page, PageTranslation, Menu, HomeSection, LegalDocumentVersion, OrderLegalSnapshot, Consent | Yayın ve tarihsel metin/izin kanıtı ayrı |
| İşletme işleri | OutboxEvent, IntegrationJob, WebhookInbox, AuditEvent, SupportTicket, ImportJob | Tekilleştirme, deneme ve denetim izi |
| Ölçüm | AnalyticsEvent, DailySalesAggregate, FunnelAggregate | Finansal gerçekler ile izinli davranış ölçümü ayrı |

Sık sorgulanan ilişkiler normalize tablolarda tutulur. JSONB; doğrulanmış yapılandırma, kural sürümü, sipariş anlık kopyaları ve uygun olay içerikleri için kullanılır. Bütün ticaret verisi tek JSON belgeye gömülmez. Parola/OTP/kart/gizli anahtar analitik veya denetim yüküne kopyalanmaz.

### 5.2 Para, durum ve eşzamanlılık

- Para `amount_minor` + ISO para birimi olarak tutulur. BIGINT değerleri API'de güvenli string/uygun sınır denetimiyle taşınır. Vergi/kur oranları kesin ondalık hesapla işlenir; ikili float kullanılmaz.
- Sipariş tek para birimi taşır. Vergi dahil/hariç politika piyasa/fiyat listesiyle belirlenir; kargo ve indirimde çift vergi oluşmaz.
- Satır indirimi → izin verilmiş sipariş indirimi → kargo indirimi sırası başlangıç politikasıdır. Ürün/sepet indirimleri varsayılan birleşmez; işletme açıkça izin verirse izin matrisi devreye girer. Vergi ve kargo eşiğinin hangi tabana baktığı örnek hesaplarla doğrulanır.
- Sabit tutarın satırlara dağıtımında oransal pay + en büyük kalan yöntemi; eşitlikte sabit satır kimliği kullanılır. Dağıtım saklanır; kısmi iade güncel kampanyadan yeniden hesaplanmaz.
- Sipariş, ödeme, gönderim ve iade durumları ayrı alan/makinelerdir; geçişler yetkili servislerle yapılır.
- Kritik stok/kupon/iade kayıtları transaction içinde kilitlenir veya koşullu atomik güncellenir. Birden çok varyant sabit sırada kilitlenerek deadlock azaltılır; yeniden denenebilir DB hatası sınırlı tekrar alır.
- DB kısıtları: benzersiz SKU/işlem/iş etkisi anahtarı; gerekli FK; negatif miktar/tutar engelleri. İşlemler arası toplam sınırlar yalnızca CHECK ifadesine bırakılmaz; transaction/kilit ile korunur.
- Checkout ve iade komutunda idempotency anahtarı + istek özeti saklanır. Aynı anahtarla farklı istek reddedilir; aynı istek önceki sonucu alır.
- Ödenmiş sipariş, ödeme ve sözleşme geçmişi silinerek düzeltilmez; düzeltici kayıt/işlem kullanılır.

### 5.3 İlk indeksler ve sorgular

| Erişim | Başlangıç indeks / yöntem |
| --- | --- |
| Sipariş tarihi/durumu | `(status, created_at, id)` ve gerekli ödeme/gönderi indeksleri; kararlı sayfalama |
| Müşteri siparişleri | `(customer_id, created_at, id)`; sahiplik sunucuda doğrulanır |
| Koleksiyon ürünleri | `(collection_id, sort_order, product_id)`; yayın/fiyat filtresinin planı ölçülür |
| Fiyat listesi | Benzersiz `(variant_id, price_book_id, currency)` |
| Rezervasyon temizleme | `(status, expires_at)`; küçük kilitli gruplar |
| Sağlayıcı/tekrar kontrolü | `(provider, merchant_account, external_id)` veya sözleşmeye uygun birleşik benzersizlik |
| Worker | `(status, run_after, id)`; gerekli kısmi indeks; kilit atlayarak iş alma |
| Katalog arama | PostgreSQL arama/trigram olanakları; Türkçe/İngilizce örneklerle doğrulama |

İndeksler tahmindir; gerçek SQL ve `EXPLAIN ANALYZE` ile doğrulanır. Her kombinasyon için indeks üretmek yerine ölçülen erişimler hedeflenir. İstemcide tüm katalog indirilmez. Yönetici listeleri varsayılan 25/50, mağaza listeleri başlangıçta 24 ürünle sınanır; kesin sınırlar ölçümle güncellenir.

### 5.4 Katalog ve medya kapasitesi — doğrulanan hedef

Kullanıcının kapasite girdisi: **başlangıç 500 ürün, sonraki adım 1.000 ürün; ürün başına ortalama 5 kaynak görsel**. Bu 2.500 ve 5.000 kaynak görsel demektir. Beş bir ortalamadır; veritabanında beş sabit görsel sütunu veya bu sayıya bağlı şema sınırı kurulmaz. Varyant/SKU sayısı ürün sayısından ayrıdır; mevcut veri henüz bu sayıyı vermiyor. 1.000 ürün kapasitesi daha büyük veritabanına geçiş zorunluluğu değildir; asıl ölçüt kaynak/sorgu/ziyaret ve medya hacmidir. [A34]

PostgreSQL ürün, varyant, fiyat, stok ve medya meta verisini tutar. ProductMedia ayrı kayıttır: product_id, isteğe bağlı variant_id, storage_key, sıralama, alt metin, MIME, byte boyutu, genişlik/yükseklik, checksum ve işleme durumu. Türevler dosya anahtarı/boyut/formatla ilişkilendirilir. Görsel dosyasının kendisi bytea/base64 olarak DB'ye yazılmaz. Kayıtlar depolama adaptörü üzerinden kalıcı dosyaya bağlanır; başka depoya taşıma ticari ürün kimliklerini değiştirmez.

Hesap birimlerinde 1 GB = 1.000 MB; ölçülmemiş boyutlar yalnız varsayımdır. Örnek: saklanan orijinal ortalama 2 MB, web için üç boyutun toplamı kaynak görsel başına 500 KB (örneğin 60 + 140 + 300 KB).

| Alan | 500 ürün | 1.000 ürün |
| --- | ---: | ---: |
| Kaynak görsel | 2.500 | 5.000 |
| Saklanan orijinal, 2 MB/görsel varsayımı | 5 GB | 10 GB |
| Üç web türevi toplamı, 500 KB/kaynak varsayımı | 1,25 GB | 2,5 GB |
| Birincil medya toplamı | 6,25 GB | 12,5 GB |
| Orijinal + 3 türev dosya adedi | 10.000 | 20.000 |

Tabloya DB, uygulama/build, log, işleme geçici dosyaları, cache, arşiv/önceki görsel sürümleri ve dış yedek dahil değildir. Ham orijinaller daha büyükse ayrıca büyür: 1.000 üründe kaynak görsel ortalama 5 MB ise orijinaller 25 GB; türevlerle 27,5 GB olur. Böyle bir veri setinde 30 GB toplam hosting alanı uygulama/DB payıyla yetersiz kalabilir.

Başlangıç önerisi **en az 30 GB sınıfında kalıcı kullanılabilir disk adayını değerlendirmek**, 1.000 ürün ve 5.000 gerçekçi kaynakla toplam kullanımı ölçmektir; 30 GB bir yeterlilik garantisi değildir. Medya için örnek 12,5 GB + DB/uygulama/cache/geçici dosyalara ölçülecek pay ayrılır; toplam diskte en az %25 boş alan işletim hedefidir. DB disk kotasının aynı alana dahil olup olmadığı, inode/dosya adedi ve yedek kapasitesi ayrı teyit edilir. Eski Build 30 GB ve Scale 80 GB ilanları yalnız disk yönünden karşılaştırılabilir; worker/PG/CPU sınırları da geçerlidir. [A29]

İlk 10–20 gerçek ürün fotoğrafında kalite/dosya boyutu denemesi yapılır. Orijinaller kalıcı ve dış yedeklenebilir saklanır; web türevleri sınırlandırılmış 3 boyutta worker'da üretilir. Başlangıçta WebP tercih edilir, AVIF ancak kalite/CPU/maliyet ölçümüyle eklenir. Gerçek boyutlar ve saklama politikası onaylanmadan orijinal silinmez. Dosya+pixel sınırı, eşzamanlı işleme 1, tekrar güvenliği ve yükleme sonrası durum uygulanır. Her sayfa isteğinde bütün görseller yeniden dönüştürülmez. [A35]

Listelemede 24 ürün ve esasen kapak/ekranda görünen görseller yüklenir; bütün katalog veya galeriler başlangıçta indirilmez. Görseller sabit anahtar/sürümle önbelleğe alınır; dönüştürme önbelleğinin disk sınırı vardır. Disk ve inode kullanımında %70 uyarı, %80 müdahale; %75 sürekli dolulukta büyütme planı işletim hedefidir. %25 boş alan hedefi nedeniyle uyarıdan sonra temizlik/büyütme erkenden yapılır.

500 → 1.000 geçişi şema/veritabanı motoru değiştirmeden ürün ekleyerek yapılır. Şema içinde 500/1.000 sabit tavanı yoktur. Farklı müşteri paketlerinde kota istenirse ayrı yapılandırma/iş kuralı olur. Gerçek veriyle disk/CPU/DB sınırı aşılırsa hosting veya medya deposu büyütülür; ürün sayısı tek başına zorunlu ücretli yükseltme tetiklemez.

## 6. Ödeme, stok ve işlerin güvenilirliği

### 6.1 Satın alma akışı

1. Sunucu ürün/varyant, ülke, fiyat listesi, stok, kampanya, vergi, kargo ve izinli ödeme yöntemini doğrular; süreli teklif sürümü üretir.
2. Transaction içinde checkout isteğini tekilleştirir, stok/kupon hakkını tutar, sipariş anlık kopyalarını ve ödeme denemesini kaydeder.
3. DB transaction kapandıktan sonra sağlayıcıdan güvenli ödeme oturumu ister. Harici banka isteği sırasında DB kilitleri tutulmaz.
4. Tarayıcı sağlayıcı ödeme alanını kullanır. Kart ve CVV uygulamamızdan/veritabanımızdan geçmez.
5. Sunucu bildirimi imza ve hesap/deneme bağlamıyla doğrular. Sağlayıcının sözleşmesine göre tutar/para birimi kontrol edilir; taksit farkı önceden tanımlı olmalıdır.
6. Kısa transaction içinde ödeme sonucunu kesinleştirir, stok/kupon etkilerini bir kez uygular, outbox olayını ekler. Ancak dayanıklı kayıt sonrası sağlayıcının beklediği alındı yanıtını verir.
7. Worker e-posta/analitik/operasyon yan etkilerini yürütür. Tarayıcı sonuç sayfası sadece sunucudaki durumu gösterir.

Başarı dönüş URL'si ödeme kanıtı değildir. Aynı sağlayıcı bildirimi tekrar ulaşabilir; PayTR de bu durumu ve hash kontrolünü açıkça tanımlar. [A10] Tutarın tekrar tahsil edilmesi gibi gerçek bir fark varsa kayıt yok edilmez, mutabakat sorunu açılır.

### 6.2 Rezervasyon ve bilinmeyen sonuç

Sepete ekleme stok tutmaz. Ödeme oturumuna geçişte rezervasyon oluşur. Süresi sağlayıcı oturum sonu + güvenli gecikme payıyla uyumlu belirlenir; ilk testte 30 dakikalık oturum ve 5 dakika pay senaryosu sınanır, sağlayıcıya evrensel kural olarak dayatılmaz. Başarısız/sona ermiş denemede stok ve kupon hakkı bir kez çözülür.

Sağlayıcı isteği zaman aşımına uğradığında sonuç “bilinmiyor” olabilir; otomatik yeni tahsilat veya başarılı ödeme varsayımı yapılmaz. Mümkünse durum sorgusu, değilse referanslı operasyon/mutabakat uygulanır. Süre dolumunda rezervasyonu bırakma ile geç bildirim birlikte kilit/sürüm kontrolüyle yönetilir. Geç tahsilatta ürün yeniden tahsis edilemiyorsa sipariş inceleme ve iade/çözüm listesine alınır.

### 6.3 İade ve gönderi

İade talebi → yetki/uygunluk → tutar ve önceki iadeleri kilitleme → kalıcı iade isteği → dış sağlayıcı → doğrulanmış sonuç sırası izlenir. Para iadesinin tamamlanması stok artışı değildir; ürünün fiziksel incelemesi ayrı karardır. Sağlayıcı idempotency sunmuyorsa zaman aşımından sonra körlemesine aynı iade/gönderi komutu tekrarlanmaz; önce referansla sorgulanır veya insan incelemesine bırakılır.

Kargo adaptörü ülke/hizmet, teklif, gönderi/etiket, takip ve iptal yeteneklerini açıkça bildirir. Desteklenmeyen fonksiyon için sahte başarılı yanıt yoktur. Kısmi gönderim satır/adet ilişkisiyle tutulur. Fatura da ayrı referans/durum taşır; otomasyon yoksa onaylı dış süreç bulunur.

### 6.4 Outbox ve worker

Finansal kayıt, outbox olayı ve gereken pg-boss işi aynı DB transaction'ında yazılır; kütüphanenin Drizzle adaptörü ilk denemede doğrulanır. pg-boss, PostgreSQL üzerinde kalıcı iş, SKIP LOCKED, yeniden deneme ve başarısız iş yönetimi sağlar. [A20] Lease/süre, heartbeat ve yeniden çalıştırma ayarları tanımlanır. Aynı olayın iş etkisi benzersiz anahtarla tekilleştirilir. Hata tekrarları artan bekleme/jitter alır; tükenen işler yönetici listesinde görünür. İş kaydı kayboldu diye finansal kayıt geri alınmaz.

Başlangıçta bir worker ve ağır medya/CSV işleri için eşzamanlılık 1 kullanılır. Boşta sorgulama aralığı ayarlanır; gereksiz DB yazması yapılmaz. Worker ölmesi web'i zorunlu olarak durdurmaz; gecikmiş işler alarm verir. Ayrı bir kuyruk motoru sıfırdan yazılmaz. Kütüphane, dış sağlayıcıdaki para hareketini otomatik tekilleştirmez; handler ve sağlayıcı sözleşmesi ayrıca korunur. İlk teknik denemede lease kaybı, süreç ölümü, transaction rollback ve mükerrer yürütme zorunlu testtir.

## 7. Türkiye ve yurt dışı satış

Kullanıcının en son düzeltmesi geçerlidir: **V1 Türkiye satışlarıdır; yabancı pazarlara açılış ertelenebilir.** Türkçe ve TRY başlangıç önerisidir. Veri modeli ülke/dil/para birimi genişlemesine açık tutulur; yabancı pazar entegrasyonu V1 yayın koşulu değildir.

### INT-01 — Pazar ve ülke yetenekleri · Sonraki sürüm / opsiyonel

Bir pazar kaydı; izinli teslimat ülkeleri, dil, fiyat listesi/para birimi, vergi gösterimi, teslimat hizmeti, ödeme yetenekleri ve sözleşme sürümleriyle tanımlanır. Teslimat adresi desteklenmeyen bir ülkeye değişince teklif yeniden hesaplanır; tahsilat başlatılmaz. Para birimi veya ülke değişimi aynı ödeme denemesini yerinde değiştirmez.

İlk yayında Türkiye için gerçek uçtan uca doğrulama gerekir. Yabancı pazar açılacağı sürümde ilgili ülke için aynı doğrulama ayrıca yapılır. Kesin hedef ülkeler, taşıyıcı tarifesi, gümrük/ithalat bedelini kimin karşılayacağı, vergi ve gerekli firma izinleri işletmeden alınacak girdilerdir. Sayfada ülke seçicinin görünmesi bu testin yerine geçmez.

### INT-02 — Dil ve para birimi · V1 Türkçe/TRY, ekleri sonraki sürüm

V1 dili Türkçe olarak planlanır; İngilizce sonraki sürüme alınabilir. URL, çeviri kayıtları, canonical, e-posta ve sözleşme dili bağlamı korunur. İkinci dil açıldığında hreflang ve çeviri kabulü eklenir. Eksik çevirinin nasıl gösterileceği tanımlıdır; yanlış dilde zorunlu hukuki metin sessizce yayımlanmaz.

Uygulama içinde ISO `TRY`, sağlayıcı adaptöründe gerekiyorsa `TL` kullanılır. USD/EUR fiyat listeleri modelde desteklenir; gerçekten tahsil edilecek para birimleri işletmenin sağlayıcı hesabıyla kesinleşir. PayTR iFrame dokümanı döviz kullanımı için ayrıca görüşülmesini belirtir; API parametresi bulunması her mağaza hesabının yetkili olduğu anlamına gelmez. [A10]

Başlangıçta sabit/onaylı fiyat listeleri tercih edilir. Canlı kur servisi zorunlu değildir. Tahmini döviz gösterimi eklenirse bunun bilgi amaçlı olduğu ve gerçek tahsilat para birimi açıkça belirtilir. Siparişte teklif/fiyat listesi sürümü ve varsa kullanılan kur saklanır. Farklı para birimlerindeki satışlar raporda kur ve tarih politikası olmadan toplanmaz.

### INT-03 — Veri, vergi ve uluslararası operasyon · Ülke açılışına bağlı

Seçilen uygulama/DB veri merkezi, dosya/yedek konumu ve e-posta/SMS/ödeme alt sağlayıcıları veri akış envanterine girer. Türkiye'de host seçilmesi, diğer sağlayıcıların bütün veri akışını otomatik olarak Türkiye'ye taşımaz. R2 için AB içinde saklanması gereken bucket'larda `eu` jurisdiction seçilir; basit konum ipucu aynı güvence sayılmaz. [A15] CDN/cache ve sağlayıcı günlükleri ayrıca değerlendirilir; “AB sunucusu seçtik, bütün veri her yerde AB'de kalır” iddiası yapılmaz.

Yurt dışı kişisel veri aktarımı için uygulanacak hukuki dayanak, gerekli sözleşme/bildirim ve taraf rolleri işletme/uzman tarafından doğrulanır. KVKK'nın bu alanda yayımladığı güncel düzenleme ve standart sözleşmeler başvuru kaynağıdır. [A16] Yabancı pazara özgü tüketici/vergi/gümrük ve gerekiyorsa GDPR yükümlülükleri hedef ülkeler belli olunca değerlendirilir. Rastgele vergi oranları veya tek genel sözleşme bütün ülkelere uygulanmaz.

## 8. Okuma, yazma, önbellek ve analitik

| Akış | Başlangıç davranışı |
| --- | --- |
| Ana sayfa/koleksiyon | Sınırlı sayfalı katalog okuma modeli; genel içerikte kontrollü cache |
| Ürün | Ürün/varyant okumasını toplama; güncel yayına göre cache yenileme |
| Sepet | İstemcide anlık geri bildirim; kısa geciktirmeyle kalıcı güncelleme; checkout'ta sunucu hesabı |
| Stok/kupon/ödeme | Cache'ten kesinleştirilmez; transaction içinde yetkili veri |
| Yönetici | İndeksli filtre/sayfalama ve kısa sorgular; özel yanıtlar shared cache'e girmez |
| Arama | PostgreSQL araması; ölçüm gerekirse ayrı arama motoru sonraki karar |
| CSV/medya/rapor | Worker'da sınırlı parçalar; satın alma trafiği için kaynak payı korunur |
| Büyüme | İzinli olaylar toplu/tekilleştirilmiş; finansal kaynak Order/Payment/Refund kayıtları |

Cache anahtarı işletme + dil + pazar + para birimi + ilgili sürümü içerir. Katalog değişikliği invalidation üretir; ödemeden önce yeniden hesaplama yine zorunludur. Next.js'in kişisel veri ve cache davranışı uygulanan sürümde test edilir. İkinci web instance'ı eklenecekse ortak cache/invalidation tasarımı da yapılır; sadece ikinci container başlatmak yeterli kabul edilmez. [A01]

Başlangıçta ayrı analitik veritabanı ve her tıklamayı kaydeden oturum videosu kurulmaz. PostgreSQL'de dönemsel özetler, sunucuda doğrulanmış ticari olaylar ve izinli sınırlı davranış olayları kullanılır. Ham davranış verisi için 30 günlük başlangıç saklama önerisi; maskelenmiş uygulama günlükleri için 14 gün önerisi vardır. Finansal, denetim ve hukuki kanıt kayıtlarının süreleri bu teknik örneğe göre silinmez; kendi saklama politikaları uygulanır.

Her tuş vuruşu DB yazması olmaz. Finansal doğruluk için gereken yazmalar korunur. VPS'te belge başına ücret ödenmemesi, sorguların ücretsiz kaynak tükettiği anlamına gelmez; CPU, disk, bellek, WAL ve yedek büyümesi ölçülür.

## 9. Türkiye pazarı ve TL maliyet araştırması

### 9.1 PostgreSQL çevrim içi nasıl kullanılır?

PostgreSQL, tek başına Firebase gibi üyelik açılan bir bulut hizmeti değildir; veritabanı yazılımıdır. Uzak bir sunucuda çalışabilir. Yönetilen PostgreSQL veya PostgreSQL tabanlı Supabase hizmeti alındığında panel ve güvenli bağlantı bilgileri sağlanır. Supabase projesinin altında gerçek PostgreSQL vardır; tablo ve SQL editörleriyle yönetilebilir. [A21, A22]

| Seçenek | Sunucu nerede? | Kim ne yapar? |
| --- | --- | --- |
| Yönetilen PostgreSQL | Sağlayıcının sunucusunda | Sağlayıcı motor/bakım/yedek için sözleşmedeki işleri üstlenir; biz şema, sorgu, uygulama yetkileri ve veri süreçlerini yönetiriz |
| Yönetilen Supabase kurulumu | Sağlayıcının sunucusunda | PostgreSQL yanında panel/Auth/Storage sunulabilir; hizmetin gerçekte hangi bileşenleri işlettiği doğrulanır |
| Kiralık VPS/VDS + kendi PostgreSQL'imiz | Kiraladığımız uzak sanal sunucuda | Fiziksel cihaz gerekmez; OS/DB/izleme/yedek için bakım sorumluluğu atanır |

Üretimde müşterinin tarayıcısı doğrudan ayrıcalıklı PostgreSQL şifresiyle bağlanmaz. Mağaza → uygulama sunucusu → PostgreSQL yolu kullanılır. Connection string yalnızca sunucu ortamında tutulur. Supabase istemci SDK'sı kullanılacak genel veriler ayrı RLS/izin politikası gerektirir; bu tercih kritik sipariş/ödeme kurallarını tarayıcıya taşımaz.

Müşteriye teslim edeceğimiz yönetici paneli, hosting firmasının DB panelinden ayrıdır. İşletme personeli sipariş/ürün işleri için kendi admin ekranını kullanır; bütün personele SQL veya üretim DB parolası verilmez. Geliştirme sırasında yerel PostgreSQL/Docker kullanılabilir; yayında bilgisayarımızın açık olması gerekmez.

### 9.2 Yerel karşılaştırma — 30 Ekim 2026

Rakamlar ürün sayfasında görülen aylık liste/değerlendirme fiyatlarıdır; satın alma veya hizmet kalitesi doğrulaması değildir. KDV açıkça yazmıyorsa dahil varsayılmamıştır. Kampanya kodları ve uzun süre peşin ödeme indirimleri hesaba katılmadı.

| Aday | Görülen aylık fiyat | Neyi kapsadığı belirtiliyor? | Açık nokta |
| --- | --- | --- | --- |
| CDN.COM.TR Small | 449 TL | 1 container uygulaması, 1 DB hakkı ve paylaşılan trafik/depolama kotası | Web + ayrı worker için tek uygulama hakkı yeterli değil; kaynak, DB planı ve KDV teyidi gerekir [A23] |
| CDN.COM.TR Medium | 949 TL | 2 container uygulaması, 2 DB hakkı; Node/worker ve yönetilen PostgreSQL belgeleri var | Önceki karşılaştırma adayı; yeni ucuz paketler bölüm 9.3'te. Kaynak/yedek/nihai ücret doğrulanmadı [A23, A24] |
| Clou.TR Supabase | 349 TL | Türkiye sunucularında Supabase/PG, Auth, Storage ve panel sunduğunu belirtiyor | Mağaza Next.js uygulamasının hosting'i ayrı; kaynak/PITR/yedek/KDV kapsamı belirsiz [A25] |
| Nüve SOFT NVMe VDS 8G | 599,99 TL | 4 çekirdek, 8 GB RAM, 80 GB NVMe, Türkiye lokasyonu | Kiralık sunucu; yönetilen PostgreSQL hizmeti olduğu sonucu çıkarılamaz; KDV/bakım/yedek teyidi gerekir [A26] |
| Güzel Hosting Private Cloud 3 | 2.104,90 TL + %20 KDV = 2.525,88 TL | 8 GB RAM, 100 GB SSD, Türkiye lokasyonu, root erişimi | Yönetilen DB değildir; ilk düşük bütçe hedefi için pahalı referans [A27] |

CDN.COM.TR, uygulama/DB/depolama konumunu Türkiye olarak belirtiyor; bu hizmet sağlayıcısının beyanıdır. DB'nin gerçek bölgesi, yedek konumu ve sözleşme koşulları yazılı/teknik olarak teyit edilecektir. [A28] Türkçe sayfa veya TL fiyat tek başına Türkiye veri merkezi ya da süresiz sabit TL yenileme garantisi değildir.

Bu ürünler eşdeğer hizmetler değildir. 349 TL backend fiyatı ile web+DB+worker+depolama toplam fiyatı doğrudan karşılaştırılmaz. Bir VPS'in RAM'i ile bir yönetilen platformun DB kotası da aynı şey değildir. Paylaşımlı PHP/WordPress hosting paketinin PostgreSQL yazması, Next.js sunucusu ve worker çalıştırabileceği anlamına gelmez.

### 9.3 Güncel karar ve toplam maliyet

Son hedef yaklaşık 15.000 TL kurulum ve müşteriye altyapı + sınırlı bakım birlikte 1.500 TL/ay, en fazla 2.000 TL/aydır. Yalnız yazılım giderleri hesaplanır. Bu tutar geliştirme eforu veya imzalanmış teklif değildir; [costs.md](costs.md) güncel hesap kaynağıdır.

Ucuz Node + PostgreSQL adayları: Hostal Build yıllık 2.302,08 TL + KDV, Scale 4.222,08 TL + KDV ilan ediyor. Cron Scale'de belirtiliyor; Build'de HTTP gerektirmeyen kalıcı worker izinleri doğrulanmalıdır. AktifSunucum da PG ve PM2 belirtiyor. Sağlayıcılar denenmedi; fiyat/özellik beyanı kalite tavsiyesi değildir. [A29, A30]

Tek pakette web + worker + PostgreSQL + kalıcı medya ile başlanır. Ayrı DB aboneliği, Redis veya kurumsal posta kutusu zorunlu satın alım değildir. Kuyruk PG üzerindedir. Ücretsiz e-posta adayı Resend 3.000/ay ve 100/gün sınırı ilan ediyor; iki kota da izlenir. Google girişi sipariş e-postalarını kaldırmaz. Yabancı ileti sağlayıcısının veri akışı ayrıca değerlendirilir. [A31]

Scale referansı: yıllık KDV dahil hosting 5.066,50 TL; alan adı ilk yıl 119,88 TL; dış yedek için varsayımsal 600 TL/yıl. Toplam 5.786,38 TL/yıl, aylık eşdeğer 482,20 TL. Build worker kapısını geçerse yaklaşık 290,20 TL/ay. Yedek için 50 TL/ay yalnız bütçe payıdır; RPO/PITR kanıtı değildir. İç altyapı zarfı 600 TL/ay hedeflenir; bu müşteri aylık hizmet bedeline dahildir.

15.000 TL kurulum hedefine ilk yıl altyapının dahil edilmesi bir teklif varsayımıdır. İlk yıl hostingi tekrar ayrıca faturalandırılmaz; sonraki yenilemeler toplam aylık hizmet tahsilatından karşılanır. 5 yıllık peşin hosting/alan adı teklifi doğrulanmadı. İlk yıl fiyatı 5 ile çarpılıp kesin peşin teklif gösterilmez. Teknik denemeden sonra 12/36/60 ay seçenekleri, peşin ödeme, yenileme/iade/taşıma koşullarıyla seçilir.

Node 24 tercihi korunur; adayın Node 22 ilanı uyumluluk kapısıdır, otomatik sürüm düşürme kararı değildir. PM2 hosting Docker gerektirmez; web ve kalıcı worker ayrı süreçlerdir. Uyuma, cron, pg-boss yetkileri, migration, medya kalıcılığı, TLS, kaynak/bağlantı kotası ve dış restore denenir.

CDN.COM.TR belgesindeki gecelik dump ve PITR bulunmaması, RPO ≤15 dk hedefini tek başına karşılamaz. Kullanıcı bu hedefi düşürmedi; ucuz adayda da kanıt gerekir. Sağlanamıyorsa yedek/hosting kararı yeniden açılır; sessizce günlük yedeğe indirilmez. [A33]

Bu aşamada hesap/satın alma, sağlayıcı mesajı, uygulama ve hizmet testi yapılmadı.

## 10. Yedekleme, kurtarma ve işletim

Yönetilen hizmette önce sağlayıcının yedek/PITR ve dışa aktarım yöntemi doğrulanır. Aşağıdaki pgBackRest/WAL kurulumu VPS alternatifi için referanstır. Yönetilen hizmette aynı hedefler sağlayıcı araçları ve bağımsız kopya ile kanıtlanır; işlem günlüğüne erişim yoksa pgBackRest'i kurabileceğimiz varsayılmaz.

### 10.1 Veritabanı yedeği

Sunucunun günlük disk kopyası tek başına sipariş kaydı için yeterli değildir. PostgreSQL'de **pgBackRest ile şifreli tam/diferansiyel yedek ve sunucu dışına WAL arşivleme** uygulanacaktır. pgBackRest S3 uyumlu depoları ve belirli ana geri dönüşü destekler; R2 ile uçtan uca uyumluluk ayrıca denenir. [A19]

Başlangıç politikası:

1. Haftalık tam yedek, günlük diferansiyel; en az iki başarılı tam zincir ve bunlara bağlı WAL saklama. Süre en az 7 gün hedefiyle ölçülür; zincir bozulacak biçimde bağımsız WAL temizlenmez.
2. Düşük trafikte de WAL gönderimini sağlayacak, başlangıçta 60 saniye hedefli arşiv zorlaması. Gerçek kuyruk/gecikme ve depolama/işlem masrafı ölçülür; yalnızca ayarın bulunması RPO kanıtı değildir.
3. Son başarılı arşiv, başarısız backup işi ve disk doluluğu uyarıları. Arşiv sorunu başladığında operatör bilgilendirilir; çözülemeyen gecikmede yeni satışları kontrollü durdurma prosedürü bulunur.
4. Şifreleme anahtarı ve kurtarma kimlik bilgileri sadece VPS'te bulunmaz; ayrı yetkili yerde saklanır. Uygulama medya anahtarı DB yedeğini silemez veya okuyamaz.
5. Ayrı kimlik bilgili ek kopya/repository veya korunan dış kopya; birincil uygulama hesabı ele geçirilince bütün kopyalar silinememelidir. Bu yalıtım ve geri yükleme denenmeden tamamlandı sayılmaz.

RPO ≤15 dakika ve RTO ≤4 saat **hedef olarak korunur**, henüz SLA değildir. Hedeflerin tek sunucu, dış yedek, operatör erişimi ve kaynak teminiyle sağlandığı tatbikatta gösterilir. Arşiv/operatör problemi olduğunda hedefin sağlanmadığı açıkça raporlanır. Günlük dump yalnızca ek taşınabilir dışa aktarım olabilir; WAL/PITR planının yerine geçmez.

### 10.2 Medya, içerik ve sırlar

Genel görseller içerik sürümüyle yeni anahtara yüklenir; aynı anahtarı ezip eski dosyayı sessizce kaybetme alışkanlığı kullanılmaz. Silme önce işaretlenir, kontrollü bekleme/koruma sonrasında yapılır. Medya manifesti ve gereken orijinaller ayrıca yedeklenir; DB yedeği R2 nesnelerini otomatik içermiş sayılmaz.

Ürün görselleri genel, sözleşme/kişisel belge/CSV dışa aktarımı özeldir. Özel dosyalarda yetki kontrolü ve kısa süreli bağlantı vardır. Dosya türü, gerçek içerik, boyut/piksel ve işleme kaynak sınırları uygulanır. Harici görsel içe aktarmada iç ağ ve metadata adresleri engellenir.

### 10.3 Kurtarma sırası

1. Yeni ödeme başlatmayı kontrollü durdur; mümkün olan bildirimleri dayanıklı biçimde almaya devam et. Kesinti boyunca alınamayanlar için sağlayıcı tekrar/mutabakat kaynağını belirle.
2. Temiz VPS ve doğrulanmış image/konfigürasyon hazırla; doğru store ve DB bağıntısını kontrol et.
3. Tam/diferansiyel + WAL ile hedef ana dön; medya/manifest ve sır erişimini geri getir.
4. Son yedek anından sonraki sağlayıcı tahsilat/iadelerini karşılaştır; eksik veya çifte etkiyi güvenli uzlaştır.
5. Stok/kupon, bekleyen işler, sözleşme ve örnek sipariş tutarlılığını denetle; DNS/TLS ve erişimi test et.
6. Trafiği aç, takip et, ölçülen kayıp/süreyi ve incident sonucunu kaydet.

### 10.4 Bakım ve gözlem

| İş | Başlangıç uygulaması |
| --- | --- |
| Güvenlik güncellemeleri | Kritik güvenlik bildirimi takip edilir; acil yamalar geciktirilmez; normal güncellemeler planlı testli dağıtım |
| Sunucu | Anahtarlı SSH, kısıtlı kullanıcı, firewall, güvenilir NTP, root/parola girişi sınırları ve erişim kurtarma |
| Sağlık | Dışarıdan mağaza kontrolü; VPS içinde DB, worker heartbeat, disk/bellek/WAL ve TLS takibi |
| Ticari alarm | Bekleyen/tutarsız ödeme, başarısız iade/gönderi, biriken işler, rezervasyon ve kritik stok |
| Günlükler | Maskelenmiş yapılandırılmış kayıt; istek/olay ilişkisi; token/OTP/kart yazılmaması |
| Bütçe/kaynak | Başlangıçta haftalık gider/kaynak incelemesi; artışta daha sık; otomatik uyarı |
| Kurtarma | Canlı öncesi tam tatbikat; ardından aylık örnek geri yükleme ve önemli değişiklik sonrası tekrar |

Uyarıyı alacak ve müdahale edecek gerçek kişi/işletme rolü teslimde atanır. Bir dosyada otomatik işin tarif edilmesi, o işin kurulmuş veya bakım hizmetinin sağlanmış olduğu anlamına gelmez.

## 11. Geliştirmeden yayına geçiş

Yerel geliştirme ve otomatik test ortamı ayrı DB ve sahte/test sağlayıcıları kullanır. Yönetilen platformda test ortamı ve staging hakkı teklif kapsamında doğrulanır. VPS alternatifinde sürekli ikinci ücretli VPS başlangıç hesabında yoktur. Kabul testleri için ayrı, geçici ortam hazırlanabilir; saatlik kaynaklar ve geçici ek maliyet $30 aylık hesabına ayrıca işlenir. Aynı VPS üzerinde test gerekirse ayrı DB/anahtar ve kaynak sınırıyla, gerçek sipariş yükü oluşturmadan yapılır; testin üretimi etkileyebilmesi açık sınırlamadır.

Dağıtım akışı:

1. Gereksinime bağlı geliştirme ve inceleme; tip/lint, anlamlı birim/entegrasyon, güvenlik ve bağımlılık kontrolleri.
2. Node/Next.js/Better Auth/ORM/PG uyumlu sürümleriyle seçilen platformun mimarisine uygun image oluşturma; CI veya platform build süreci test edilir. VPS alternatifinde küçük üretim sunucusu build yüküyle doldurulmaz.
3. DB migration önce test ortamında; genişlet–taşı–daralt yaklaşımı. Üretimde otomatik şema eşitleme kullanılmaz.
4. Doğrulanmış image ve geri dönüş noktasıyla Compose dağıtımı; healthcheck ve smoke kontrolü.
5. Kısa kesinti gerekebileceği kabul edilir. Yeni sürüm başarısızsa uyumlu image'a dönülür; veri geçişi için otomatik yıkıcı geri alma yapılmaz.
6. Gerçek ödeme açılmadan önce kullanıcı kabulü, sağlam yedek, üretim sırları, sağlayıcı/hukuk ve ülke testleri doğrulanır.

“Push edince canlıya çıkması” otomatikleştirilebilir; test/inceleme kapıları da bu akışın parçasıdır. Tasarım dosyasının ertelenmesiyle güvenli teknik temel ilerler; müşteri arayüzü kabulü yayın öncesinde yine gereklidir.

## 12. Doğrulama kapıları ve açık girdiler

### 12.1 Yayın öncesi mimari kanıtları

| Kapı | Kanıt |
| --- | --- |
| ARCH-G01 | Seçilen hizmetin kaynak/worker/DB yetenekleri, KDV/yenileme dahil TL toplamı ve bütçe uyumu; VPS seçilirse ayrıca stok/Docker uyumu |
| ARCH-G02 | Gerçekçi katalog + stok 1/20 eşzamanlı istek; kupon son kullanım ve tutar/yuvarlama testleri |
| ARCH-G03 | Ödeme bildirimi tekrar/sahte imza/kesinti/geç sonuç ve kısmi iade testleri |
| ARCH-G04 | Worker ölümü/lease/retry; harici idempotency olmayan işlemde güvenli mutabakat |
| ARCH-G05 | Ana uygulama/DB hizmeti kayıp varsayılarak bağımsız kopyadan dönüş; ölçülen RPO/RTO ve ödeme uzlaştırması |
| ARCH-G06 | Admin MFA/rol, müşteri sahipliği, açık portlar ve A/B ayrı kurulum/dosya/anahtar yalıtımı |
| ARCH-G07 | V1 Türkiye adres–kargo–vergi–TRY ödeme–iade doğrulaması; yabancı pazar testleri o pazarın sonraki açılışına bağlı |
| ARCH-G08 | Kabul edilen yükte API/katalog/worker gecikmesi, bellek/disk, hata ve gerçek gider ölçümü |
| ARCH-G09 | İşletme/uzman metinleri, sağlayıcı hesap izinleri, veri aktarımı ve bakım sorumlusunun hazır olması |

IP-03 yerel teknik kanıtı ARCH-G02'deki **stok 1/20 ve kupon 1/20 alt sorularını**, ARCH-G04'teki **transaction rollback/worker tekrar alt sorusunu** sınadı. IP-06 ayrıca yerel posta yazımı sonrasında gerçek worker sürecini zorla kapatıp yeniden sahiplenme ve tek teslim etkisini doğruladı. Gerçekçi katalog, uzak sağlayıcı bildirimi ve hosting hizmet kurtarma kanıtları açık kaldığı için kapıların bütünü geçilmiş sayılmaz. Ölçüm ve sınırlar [IP-03 belgesinde](ip03-technical-evidence.md), yerel worker sınırı [IP-06 kaydındadır](ip06-operations.md).

Başlangıç performans denemesi: 500 ürün/2.500 kaynak görsel ve büyüme için 1.000 ürün/5.000 kaynak görsel; örnek varyant dağılımı ayrıca belirtilir. Sipariş/ziyaretçi hacmi kullanıcıdan alınmadı. Önceki 50 eşzamanlı gezinen kullanıcı, 20 son stok talebi ve 50.000 sentetik tarihsel sipariş yalnız önerilen yük verileridir; iş hacmi taahhüdü değildir. Görsel işi devam ederken katalog/checkout ve dış restore de ölçülür. Katalog API p95 ≤500 ms, dış sağlayıcı hariç checkout p95 ≤1 saniye ve beklenmeyen 5xx <%1 önceki önerilen test bütçesi olarak kalır. Süre/istek karışımı F03'te sabitlenir; henüz çalıştırılmadı. Kritik finansal testte tek hata bile başarısızlıktır.

### 12.2 Sonradan alınacak işletme girdileri

| Girdi | Neden açık? | Son karar noktası |
| --- | --- | --- |
| Firma/ürün türü, katalog hacmi ve eski veri | Henüz verilmedi | Şema ve veri aktarımı kesinleşmeden |
| Yabancı hedef ülkeler, dil, döviz tahsilatı | Son tercihle ilk sürümde zorunlu değil | Yabancı pazarın sonraki açılışından önce; V1'i engellemez |
| PayTR veya alternatif sağlayıcının hesap onayı ve yetenekleri | Müşteri sözleşmesi gerektirir | Gerçek ödeme entegrasyonu ve canlı öncesi |
| Uluslararası taşıyıcı, ücret ve gümrük/vergi yaklaşımı | İşletme anlaşmasına bağlı | Yabancı pazarın açılmasından önce |
| E-posta sağlayıcısı, Google OAuth uygulaması ve kotalar | Toplam aylık hizmet içinde; telefon OTP yok | Üyelik/işlemsel ileti testinden önce |
| Kesin vergi/indirim/iade politikaları | Müşteriye KDV dahil fiyat ve ürün indirimi+kuponun birleşmemesi doğrulandı; oran/sınıf, kargo ve iade politikası açık | Finansal motor kabulünden önce |
| Operatör ve bakım/olay müdahale koşulları | Kullanıcı bu sorumluluğu henüz bir kişiye atamadı | Canlı öncesi |

Bu açık girdiler teknik öneri hazırlamayı durdurmaz. İlgili özellik doğrulanmadan etkinleştirilmez; Türkiye dışı açılış kullanıcının son tercihiyle sonraki sürüme alınmıştır. Güvenlik veya maliyet denemeleri geçmediyse mimari dosyanın yazılmış olması yayına hazır olma anlamına gelmez.

## 13. Büyüme ve yeniden değerlendirme

Yönetilen hizmet seçilirse uygulama/DB kaynakları ve platform limitleri ayrı izlenir; aşağıdaki VPS büyütme adımları sadece VDS alternatifi içindir.

Başlangıçta CPU/bellek/disk ve p95 gecikmeler izlenir. Sürekli yüksek kaynak kullanımı, kuyruk gecikmesi, yedek süresinin büyümesi veya kabul edilmiş hata/hedeflerin bozulması durumunda sırasıyla sorgu/medya/iş optimizasyonu, VPS büyütme ve DB'nin yönetilen ayrı hizmete taşınması değerlendirilir. 8 GB'dan büyütme veya ikinci sunucu yeni gider kararıdır.

PostgreSQL şeması, taşınabilir container, S3 dosya adaptörü ve sağlayıcı sınırları bu geçişi kolaylaştırmak için seçildi; sıfır kesinti/sıfır değişiklik garantisi verilmez. Trafik artışıyla ayrı DB, ortak cache/arama veya birden fazla web instance'ı gerekirse bunlar ölçüme dayalı ek mimari kararıdır.

İkinci müşteri için aynı image ve sürümlü store/tema yapılandırmasıyla temiz kurulum yapılır. A firmasının müşterisi, gerçek ödeme anahtarı, stokları, izinleri ve sözleşmeleri kopyalanmaz. Her firmanın ülke/para birimi/hukuk onayı kendine aittir. Erişim ve veri sahipliği sözleşmeyle açık tutulur.

## 14. Gereksinim bağlantıları

| intent kimlikleri | Bu mimaride karşılığı |
| --- | --- |
| REP-01/02/03 | Ayrı işletme projesi/kurulumu, config/tema sürümü, ayrı sır/veri ve image |
| ADM-01, IAM-01, SEC-01 | Sunucu izinleri, auth/MFA, özel admin ve denetim |
| CAT-01/02/03, INV-01 | İlişkili katalog/varyant/stok, indeksler ve worker import |
| ORD-01/02, PRM-01 | Sipariş anlık kopyaları, transaction/lock, kupon tutma ve iade dağılımı |
| PAY-01, SHP-01, FIN-01, MSG-01 | Sağlayıcı adaptörleri, webhook/outbox, mutabakat, fatura ve ileti işleri |
| CRM-01, ACC-01/02, SUP-01 | Kimlik/profil ayrımı, sahiplik, izin, kupon ve destek kayıtları |
| CMS-01, WEB-01/02/03, CART-01, CHK-01 | Web/server modülleri, içerik/tema, sunucu teklifi ve ülke kontrolleri |
| LEG-01, SEO-01, ANA-01/02 | Sürümlü metin/izin, SSR/dil verisi, ticari ve davranış olaylarının ayrımı |
| DAT-01/02/03, BR-01–BR-12 | PostgreSQL/ORM seçimi, kısıtlar, iş sınırları ve erişim/maliyet planı |
| UX-01, A11Y-01, PERF-01 | Ortak bileşen sınırı, hazır yönetici tasarımı, açık müşteri mağazası tasarımı ve performans bütçesi; görsel kabul bekliyor |
| OPS-01/02 | Yedek/WAL, alarm, dağıtım, runbook, müdahale ve devir |
| INT-01/02/03 | Kullanıcının son düzeltmesiyle sonraki sürüm; V1 Türkiye/Türkçe/TRY genişlemeye açık model |

## 15. Resmî kaynaklar

Kontrol tarihi 30 Ekim 2026. Fiyat/ürün stoğu/sağlayıcı yetenekleri sipariş ve uygulama öncesi yeniden doğrulanır. Kaynaklar ürünün test edilmiş olduğu anlamına gelmez.

| Kimlik | Kaynak |
| --- | --- |
| A01 | [Next.js dağıtım](https://nextjs.org/docs/app/getting-started/deploying) ve [self-hosting](https://nextjs.org/docs/app/guides/self-hosting) |
| A02 | [Node.js sürüm ve destek durumu](https://nodejs.org/en/about/previous-releases) |
| A03 | [Drizzle transaction belgeleri](https://orm.drizzle.team/docs/transactions) |
| A04 | [Better Auth telefon doğrulama](https://better-auth.com/docs/plugins/phone-number) |
| A05 | [Better Auth TOTP / MFA](https://better-auth.com/docs/plugins/2fa) |
| A06 | [Hetzner 15 Haziran 2026 fiyat güncellemesi](https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/) |
| A07 | [Hetzner cost-optimized sunucu donanımı ve stok gösterimi](https://www.hetzner.com/cloud/cost-optimized/) |
| A08 | [Caddy otomatik HTTPS](https://caddyserver.com/docs/automatic-https) |
| A09 | [R2 fiyatlandırma](https://developers.cloudflare.com/r2/pricing/) |
| A10 | [PayTR iFrame 1. adım](https://dev.paytr.com/iframe-api/iframe-api-1-adim) ve [2. adım](https://dev.paytr.com/iframe-api/iframe-api-2-adim) |
| A11 | [Vercel fiyatları](https://vercel.com/pricing), [Supabase fiyatları](https://supabase.com/pricing) ve [yedekler](https://supabase.com/docs/guides/platform/backups) |
| A12 | [Render fiyatları](https://render.com/pricing) |
| A13 | [Neon fiyatları](https://neon.com/pricing) |
| A14 | [Docker firewall/port yayını](https://docs.docker.com/engine/network/packet-filtering-firewalls/) |
| A15 | [R2 veri konumu ve jurisdiction](https://developers.cloudflare.com/r2/reference/data-location/) |
| A16 | [KVKK yurt dışı aktarım](https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim) |
| A17 | [Hetzner IPv4 fiyatı](https://docs.hetzner.com/cloud/servers/primary-ips/overview/) |
| A18 | [Hetzner yedek faturalandırması](https://docs.hetzner.com/cloud/billing/faq/) ve [yedek kapsamı](https://docs.hetzner.com/cloud/servers/backups-snapshots/overview/) |
| A19 | [pgBackRest yedek, WAL, şifreleme ve S3 deposu](https://pgbackrest.org/user-guide.html) |
| A20 | [pg-boss — PostgreSQL iş kuyruğu ve transaction adaptörleri](https://github.com/timgit/pg-boss) |
| A21 | [PostgreSQL istemci/sunucu mimarisi](https://www.postgresql.org/docs/current/tutorial-arch.html) |
| A22 | [Supabase altında gerçek PostgreSQL](https://supabase.com/docs/guides/database/overview) |
| A23 | [CDN.COM.TR güncel TL planları ve hakları](https://cdn.com.tr/tr) |
| A24 | [CDN.COM.TR Node/worker](https://cdn.com.tr/tr/nodejs-hosting) ve [yönetilen DB](https://cdn.com.tr/tr/features/yonetilen-veritabani-redis) |
| A25 | [Clou.TR Supabase hosting](https://clou.tr/app-center/supabase) |
| A26 | [Nüve SOFT VDS](https://nuvesoft.com.tr/vds-sunucu) |
| A27 | [Güzel Hosting Private Cloud](https://www.guzel.net.tr/private-cloud.php) |
| A28 | [CDN.COM.TR veri konumu beyanı](https://cdn.com.tr/tr/kvkk-uyumlu-veri-saklama) |
| A29 | [Hostal Node.js / PostgreSQL paketleri](https://hostal.com.tr/hosting/nodejs-hosting/) |
| A30 | [AktifSunucum Node.js / PG / PM2](https://aktifsunucum.net/nodejs-hosting) |
| A31 | [Resend kota ve fiyatları](https://resend.com/pricing) |
| A32 | [Better Auth Google sağlayıcısı](https://better-auth.com/docs/authentication/google) |
| A33 | [CDN.COM.TR PostgreSQL yedek/PITR sınırı](https://cdn.com.tr/en/learn/platforms-and-hosting) |
| A34 | [PostgreSQL limitleri — pratik sınırlar kaynaklara bağlıdır](https://www.postgresql.org/docs/current/limits.html) |
| A35 | [Next.js Image — boyut ve görsel sunumu](https://nextjs.org/docs/app/api-reference/components/image) |
