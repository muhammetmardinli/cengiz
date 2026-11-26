# IP-30 — Bütünsel kalite ve kapasite

9 Kasım 2026. Durum: **İncelemede**. Yarım kalan yerel kod düzeltmeleri, 182 otomatik test kaydı, son üretim build/HTTP ve iki ölçekli kapasite koşusu tamamlandı. Fonksiyonel sonuç geçti; 1.000 üründe soğuk sıralama ve submit önerilen gecikme sınırlarını aştı. Gerçek cihaz/ekran okuyucu ve işletme görev kabulü de açık; paket “Doğrulandı” sayılmaz.

## Değişen davranış

- Medya API'si yetkiyi dosya okumadan doğrular, yapılandırılmış Origin ister, istek akışını sınırlar ve işlem oranını denetler. MIME/gerçek format, 40 MP/10.000 px sınırı ve mağaza/ürün/varyant ilişkisi dosya yazılmadan kontrol edilir. Decoder/SQL ayrıntıları genel hata yanıtına sızmaz.
- Sayfalarda istek başına nonce ile CSP, güvenli frame/form/base politikası ve ortak güvenlik başlıkları bulunur. API yanıtları özel/no-store'dur; health sözleşmesi `no-store` kalır. React style prop'ları nedeniyle yalnız stil politikası inline'a izin verir. Gerçek PayTR tarayıcı uyumu hâlâ H02 kabulüdür.
- Checkout teklif hesabı bağlantıyı/sepetteki kilidi tutarak başka servisi çağırmaz. Hesaplama sonrası sepet sürümü, fiyat/vergi/ürün/varyant ve stok tekrar doğrulanır; değişiklik varsa eski tutarla ilerlenmez. Ödeme başlatma sırasında yasal metin aynı transaction üzerinden okunur.
- Transaction içindeki staff tekrar denetimi aynı Headers üzerinde önceden doğrulanmış imzalı oturum kanıtını kullanır; oturum sonlanması, üyelik/rol, e-posta doğrulaması ve MFA yine transaction'da güncel DB'den okunur. Değiştirilmiş cookie bu kanıtı kullanamaz. Böylece dolu havuzda yeni bağlantı bekleme döngüsü önlenir.
- Sepet 100 farklı seçenekle sınırlıdır. Eski aşırı dolu sepet okunabilir ve azaltılabilir; yeni satır açık hata verir, misafir/üye birleşmesi ve başarısız sipariş kurtarma sınırı aşmaz.
- Kategori sayıları toplu sorguyla hesaplanır; çok satanlarda yakın dönem satışları ürün başına tekrar taranmaz. Liste sayımı, 24 kart ve filtre seçenekleri tek SQL ve aynı snapshot içinde döner. Satış ve varyant verileri toplu birleştirilir; kategori menüsü ve sayımları bir sorgudur. Aynı seçenek tanımları önce tekilleştirilir. Aktif sepetin salt okunur bulunması mağaza yazma kilidine girmez; yeni sepet oluşturma hâlâ kilitli/benzersizdir.

