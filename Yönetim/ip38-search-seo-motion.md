# IP-38 — Gelişmiş arama, SEO ve müşteri arayüzü eksikleri

Bu kayıt ilk IP-38 teslimine aittir. Sonraki kullanıcı taleplerinin güncel uygulama/build/kanıtları [ek katalog ve UI revizyonunda](ip38-catalog-ui-followup.md) bulunur; ilk koşunun kayıtları tarihsel kanıt olarak korunur.

9 Kasım 2026. Yerel uygulama; gerçek sağlayıcı/alan adı yayını ve gerçek tarayıcı görsel kabulüyle aynı teslim değildir. Tarayıcı keşfi boş döndüğü için görüntü, gerçek mobil cihaz ve Web Vitals kabulü açık kalır.

## Arama

Müşteri üst araması ve mobil arama penceresi aynı gerçek katalog servisini kullanır. Türkçe I/İ/ı/i, birleşik Unicode, aksan, boşluk ve harf büyüklüğü normalize edilir. Öncelik tam SKU → tam ürün adı → ad öneki → kelime/önek → sınırlı benzerliktir. “trko”, “gomelk”, “elbse” gibi örnekler ve çok kelimeli sorgular test edilir. Yanlış ürün sayfasına otomatik yönlendirme yapılmaz; kullanıcı öneriyi seçer veya sonuçları açar.

SKU ayraçları tolere edilir. Sayısal kod parçalarında bulanık eşleşme yapılmaz; bir rakamı farklı kod, doğru kod gibi sunulmaz. Ürün adı, etkin SKU, marka, etiket, yayımlanmış kategori ve seçenek değerleri aranır. Taslak/arşiv, yayımlanmamış üst kategori veya başka mağaza verisi müşteriye açılmaz. Fiyat, stok ve yayın uygunluğu sonuç verilirken canlı doğrulanır. Öneri başlığı da yalnız görünür sonuçtan alınır.

Yazarken 250 ms bekleme, en fazla 6 öneri, klavye okları/Enter/Escape, combobox/listbox bilgisi, yükleme/boş/hata durumu ve eski yanıtın iptali vardır. Mobil ikon aynı aramayı açar. Sorgu en fazla 80 karakter/8 kelimedir; öneri için en az 2 karakter gerekir. Kamuya açık API ve SSR araması mağaza başına dakikada 600 işlemle sınırlıdır. Uygulama arama metnini müşteri/analitik tablosuna kaydetmez.

PostgreSQL `pg_trgm` GIN indeksi ve mağaza kapsamlı arama belgesi kullanılır. Ürün, etkin SKU/seçenek, kategori ve atama değişiklikleri aynı transaction içinde indeksi günceller; zamanlanmış yeniden indeksleme beklenmez. İndeks için uygulama rolünün yalnız SELECT yetkisi vardır. Aday sayısı 2.000 ile sınırlıdır; sınır aşılırsa sonuçları daraltma mesajı verilir. V1'in 1.000 ürün hedefinde bütün adaylar değerlendirilir.

Migration `0030_lucky_prima.sql`, indeks/tetikleyiciler ve sayfa SEO alanlarını; `0031_search-unicode.sql`, SQL/istemci Unicode normalizasyonunun eşitliğini sağlar. İkisi geliştirme ve test DB'lerine veri silmeden uygulandı. Yeni arama tablosu ürünün mağaza kapsamlı FK'sine bağlıdır; silinen test ürünleri arama belgesi bırakmaz.

## SEO

- Ürün, kategori, koleksiyon, bölüm ve kurumsal sayfada SSR başlık/açıklama, Türkçe dil/locale, canonical, Open Graph ve Twitter alanları üretilir. Eksik özel metin yayımlanmış gerçek içerikten türetilir. Kurumsal sayfanın SEO alanı da değişmez yayın sürümüne dahildir; taslak SEO başlığı/açıklaması genel sayfaya sızmaz.
- Aynı kadın vitrini olan `/kadin`, `/` adresini canonical kullanır. Gerçek sayfalama `?page=2` gibi kendi adresini canonical kullanır. Filtre/sıralama/iç arama ve özel sayfaların indeks politikası ayrıdır. Sonraki sayfa gerçek `href` ile taranabilir; müşteri bağlantısına API'nin kategori/mağaza iç kimlikleri eklenmez. Önceki URL/sayfa yükleme ve geri dönüş davranışı korunur.
- Ürün fiyat/TRY/stok bilgileri Product/Offer işaretlemesinde aynı gerçek kaynaktan gelir. Organization, görünür breadcrumb ile BreadcrumbList ve gerçek ürün listesi için ItemList eklenir. Olmayan puan/yorum, kargo/iade taahhüdü veya fiyat geçerlilik tarihi üretilmez. JSON-LD script'i CSP nonce ve güvenli JSON kaçışı kullanır.
- Sitemap yalnız güncel yayımlanmış, indekslemeye açık canonical adresleri içerir; eski slug, yönetim, hesap, sepet, ödeme, iç arama ve önizleme girmez. Yayımlanmış boş kategori ürün sayısı nedeniyle gizlenmez. Ürün/sayfa/koleksiyon ve mevcut kategori güncelleme tarihleri gerçek alanlarından gelir. Robots gerçek sayfalama sorgularını topluca engellemez; özel rotaları ayırır.
- Ürün/kategori/koleksiyon için kalıcı slug geçmişi korunur. Yönlendirmede geçerli filtreler kaybolmaz; olmayan ürün, aşırı sayfa ve hatalı rota gerçek 404 verir.
- Güvenli WebP türevlerinin gerçek piksel genişlikleri `srcset` içinde kullanılır; aynı boyut iki kez yazılmaz. İlk ürün fotoğrafı öncelikli, diğerleri gecikmeli yüklenir. Ayrı mobil hero varsa `picture` ile tek uygun kaynak istenir. Meta paylaşım görsellerinde gerçek kapak kullanılır.

