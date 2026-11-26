# IP-37 — Medya, vitrin yayını ve il–ilçe seçimi

9 Kasım 2026. Yerel uygulama tamamlandı; tarayıcı bağlantısı bulunmadığından gerçek görsel/mobil kullanıcı kabulü **açık**. IP-38 arama/SEO çalışması bu pakete eklenmedi.

Yönetimde `/yonetim/medya`, `/yonetim/kategoriler`, `/yonetim/koleksiyonlar`, `/yonetim/icerik` ve `/yonetim/icerik/magaza` ekranları kullanılır. Kaynakları değiştirmek için ilgili ürün/içerik yetkisi gerekir.

## Medya kütüphanesi

Tek kütüphanede ızgara/liste, dosya adı/alternatif metin araması, dosya türü, yükleme ayı ve kullanılan/kullanılmayan filtreleri bulunur. Sayfa başına 24 kayıt; kararlı tarih/kimlik sırası. Çoklu yükleme aynı anda en fazla 20 dosyayı sırayla işler; her dosyada ilerleme, hata ve yalnız başarısızları yeniden deneme vardır.

Detayda önizleme, dosya adı, tür, piksel ölçüsü, dosya boyutu, tarih, alternatif metin ve kullanım yerleri gösterilir. JPEG/PNG/WebP, 10 MB, 40 megapiksel, 10.000 piksel kenar ve tek kare sınırları sunucuda denetlenir. Gerçek MIME/çözümleme kontrolünden sonra özgün dosya ve üç güvenli WebP türevi yazılır. İşleme başarısızsa kayıt `error` kalır; hazırmış gibi seçilemez. Önceki yüklemelerde dosya adı kaydedilmediyse ad yeniden uydurulmaz.

Ürün oluşturma, mevcut ürün galerisi, kategori, koleksiyon ve ana sayfa editörleri aynı kütüphaneden seçim yapar. Tek dosyayı yeniden yüklemek gerekmez. Ürüne tekrar bağlama aynı bağı çoğaltmaz; ürün bağını kaldırmak dosyayı veya diğer kullanımlarını bozmaz. Ürün, kategori, koleksiyon, ana sayfa taslağı ve yayın/geçmiş ana sayfa sürümünde kullanılan dosyanın kaldırılması engellenir. Bağlama/kaldırma aynı mağaza kilidiyle sıralanır; yarışta kopuk referans oluşmaz.

Kaldırma kütüphaneden mantıksal kaldırmadır. Kalıcı, değişmez kaynak/türev dosyaları yedek saklama politikasına kadar diskte tutulur; bu paket geri döndürülemez fiziksel disk temizliği yapmaz. Bu davranış detay ekranında açıklanır. Dosya kimliği/metadata yanıtları disk yolu veya depolama referansı içermez; küçük önizlemeler de oturum ve mağaza kapsamındadır.

## Kategori, koleksiyon ve ana sayfa

Taslak/yayın/arşiv, üst menü ve ana sayfa görünürlüğü ayrıdır. Eskiden menü, kategori kutuları ve alt kategori merkezleri `count > 0` ile gizleniyordu. Yayımlanmış boş kategoriler artık ürün sayısı nedeniyle kaybolmaz; doğrudan URL açılır ve gerçek boş ürün durumu gösterilir. Taslak/arşiv ve yayımlanmamış üst kategori korunur.

Koleksiyonlarda da bölüm, menü, ana sayfa, sıra, kapak ve kadraj yönetilir. Başlangıç iki kapaklı yerleşime uygundur; koleksiyon sayısı sabitlenmez. Kategoriler kod değişikliği gerektirmez. Menü alt kategorileri ve mobil menü yönetim verilerinden gelir; uzun menü/kart alanları responsive düzen kullanır. Görsel olarak gerçek cihazda doğrulanmadı.

Ana sayfada gösterilen yayımlanmış kayıtlar sıra/name/id düzeninde otomatik yerleşir. Tasarım editöründe kategori kutuları ve yeni koleksiyon kapakları bölümü seçilip yukarı/aşağı sıralanabilir, taslak önizlenebilir ve ayrı yayınlanır. Açık bölüme konulan kayıt otomatik alanda ikinci kez gösterilmez. Editör, ana sayfa bayrağı kapalı veya kapağı eksik seçimi yayın aşamasında açık hatayla reddeder. Bayrak sonradan kapatılırsa müşteri alanından çıkar.

| Kapak | Oran | Önerilen ölçü | Yayın için alt sınır |
| --- | --- | --- | --- |
| Kategori | 3:4 | 900 × 1200 px | 450 × 600 px |
| Koleksiyon | 16:9 | 1600 × 900 px | 800 × 450 px |

Ana sayfa yayını için kapak ve alternatif metin gerekir. Yatay/dikey %0–100 odak noktası ile kadraj önizlenir; müşteri kartı aynı kadrajı kullanır. Özgün dosya bozulmaz, ürün galerisi otomatik kategori kapağı sayılmaz. Gerçek mağazaya örnek ürün/kategori/koleksiyon eklenmedi.

## İçerik ve sözleşmeler