Bağımsız checkout hazırlığı ve sipariş dönüşümü mağaza satırında `FOR SHARE` kullanır; sepet, teklif, intent ve stok rezervasyonu için yazma kilitleri sürer. Böylece aynı sipariş tek etkide kalırken farklı siparişler birlikte ilerler. Bu kilit modu diğer yazma kilitleriyle çatışmayı korur ([PostgreSQL 17 kilit tablosu](https://www.postgresql.org/docs/17/explicit-locking.html)). Sözleşme kopyaları aynı transaction içinde tek toplu insert ile kaydedilir.

Yalnız mağazaya ait **satış sıralaması puanları** 5 saniyelik, eşzamanlı yenilemeleri birleştiren bellek kullanır. Fiyat, stok, varyant uygunluğu, kategori ve yayın durumu her istekte canlı okunur; sepet, ödeme, izin ve özel hesap verisi bu belleğe girmez. A/B ayrımı, boş veri, süre dolumu, iade sonrası sıralama yenilenmesi, yayın kaldırma ve canlı fiyat testleri geçti. Soğuk 50 isteğin tek satış hesabı kullanması ayrıca ölçülür.

`0026_loose_sally_floyd.sql`, müşteri sipariş geçmişi için `(store_id, customer_id, created_at, id)` ve aktif checkout araması için `(store_id, cart_id, status)` indekslerini ekler. 50.000 geçmiş siparişli izole veride önce iki sorgu 50.020 satırı tarıyordu; son planlarda indeks kullanılıyor. Önce/sonra planları `test/ip30/customer-plans-before.json` ve `customer-plans-after.json` içinde korunur. Mevcut sepet-teklif indeksi tekrar oluşturulmadı; finansal veya sahiplik filtresi kaldırılmadı.

Tek SQL'den oluşan katalog listesi ayrı BEGIN/COMMIT turları açmaz; kartlar, toplam ve seçenekler aynı SELECT snapshot'ını kullanır. Koleksiyon kuralları ayrıca okunduğunda iki okuma hâlâ `repeatable read/read only` transaction içindedir.

## Kanıtlar

- [AT/UI/SF kabul matrisi](ip30-acceptance.md)
- `test/ip30/checks.json`: ortam/lint/types/unit+HTTP/PostgreSQL/worker/finansal komutların gerçek çıkış kodları; `rechecks.json` son katalog lint ve başarılı HTTP tekrarları. İlk toplu komutun çıkışı 1 idi: 79 birim testi geçti, iki HTTP adımı build ile çakıştı. Derleme bitip üretim sunucusu yenilendikten sonra açılış/sağlık, 6 güvenlik kontrolü ve 22 sayfa sırayla geçti. İlk başarısız denemeler silinmedi.
- `test/ip30/http.json`: son üretim build üzerinde nonce eşleşmesi/değişimi, inbound header reddi, API cache/Origin/yetki ve statik dosya kontrolleri
- `test/ip30/capacity.json`, `samples-500.json`, `samples-1000.json`: veri sayıları, istek süreleri, hatalar, eşzamanlı iş sonuçları, kaynak ölçümleri
- `test/ip30/query-plans.json`: gerçek üretilen SQL için bağlı parametrelerle `EXPLAIN (ANALYZE, BUFFERS)`; ayrı parametre dizisi saklanmaz; planlarda yalnız sentetik test kimlikleri bulunabilir
- `local-data/ip30/checks/*.log`: ayrıntılı yerel koşu günlükleri; sürüm kontrolü dışında

## Ölçüm yöntemi

Yalnız **test PostgreSQL** üzerinde rastgele `ip30-` kodlu A/B mağazaları kullanılır. Aktif geliştirme mağazasına ürün, stok veya sağlayıcı ayarı eklenmez. A: 500 ürün/4.000 varyant/2.500 kaynak; ardından 1.000/8.000/5.000. B: ayrıca 20 ürün/160 varyant/100 kaynak. Kaynak başına üç gerçek WebP türevi, ayrı fiziksel dosya ve checksum bulunur. Sekiz mevcut örnek fotoğraf ailesi çoğaltılır; 5.000 benzersiz fotoğraf veya görsel kullanıcı kabulü iddia edilmez. Hazır katalog dosyalarının ilk kopyalanması ölçüm dışıdır; arka plan upload'ı gerçek immutable/fsync depolama ve Sharp işlemidir.

Geçmiş siparişler farklı varyantlara, iki satıra ve 1–89 gün aralığına dağılmış sentetik paid/delivered kayıtlardır. Gerçek ticari geçmişin dağılımını temsil ettikleri iddia edilmez. Her ölçekte ayrıca 50 eşzamanlı soğuk sıralama isteği; normal ve yüklü fazda 50 eşzamanlı kapalı döngü okuma, 20 misafir checkout; aynı anda sekiz gerçek görsel işlemi ve büyük export + izin verilen 1.000 satırlık CSV önizleme/devam edebilir import çalışır. Import sınırı 5 MB/1.000 satırdır; büyük export'un tamamı tek import olarak kabul edilmez. Ölçüm kuyruğun polling maliyetini, HTTP/Next render'ını, ağ/CDN'yi, PayTR gecikmesini ve hosting kapasitesini içermez.

Nihai koşu, önceki testlerden kalan ölü satırları temizlemek ve istatistikleri güncellemek için her ölçeğin hazırlığı sonunda yalnız test DB'de `VACUUM (ANALYZE)` yapar. Bu bakım ve katalog/sipariş üretimi zamanlanan iş yükünün dışındadır. Bakımı yapılmış yerel DB sonucu, bakımsız veya farklı donanımlı hosting için kapasite garantisi değildir. Dosya envanteri de istek p95'lerine katılmaz; ham kayıtta iş yükü süresi ayrıca tutulur.

Arch belgesindeki **öneri** bütçeler: katalog p95 ≤500 ms, sağlayıcı hariç checkout isteği p95 ≤1.000 ms, beklenmeyen hata <%1. Bunlar işletmece kabul edilmiş SLA değildir. Ölçülen sonuçlar ayrı kaydedilir; hedef yazılması geçiş kanıtı değildir. Finansal doğruluk için tolerans sıfırdır.

**Son ölçüm — Node 24.19.0 / Next 16.4.3, i5-1135G7, 8 mantıksal CPU, 8,36 GB RAM, 5 bağlantılık ortak test havuzu:**

| Veri seti A | Geçmiş sipariş | Soğuk 50 istek p95 | Yalnız 50 okuma p95 | Okuma + işler p95 | Teklif p95 | Submit p95 | Hata / tutar / negatif stok |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 500 ürün / 2500 kaynak / 4000 varyant | 10.000 | 396,1 ms | 206,1 ms | 293,2 ms | 432,5 ms | 822,2 ms | 0 / 0 / 0 |
| 1000 ürün / 5000 kaynak / 8000 varyant | 50.000 | 693,7 ms | 359,3 ms | 498,0 ms | 509,1 ms | 1.067,8 ms | 0 / 0 / 0 |

Her ölçekte 150 yalnız okuma, ardından 300 okuma + 20 farklı sepet/checkout tamamlandı. Toplam 40 yeni sipariş doğru tutarla pending kaldı; sağlayıcı çağrısı/tahsilat yapılmadı. Her fazda 8 upload/24 türev; 4.000/8.000 satır export ve 1.000 satır/125 grup import 5 batch ile tamamlandı. Sekiz A/B/rol/token/sepet negatif kontrolü geçti.

**Hız kabulü kısmen açık:** Yüklü katalog iki ölçekte ≤500 ms, teklif iki ölçekte ≤1.000 ms; 500 ürün submit ve soğuk sıralama da hedef içinde. 1.000 üründe soğuk sıralama 693,7 ms ve submit 1.067,8 ms olduğundan `proposedBudgetsMet=false`. `functionalPassed=true` yalnız fonksiyonel/güvenlik/finansal sonucu gösterir. İlk teslimde yüklü katalog 671,9 / 1.184,4 ms idi; bu son koşuda 293,2 ms / 498,0 ms oldu. Bakım, kaynak değişiklikleri ve tek koşu değişkenliği nedeniyle bunlar kontrollü bir donanım/hosting kapasite garantisi değildir. Ön ve ara koşular `*-before-query-batching.json`, `*-before-aggregate-join.json`, `*-before-sales-cache.json`, `*-before-final-continuation.json` ve `*-profile-1000-*.json` dosyalarında korunur.

Son SQL planında 1.000 ürün/50.000 geçmiş siparişte satış puanı hesabı 82,7 ms, puanlar hazırken çok satanlar sayfası 40,7 ms, varsayılan liste 22,9 ms, kategori menü/sayımı 9,3 ms ölçüldü. Soğuk 50 sıralama isteği tek puan hesabı kullandı; sıcak liste tek sayfa sorgusudur. Bağlı SQL ile ayrı EXPLAIN ölçümü p95 değildir; HTTP/SSR içermez.

500 / 1.000 ölçekte 100 ms aralıklı örneklemede Node tepe RSS 419,6 / 520,4 MiB; test DB toplam boyutu 228,7 / 312,4 MiB; dosya alanı 498,5 / 979,7 MiB; gerçek dosya sayısı 20.866 / 40.932. B mağazası ve ek upload/export dosyaları bu sayılara dahildir. A kaynak sayısı işlerden sonra 2508 / 5016 oldu; istenen 2.500/5.000 kaynak ve ek 8/16 upload birlikte sayılır. DB boyutu tüm test DB’dir. Faz sonunda 6 / 6 bağlantı, yapılandırılmış 100 üst sınır gözlendi. PostgreSQL süreç bellekleri anlık görüntüdür; tepe veya paylaşımsız toplam bellek iddia edilmez. 8 aile × 3 türevde dosya/decode/no-upscale/EXIF kontrolleri geçti. Zamanlanan ortak iş yükü 9,0 / 15,3 saniyedir; dosya envanteri hariçtir.

Nihai kapasite komutunun çıkışı 0; `functionalPassed=true`, `proposedBudgetsMet=false`, `fixtureCleanup=true`. Yalnız test mağazaları ve geçici medya klasörü temizlendi; manifest kaldırıldı. Son salt okunur kontrolde IP-30 ürün/sipariş sayıları 0, çalışan web sağlık yanıtı `ok`. Gerçek mağazanın yayımlanmış ürün sayısı değiştirilmedi. Kanıt `test/ip30/summary.json` içindedir.

Özet: `test/ip30/summary.json`. Ham kayıtlar hedef-sonuç ayrımını ve çalıştırılan kaynakların SHA-256/build kimliğini tutar.

Windows/NTFS üzerinde POSIX inode sayısı kullanılmaz; gerçek dosya/dizin sayısı, byte ve boş alan ölçülür. Node RSS/heap ve havuz bekleyenleri DB boyutu/bağlantılarıyla birlikte raporlanır; bunlar hosting bellek garantisi değildir. Medya ölçü/checksum/decode kontrolü, gerçek fotoğrafın renk/kadraj kabulünü kapsamaz. LCP/INP/CLS ölçümü yapılmadı.

## Kusur ve açık kabul kaydı

| Kimlik | Önem / etki | Durum ve kanıt | Sorumlu |
| --- | --- | --- | --- |
| Q30-01 | P1: medya isteği kaynak tüketimi/CSRF ve hata ayrıntısı | Düzeltildi; `media-security.test.ts` + üretim HTTP negatifleri | Geliştirme |
| Q30-02 | P1: dolu bağlantı havuzunda checkout/transaction tekrar denetimi beklemesi | Düzeltildi; 5 paralel teklif, fiyat/sepet yarışı ve 5 dolu staff transaction regresyonu; son kapasite koşusuyla doğrulanır | Geliştirme |
| Q30-03 | P2: 100'den fazla seçenekle sepet okunamaz hale gelebiliyordu | Düzeltildi; core DB sınır testi ve storefront eski sepet/birleşme negatifleri | Geliştirme |
| Q30-04 | P2: kategori başına sorgu ve ürün başına geçmiş taraması | Düzeltildi: liste sayımı/kart/filtre tek SQL, kategori toplu sayım; 6 katalog DB regresyonu yeniden geçti; satış sıralaması ve canlı fiyat/stok/yayın kapsamı korundu. Kalan hız bütçesi Q30-08 | Geliştirme |
| Q30-05 | P2: sayfa CSP/ortak güvenlik başlıkları eksikti | Düzeltildi; gerçek üretim HTTP nonce/header denetimi. PayTR CSP uyumu sağlayıcı kabulünde açık | Geliştirme + H02 sahibi |
| Q30-06 | P2: gerçek mobil/ekran okuyucu/görsel görev kanıtı yok | Açık; bağlı Browser listesi boş. DOM testleri bu kabulü kapatmaz | QA + işletme temsilcisi |
| Q30-07 | Yayın kapısı: gerçek PayTR/e-posta/kargo/Google ve hosting erişimleri | H01–H06/IP-31–34; kontrollü yerel adaptör gerçek sağlayıcı kanıtı sayılmaz | Proje sahibi + sağlayıcı |
| Q30-09 | P2: müşteri sipariş/aktif checkout aramalarında 50.020 satırlık tam tablo taraması | Düzeltildi; migration 0026, gerçek önce/sonra SQL planları. İlk sipariş kontrolü 100,9→0,1 ms, aktif checkout 36,9→1,1 ms; tek sorgu örneği, p95 değildir | Geliştirme |
| Q30-08 | P2: önerilen yerel gecikme sınırları tümüyle sağlanmadı; gerçek trafik/SLA/hosting kabulü de açık | Kısmen düzeldi; yüklü katalog 293,2 ms / 498,0 ms. 1.000 üründe soğuk sıralama 693,7 ms ve submit 1.067,8 ms açık. Sınırlar değiştirilmedi; hosting ve Web Vitals tekrarı gerekli | Proje sahibi + geliştirme |

İlk ölçümde bulunan quote bağlantı zaman aşımı ürün kusuru olarak regresyona alındı. Test adaptöründe eksik storeConfigVersion, 1.000 satır sınırını aşan deneme CSV’si, hazırlık batch zaman aşımı ve doğrudan 1.000 ürün kurulumunda tekrar eden koleksiyon pozisyonu test verisi/çalıştırıcı hatalarıydı; düzeltilip tekrarlandı. Son ilk toplu koşunun 79 birim testi geçti; smoke ve güvenlik HTTP adımları eşzamanlı build nedeniyle başarısız oldu. Build bittikten sonra sunucu yenilendi ve üç HTTP tekrarının tamamı çıkış 0 verdi (`rechecks.json`). 87 PostgreSQL, 9 worker ve 7 finansal eşzamanlılık testi geçti. Başarısız ilk komutlar başarılıymış gibi yeniden etiketlenmedi.

## Yeniden çalıştırma

```powershell
npm.cmd run db:start
npm.cmd run build -w @cengiz/web -- --webpack
npm.cmd run quality:ip30
npm.cmd run quality:capacity -- --clean-after
```

Üretim build bittikten sonra sunucu bu build ile yeniden başlatılmalıdır (`npm.cmd run start`, ayrı terminal). Build ile HTTP kontrolünü aynı anda çalıştırmayın. Ölçüm sırasında başka build/test başlatılmamalıdır. Yarım kalan yalnız IP-30 verisini kaldırmak için `npm.cmd run quality:clean` kullanılır. Komut mağaza kodunu/kimliğini ve çözülmüş klasörün `local-data/ip30/<runUUID>` içinde kaldığını kontrol eder. Test manifesti anahtar/parola tutmaz. Gerçek sağlayıcıya istek yapılmaz ve ileti gönderilmez.

Manuel kapatma formu: [test/ip30/manual-checklist.md](../test/ip30/manual-checklist.md). Bu kayıtlar tamamlanmadan genel yayın/teslim onayı verilmedi.
