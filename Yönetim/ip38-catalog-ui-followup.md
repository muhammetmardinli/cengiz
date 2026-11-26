# IP-38 ek revizyon — Kategori vitrini, yönetim deneyimi ve toplu ürün işlemleri

9 Kasım 2026. Kullanıcının yeni ekran görüntüleri ve ek talepleriyle mevcut mağaza üzerinde yerel revizyon.

## Müşteri mağazası

- Ana sayfaya hero/kayan şerit sonrasında ayrı “Kategoriye göre keşfet” alanı eklendi. Yönetimde yayımlanan, ana sayfa seçimi açık ve kapağı hazır kategoriler burada gerçek ad/kapak/bağlantılarıyla görünür. Kategori yokken alan kaybolmaz; temsili görsel açıkça etiketlenir ve gerçek tüm ürünler/yeni gelenler bağlantıları gösterilir. Kategori veya ürün uydurulmaz. Yapılandırılmış ana sayfanın kategori alanı varsa sırası/başlığı kullanılır.
- İnceleme anında geliştirme kaydındaki “A kategorisi”, ana sayfa/menü seçimleri açık olmasına rağmen **Taslak** durumundadır. Bu nedenle gerçek kategori kartı ve müşteri menüsü dışında kalır. Bu görev kullanıcının yayın durumunu kendiliğinden değiştirmedi; yeni yönetim ekranı sebebi açıkça gösterir. Kategori ve koleksiyonların mevcut yayın/kapak/üst kategori kuralları sürer.
- Headerdaki sabit arama üst sınırı kaldırıldı; arama alanı kullanılabilir genişliği doldurur, hesap/sepet sağa yerleşir. Mobil/tablette menü–logo–arama–hesap–sepet için beş sütun bulunur. Önceki dört sütunda yeni arama ikonu çakışıyordu. Kayan şerit ve 6 saniyelik dalga korundu.
- İletişim tercihleri tek durum kartına dönüştürüldü: açıklama, e-posta, izin rozeti, uygun tek izin/geri çekme eylemi ve ayrı metin bağlantısı. Sipariş bilgilendirmeleri ve kişisel veri talebi ayrı kartlardır. İzin kendiliğinden seçilmez; sunucu yanıtı sonrası yenilenir. Pazarlama metni henüz yayında değilse izin verme eylemi açılmaz; mevcut izni geri çekme kullanılabilir. Hesap gezinmesinde etkin bölüm işaretlidir. Genel iletişim formunun alan/düğme aralıkları da düzenlendi.

## Yönetim

Kategori ve koleksiyonlar için toplam/yayında/ana sayfada özetleri, aranabilir ve yayın durumuyla filtrelenebilir görselli kitaplık, seçili kayıt vurgusu, görünür menü/ana sayfa rozetleri ve uyumlu mobil yerleşim eklendi. Editör genel bilgiler, yayın/yerleşim, kapak, ürün seçimi ve isteğe bağlı SEO alanlarına ayrıldı. Görünürlük seçeneklerinin açıklamaları vardır; taslağın müşteriye görünmeyeceği belirtilir. Kaydetme alanı erişilebilir kalır. Yeni ad girilirken URL önerisi üretilir; mevcut URL kendiliğinden değiştirilmez. Kategori kendi alt kategorisini üst kategori olarak seçemez. Tam kategori yolu ve mağaza/ürün bağlantısı kullanılır. Hazır olmayan/küçük kapak, yayımlanmamış üst kategori ve URL çakışması anlaşılır mesaj verir.

## Toplu seçim ve işlemler

Ürün satırlarından tek tek, sayfadaki tüm ürünler, geçerli filtrelerin **bütün sayfaları** veya filtrelerden bağımsız bütün katalog seçilir. Geniş seçimden satır kutusuyla tek ürün çıkarılabilir. Sayfa/sıralama/boyut değişiminde seçim korunur; filtre değişiminde kapsam temizlenir. Marka, etiket ve stokta/tükenen koşulları mevcut kategori, koleksiyon, durum ve fiyat filtrelerine eklendi. Liste ve toplu seçimin kapsamı aynı sunucu sorgusuyla belirlenir.

İşlemler: yayımla/taslağa al/arşivle, kategoriye ekle/çıkar, elle seçilen koleksiyona ekle/çıkar ve etiket ekle/kaldır. Koşullu koleksiyonun üyeliği kurallardan gelir; bu işlemle değiştirilemez. Stok/fiyat/maliyet veya sipariş geçmişi topluca değiştirilmez. Mevcut diğer kategori bağlantıları, birincil kategori ve koleksiyonun mevcut sırası ekleme sırasında korunur.

Önce **İşlemi önizle**, sonra etkilenecek ürün sayısı/örnekler/eksikler görülerek **N üründe uygula** kullanılır. Sunucu yalnız doğruladığı seçim/sürümler/işlemi uygular; istemci commit sırasında yeni kapsam veya işlem gönderemez. Eksik yayın şartı veya sınır varsa hiçbir ürün değiştirilmez. Ürün sürümü, filtreye giren ürünler veya hedef kategori/koleksiyon değişmişse tekrar önizleme gerekir. Yetki commit sırasında mağaza kilidi içinde tekrar doğrulanır. Başarılı komutun tekrarı kalıcı işlem kaydından aynı sonucu döndürür; ürün sürümü ve kayıtlar ikinci kez artmaz.