Yayın sürümü ile `Yayını etkin tut`, `Alt bilgi alanında göster`, `Ödeme adımında göster` seçenekleri ayrıldı. Alt bilgi etiketi ve sırası içerik ekranından yönetilir; eski menü bağlantıları uyumlu okunur. Sayfa/sözleşme footer yerleşimi tek kaynaktan oluşturulur; tema editöründeki sayfa footer bağlantısı görünürlük ayarını aşamaz. Yayını durdurmak sürümleri silmez. Footer varsayılan başlığı, yayımlanmamış taslağın başlığından alınmaz.

Ön bilgilendirme, mesafeli satış ve aydınlatma metinlerinden biri yayında/ödeme görünürlüğünde değilse müşteri arayüzünde açıklama çıkar ve teklif düğmesi kapanır. Sunucu da yeni teklif/siparişi engeller. İki zorunlu teyit korunur; pazarlama izni ayrı ve isteğe bağlıdır. Ek görünür hukuki bilgilendirme ödeme incelemesinde açılabilir. Mevcut siparişlerin değişmez sürüm/metin kopyaları görünürlük değişiminden etkilenmez.

## İl–ilçe seçimi — kullanıcının ek talebi

[TurkiyeAPI il/ilçe kaynağından](https://docs.turkiyeapi.dev/tr/v1/guide/provinces) 9 Kasım'da alınan **81 il / 973 ilçe** yalnız ad/kimlik/üst il ilişkisiyle sürümlü tutulur. [Kaynak, lisans ve güncelleme kaydı](../packages/shipping/src/tr-locations.source.md) veri dosyasının yanındadır. Çalışma anında üçüncü tarafa müşteri adresi gönderilmez ve alışveriş dış servise bağlı kalmaz.

Teslimat, farklı fatura adresi, hesabın kayıtlı adresleri, yönetimin manuel siparişi ve kontrollü adres düzeltmesi aynı bağlı seçim bileşenini kullanır. İl değiştiğinde ilçe temizlenir; önce il seçilir ve yalnız o ile ait ilçeler sunulur. Türkçe/ASCII ve harf farkı desteklenir. Geçersiz eski adres otomatik başka yere çevrilmez; kullanıcıdan yeniden seçim istenir.

Kayıtlı adres, checkout, fatura, kargo uygunluğu ve yönetim sipariş adresi servislerinde de eşleşme denetlenir; HTML kontrolünü aşan API isteği geçersiz eşleşme kaydedemez. Bu, açık adres/bina veya kişinin ikamet doğrulaması değildir.

## Değişiklik ve doğrulama

Şema migration'ı `0029_oval_vin_gonzales.sql` geliştirme ve test DB'lerine uygulandı; eski veriler silinmedi. Yeni görünürlük/kapak alanları, medya metadata/odak/mantıksal kaldırma alanları ve koleksiyon kapağının mağaza kapsamlı FK'si eklendi.

Ana değişiklikler `packages/catalog/src/media-library.ts`, `grouping.ts`, `storefront.ts`, `packages/content/src/service.ts`, `storefront.ts`, `packages/shipping/src/locations.ts`, müşteri/yönetim adres şemaları ve ilgili web editörlerindedir. Yeni testler normal katalog DB, shipping ve web UI test komutlarına eklendi.

Kanıt dosyaları: [otomatik kontroller](../test/ip37/checks.json), [üretim HTTP](../test/ip37/http.json), [durum/temizlik](../test/ip37/state.json). İlgili son toplu koşuda 67 test kaydı başarılı. Önceki 64 kayıt ve ilgili 19/5/3 kayıtlık tekrar koşuları bu sayıya ikinci kez eklenmedi. Yönetim adresi, tek pencerede medya seçimi/kaydırmanın geri gelmesi ve kütüphane + yeni yüklemede ortak 20 görsel sınırı da son koşudadır.

- Gerçek PostgreSQL: boş kategoride dört menü/ana sayfa kombinasyonu, 30'dan fazla kategori, iki koleksiyon, kapak alt sınırları, A/B ve salt okunur rol, tekrar bağlama, kaldır/bağla yarışı, geçmiş kapak koruması, hata kalan dosya, sözleşme bayrakları ve eski kopya.
- Bileşenler: il değişiminde ilçe sıfırlama, eski geçersiz adres, kütüphane ızgara/liste, filtre/sayfa sıfırlama ve ağ hatası; mevcut ürün/sepet/checkout arayüzleri.
- Regresyon: mevcut gruplama, katalog, medya güvenliği, sözleşme, müşteri, kargo ve gerçek checkout/sipariş/stok hattı.
- Son web/katalog/içerik/shipping lint ve ilgili tip kontrolleri, webpack üretim build, yeni build ile 16 HTTP erişim kontrolü, 22 müşteri sayfası ve mevcut katalogdaki 1 ürün sayfası kanıt dosyalarında kayıtlıdır.

Tarayıcı keşfi boş sonuç döndü. Ekran görüntüsü, gerçek mobil/klavye/ekran okuyucu kabulü veya Web Vitals ölçümü yapılmış sayılmaz. IP-30'un önceki kapasite/sağlayıcı açıkları kapanmadı; IP-38'in arama/SEO kapsamı sıradadır.