**İndeksleme yayına bağlıdır:** varsayılan kapalıdır. Yalnız HTTPS ve sunucu ayarı `STOREFRONT_INDEXING=enabled` birlikteyken açılır. Yerel veya HTTPS deneme ortamı kendiliğinden arama motoruna açılmaz. Kapalı ortam sitemap'i boştur ve noindex/robots koruması vardır. Canlı alan adında bilinçli açma, Search Console doğrulaması ve sitemap gönderimi IP-31/33 yayın akışında yapılır; bu görev canlı yayın yapmaz.

`/yonetim/icerik/seo`, yayınlanan içerikte boş/uzun/tekrarlı başlık ve açıklamaları listeler, ilgili kayda bağlar ve indeksleme durumunu gösterir. Bu korumalı ekran `content.publish` yetkisi ister; ilk 2.000 kayıt değerlendirilir. Özel SEO alanının boş olması yayın engeli değildir; güvenli fallback ve uyarı vardır. Ürün, kategori, koleksiyon ve içerik editörlerinde arama görünümü yardımı bulunur.

## Kaybolan/eksik müşteri özelliklerinin karşılaştırması

Karşılaştırma `design müşeri.md` B09/B11/B24/B32 ve IP-26 prototipi ile gerçek mağaza arasında yapıldı.

| Özellik | Bulgu ve uygulama |
| --- | --- |
| Kayan marka şeridi | Gerçek mağazada düz metne dönüştürülmüş ve varsayılan ana sayfadan düşmüştü. Hero altına gerçek kesintisiz şerit getirildi; CMS mesajları aynı bileşeni kullanır. Yönetimde bilinçli kapatılan bölüm zorla açılmaz. |
| Dalga | 16 saniyelik hareket kullanıcı talebiyle 6 saniyeye çekildi; aynı imza canlı mağaza ve prototipte korunur. Yazı/alanlar dalgayla hareket etmez. |
| Hareket denetimi | Başlat/durdur oturumda korunur; şerit ve dalga birlikte uyar. Sekme veya alan görünmüyorsa durur; modal/checkout sırasında durur. Reduced-motion stilinde statiktir. Tek erişilebilir mesaj; görsel tekrarlar aria-hidden. |
| Mobil arama | Gerçek önerilere bağlı ikon/pencere eklendi; masaüstüyle aynı arama, klavye ve hata davranışı. |
| Aktif filtreler | Canlı görünümde eksik seçili filtre etiketleri eklendi. Tekil ve toplu temizleme arama/sıralama bağlamını korur. |
| Kart ikinci fotoğrafı | Yalnız gerçek ikinci hazır görsel varsa, hover/klavye odağında yüklenir ve yumuşak geçer. Yüklenene kadar ilk fotoğraf korunur; olmayan fotoğraf uydurulmaz. |
| Kategori merkezi | Alt kategori kapakları, görünür breadcrumb ve gerçek kategoriden kısa ürün seçkisi tamamlandı. Boş kategori/üst kategori yayın kuralları IP-37 ile uyumludur. |
| Mobil hero | İki CSS ile gizlenen fotoğraf yerine uygun masaüstü/mobil kaynak tek `picture` üzerinden seçilir. |
| Gerçek sepet/hesap/checkout | Önceki sunucu ve ödeme doğrulama kuralları korundu; ilgili regresyonlar tekrar geçti. |
| Prototipteki örnek ticari metin/formlar | Sahte ürün, indirim/kargo vaadi, örnek abonelik veya uydurma iş verisi gerçek mağazaya kopyalanmadı. Gerçek iletişim, sözleşme ve izin kaynakları kullanılır. |

## Ölçüm ve kanıt