Tek işlem en fazla 5.000 ürün; önizleme 10 dakika geçerli ve sunucu sürecinde en fazla 32 taslak tutulur. Önizleme aşamasında süreç yeniden başlarsa tekrar önizleme gerekir; tamamlanmış işlem tekrarı kalıcı kayıttan tanınır. Her değişen ürün ve tamamlanan toplu işlem aynı transaction içinde denetim kaydı bırakır. Yeni DB migration gerekmedi.

## Doğrulama

[Kontrol/kaynak özeti](../test/ip38-followup/checks.json), [HTTP](../test/ip38-followup/http.json), [temizlik/durum](../test/ip38-followup/state.json).

Son toplu koşu **59/59 test kaydı** geçti; Node üst kayıtları sayıya dahildir, tekrarlar ayrıca eklenmez. Gerçek PostgreSQL üzerinde sayfalar arası/koşullu seçim, hariç tutma, atomik yayın engeli, bağlantı/sıra koruması, kalıcı tekrar güvenliği, sahte token, yetki geri çekme, eski kayıt/kapsam ve A/B yalıtımı sınandı. Gerçek oturum/MFA/rol/Origin katalog regresyonuna toplu uç kontrolü eklendi. Yeni arayüz testleri kategori/koleksiyon kayıtlarının strict sözleşmeye uygun kaydını, toplu seçimi/önizleme/commit, iletişim tercihlerinin eylemlerini ve boş kategori keşif alanını denetler. Mevcut katalog, medya, yayın, arama/hareket ve checkout regresyonları dahildir.

Web/katalog/UI lint ve tip kontrolleri geçti. Webpack üretim build **`9zrxovGaXWg5HGMqPkE9_`** geçti ve sunucu bu sürümle yeniden açıldı. **11 HTTP kontrol grubu**, **22 müşteri rotası** ve mevcut katalogdan **2 gerçek ürün sayfası** geçti. İzole bulk test mağazaları kapanışta **0**. Sonuçlar ve kaynak hashleri kanıt dosyasında kayıtlıdır. Yerel Browser keşfi boş döndü; DOM/HTTP kontrolü gerçek piksel/mobil/ekran okuyucu kabulü değildir. Yeni kapasite veya Web Vitals ölçümü yapılmadı; önceki IP-30 ve canlı sağlayıcı/alan adı kabul açıkları sürer. Gerçek mağazaya sentetik veri eklenmedi, yayın tercihleri değiştirilmedi; dış ileti veya ödeme çağrısı yapılmadı.

Yeniden kontrol: katalog paketinin test:db komutu yeni bulk testini, web test:auth-ui komutu yeni katalog UX testini içerir. Çalışan üretim sunucusu için:

```powershell
node scripts/quality/catalog-ux-http.mjs
npx tsx scripts/quality/catalog-ux-state.ts
node apps/web/tests/storefront-live-http.mjs
```

### Ana sayfa ve sosyal iletişim devamı — 14 Kasım 2026

Kapalı kategori kutusu artık otomatik kategori keşif alanını engellemez. Yayın, hazır kapak ve ana sayfada göster koşulları korunur; taslak kategori kendiliğinden yayımlanmaz. Etkin bir yeni gelenler seçkisi tanımlanmamışsa son 30 günde yayımlanan gerçek ürünler en yeni sırasıyla, en çok dört kartla gösterilir. Yeni ürün yoksa bölüm eklenmez. Yapılandırılmış yeni gelenler seçkisinin sıralaması ve tümünü gör hedefi düzeltildi.

Sağ alta sabit WhatsApp simgesi eklendi. Numara yönetimde tanımlıysa wa.me bağlantısını, boşsa Bize ulaşın etiketiyle /destek sayfasını açar. Açık menü, sepet, arama ve ölçüm tercihleri penceresinde gizlenir; mobil satın alma çubuğunun üstünde konumlanır. Alt bilgiye Instagram, Facebook, TikTok ve YouTube SVG simgeleri eklendi. Hesabı eksik simgeler pasiftir; sahte adres yoktur.

İçerik → Mağaza tasarımı (/yonetim/icerik/magaza) içindeki Sosyal medya panelinden platforma ait HTTPS hesap adresleri girilir. WhatsApp numarası aynı ekranın Marka ve görünüm alanındadır. Kaydetme/önizleme/yayın ve audit akışı korunur. İsteğe bağlı socialLinks alanı eski kayıtlarla uyumludur; veritabanı migration gerekmez. Gerçek işletme hesapları uydurulmadı, mevcut kayıtlar değiştirilmedi.

Web ve content TypeScript kontrolleri geçti. Sosyal bağlantı/sözleşme ve mevcut kategori, arama/hareket, canlı mağaza regresyonları: 12/12 geçti. İlk test denemesi Windows sandbox uv_os_get_passwd/ENOMEM hatasıyla başlamadı; izinli tekrar geçti. Yerel workspace bağlantıları çevrimdışı npm install ile onarıldı. Tarayıcıda piksel/mobil incelemesi yapılmadı. Ortam Node 26.13.1; projenin belirttiği Node 24 üzerinde ayrıca kabul yapılmalıdır.

Üretim derlemesi (`npm run build -w @cengiz/web`) başarıyla tamamlandı; kayıt: `test/storefront-build-check.log`. Canlı dağıtım yapılmadı.