[Kontrol özeti](../test/ip38/checks.json), [arama ölçümü](../test/ip38/search-benchmark.json), [derleme yükündeki ayrı ölçüm](../test/ip38/search-benchmark-loaded.json), [sorgu planı](../test/ip38/list-plan.json), [gerçek HTTP](../test/ip38/http.json), [temizlik](../test/ip38/state.json).

Eski geniş liste planı, her ürün için aynı mağazanın medya kayıtlarını tekrar tarıyordu. Test DB istatistikleri değişince fiyat birleşiminde de milyonlarca satırı karşılaştıran kötü plan görüldü ve bir ölçüm zaman aşımına uğradı. Kapak/fiyat uygunluğu ve fiyat–stok erişimi ürün/varyant kimliğine bağlı tekil sorgulara dönüştürüldü; fiyat/stok/yayın şartları gevşetilmedi. Son 1.000 ürün koşusu 6/6 kayıtla 9,7 saniyede geçti. Arama aday/puanlama zamanı, tam sonuç ve 6'lı öneri zamanı ayrı ölçülür. Test DB'sinde 1.000 ürün/999 yayımlanmış ürün; 5 kalite örneği ve her hız türünde 20 örnek vardır. Bu, HTTP/SSR, tarayıcı, Web Vitals veya hosting kapasitesi ölçümü değildir. Son sakin koşuda tam katalog araması p95 **175,3 ms**, en yüksek **189,5 ms**; 6 öneri p95 **65,9 ms**; yalnız indeks/puanlama probu **22,5 ms**, aramasız liste probu **144,3 ms** oldu. Önceki derlemeyle eşzamanlı koşu, son fiyat/stok sorgu düzeltmesinden öncedir; ayrı tarihsel artefakttır, nihai sürümün yük testi sayılmaz.

90 kayıt toplu testte geçti. Son indeksleme/sayfalama düzeltmesinin 5 arayüz/politika kaydı ayrıca geçti; bir yeni senaryo ile 91 farklı test kaydı doğrulandı. Tekrarlar toplamı şişirmez. Mevcut ürün/ilk stok, gruplama, medya, sözleşme, il–ilçe, checkout ve sahiplik regresyonları dahildir. Yeni sayfa SEO sürüm testi taslak sızıntısını denetler.

Web/katalog/içerik ve değişen scriptlerin lint kontrolleri, web/katalog/içerik/DB tipleri ve webpack üretim derlemesi geçti. Son fiyat/stok sorgu düzeltmesinden sonra 6 arama, 13 katalog/medya/yayın ve 13 checkout kaydı yeniden geçti; bunlar 91 farklı kayda tekrar eklenmez. Son build **`WQSp8O46_Su4SEbZx_UMN`** ile site yenilendi: 8 IP-38 HTTP kontrol grubu, 22 müşteri rotası ve mevcut gerçek katalogdan 1 ürün sayfası geçti. Test mağazası kalıntısı **0**, gerçek geliştirme kataloğunda 1 yayımlanmış ürün ve 1 arama belgesi bulunur. HTTP kontrolü gerçek yerel sürümü ve yalnız yerelde `APP_ORIGIN=https://localhost`, `STOREFRONT_INDEXING=enabled` ile açılan kısa ömürlü politika sunucusunu kullanır. Yerel posta/entegrasyon adaptörlerinin localhost koruması değişmedi. İkincisi gerçek DNS/HTTPS dağıtımı veya Search Console kabulü değildir; aynı build'in üretim canonical/sitemap/robots davranışını test eder. Görsel/mobil/screen-reader ve LCP/INP/CLS ölçümü yapılamadı; mevcut IP-30 kabul açıkları bu paketle kapanmış sayılmaz.

## Yeniden kontrol

```powershell
npm.cmd run test:db -w @cengiz/catalog
npm.cmd run test -w @cengiz/content
npm.cmd run test:auth-ui -w @cengiz/web
npm.cmd run test:admin -w @cengiz/web
node scripts/quality/ip38-http.mjs
npx tsx scripts/quality/ip38-state.ts
node scripts/quality/ip38-evidence.mjs
```

Kalite komutları test DB'si kullanır. Gerçek mağazaya sentetik katalog eklenmez, harici alıcıya ileti veya ödeme çağrısı yapılmaz. `test/ip38` kanıtları kaynak/build ile birlikte değerlendirilmelidir.

Birincil teknik dayanaklar: [PostgreSQL trigram indeksleri](https://www.postgresql.org/docs/17/pgtrgm.html), [Unicode normalizasyonu](https://www.postgresql.org/docs/17/functions-string.html), [Google Product](https://developers.google.com/search/docs/appearance/structured-data/product-snippet), [canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [sayfalama](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading), [BreadcrumbList](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb), [Organization](https://developers.google.com/search/docs/appearance/structured-data/organization) ve kurulu Next.js 16.4.3 metadata/sitemap/robots belgeleri.
