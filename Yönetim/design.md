# design.md — E-ticaret yönetici paneli

| Alan | Değer |
| --- | --- |
| Sürüm | 0.1 |
| Tarih | 31 Ekim 2026 |
| Kapsam | Yönetici panelinin görsel düzeni, ekranları, bileşenleri ve etkileşimleri |
| Müşteri mağazası | Kullanıcının talebiyle boş bırakıldı; bu belgede tasarlanmıyor |
| Durum | Geliştirmede kullanılacak ayrıntılı tasarım şartnamesi; çalışan arayüz veya tamamlanmış kullanıcı testi değildir |
| Görsel dayanak | Kullanıcının paylaştığı 1.400 × 900 px yönetim paneli görüntüsü |
| Bağlı belgeler | `intent.md` 1.4, `arch.md` 0.4, `roadmap.md` 1.4; dosyaların güncel içerikleri esas alınır |
| İlk işletme | Türkiye, Türkçe, TRY, bir aktif depo; 500 ürünle başlangıç, 1.000 ürüne büyüme |
| Medya hedefi | Ürün başına ortalama beş kaynak görsel; beş sabit üst sınır değildir |

Görsel referans: [Kullanıcının paylaştığı dashboard](https://chatgpt.com/library?file_id=libfile_b437ed81ae8881918db9119836c9fde3&account_id=personal).

Bu belgeyi uygulayan geliştirici önce 1–8. bölümleri okuyarak ortak çerçeveyi ve ana ekranı kurar. 9–11. bölümler bütün ekranların bileşen sözleşmesidir. 12–23. bölümler modül ekranlarını, 24–31. bölümler durumları, cihaz davranışını, uygulama sınırlarını ve kabul ölçütlerini tanımlar. Belgenin sonundaki müşteri mağazası bölümü bilerek içeriksizdir.

**İçindekiler**

| Konu | Bölümler |
| --- | --- |
| Kapsam, referanstaki her parçanın karşılığı ve görsel dil | [1](#1-tasarımın-amacı-ve-sınırları)–[3](#3-görsel-dil) |
| Ölçüler, renk/yazı değişkenleri ve menü | [4](#4-sayfa-iskeleti-ve-ölçüler)–[6](#6-bilgi-mimarisi-ve-menü) |
| Üst çubuk, arama, bildirim ve genel bakış | [7](#7-ortak-yönetim-çerçevesi)–[8](#8-genel-bakış-ekranı) |
| Ortak bileşen, tablo ve form standardı | [9](#9-ortak-bileşen-sözleşmeleri)–[11](#11-form-standardı) |
| Ürün, görsel, varyant, stok ve CSV | [12](#12-ürün-yönetimi)–[13](#13-stok-kategori-koleksiyon-ve-toplu-aktarım) |
| Sipariş, iade, kampanya, kargo ve finans | [14](#14-sipariş-yönetimi)–[18](#18-ödeme-mutabakat-ve-fatura-ekranları) |
| Müşteri kayıtları, içerik, ayarlar, yetki ve raporlar | [19](#19-müşteri-kayıtları-ve-destek)–[23](#23-analiz-ve-raporlar) |
| Hata durumları, mobil, erişilebilirlik ve performans | [24](#24-bütün-ekranlarda-ortak-durumlar)–[26](#26-performans-ve-veri-yükleme-davranışı) |
| Görev akışları, AI uygulama sözleşmesi ve örnek hesap | [27](#27-uçtan-uca-yönetici-görevleri)–[29](#29-metinler-ve-elle-doğrulanabilir-örnek-veri) |
| Kabul ölçütleri ve açık girdiler | [30](#30-tasarım-kabul-ölçütleri)–[31](#31-uygulama-kararları-ve-açık-girdiler) |

## 1. Tasarımın amacı ve sınırları

Paneli açan işletme sahibi üç şeyi hemen anlayabilmelidir: satışların durumu, bugün yapılması gereken işler ve dikkat isteyen sorunlar. Ürün eklemek, sipariş hazırlamak veya iade incelemek için muhasebe ya da yazılım terimlerini bilmesi gerekmemelidir.

Referansın ana düzeni korunur: koyu sol menü, açık çalışma zemini, beyaz üst çubuk, dört renkli gösterge, altında satış grafiği ve çok satan ürünler. Ayrıntı ekranlarında aynı boşluklar, yazı hiyerarşisi ve işlem dili sürdürülür. Yönetici ana ekranı bağımsız bir vitrin gibi, diğer sayfalar başka bir ürün gibi görünemez.

### 1.1 Bağlayıcı tasarım kararları

1. Masaüstü ana ekranda dört özet kartı bulunur. Normal finans yetkili görünümünde sıraları **Siparişler, Net ürün satışı, İade edilen tutar, Yeni üyeler** olur.
2. Kartlar düz renkli, içerik panelleri beyazdır. Sol menü koyu laciverttir. Büyük gradyanlar, cam yüzeyler, dekoratif ışıklar ve büyük tanıtım başlıkları kullanılmaz.
3. Üst çubukta **Ürün ekle**, genel arama, bildirimler ve kullanıcı menüsü bulunur. Dil alanının görünümü etkin dil sayısına bağlıdır.
4. Ana ekranda grafik ve ürün listesi yan yana; son siparişler ve bekleyen işler alt sıradadır. Üst bölüme bütün raporlar sığdırılmaya çalışılmaz.
5. Her değer tanımlı bir kaynaktan gelir. Bilinmeyen tutar, doğrulanmamış ödeme, ölçülmeyen dönüşüm veya alınmayan ürün puanı gerçekmiş gibi gösterilmez.
6. Referanstaki her görünür bileşenin karşılığı 2. bölümde kayıtlıdır. Kapsam dışı bir özellik, sırf referansta var diye çalışan bir modül gibi sunulmaz.
7. Yönetici işlemlerinde para, stok, yetki ve sipariş kuralları `intent.md` ve `arch.md` ile aynıdır. Görünüm kolaylığı bu kuralları değiştirmez.
8. Müşteri mağazasının sayfa düzeni, alışveriş akışı ve görsel teması bu teslimde açık bırakılır. Yönetim panelindeki içerik araçlarının varlığı müşteri tasarımının tamamlandığı anlamına gelmez.

### 1.2 Belgeler arasındaki ilişki

| Soru | Yetkili belge |
| --- | --- |
| Hangi özellik ilk sürümde gerekli? | `intent.md` |
| İşlem ve veriler nasıl güvenilir yürütülür? | `arch.md` |
| Hangi sırayla geliştirilir, hangi aşamada doğrulanır? | `roadmap.md` |
| Ekran ne gösterir, nerede gösterir, nasıl tepki verir? | Bu belge |
| Hangi senaryo gerçekten çalıştırıldı, sonucu ne? | Geliştirmede tutulacak `test/final.md` |

Çelişki görülürse geliştirici sessizce yeni iş kuralı seçmez; çelişkiyi etkilenen gereksinimle kaydeder. Kullanıcının bu görüşmedeki “müşteri kısmını boş bırak” talebi, önceki tam tasarım kapsamını bu teslim için daraltır. Bu nedenle yol haritasındaki bütün F02 aşaması tamamlandı sayılmaz.

## 2. Referans görselin bileşen karşılıkları

Bu tablo, referansın hangi parçasının neden ve nasıl kullanılacağını açıklar. Görseldeki kişi adları, e-posta adresleri, dolar tutarları, ürünler ve 2019 tarihi geliştirme verisi olarak kopyalanmaz.

| No | Referansta görülen parça | Bu projedeki karşılık ve davranış |
| --- | --- | --- |
| R01 | Tam boy koyu sol sütun | Sabit yönetici navigasyonu; menü uzarsa kendi içinde kayar |
| R02 | Yuvarlatılmış beyaz kutuda marka işareti | İşletme logosu; yüklenmemişse mağaza baş harfleri; orijinal logo taklit edilmez |
| R03 | Sol üstte kişi adı ve e-posta | Mağaza adı ve oturum sahibinin adı/rolü; tam e-posta hesap menüsünde |
| R04 | Yeşil `Upgrade` düğmesi | İlk kurulum sırasında **Kurulumu tamamla**; kurulum bittiğinde **Mağazayı görüntüle**. Ürün sayısına bağlı sahte yükseltme satışı yapılmaz |
| R05 | Home | **Genel bakış** |
| R06 | Transactions ve küçük sayaç | **Ödemeler**; yalnız müdahale bekleyen ödeme/mutabakat sayısı, yetki varsa |
| R07 | Sales ve küçük sayaç | **Siparişler**; hazırlanması gereken sipariş sayısı |
| R08 | Products | **Ürünler**; stok, koleksiyon, kategori ve aktarım alt sayfaları |
| R09 | Members | **Müşteriler**; müşteri, üye ve izin durumları ayrılır |
| R10 | Investment | Bu isimle modül yok. Menünün bu seviyesindeki işlevsel karşılık **İndirimler**; ayrı yatırım/muhasebe sistemi eklenmez |
| R11 | Analysis | **Analiz ve raporlar** |
| R12 | Reporting | Analiz altındaki raporlar ve dışa aktarma; aynı işi yapan iki üst menü açılmaz |
| R13 | Back Accounts | Ödeme ayarlarının içinde **Sağlayıcı ve hesap bilgileri**; panel bir banka ürünü gibi sunulmaz |
| R14 | Admin/HR | **Ekip ve yetkiler**; personel bordrosu veya İK sistemi kapsamda değildir |
| R15 | Beyaz üst çubuk | Bütün yönetim sayfalarında ortak araç alanı |
| R16 | Mavi ikon kutusu ve Add Product | Tek bir **Ürün ekle** düğmesi; ikon da metin de aynı eyleme aittir |
| R17 | Search alanı ve Search düğmesi | **Ürün, sipariş veya müşteri ara**; masaüstünde metinli arama düğmesi korunur |
| R18 | Kırmızı sayaçlı zil | Okunmamış işletme bildirimleri; tıklanınca sağ panel |
| R19 | Bayrak ve ENG seçimi | V1'de sabit **Türkçe** bilgisi. İkinci dil gerçekten etkinleşirse seçim menüsü; bayrak dilin tek göstergesi değildir |
| R20 | Avatar, isim ve açılır ok | Oturum sahibinin hesabı, güvenlik ve çıkış menüsü |
| R21 | Başlık ve breadcrumb | **Genel bakış**, kısa bağlam ve alt sayfalarda kırıntı navigasyonu |
| R22 | Gün/hafta/ay/yıl alanı | **Bugün / Bu hafta / Bu ay / Bu yıl** dönemleri ve özel tarih seçimi |
| R23 | Önceki/sonraki oklar ve tarih | Seçili dönemi kaydırma; özel aralık için eşit uzunlukta kaydırma; gelecek dönem kısıtı açıklanır |
| R24 | Dört canlı renkli KPI kartı | Aynı dört sütun ritmi; bölüm 8.3'teki gerçek göstergeler |
| R25 | Kart içindeki beyaz daire ikon | 44 px ikon alanı; metrik anlamını destekler, ayrı düğme değildir |
| R26 | Kart altındaki küçük grafikler | Kartın metriğiyle aynı kaynaktan dönem eğilimi; erişilebilir metin özeti |
| R27 | Summary panelinin başlığı ve ayırıcı çizgisi | **Satış özeti**; sabit panel başlığı ve ince alt sınır |
| R28 | Summary içindeki dört küçük değer/seçim | Grafik metriğini seçen dört düğme; seçili durum açıkça görünür |
| R29 | Kırmızı/pembe dolgulu büyük çizgi grafik | Aynı grafik alanı; seçili metriğe göre birim; daha ölçülü dolgu ve okunabilir çizgi |
| R30 | Top Selling Products paneli | **Çok satan ürünler**; ilk beş kayıt ve tüm rapora geçiş |
| R31 | Ürün küçük görseli ve açıklama | Kapak görseli, ürün adı, SKU/varyant özeti; sabit ayrılmış görsel alanı |
| R32 | Ürün yanında yıldızlar | V1'de ürün yorumu/puan verisi olmadığı için puan çizilmez; bu satırda satılan adet ve stok bilgisi gösterilir |
| R33 | Sağda ürün tutarı ve Sales metni | Seçili dönemdeki ürün satış tutarı; yanında **Satış tutarı** açıklaması; güncel etiket fiyatıyla karıştırılmaz |
| R34 | Sağ kenarda dört küçük hızlı araç | Aynı görsel ölçüde **Ayarlar, Destek talepleri, Raporlar, Siparişler**; yetkiye göre görünür, dar ekranda tek menü |
| R35 | Sol altta kısmen görünen profil kutusu | Menü altına küçük oturum/yardım alanı; görüntüde kesilen kartın bilinmeyen içeriği varsayılmaz |
| R36 | Sayfanın altında kısmen görünen yeni paneller | Bu projede tanımlı **Son siparişler** ve **Bekleyen işler**; referansta görülmeyen ayrıntılar kopyalandığı iddia edilmez |

Referansta beyaz yazılı sarı/camgöbeği alanların kontrastı aynen alınmaz. Kart renkleri 5. bölümde koyulaştırılmıştır; sarı kartta koyu yazı kullanılır. Böylece yerleşimin karakteri korunurken rakamların okunması sağlanır.

## 3. Görsel dil

### 3.1 Genel görünüm

Panel bir iş uygulaması gibi görünür: solda kararlı bir navigasyon, ortada yoğunluğu kontrollü çalışma alanı, tutarlı başlıklar ve karşılaştırılabilir tablolar. Kullanıcıya sürekli öneri veren bir karşılama alanı veya büyük bir “işini büyüt” afişi bulunmaz.

- Çalışma zemini açık, hafif mavi gri; içerik yüzeyleri beyazdır.
- Kartlarda 6 px, alan ve düğmelerde 4–6 px köşe kullanılır. Logo ve avatar dışında büyük oval kutular kullanılmaz.
- Sınırlar ve boşluklar panel ayrımını sağlar. Her kutuya gölge verilmez.
- Renkli dört gösterge ana ekranın tek geniş renk grubudur. Diğer sayfalarda renk, durum ve eylem için kullanılır.
- Başlıklar kısa ve doğrudandır: “Siparişler”, “Ürün ekle”, “Stok düzelt”. İngilizce ve Türkçe etiketler aynı ekranda karışmaz.
- Her sayfada bir ana eylem öne çıkar. İkincil işlemler ince çerçeveli veya metin düğmesi olur.
- Veri yoğunluğu font küçülterek artırılmaz; gereksiz sütun kaldırılır veya ayrıntıya taşınır.

### 3.2 Kullanılmayacak görsel alışkanlıklar

Tam genişlikte dekoratif gradyan, saydam cam kart, aşırı yuvarlatılmış her bileşen, bütün ekranı kaplayan büyük slogan, üç boyutlu dekoratif ikon, sürekli hareket eden sayaç, sahte aktivite akışı ve veri yokken çizilmiş yükseliş grafiği kullanılmaz. Ekran görüntüsündeki dış şablon markası veya ürün fotoğrafları da tasarım varlığı sayılmaz.

## 4. Sayfa iskeleti ve ölçüler

### 4.1 Masaüstü yerleşimi

| Alan | Ölçü / kural |
| --- | --- |
| Sol menü | 272 px; ekran yüksekliği kadar; içerikten bağımsız dikey kaydırma |
| İçerik dış boşluğu | Sağ/sol 28 px; üstte 20 px; altta 32 px |
| Üst araç çubuğu | 72 px yüksek; 16 px yatay iç boşluk; beyaz yüzey |
| Üst çubuk ile sayfa başlığı | 24 px |
| Başlık satırı | En az 60 px; filtre sararsa yüksekliği büyür |
| Bölümler arası boşluk | 24 px |
| Özet kartları | Dört eşit sütun; araları 24 px; en az 180 px yüksek |
| Grafik / çok satanlar | İki eşit sütun; araları 24 px; başlangıç yüksekliği 420 px |
| Son siparişler / bekleyen işler | Yaklaşık 2:1 oran; içerikle büyüyebilir |
| Panel başlığı | En az 56 px; 20 px yatay iç boşluk; alt sınır |
| Panel içerik boşluğu | Varsayılan 20 px; tablo tam genişlikteyse hücre boşluğu uygulanır |
| Çalışma alanı üst sınırı | 1.600 px; daha geniş alanda içerik ortalanır, sol menü yerinde kalır |

1.400 px genişlikte hesap: `1.400 − 272 − 2 × 28 = 1.072 px` kullanılabilir içerik. Dört kartın her biri `(1.072 − 3 × 24) / 4 = 250 px` olur. Yan yana iki panel yaklaşık 524 px genişliğindedir. Bu oranlar referansın sıkı ama ferah düzenini hedefler.

Kart ve panel boyları içerik kesilerek eşitlenmez. Uzun Türkçe metin iki satıra çıkabilir; alt grafik hizası korunur. Verinin sığmadığı yerde rakam 10 px'e küçültülmez; hassas tutar ayrıntısı ve kontrollü kısaltma uygulanır.

### 4.2 Sayfa kaydırma ve sabit alanlar

- Sol menü masaüstünde sabittir. Üst çubuk içerik alanında yapışkan konumdadır; veri panelleri onun altında kayar.
- Formun kaydetme alanı masaüstünde üst başlığa veya alt sabit işlem alanına yerleşir. İki ayrı aktif “Kaydet” alanı aynı anda kullanılmaz.
- Mobilde sabit alt işlem alanı cihaz güvenli boşluğunu hesaba katar; son alanın üstünü kapatmaz.
- Açık modalda arka plan kaymaz. İçeriği uzun modal kendi içinde kayar; başlık ve ana eyleme erişim korunur.
- Sabit üst çubuk ve tablo başlığı aynı dikey konuma yerleştirilmez. Tablo başlığı varsa üst çubuğun altında kalır.

### 4.3 Katman sırası

| Katman | Sıra |
| --- | ---: |
| Normal içerik | 0 |
| Yapışkan tablo başlığı | 10 |
| Masaüstü sol menü ve üst çubuk | 20 |
| Açılır menü / tooltip | 30 |
| Mobil menü örtüsü | 40 |
| Sağ ayrıntı paneli ve örtüsü | 50 |
| Modal ve örtüsü | 60 |
| Toast duyurusu | 70 |

Bir modalın içindeki seçim menüsü modalın üstünde açılabilmelidir. Toast kritik modal düğmelerini kapatmaz. Bu değerler tek ortak token kaynağından kullanılır.

## 5. Tasarım değişkenleri

### 5.1 Renkler

| Token | Değer | Kullanım |
| --- | --- | --- |
| `color.canvas` | `#EDF1F8` | Ana zemin |
| `color.surface` | `#FFFFFF` | Panel, tablo, üst çubuk |
| `color.surfaceMuted` | `#F5F7FB` | Seçili olmayan alt alan, tablo başlığı |
| `color.sidebar` | `#0C1929` | Sol menü zemini |
| `color.sidebarText` | `#D8E2EF` | Pasif menü yazısı |
| `color.sidebarActive` | `#17324E` | Seçili menü yüzeyi |
| `color.primary` | `#1463F3` | Ana eylem ve mavi gösterge |
| `color.primaryHover` | `#0E50CE` | Ana eylem hover |
| `color.primaryPressed` | `#103FA0` | Ana eylem basılı |
| `color.primarySoft` | `#EAF1FF` | Seçili filtre ve hafif vurgu |
| `color.text` | `#142238` | Başlık ve temel metin |
| `color.textMuted` | `#526174` | Yardım ve ikincil veri |
| `color.border` | `#DCE3ED` | Yapısal ayırıcı; tek başına form sınırı değil |
| `color.controlBorder` | `#7C899D` | Girdi, seçim ve checkbox sınırı |
| `color.focus` | `#174FD1` | Görünür klavye odağı |
| `color.success` / `successSoft` | `#146C43` / `#E8F5ED` | Doğrulanmış başarı |
| `color.warning` / `warningSoft` | `#8A4B00` / `#FFF3D9` | Bekleyen veya inceleme gereken durum |
| `color.danger` / `dangerSoft` | `#B42318` / `#FDECEA` | Hata ve tehlikeli eylem |
| `color.info` / `infoSoft` | `#1D4ED8` / `#EAF1FF` | Bilgilendirme |
| `color.neutral` / `neutralSoft` | `#475569` / `#EEF2F6` | Taslak, arşiv ve pasif durum |
| `color.kpiOrders` | `#087D95` | Sipariş kartı; beyaz yazı |
| `color.kpiSales` | `#14804A` | Satış kartı; beyaz yazı |
| `color.kpiRefunds` | `#1463F3` | İade kartı; beyaz yazı |
| `color.kpiMembers` | `#F4B400` | Üye kartı; `color.text` yazı |
| `color.chartSales` | `#E64C64` | Satış çizgisi; alan dolgusu yaklaşık %12 |

Seçilen düz renklerde beyaz/sipariş kartı yaklaşık 4,80:1, beyaz/satış kartı 4,98:1, beyaz/mavi kart 5,11:1 ve koyu yazı/sarı kart 8,65:1 hesaplanmıştır. Bunlar yalnız belirtilen iki rengin kontrast kontrolüdür; çalışan ürün için erişilebilirlik testi yerine geçmez. Grafik dolgusuna küçük yazı konmaz. Daha açık yardımcı yazı üretmek için kart metnine rastgele düşük opaklık verilmez.

### 5.2 Yazı sistemi

Birincil yazı ailesi **Inter**; yerel font dosyası sağlanamazsa `system-ui, -apple-system, "Segoe UI", sans-serif`. Türkçe karakterler bütün ağırlıklarda kontrol edilir. Geliştirme için zorunlu haricî font aboneliği yoktur.

| Kullanım | Boyut / satır yüksekliği | Ağırlık |
| --- | --- | --- |
| Sayfa başlığı | 24 / 32 px | 600 |
| Ayrıntı başlığı | 20 / 28 px | 600 |
| Panel başlığı | 16 / 24 px | 600 |
| Temel metin ve form | 14 / 22 px | 400 |
| Menü / düğme | 14 / 20 px | 500–600 |
| Küçük açıklama | 12 / 18 px | 400 |
| KPI rakamı | 32 / 40 px | 700 |
| KPI etiketi | 13 / 20 px | 500 |
| Tablo rakamı | 14 / 20 px | 500; tabular rakam |

Gövde metni 12 px'e indirilmez. Mobil form girdileri en az 16 px yazı kullanır. Büyük harfler yalnız kısa bölüm ayracı için kullanılabilir; bütün menü ve kart başlıkları büyük harf yapılmaz. Tutar ve adetler `font-variant-numeric: tabular-nums` ile hizalanır.

### 5.3 Boşluk, ölçü, sınır ve hareket

| Grup | Değerler |
| --- | --- |
| Boşluk ölçeği | 4, 8, 12, 16, 20, 24, 28, 32, 40, 48 px |
| Köşe | Girdi 4 px; düğme 6 px; kart/panel 6 px; avatar daire |
| Ana kontrol yüksekliği | 40 px; dokunmatik kullanımda 44 px |
| İkon | Menü 20 px; düğme 16–18 px; kart 22 px |
| İkon düğmesi | Masaüstü en az 36 × 36 px; dokunmatik 44 × 44 px |
| Satır | Yoğun olmayan tabloda 60–64 px; görselsiz tabloda en az 48 px |
| Sınır | 1 px; odak 2 px ve 2 px boşluk |
| Gölge | Normal panelde yok; üstte açılan menü/drawer için hafif ve tek tip |
| Geçiş | Renk/örtü için 120–180 ms; veri grafiğinde giriş animasyonu gerekmez |

İkonlar tek çizgi ailesinden gelir; aynı menüde dolu, çizgisel ve emoji ikon karışmaz. `prefers-reduced-motion` etkinse yer değiştirme animasyonları kaldırılır. Rakamlar sıfırdan sayarak yükseltilmez.

## 6. Bilgi mimarisi ve menü

### 6.1 Menü sırası

Üst seviyede görev adları görünür. Gruplar ince başlık/boşlukla ayrılır; menü aynı anda on beş açık alt listeye dönüşmez. Alt menü yalnız seçili grup veya kullanıcının açtığı grup için görünür.

| Sıra | Menü | Alt sayfalar | Sayaç |
| --- | --- | --- | --- |
| 1 | Genel bakış | Ana ekran | Yok |
| 2 | Siparişler | Tüm siparişler, iadeler, gönderiler | Hazırlanacak siparişler |
| 3 | Ürünler | Tüm ürünler, stok, kategoriler, koleksiyonlar, medya, içe/dışa aktarma | Kritik stok, yalnız küçük alt etiket |
| 4 | Müşteriler | Müşteriler, segmentler, destek talepleri | Açık destek talepleri alt sayfada |
| 5 | İndirimler | Kampanyalar, kuponlar | Yok |
| 6 | Analiz ve raporlar | Satış, ürün, müşteri, kampanya, operasyon, aktarım işleri | Yok |
| 7 | İçerik | Sayfalar, menüler, mağaza alanları, sözleşmeler, SEO | Yayın hatası varsa alt sayfada |
| 8 | Ödemeler ve faturalar | Ödemeler, para iadeleri, mutabakat, faturalar | Çözülmemiş finansal işlem |
| 9 | Ayarlar | Mağaza, kargo, entegrasyonlar, bildirimler, ekip, güvenlik, işlem geçmişi, sistem durumu | Kritik bağlantı sorunu varsa nokta + erişilebilir açıklama |

“Satışlar” ve “Siparişler” aynı işi yapan iki ayrı liste olmaz. Kargo operasyonu Siparişler altında; taşıyıcı ayarı Ayarlar altında bulunur. Finansal para iadesi ile fiziksel ürün iadesi farklı kayıtlardır; iki ekrandan birbirine bağlantı verilir.

### 6.2 Menü etkileşimi

- Aktif satırda daha açık lacivert yüzey, sol tarafta 3 px mavi işaret ve beyaz metin bulunur. Yalnız ikon rengi değiştirilmez.
- Sayaçlar küçük, okunur ve tek amaca bağlıdır. `0` sayacı gösterilmez; 99 üzerinde `99+`, ayrıntıda gerçek sayı vardır.
- Sayaç “bütün siparişler” gibi sürekli büyüyen toplamı değil, müdahale gerektiren işi sayar.
- Menüdeki hazırlanacak iş sayısı tüm güncel işleri kapsar; dashboard tarih filtresinden bağımsız olduğu yardım metninde belirtilir.
- Yetkisiz sayfa menüde bulunmaz. Sunucu aynı sayfa/API yetkisini ayrıca uygular.
- Daraltılmış menüde ikonun erişilebilir adı ve odakta açılan etiketi vardır. Sayaç etiketi ikonun anlamını ezmez.
- Mağaza değiştirme seçicisi V1'de yoktur; her kurulum tek işletmedir.

### 6.3 Mantıksal sayfa adresleri

Aşağıdaki `/admin` yolu geliştirme belgesinde kullanılan mantıksal önektir. Üretimde işletmeye özel giriş adresi yapılandırılabilir; bu değişiklik yetkilendirmenin yerine geçmez. URL'de müşteri adı, e-posta, telefon veya adres taşınmaz. Kayıt kimlikleri tahmin edilemez olsa da erişim kontrolü zorunludur.

| Adres | Ekran |
| --- | --- |
| `/admin` | Genel bakış |
| `/admin/products`, `/admin/products/new`, `/admin/products/:id` | Ürün listesi ve düzenleme |
| `/admin/inventory` | Stok ve hareketler |
| `/admin/categories`, `/admin/collections` | Kategori ve koleksiyonlar |
| `/admin/media`, `/admin/imports` | Medya ve aktarım işleri |
| `/admin/orders`, `/admin/orders/:id` | Siparişler ve ayrıntı |
| `/admin/returns`, `/admin/returns/:id` | Fiziksel iade süreci |
| `/admin/shipments` | Paket ve gönderiler |
| `/admin/customers`, `/admin/customers/:id` | Müşteriler |
| `/admin/support`, `/admin/support/:id` | Destek talepleri |
| `/admin/promotions`, `/admin/promotions/:id` | Kampanya ve kuponlar |
| `/admin/reports` | Raporlar |
| `/admin/payments`, `/admin/refunds`, `/admin/reconciliation` | Tahsilat, para iadesi ve mutabakat |
| `/admin/invoices` | Fatura durumu ve belge referansı |
| `/admin/content`, `/admin/legal`, `/admin/seo` | İçerik, sözleşme ve SEO |
| `/admin/settings` | Ayarlar başlangıcı |
| `/admin/settings/team`, `/admin/settings/security` | Ekip ve güvenlik |
| `/admin/settings/integrations`, `/admin/settings/system` | Bağlantılar ve sistem durumu |
| `/admin/audit` | Yetkili işlem geçmişi |

Liste filtreleri ve sıralama URL'de tutulabilir; kişisel veri içeren serbest arama metni URL'ye yazılmaz. Geri dönüldüğünde liste filtresi, sayfa ve mümkünse kaydırma yeri korunur. Hassas olmayan kayıt numarasıyla arama bağlamı taşınabilir; kişisel veri içeren aramalar korumalı oturum durumunda tutulur ve oturum sonunda temizlenir.

## 7. Ortak yönetim çerçevesi

### 7.1 Sol üst mağaza alanı

Üstte 56 × 56 px logo, altında mağaza adı ve daha küçük oturum bilgisi bulunur. Mağaza adı iki satırı aşarsa kesilir; tam ad odak/hover ile okunabilir. Logo yokken kırık görsel simgesi yerine baş harfler kullanılır. Tıklanabilir logo genel bakışa gider.

Referanstaki geniş yeşil düğme 40 px yükseklikte korunur. İlk kurulumda “Kurulumu tamamla · 3/6” gibi doğrulanmış ilerleme gösterebilir. Maddeler firma bilgileri, ödeme, e-posta, kargo yöntemi, yasal içerik ve yayın kontrolüdür. Geliştiriciye ait teknik ayrıntılar mağaza sahibinin bu listesini doldurmaz. Kurulum tamamlandığında düğme “Mağazayı görüntüle” olur; yeni sekmede açılacağı erişilebilir adda belirtilir.

### 7.2 Üst çubuk

Masaüstü sırası: **Ürün ekle → genel arama → esnek boşluk → bildirim → dil bilgisi → kullanıcı**. Ürün oluşturma yetkisi yoksa düğme gösterilmez; arama alanı yerini kullanır. Sayfanın kendi ana eylemi ayrıca başlıkta olabilir; üstteki hızlı ürün ekleme diğer sayfanın ana eylemi gibi vurgulanmaz.

Genel arama varsayılan 360–440 px genişliktedir; üst çubuğun kalan alanına göre küçülür. En dar masaüstü görünümde dil bilgisi ve kullanıcı soyadı kısalabilir; düğme ve zil üst üste binmez. Mobilde menü açma, sayfa bağlamı, arama ikonu, zil ve avatar bulunur. “Ürün ekle” mobilde sayfa eylem menüsüne taşınır.

### 7.3 Genel arama

| Özellik | Davranış |
| --- | --- |
| Etiket | Ekran okuyucu için “Panelde ara”; görünür yer tutucu “Ürün, sipariş veya müşteri ara” |
| Başlatma | İki karakterden sonra yaklaşık 300 ms bekleme; Enter veya Ara düğmesiyle anında |
| Alanlar | Ürün adı/SKU, sipariş no; müşteri adı/e-posta yalnız ilgili yetkiyle |
| Öncelik | Tam sipariş no/SKU eşleşmesi önce; ardından türlere ayrılmış sonuçlar |
| Sonuç sınırı | Tür başına en çok 5 önizleme; “Tüm sonuçları gör” |
| Sonuç satırı | Tür ikonu, kısa başlık, gerekli tek bağlam; adres/telefon dökümü yok |
| Klavye | Aşağı/yukarı, Enter, Escape; odak arama alanına döner |
| Eski yanıt | Önceki aramanın geç yanıtı yeni sorguyu ezmez |
| Veri koruma | Arama metni analitik/günlük yüküne ve URL'ye ham olarak yazılmaz |
| Sonuç yok | “Bu aramayla eşleşen kayıt bulunamadı.”; arama metni korunur |

Arama sonucuna geçiş yetkiyi yeniden kontrol eder. Kullanıcıya genel aramada gösterilmeyen finansal alanlar önizleme yanıtında da bulunmaz. Mobil arama ayrı tam ekran panel olarak açılır; müşteri ekran tasarımından bağımsızdır.

### 7.4 Bildirimler

Zile basıldığında masaüstünde 400 px sağ panel açılır. Başlık “Bildirimler”; sekmeler “Okunmamış” ve “Tümü”; her satırda durum ikonu, başlık, tek cümle açıklama, zaman ve ilgili kayda geçiş bulunur.

Örnek başlıklar: “Bir ödeme sonucu incelenmeli”, “3 ürün kritik stokta”, “E-posta gönderimi başarısız”, “Ürün aktarımı tamamlandı”. Sayaç bildirim sayısını gösterir; etkilenen toplam sipariş sayısıyla aynı şey değildir. Bildirimi okundu yapmak asıl işin çözüldüğü anlamına gelmez. Çözülmemiş sorun, Bekleyen işler alanında kalır.

Yeni bildirim, odağı çalmaz ve ses çalmaz. Aynı hata kontrolsüz tekrarlarla yüzlerce satır üretmez. Bildirim açılışında bütün geçmiş indirilmez; sayfalı yüklenir. Kullanıcı kendi rolüne ait bildirimleri görür.

### 7.5 Kullanıcı ve dil alanı

Kullanıcı menüsü: ad/rol, “Hesabım”, “Güvenlik ve oturumlar”, “Yardım”, “Çıkış yap”. Yetkisi varsa mağaza ayarlarına kısa bağlantı eklenebilir. Profil resmi isteğe bağlıdır; yoksa baş harf kullanılır. Referanstaki kişinin fotoğrafı kullanılmaz.

V1 tek dilli olduğundan dil alanı seçim varmış gibi ok taşımaz. “Türkçe” ve dünya/dil ikonu yeterlidir. İkinci dil eklendiğinde seçili dil metinle gösterilir; arayüz dili değişmesi satış para birimini değiştirmez. Bu teslimde kur, ülke veya mağaza seçicisi eklenmez.

### 7.6 Sağ hızlı araçlar ve yardım

Referanstaki dört küçük araç masaüstünde ana içeriğin sağında ayrılmış 40 px bir şeritte veya içerik dış boşluğu yeterliyse kenarda bulunabilir. Tabloyu, tutarı, kaydetme düğmesini veya grafiği örtemez. 1.400 px referans genişliğinde gerekirse bu araçlar üst çubukta tek “Hızlı erişim” menüsüne alınır; içerik genişliği daraltılarak grafik okunmaz hale getirilmez.

Her aracın tooltip'i ve erişilebilir adı vardır: Ayarlar, Destek talepleri, Raporlar, Siparişler. Destek aracı işletmenin müşteri taleplerine gider; tanımlanmamış bir geliştirici sohbeti başlatmaz. Dört farklı bağımsız kayan pencere aynı anda açılmaz.

## 8. Genel bakış ekranı

### 8.1 İçerik sırası

1. Sayfa başlığı ve tarih aralığı.
2. Dört özet kartı.
3. Satış özeti ve Çok satan ürünler.
4. Son siparişler ve Bekleyen işler.
5. Yetkili kullanıcı için kompakt bağlantı/sistem özeti; yalnız dikkat gerekiyorsa görünür.

Başlık **Genel bakış**; alt metin “Mağazanızın satış ve operasyon özeti.” olabilir. Bu metin bir kez görünür. Sayfada ayrıca büyük bir karşılama paragrafı bulunmaz. İlk ekran yüksekliğinde kartlar ve iki ana panelin önemli kısmı görülebilmelidir; tam ekran büyüklüğü zorunlu grafikler kullanılmaz.

### 8.2 Tarih ve karşılaştırma

- Varsayılan dönem **Bu ay**. Başlangıç işletme saat diliminde ayın ilk günü; bitiş sunucunun geçerli zamanıdır.
- Hızlı seçenekler **Bugün, Bu hafta, Bu ay, Bu yıl**; ayrıca özel aralık. Hafta pazartesi başlar.
- Seçili aralık açıkça yazılır: “1–31 Ekim 2026”. Devam eden aralıkta “Bugün 14.32'ye kadar” gibi veri kesim zamanı görünür.
- Saat dilimi **Europe/Istanbul**; kısa gösterim “Türkiye saati”. UTC tarihi kullanıcıya yerel tarih diye gösterilmez.
- Uygulama aralıkları başlangıç dahil, bitiş hariç değerlendirir. Seçilen son günün tamamı istenirse takip eden günün başlangıcı bitiş olur.
- Karşılaştırma varsayılan olarak **önceki eşit süre**dir: `[başlangıç − süre, başlangıç)`. Devam eden gün/ay bütün tamamlanmış önceki dönemle karşılaştırılmaz. Gerçek karşılaştırma aralığı yardım metninde görünür.
- Oklar Bugün'de bir gün, Bu hafta'da bir hafta, Bu ay'da takvim ayı, Bu yıl'da takvim yılı kaydırır. Özel aralıkta seçili süre kadar kaydırır. Karşılaştırma aralığı ile okla seçilen takvim dönemi aynı kavram değildir.
- Tamamı gelecekte olan dönem seçilemez; sonraki ok devre dışıdır ve nedeni erişilebilir açıklamada bulunur.
- Bütün finansal kartlar, grafik, son dönem sipariş listesi ve çok satanlar aynı veri kesim zamanı/aralık bağlamını kullanır. Güncel bekleyen işler ayrı etiketlidir.
- Tarih değişince önceki rakamlar yeni döneme aitmiş gibi bırakılmaz. İlgili alanlar yenileniyor durumu gösterir; eski veri korunursa üzerinde eski aralık ve “Güncelleniyor” etiketi kalır.
- Tarih kontrolü ana ekranda yatay kaymaya neden olmaz. Dar görünümde başlığın alt satırına taşınır.

### 8.3 Dört gösterge kartı

Her kartta sıralama: metrik etiketi, büyük değer, karşılaştırma açıklaması, alt eğilim grafiği. İkon sağ üstte 44 px daire içindedir. Kartta tek gezinme hedefi vardır; bütün kutunun üstüne belirsiz bir tıklama katmanı konmaz. Başlık/değer bağlantısı klavyeyle erişilebilir; diğer içerik aynı metriği açıklar.

| Kart | Tanım | Ayrıntı hedefi |
| --- | --- | --- |
| Siparişler | Seçili aralıkta oluşturulmuş gerçek sipariş sayısı. Taslak ve testler hariç; ödeme bekleyen ve sonradan iptal edilenler dahil | Aynı oluşturulma dönemiyle Siparişler |
| Net ürün satışı | Dönemde doğrulanmış ürün satışları, ürün/sipariş indirimleri düşülmüş ve vergi/kargo hariç; dönem içinde doğrulanmış ürün bedeli iadeleri düşülür | Satış raporu, aynı olay tarihi esası |
| İade edilen tutar | Seçili dönemde sağlayıcı sonucu doğrulanmış para iadeleri toplamı; iade edilen vergi/kargo dahilse bunlar da tutardadır | Para iadeleri; yalnız doğrulanmışlar |
| Yeni üyeler | Üyeliği seçili dönemde ilk kez etkinleşmiş/doğrulanmış müşteri sayısı; misafir, personel ve yalnız adminin açtığı doğrulanmamış müşteri kaydı hariç | Aynı üyelik etkinleşme dönemiyle müşteriler |

**Net ürün satışı hesabı:** Satışın zamanı ilk geçerli ödeme doğrulamasıdır; iadenin zamanı iadenin doğrulanmasıdır. Tekrarlanan sağlayıcı bildirimi satışı ikinci kez üretmez. Ekimdeki bir iade eylülde yapılmış satışa ait olabilir; bu nedenle ekim net satışı negatif çıkabilir. Değer sıfıra kırpılmaz. Sipariş satırının tarihsel indirim/vergi dağılımı kullanılır; bugünkü ürün fiyatından hesaplanmaz.

**Tutar ayrımı:** Net ürün satışı ile İade edilen tutar doğrudan birbirinden çıkarılacak iki eş tutar değildir; biri vergi/kargo hariç ürün ölçüsüdür, diğeri toplam para çıkışıdır. Tooltip ve rapor dökümü bu farkı açıklar. Bankaya geçen para ve kâr bu kartlardan türetilmez. Referanstaki “Total expense” alanı, gider kaynağı bulunmadığı için toplam işletme gideri olarak gösterilmez.

**Yeni üye kaynağı:** Üyelik etkinleşme zamanı alanı yoksa geliştirici önce veri sözleşmesine ekler veya kararı kaydeder; `CustomerProfile.created_at` ile sessizce eşitlemez. E-posta doğrulama ve güvenilir Google girişi için aynı üyelik tanımı uygulanır. Telefon doğrulaması aranmaz.

### 8.4 Karşılaştırma ve küçük grafikler

| Durum | Gösterim |
| --- | --- |
| Önceki değer pozitif | `(yeni − önceki) / önceki × 100`; bir ondalık, dönem açıklaması |
| Önceki ve yeni sıfır | “Değişim yok”; yüzde işareti zorunlu değil |
| Önceki sıfır, yeni pozitif | “Önceki dönemde kayıt yok”; sonsuz veya %100 yazılmaz |
| Negatif net satış veya işaret değiştiren tutar | Yüzde yerine mutlak TL farkı; karşılaştırma temeli açıklanır |
| Önceki dönem eksik | “Karşılaştırma verisi eksik” |
| Metrik verisi alınamadı | “—” ve “Veri alınamadı”; sıfır gösterilmez |

Sipariş/üye artışı otomatik iyi, iade artışı otomatik kötü ilan edilmez. Ok yönü değişimi gösterir; “başarı” veya “zarar” hükmü verilmez. Kart renginin kendisi de performansa göre her yenilemede değişmez.

Küçük grafik ilgili kartın aynı metriğini ve aynı kovalarını kullanır. Referanstaki alan/sütun/çizgi çeşitliliği kullanılabilir: sipariş alan, satış sütun, iade çizgi, üye sütun. Noktalar dekoratif üretilmez. En fazla yaklaşık 30 görünür nokta hedeflenir; uzun dönemler haftalık/aylık toplanır. Bu grafikler ayrı tab odağı almaz; kart için kısa dönem özeti erişilebilir metinde bulunur.

### 8.5 Satış özeti paneli

Panel başlığı solda, “Raporu aç” bağlantısı sağdadır. Altında dört metrik seçimi bulunur:

| Seçim | Üstteki değer ve grafik birimi |
| --- | --- |
| Net ürün satışı | Bölüm 8.3 tanımıyla TRY |
| Ödenen sipariş | İlk geçerli ödeme doğrulaması dönemde olan benzersiz sipariş; adet |
| Ortalama sipariş | Dönemde ilk kez ödenen siparişlerin indirim sonrası, vergi/kargo hariç ve iade öncesi ürün tutarı / bu siparişlerin sayısı; TRY |
| İade edilen tutar | Doğrulanmış toplam para iadesi; TRY |

Ortalama siparişin paydası sıfırsa “—” ve “Ödenmiş sipariş yok” yazılır. Seçili dönem iadesini rastgele paydanın içinden çıkarmakla ortalama değiştirilmez. Ortalama sipariş grafiği toplamların ortalamasıyla değil, her kovanın kendi tutar/adediyle hesaplanır.

Seçili metrik açık mavi yüzey, alt işaret ve `aria-pressed`/uygun sekme semantiğiyle gösterilir. Metrik değişimi tarih aralığını değiştirmez. Grafik birimi, tooltip ve yardımcı tablo birlikte güncellenir.

Grafik kuralları:

- Referanstaki alan grafiği görünümü korunur; 2 px çizgi, hafif dolgu ve en fazla 5–6 yatay kılavuz kullanılır.
- Para ekseninde okunur `₺10 bin` gibi kısaltma olabilir; tooltip ve tablo kesin tutarı verir.
- X ekseni seçili dönem uzunluğuna göre saat/gün/hafta/aydır; bütün tarih etiketleri üst üste basılmaz.
- Önceki dönem açılırsa kesik çizgi ve açık metin etiketiyle ayrılır; yalnız renk kullanılmaz.
- Tam ve gerçek sıfırlar çizilebilir. Ölçülemeyen aralık boşluk olarak gösterilir; sıfıra bağlanmaz.
- Negatif net satışta sıfır ekseni görünür; eksen negatif değeri gizlemez.
- Düz çizgiyle veri noktalarını bağlamak varsayılandır. Tepe/dip üreten aşırı yumuşatma kullanılmaz.
- “Verileri tablo olarak göster” seçeneği tarih/değer tablosu açar; grafiğe hover edemeyen kullanıcı da tam değerlere ulaşır.
- Hata bu panelde gösterilir; diğer çalışan paneller boşaltılmaz.

### 8.6 Çok satan ürünler

Varsayılan ilk beş ürün, seçili dönemde ilk kez doğrulanmış ödemeye bağlı **satılan adede** göre azalan sıralanır. Eşitlikte aynı tanımlı satış tutarı, sonra kararlı ürün kimliği kullanılır. Liste satış liderliğini gösterir; fiziksel iadeler ve para iadeleri ayrıntılı ürün raporunda ayrıca gösterilir. Bu sıralama “iade sonrası net adet” diye etiketlenmez.

Satır düzeni: 56 × 56 px kapak → ürün adı ve kısa SKU/varyant özeti → “12 adet · 8 kullanılabilir” → sağda “₺4.320,00” ve “Satış tutarı”. Tutar dönemdeki indirim sonrası, vergi/kargo hariç ürün satışıdır; güncel birim fiyat değildir. Ürün görseli `contain` ile gösterilir; farklı en/boy oranları satır yüksekliğini değiştirmez.

Uzun ad iki satırla sınırlanabilir; tam ad bağlantının erişilebilir adında bulunur. Varyant ayrıntısı ürün raporunda açılır. Arşivlenmiş ama dönemde satılmış ürün listeden silinmez; tarihsel ad ve “Arşiv” etiketi kullanılabilir. Ürün kaydı artık yoksa sipariş anlık kopyasıyla anlamlı tarihsel satır gösterilir.

Ürün puanı ve yıldızlar yoktur. Puanlama sonradan açılırsa gerçek ortalama ve değerlendirme sayısı olmadan yıldız çizilmez. Hiç satış yoksa “Bu dönemde ödenmiş ürün satışı yok” yazılır; katalogdaki rastgele ürünler çok satanmış gibi dizilmez.

### 8.7 Son siparişler

Seçili aralıkta oluşturulmuş son 5–8 sipariş gösterilir. Sütunlar: sipariş no, saat/tarih, müşteri veya Misafir, ödeme durumu, hazırlama durumu, toplam. Genişliği yetmezse müşteri ve tarih aynı hücrede iki satır olabilir. Yetkisi olmayan kişi müşteri adını veya tutarı almaz.

“Tüm siparişler” bağlantısı dönem filtresini taşır. Satırdaki sipariş numarası ayrıntıyı açar; satır içindeki diğer bağlantı ve checkbox ile çakışan bütün satır tıklaması kurulmaz. Bekleyen ödeme sarı, doğrulanmış ödeme yeşil; hazırlama ayrı etikettir.

### 8.8 Bekleyen işler

Bu panel başlığında **Güncel işler · tarih filtresinden bağımsız** açıklaması bulunur. İşler mevcut operasyon durumuna göre listelenir:

| Öncelik | İş | Eylem |
| --- | --- | --- |
| 1 | Sonucu belirsiz tahsilat / para iadesi | Ödeme veya iade incelemesini aç |
| 2 | Hazırlanacak, geciken veya eksik stoklu sipariş | İlgili filtreyle siparişleri aç |
| 3 | Bekleyen ürün iadesi / gönderi sorunu | Talebi veya gönderiyi aç |
| 4 | Kritik / tükenmiş stok | Stok listesini aç |
| 5 | Gönderilemeyen e-posta / başarısız aktarım | İlgili işi incele |
| 6 | Açık müşteri destek talebi | Talep listesini aç |

Her satırda gerçek sayı ve tek hedef vardır. Her şey normalse küçük bir onay ikonu ve “İşlem bekleyen sorun görünmüyor” yazılır. İş tamamlanmadan yalnız bildirim okundu diye satır silinmez. Para sonucu belirsiz işte ana eylem körlemesine “Tekrar dene” değildir.

### 8.9 Rol bazında ana ekran

İşletme sahibi ve finans yetkili admin, izinli dört ana metriği görür. Finans görme yetkisi olmayan müdür/elemanda finansal kartlar sunucu yanıtına eklenmez. Yerlerine izinli operasyon göstergeleri sırasıyla “Hazırlanacak”, “Gönderime hazır”, “Kritik stok”, “Açık talepler” gösterilebilir. Bu görünümün kartları **güncel operasyon** olarak etiketlenir; dönem filtresi yalnız alttaki izinli dönem raporlarını etkiler.

| Operasyon kartı | Sayılan birim / tanım |
| --- | --- |
| Hazırlanacak | Ödemesi doğrulanmış, iptal edilmemiş, en az bir satırında hazırlama bekleyen adet bulunan sipariş; benzersiz sipariş sayısı |
| Gönderime hazır | Hazırlığı tamamlanmış, taşıyıcıya teslim edildiği doğrulanmamış aktif paket; paket sayısı, sipariş sayısı değil |
| Kritik stok | Kullanılabilir miktarı kritik eşiğine eşit veya altında olan aktif stok takipli varyant; varyant sayısı, tükenmişler dahil |
| Açık talepler | Açık veya İşlemde durumundaki destek kaydı; talep sayısı |

Hazırlanacak siparişin başka paketi Gönderime hazır olabilir; bu dört kart birbirinden ayrık, toplanabilir bir bütünü temsil etmez. Rolün izin verdiği kayıt kapsamı her sayaca sunucuda uygulanır.

Kullanıcıda hiç rapor yetkisi yoksa tarih filtresi ve satış grafiği gösterilmez; görev listesi, sipariş hazırlama listesi ve izinli stok özetiyle aynı sayfa iskeleti kullanılır. Finansal rakamın üstüne bulanıklık koymak veya CSS ile gizlemek yetki kontrolü sayılmaz.

### 8.10 İlk kullanım, veri yokluğu ve kısmi hata

Yeni mağazada üstte küçük, kapatılabilir olmayan bir kurulum kontrol alanı bulunabilir; tamamlanmamış gerçek gereksinimleri gösterir. Ödeme/ürün henüz yokken kartların gerçek sıfırları gösterilir, grafik içinde açıklama yer alır. Demo grafikleri yalnız açıkça işaretli geliştirme ortamında bulunabilir.

Dashboard verisinin bir bölümü alınamazsa çalışan alanlar görünür kalır. Hatalı alanın başlığında “Bu bölüm güncellenemedi” ve Yeniden dene bulunur. Son başarılı veri tutuluyorsa zaman damgası değişmez ve “Son alınan veri” etiketi görünür. “Güncellendi” mesajı başarısız sorguda gösterilmez.

## 9. Ortak bileşen sözleşmeleri

Bir bileşenin görünümü kadar hangi durumda kullanılacağı da ortaktır. Her ekran kendi düğmesini, durum etiketini veya onay penceresini yeniden tasarlamaz. Aşağıdaki adlar uygulama içindeki bileşen sınırlarını tarif eder; belirli bir ücretli UI kitini zorunlu kılmaz.

### 9.1 Başlık, panel ve kart

| Bileşen | İçerik / davranış |
| --- | --- |
| `AdminShell` | Sol menü, üst çubuk, ana içerik, atlama bağlantısı ve dar ekran menüsü |
| `PageHeader` | Tek H1, isteğe bağlı kısa açıklama, breadcrumb, bir ana eylem ve ikincil eylemler |
| `Panel` | Başlık, isteğe bağlı sağ eylem, içerik, isteğe bağlı alt alan; sabit başlık hiyerarşisi |
| `MetricCard` | Başlık, biçimlendirilmiş değer, tanım, dönem, karşılaştırma, eğilim, erişim hedefi ve veri durumu |
| `SectionHeader` | Form veya ayrıntı içinde H2/H3; küçük açıklama; kendi kartını zorunlu üretmez |
| `DataFreshness` | Kesim zamanı, son başarılı yenileme ve gerekiyorsa eski veri uyarısı |

Panelin başlığını ve bütün gövdesini aynı anda birden fazla bağlantı gibi kullanmak yasaktır. Bileşen içinde isteğe bağlı alanın olmaması, boş 40 px'lik süs alanı bırakmaz. Yüklenme halinde alanların genel ölçüsü korunur.

### 9.2 Düğmeler

| Tür | Görünüm | Kullanım |
| --- | --- | --- |
| Ana | Mavi dolgu, beyaz yazı | Kaydet, Ürün ekle, Gönderi oluştur |
| İkincil | Beyaz, belirgin sınır, koyu yazı | Önizle, Dışa aktar, Vazgeç |
| Metin | Dolgusuz, mavi/koyu yazı | Raporu aç, Filtreleri temizle |
| Tehlikeli | Kırmızı dolgu veya açık kırmızı çerçeve | Onay penceresindeki geri dönüşü zor kritik son adım |
| İkon | Ölçülü kare alan | Zil, menü, satır eylemi; erişilebilir ad zorunlu |

Buton metni fiil içerir: “Kaydet”, “Ürünü arşivle”, “₺108,00 iade et”. “Tamam” yalnız sonucu zaten açık bilgilendirme penceresinde kullanılabilir. Kritik onayda “Evet/Hayır” yerine işlemin adı bulunur.

- Kaydetme sırasında aynı düğme “Kaydediliyor…” olur, tekrar gönderimi engeller ve genişliği sıçramaz.
- Başarılı kayıt yalnız sunucu sonucu alındığında duyurulur. Tarayıcı tıklamasıyla başarı toast'ı çıkmaz.
- Devre dışı düğmenin nedeni yakında görünür metinle veya odaklanabilen açıklamayla sunulur; yalnız disabled düğmeye tooltip bağlanmaz.
- Bir işlemin sonucu belirsizse düğme yeniden etkinleşip aynı para/gönderi komutunu körlemesine yollamaz.
- Link başka sayfaya gider, buton işlem yapar. Buton gibi görünen boş `href` kullanılmaz.

### 9.3 Durum etiketleri

Etiketler 12–13 px, yaklaşık 24 px yükseklikte, ince köşelidir. Metin zorunludur; nokta veya renk tek başına durum taşımaz. Sipariş, ödeme ve gönderi etiketleri aynı hücreye tek “Tamamlandı” etiketiyle birleştirilmez.

| Alan | Kullanıcıya görünen örnekler |
| --- | --- |
| Ürün | Taslak, Yayında, Arşiv |
| Ödeme | Bekleniyor, Ödendi, Başarısız, Sonuç inceleniyor, Kısmen iade, İade edildi |
| Hazırlama | Bekliyor, Hazırlanıyor, Hazır, Kısmen hazır |
| Gönderi | Oluşturulmadı, Etiket hazır, Kargoya verildi, Kısmen gönderildi, Teslim edildi, Teslimat sorunu |
| Ürün iadesi | Talep alındı, İnceleniyor, Ürün bekleniyor, Ürün alındı, Kabul, Ret, Kapatıldı |
| Para iadesi | Talep kaydedildi, İşleniyor, Sonuç inceleniyor, Tamamlandı, Başarısız |
| Kampanya | Taslak, Planlı, Aktif, Durduruldu, Bitti |
| Uzun iş | Kuyrukta, Çalışıyor, Kısmen tamamlandı, Tamamlandı, Başarısız, İptal istendi |

Backend'in daha ayrıntılı durumları ortak bir görüntüleme eşlemesine bağlanır. Ham `PENDING_PROVIDER_RESULT` benzeri kodlar işletme sahibine gösterilmez. Durumlar serbest seçimli bir dropdown ile keyfî değiştirilemez; izinli eylem gerçek geçişi başlatır.

### 9.4 Modal, sağ panel ve menü

| Yüzey | Ne için? | Genişlik / sınır |
| --- | --- | --- |
| Küçük modal | Kısa onay, tek gerekçe, kritik işlem özeti | 440–520 px |
| Form modalı | En fazla birkaç ilişkili alanlı kısa işlem | En çok 640 px; ürün düzenleme burada yapılmaz |
| Sağ panel | Bildirim, stok hareketi, kısa müşteri özeti, küçük filtre | 400–480 px; karmaşık görev tam sayfaya gider |
| Tam sayfa | Ürün, sipariş, kampanya, uzun içerik, karmaşık iade | Normal yönetim iskeleti |
| Açılır menü | En fazla kısa işlem listesi | 200–280 px; tehlikeli işlem en altta ayrılır |

Escape geri alınabilir paneli kapatır; odak açan kontrole döner. Kritik işlem devam ederken kapanma, işlemin sunucuda durduğu izlenimini vermez. Kaydedilmemiş veri varsa kapatmadan önce koruma uygulanır. İç içe modal açılmaz; yeniden doğrulama aynı işlem akışının kontrollü adımıdır.

### 9.5 Toast ve kalıcı uyarı

- Toast küçük başarılı işlemi haber verir: “Ürün kaydedildi”, “Not eklendi”. 5–8 saniye görünür; önemli bağlantısı varsa kendiliğinden kaybolmak zorunda değildir.
- Form hatası, bağlantı kesintisi, belirsiz ödeme veya başarısız iade yalnız toast ile bildirilmez; ilgili sayfada kalıcı durum bulunur.
- Aynı işlem için üç toast üst üste üretilmez. Yeni durum eskisini güncelleyebilir.
- İade, tahsilat veya gönderi için sunucuda tanımlı geri alma işlemi yoksa “Geri al” düğmesi gösterilmez.
- Canlı bölge duyurusu başarıda sakin; müdahale gerektiren hata anlaşılırdır. Aynı metin ekran okuyucuya tekrar tekrar okunmaz.

### 9.6 Boş durum, skeleton ve hata kutusu

Boş durumda kısa bir başlık, neden ve gerçekten mümkün bir eylem bulunur. Başlık örnekleri “Henüz ürün eklenmedi”, “Filtreye uyan sipariş yok”, “Bu dönemde satış yok”. İlkinde Ürün ekle, ikincide Filtreleri temizle gösterilebilir. Aynı boş illüstrasyon bütün ekranları doldurmaz.

Skeleton nihai satır/kart ölçülerini korur. Gerçek veri yokken skeleton sonsuz çalışmaz; zaman aşımında hata/yeniden deneme yolu görünür. Kişisel veri veya gizli tutar skeleton içine demo olarak konmaz.

Hata kutusu kullanıcıya neyin etkilenmiş olduğunu söyler: “Stok hareketleri alınamadı. Ürün bilgileri açık kalıyor.” İstek numarası yetkili destek için kopyalanabilir; ham SQL, stack trace, API anahtarı veya sağlayıcının kişisel veri içeren yanıtı gösterilmez.

### 9.7 Dosya ve ilerleme bileşenleri

Dosya alanında sürükle-bırak ve normal “Dosya seç” düğmesi birlikte bulunur. Dosya türü/boyut sınırları seçmeden önce görünür. Her dosya yükleniyor, işleniyor, hazır veya hata durumuna sahiptir. “%100 yüklendi” görsel dönüşümün bittiği anlamına gelmez.

Uzun işte tamamlanan/toplam kayıt biliniyorsa gerçek ilerleme gösterilir. Toplam bilinmiyorsa sahte yüzde yerine “İşleniyor · 240 kayıt tamamlandı” yazılır. Sekme kapansa da süren iş, işler sayfasında bulunabilir. İptal isteği gelecekteki işi durdurur; uygulanmış kayıtların otomatik geri alındığı iddia edilmez.

## 10. Liste, filtre ve tablo standardı

### 10.1 Liste sayfasının yapısı

Sıra: sayfa başlığı → durum sekmeleri → arama/filtre alanı → etkin filtre etiketleri → tablo → sayfalama. Ana eylem sağ üstte; Dışa aktar ve İçe aktar daha düşük görsel ağırlıktadır. Açılan filtreler tablonun üstüne anlamsız büyük bir form yığmaz.

Varsayılan sayfa büyüklüğü 25; alternatif 50. 1.000 ürünün tamamı tarayıcıya çekilip filtrelenmez. Sunucuda arama, filtre ve sıralama yapılır; eşit değerlerde kararlı kimlik sırası kullanılır. Toplam sayı pahalıysa önce “25 kayıt gösteriliyor” denebilir; uydurma toplam yazılmaz.

### 10.2 Arama ve filtreler

- Arama alanı metinle etiketlenir; yalnız büyüteç simgesine bırakılmaz.
- Durum sekmesi ile ayrıntılı filtre aynı durumu iki yerde çelişkili tutmaz.
- Etkin filtreler görünür küçük etiketlerdir; tek tek kaldırılabilir. “Tüm filtreleri temizle” arama ve varsayılan sıralama davranışını açıkça uygular.
- Filtre değişince sayfa 1'e döner. Kayıt ayrıntısından geri dönünce önceki sayfa/filtre korunur.
- Tarih filtresinin hangi tarihe baktığı yazılır: oluşturulma, ödeme doğrulama, gönderi veya iade tarihi.
- Müşteri e-postası gibi hassas sorgular URL'ye, sayfa başlığına veya telemetriye taşınmaz.
- Kullanıcıya ait filtre durumu başka oturum sahibine bırakılmaz.

### 10.3 Hücre ve sütun davranışı

| İçerik | Yerleşim |
| --- | --- |
| Kimlik, isim, durum | Sola hizalı |
| Para, adet, stok | Sağa hizalı; tabular rakam |
| Tarih | Sola hizalı; kısa tarih, gerekirse alt satırda saat |
| Ürün görseli | 40–48 px; sabit alan, yüklendiğinde satır sıçramaz |
| Uzun açıklama | Listeye konmaz; kısa özet veya ayrıntı bağlantısı |
| Satır eylemi | En sağda üç nokta menüsü; erişilebilir adı kaydı belirtir |
| Sıralama | Yalnız desteklenen başlıklarda; yön ikonu ve `aria-sort` |

Her hücreye tooltip eklenmez. Kesilen anlamlı metnin tam değeri odakla erişilebilir olur; mobilde hover gerektirmez. Tablo başlığında para birimi/ölçü birimi gerektiğinde yazılır. Varyant fiyat aralığı tek fiyatmış gibi sunulmaz.

### 10.4 Seçim ve toplu işlemler

Başlık checkbox'ı varsayılan yalnız mevcut sayfayı seçer. “Bu sayfadaki 25 kayıt seçildi” ifadesi görünür. Tüm filtre sonucunu seçmek desteklenirse ayrı, açık bir ikinci adımda gerçek kapsam sayısı gösterilir. Kullanıcı yalnız ekranda gördüğü 25 kaydı seçtiğini sanarken 1.000 ürün değiştirilemez.

Seçim sonrasında toplu işlem çubuğu tablo üstünde görünür: seçim sayısı, izinli eylemler, seçimi kaldır. Filtre değişince seçim temizlenir veya kapsam değişikliği açıkça onaylatılır; sessizce başka kayıtlara taşınmaz.

Toplu sonuç “18 başarılı, 2 uygulanamadı” şeklinde kayıt bazında ayrılır. Uygulanamayan kaydın nedeni ve tekrar edilebilirliği görünür. V1'de para iadesi, rol değişikliği ve ödeme durumu için riskli toplu komutlar sunulmaz. Toplu stok düzeltmesinde gerekçe ve önizleme gerekir.

### 10.5 Dışa aktarma

İşlem öncesi kapsam özeti: mevcut filtreler, tarih esası, yaklaşık kayıt sayısı, kişisel veri içeren alanlar ve çıktı türü. Yetki ve veri alanları sunucuda belirlenir. Büyük çıktı arka plan işidir; hazır olunca geçici ve erişim kontrollü bağlantıyla indirilir.

CSV dosyasındaki formül başlangıçları güvenli hale getirilir. Hazırlanan dosya herkese açık ürün medyasıyla aynı erişim alanına konmaz. Dosyanın süresi dolduğunda “İndirme süresi doldu · Yeniden oluştur” gösterilir; kırık indirme bağlantısı bırakılmaz. Dışa aktarma denetim kaydı üretir.

## 11. Form standardı

### 11.1 Düzen

Basit form bir sütundur. Karmaşık ürün/kampanya formu masaüstünde yaklaşık 2:1 ana alan ve özet sütunu kullanabilir. Aynı gruptaki kısa alanlar iki sütuna yerleşebilir; mobilde tek sütuna döner. Etiketler alanın üstündedir; placeholder etiket yerine kullanılmaz.

Zorunlu alanlar yıldız ve tek açıklamayla belirtilir. İsteğe bağlı alanlar açıkça işaretlenebilir; bütün ekrana “opsiyonel” yığılmaz. Yardım metni alana yakın ve işle ilgili olmalıdır: “SKU aynı mağazada benzersiz olmalıdır.” Teknik tablo adı gösterilmez.

### 11.2 Doğrulama

- Alan ilk açılışta kırmızı olmaz. İlk çıkıştan veya gönderim denemesinden sonra doğrulanır.
- Sunucu nihai doğrulama kaynağıdır. İstemci doğrulaması kullanıcıya erken yardım sağlar.
- Kaydetme başarısızsa girilen değerler korunur. Üstte kısa hata özeti, alan altında somut neden bulunur.
- Birden fazla hata varsa özet ilk hataya giden bağlantılar içerir; odak özete veya ilk yanlış alana mantıklı biçimde taşınır.
- “Geçersiz giriş” yerine “Satış fiyatı sıfırdan küçük olamaz” gibi düzeltilebilir açıklama kullanılır.
- Sunucuda değişmiş kayda eski sürümle yazma reddedilirse başka kullanıcının değişikliği sessizce ezilmez; bölüm 23.4 uygulanır.

### 11.3 Para, sayı, tarih ve seçimler

| Alan | Davranış |
| --- | --- |
| Para | Görünen yerel biçim `1.234,56`; API'ye kesin küçük birim/para birimi sözleşmesi; yazarken imleç sıçramaz |
| Adet | Tam sayı; negatif stok girişi ayrı gerekçeli azaltma işlemiyle yapılır |
| Yüzde | Açık `%` birimi ve izinli aralık; yüzde ile para aynı input değildir |
| Ağırlık/ölçü | Alan yanında kg/g/cm gibi tek belirlenmiş birim; kayıtta birim korunur |
| Tarih/saat | Türkiye saati etiketi; takvimle ve klavyeyle giriş; bitiş başlangıçtan önce olamaz |
| Ürün/müşteri seçici | Sunucuda arama ve sayfalama; 1.000 seçeneklik kontrolsüz dropdown yok |
| Açıklama | Güvenli zengin metin; izinli biçimler; sınırsız HTML/JavaScript editörü yok |

Binlik/ondalık belirsizliği sunucuda tahminle düzeltilmez. Örneğin sistemin kabul ettiği biçim alan yardımında bellidir; yanlış biçimde anlaşılır hata verilir. Para hesaplaması UI'nin kayan nokta yuvarlamasına bırakılmaz.

### 11.4 Kaydetme ve sayfadan ayrılma

Ürün, kampanya, ayar ve uzun içerik formunda kaydedilmemiş değişiklik işareti vardır. Kullanıcı sayfadan çıkarsa “Değişiklikleri kaydetmediniz” ve “Düzenlemeye dön / Değişiklikleri bırak” sunulur. Kullanıcının bırakma tercihi dış finansal işlemi iptal etmez.

V1'de bütün formlara örtük otomatik kaydetme eklenmez. Taslak kaydetme ile yayınlama farklı eylemlerdir. Kaydedildiğinde zaman ve gerekiyorsa aktör görünür. Tarayıcıda kişisel veri içeren uzun formu kontrolsüz `localStorage`'a yedeklemek varsayılan çözüm değildir.

## 12. Ürün yönetimi

### 12.1 Ürün listesi

Başlık **Ürünler**. Ana eylem **Ürün ekle**. İkincil eylemler İçe aktar, Dışa aktar. Durum sekmeleri Tümü, Yayında, Taslak, Arşiv. Filtreler kategori, koleksiyon, stok durumu, etiket, güncellenme ve gerekiyorsa tedarikçidir.

| Sütun | İçerik |
| --- | --- |
| Seçim | Yetkili toplu işlemler için checkbox |
| Ürün | Kapak, ad, SKU veya “8 varyant” özeti |
| Durum | Taslak / Yayında / Arşiv |
| Stok | Kullanılabilir toplam; varyant ayrıntısına geçiş; rezervasyon toplamına karıştırılmaz |
| Fiyat | Tek fiyat veya varyant aralığı; TRY |
| Kategori / koleksiyon | Birincil sınıflandırma ve ek grup sayısı |
| Güncelleme | Son güncelleme; isteğe bağlı aktör |
| İşlemler | Düzenle, çoğalt, önizle, arşivle; duruma/yetkiye göre |

Ürün çoğaltıldığında yeni SKU belirlenmesi gerekir, ürün taslak açılır ve gerçek stok/müşteri satış geçmişi kopyalanmaz. Kullanılmış ürün için “Sil” ana eylem değildir; arşivle kullanılır. Arşiv ürünün eski sipariş satırları korunur.

### 12.2 Ürün ekleme / düzenleme

Başlık “Ürün ekle” veya ürünün adı. Üstte geri bağlantısı ve kayıt durumu; sağda “Taslak kaydet” ve şartları sağlanıyorsa “Yayınla”. Mevcut yayındaki üründe “Değişiklikleri kaydet” görülür; arşiv ayrı menüdedir.

Form bölümleri:

| Bölüm | Alanlar / davranış |
| --- | --- |
| Temel bilgiler | Başlık, URL parçası, açıklama; URL değişiminde yönlendirme özeti |
| Görseller | Çoklu yükleme, kapak, sıra, alt metin, varyant ilişkisi, işlem durumu |
| Varyantlar | Seçenekler, birleşimler, SKU, barkod, fiyat, stok özeti, görsel |
| Fiyat ve vergi | Satış fiyatı, vergi sınıfı, karşılaştırma fiyatı; maliyet yalnız ayrı yetkiyle |
| Stok | Stok takibi, düşük stok eşiği; mevcut stok düzenlemesi gerekçeli harekete gider |
| Fiziksel bilgiler | Paket ağırlığı, ölçüler; işletmenin ürün türüne göre gerekli alanlar |
| Sınıflandırma | Kategori, koleksiyonlar, marka/tedarikçi, etiketler |
| Arama görünümü | SEO başlık/açıklaması ve URL özeti; değişimin sonucu görünür |
| Yayın özeti | Yayın durumu, eksik zorunlu alanlar, son kayıt zamanı |

Kategori, görsel veya tedarikçi seçmek için formdan çıkıp bütün girdiyi kaybetmek gerekmez. Kısa ekleme gerekiyorsa küçük bir panel açılır. Uzun katalog yönetimi ayrı sayfadır. Yayın önkoşulu sağlanmıyorsa eksik alanlar listelenir; sadece pasif Yayınla düğmesi bırakılmaz.

### 12.3 Görsel galerisi

Başlangıçta ürün başına ortalama beş görsel beklenir; galeri dinamik listedir. 0, 1, 5, 8 görsel aynı bileşenle çalışır. Güvenlik için dosya/adet sınırı gerekirse yapılandırmada açıkça tanımlanır; kapasite ortalamasından türetilmez.

- Masaüstünde 3–4 sütun küçük resim, mobilde 2 sütun; önizleme alanları yaklaşık kare.
- İlk/kapak görselinde “Kapak” etiketi bulunur. “Kapak yap” eylemi sıralamadan bağımsız anlaşılırdır.
- Sıralama sürüklemeyle yapılabilir; ayrıca her öğede “Öne taşı / Arkaya taşı” veya erişilebilir sıra kontrolü bulunur.
- Görsele basınca büyük önizleme, dosya adı, ölçü, boyut, alt metin ve varyant ilişkisi açılır.
- Yükleniyor ve işleniyor ayrı durumdur. Hatalı öğe diğer hazır dosyaları engellemez; ilgili öğe için Yeniden dene/Sil bulunur.
- Aynı dosyayı yanlışlıkla tekrar eklemede uyarı verilebilir; farklı ürünlerde meşru tekrar kullanım sessizce engellenmez.
- Üründen kaldırma ile dosyayı kalıcı silme ayrı işlemdir. Başka üründe kullanım veya tarihsel bağımlılık varsa bilgi verilir; kullanımda olan dosya sessizce silinmez.
- Yayın için gereken hazır kapak yoksa bu durum yayın özetinde görünür. İşlenmemiş dosya “hazır” diye müşteriye açılmaz.
- Görselin oranı ve içeriği korunur. Ürün fotoğrafını keyfî kırpmak veya otomatik arka plan silmek bu tasarımın parçası değildir.
- V1 yükleyici başlangıçta JPEG, PNG ve WebP için tasarlanır. Kesin byte/piksel sınırları gerçek fotoğraflarla teknik denemede seçilir ve arayüzde sunucu yapılandırmasından gösterilir. SVG, GIF, HEIC veya video desteklenmeden kabul ediliyormuş gibi listelenmez.

Sunucu görsellerin gerçek türünü, boyutunu ve piksel yükünü doğrular. UI yalnız uzantıya güvenmez. Orijinaller veritabanına base64 yazılmaz; medya deposunda, kayıtları PostgreSQL'de tutulur. Yükleyici güvenli sınır kararları açık kalabilir, fakat yayına giden uygulama sınırsız dosya kabul edemez.

### 12.4 Varyant editörü

Yönetici önce seçenek adı ve değerlerini tanımlar: “Renk: Siyah, Beyaz”, “Beden: S, M”. Birleşimler oluşturulmadan önce sayı gösterilir: “2 renk × 2 beden = 4 varyant”. Çok büyük birleşim kullanıcı fark etmeden üretilmez; teknik sınır açıkça belirtilir.

Varyant tablosu SKU, seçenek özeti, satış fiyatı, kullanılabilir stok ve görseli içerir. Toplu fiyat girişi ile toplu stok düzeltmesi farklı komutlardır. Benzersiz SKU hatası ilgili satıra bağlanır. Varyantı kapatmak/silmek eski siparişi bozmaz; stok ve kullanım bağımlılıkları gösterilir.

Varyantsız üründe UI gereksiz “Varsayılan varyant” terimini öne çıkarmaz; backend'de satılabilir birim aynı kurallara bağlıdır. Maliyet sütunu yetkisiz kullanıcıya hiç gelmez.

### 12.5 Yayın ve arşiv akışı

1. Yönetici temel alanları ve görselleri girer.
2. Taslak kaydeder; başarı ve kayıt zamanı görünür.
3. Önizleme açar. Müşteri teması bu aşamada hazır değilse önizleme “Henüz kullanılamıyor” açıklamasıyla devre dışıdır; sahte mağaza önizlemesi yapılmaz.
4. Yayın denetimi eksikleri listeler; tamamlanınca Yayınla kullanılabilir.
5. Sunucu onayından sonra durum Yayında olur.
6. Arşivlemede ürünün yeni satışa kapanacağı, mevcut siparişlerin korunacağı belirtilir. Geçmiş silinmez.

## 13. Stok, kategori, koleksiyon ve toplu aktarım

### 13.1 Stok ekranı

Başlık **Stok**; filtreler Tümü, Kritik, Tükendi, Rezerve. Varsayılan tek depo olduğundan büyük bir depo seçici gösterilmez. Depo adı bağlam bilgisi olabilir.

| Sütun | Açıklama |
| --- | --- |
| Ürün / varyant / SKU | Satılabilir birimin açık kimliği |
| Fiziksel mevcut | Depodaki ilgili birimlerin kayıtlı toplamı |
| Satılamaz | İnceleme/hasar gibi satışa kapalı miktar |
| Rezerve | Aktif rezervasyon miktarı |
| Kullanılabilir | Satışa uygun fiziksel miktar eksi aktif rezervasyon |
| Kritik eşik | Varyant veya işletme kuralına bağlı eşik |
| İşlem | Hareketleri gör, Stok düzelt |

Sayısal ilişkinin kesin tanımı uygulama veri modeliyle tutarlıdır: satılamaz stok fiziksel toplamın içindeyse iki kez düşülmez. Açıklama formülü ürün tooltip'inde görünür. Negatif kullanılabilir stok normal durum gibi gösterilmez; tutarsızlık işi açılır.

V1 görüntüleme sözleşmesinde **fiziksel mevcut**, satılamaz miktarı da içeren toplamdır; **kullanılabilir = fiziksel mevcut − satılamaz − aktif rezerve**. Backend farklı adlarla aynı değerleri tutuyorsa UI adaptörü bu sözleşmeye açıkça eşler; sütun adları farklı formüllerle doldurulmaz.

Stok düzeltme panelinde mevcut miktar, işlem türü (Ekle/Azalt/Sayım sonucu), miktar, gerekçe ve hesaplanan yeni değer görünür. “Sayım sonucu 12” ile “12 ekle” aynı giriş değildir. Rezervasyonun altına düşen düzeltme sunucu kararı olmadan zorlanamaz. Onaydan sonra aktör, zaman ve gerekçe hareket geçmişine eklenir.

Hareket listesinde satış/rezervasyon/iade/sayım türü, artı/eksi miktar, önce/sonra uygunsa, tarih, aktör ve kaynak sipariş bulunur. “Ürün iadesi talebi açıldı” olayı fiziksel stok artışı gibi gösterilmez.

### 13.2 Kategori yönetimi

Kategoriler hiyerarşi varsa ağaç/listede; başlık, üst kategori, URL parçası, durum ve ürün sayısıyla gösterilir. Bir kategoriyi kendisinin altına taşıma engellenir. Ürün içeren kategoride silmenin ürünlere etkisi önizlenir; ürünler otomatik silinmez.

Kategori formunda başlık, açıklama, görsel/alt metin ve SEO alanları bulunur. Sıra değişimi klavyeyle yapılabilir. Müşteri menüsünde görünürlük içerik menüsünün ayrı yayın kararıdır; kategori var diye otomatik bütün navigasyonlara eklenmez.

### 13.3 Koleksiyon yönetimi

Koleksiyon türü **Elle seçilen** veya **Kurala bağlı**. Manuel türde ürün seçici ve sıra; kural türünde desteklenen koşul alanı, operatör, değer ve **Tüm koşullar / En az biri** seçimi bulunur. Serbest SQL veya sınırsız sorgu editörü yoktur.

Kaydetmeden önce “Eşleşen ürünleri göster” önizlemesi açılır. Kural sonucunun son değerlendirme zamanı görünür. Yayın dışı ürünler müşteriye sızmaz; panel önizlemesinde görünürlük durumu ayrıca yazılır. Koşul değişikliği geçmiş kampanya/sipariş tutarını yeniden hesaplamaz.

### 13.4 CSV içe aktarma

Akış beş adımdır: **Dosya seç → Alanları doğrula → Değişiklikleri önizle → Uygula → Sonuç**. Üstte adım göstergesi vardır; geçerli adım ve geri dönme olanağı anlaşılırdır.

1. Sürümlü UTF-8 örnek şablon indirilir. Ayraç/ondalık biçimi şablonla birlikte belirtilir.
2. Dosya güvenli sınırlarla yüklenir; yapısal doğrulama yapılır.
3. Yeni, güncellenecek, değişmeyecek, hatalı ürün/varyant sayıları gösterilir. Aynı SKU'nun hangi kaydı güncellediği görünür.
4. Hatalar satır no, SKU, alan ve düzeltme açıklamasıyla listelenir; hata raporu indirilebilir.
5. Stok değişikliği varsa hareket türü/gerekçesi ve mevcut stokla karşılaştırma görünür. Sessiz stok ezmesi yapılmaz.
6. Uygulama işi başlatılır; ilerleme ve sonuç kayıtları sayfa kapandıktan sonra da bulunur.

Kısmi uygulama destekleniyorsa hangi ürün grubunun tutarlı tamamlandığı belirtilir; bütün dosya uygulandı diye yeşil mesaj verilmez. Aynı işin tekrar yürütülmesi mükerrer ürün oluşturmaz. Yarım kalan aktarımın hangi kayıtları uyguladığı gösterilir. Haricî medya URL'si başarısızsa ürün verisi ve medya işi ayrı raporlanır.

### 13.5 Medya kütüphanesi ve kapasite görünümü

Medya ekranında küçük resim, dosya adı, kullanım sayısı, işlem durumu, boyut ve tarih bulunur. “Kullanılmayanlar” filtresi bir silme önerisidir; tarihsel kullanım ve bekleyen işler doğrulanmadan toplu kalıcı silme yapılmaz.

Yetkili sistem görünümünde depolama kapasitesi yalnız sağlayıcıdan/ölçümden alınabiliyorsa gösterilir: kullanılan byte, kota, son ölçüm ve tür (medya/toplam disk). Ürün sayısından sahte disk yüzdesi hesaplanmaz. 500 üründen 1.000 ürüne geçiş için zorunlu “Paket yükselt” ekranı açılmaz. Kota gerçekten doluyorsa etkilenen yüklemeler, temizleme ve büyütme için yetkili yol gösterilir.

## 14. Sipariş yönetimi

### 14.1 Sipariş listesi

Başlık **Siparişler**. Sekmeler Tümü, Ödeme bekleyen, Hazırlanacak, Gönderilen, İptal. Bunlar tek durum alanının değerleri değil, tanımlı filtre görünümleridir. İadeler ayrı alt sayfaya gider. Başlığın yanında yalnız varsa taslak sipariş oluşturma yetkisine bağlı **Sipariş oluştur** bulunur.

Sütunlar: seçim, sipariş no, oluşturulma tarihi, müşteri/Misafir, toplam/TRY, ödeme, hazırlama, gönderi. Operasyon rolünde finans ve kişisel veri sütunları izinlere göre azaltılır. Filtreler en az oluşturulma tarihi, ödeme, hazırlama, gönderi, müşteri ve etiket içerir.

Toplu hazırlama/etiket çıktısı varsa yalnız uygun siparişlere uygulanır; uygun olmayanların gerekçesi önizlenir. Ödenmemiş sipariş “gönderime hazır” filtresine yanlışlıkla girmez. Listeyi yenilemek açık checkbox seçimlerini ve kullanıcının yazdığı aramayı kontrolsüz silmez.

### 14.2 Sipariş ayrıntısının düzeni

Masaüstünde yaklaşık 2:1 iki sütun:

| Ana sütun | Sağ sütun |
| --- | --- |
| Sipariş satırları ve varyantlar | Müşteri / misafir bağlamı |
| Tutar dökümü | Teslimat ve fatura adresleri |
| Hazırlama ve paketler | Ödeme durumu ve denemelere bağlantı |
| Gönderiler / takip | Etiketler ve sorumlu kişi varsa |
| İade kayıtları | Sözleşme/fatura referansları |
| Zaman çizelgesi ve iç not | Kısa operasyon özeti |

Üstte sipariş numarası, tarih, ayrı ödeme/hazırlama/gönderi etiketleri vardır. Ana eylem duruma bağlıdır: Hazırlamaya başla, Paket oluştur veya Gönderiyi aç. Hiçbir durumda “Durumu tamamlandı yap” gibi bütün süreci atlayan tek düğme bulunmaz.

### 14.3 Satır ve tutar dökümü

Her satırda tarihsel ürün adı, varyant/SKU, adet, birim tutar, satır indirimi ve nihai satır tutarı gösterilir. Güncel katalogya bağlantı olabilir; satırın metni katalog değişince değişmez.

Özet kalemleri ürün ara toplamı, ürün/sipariş indirimleri, kargo, vergi açıklaması, sipariş toplamı, tahsilat, doğrulanmış iadeler ve kalan iade edilebilir tutardır. Vergi dahil satışta vergiyi toplamın üstüne ikinci kez ekleyen tasarım yapılmaz. Kuruş dağılımı gerektiğinde satır ayrıntısında açıklanabilir.

İlk görünümde muhasebe denklemi gibi çok sayıda ara kalem üst üste yığılmaz; kullanıcı toplamı görebilir, “Tutar ayrıntıları” ile dağılıma iner. “Tahsil edildi” ile “Sipariş toplamı” aynı alan değildir. Bir siparişte birden fazla ödeme denemesi ve fazladan tahsilat farkı olabilir.

### 14.4 Sipariş eylemleri

| Durum / eylem | Arayüz davranışı |
| --- | --- |
| Ödeme bekliyor | Hazırlama/gönderim engellenir; ödeme denemesine geçiş ve izinli iptal |
| Ödeme sonucu bilinmiyor | “Ödeme sonucu inceleniyor”; tekrar tahsilat/gönderi çağrısı önerilmez |
| Ödeme doğrulandı | Uygun stok/tahsisle hazırlama işlemleri |
| Kısmi hazırlama | Paket için satır/adet seçimi; kalan adetler görünür |
| Kargoya verilmiş | Takip, teslimat sorunları ve uygun iade yolu |
| İptal talebi | Gönderi, rezervasyon, tahsilat ve kupon etkileri özetlenir |
| Para iadesi | Ayrı yetki, tutar hesabı, yeniden doğrulama ve sonuç takibi |
| Adres düzeltme | Önce/sonra ve gerekçe; etiket oluşmuşsa uyarı; orijinal kayıt korunur |

Taslak/manual sipariş normal fiyat, stok ve ödeme servislerini kullanır; bir checkbox ile tahsil edilmiş hale getirilemez. Ödenmiş sipariş satırları tarihsel kaydı bozacak biçimde yerinde düzenlenmez. Gereken düzeltme iptal/iade/yeni sipariş akışına yönlenir.

### 14.5 Zaman çizelgesi ve notlar

Zaman çizelgesi en yeni olay üstte veya altta tek tutarlı tercihle sunulur; varsayılan en yeni üsttedir. Her olayda tarih/saat, aktör (kullanıcı/sistem/sağlayıcı), olay ve ilgili referans bulunur. Gereksiz teknik log satırları işletme ekranını doldurmaz; teknik ayrıntı yetkili görünümde açılır.

Not alanı açıkça **İç not · müşteriye gönderilmez** yazar. Müşteriye ileti ayrı bir eylemdir ve gönderim önizlemesi içerir. Otomatik ödeme olayı ile yöneticinin yazdığı not aynı kesinlikte kanıt gibi sunulmaz. Denetim niteliğindeki olaylar normal bir sil düğmesiyle kaldırılamaz.

## 15. İptal, ürün iadesi ve para iadesi

Bu üç iş tek düğmenin arkasına saklanmaz. Fiziksel ürün iadesi stok sürecidir; para iadesi finansal süreçtir. Biri tamamlanmışken diğeri bekleyebilir. Panel iki kaydı ilişkilendirir ve ayrı durumlarını gösterir.

### 15.1 Ürün iade listesi ve ayrıntısı

Liste sütunları: talep no, sipariş no, müşteri, talep tarihi, satır/adet, neden, ürün durumu, para iadesi durumu, sorumlu/son güncelleme. Filtreler yeni, incelemede, ürün bekleniyor, ürün alındı, sonuçlandı olabilir.

Ayrıntıda talep edilen satırlar/adetler, neden, teslim/gönderi bilgileri, yetkili notlar ve karar geçmişi bulunur. Yönetici **Ürün teslim alındı**, **İnceleme sonucu**, **Stoğa al**, **Para iadesini aç** eylemlerini ayrı görür. Ürün teslim alınmadan veya inceleme politikası sağlanmadan stok artırılmaz.

Ret kararı gerekçesi kaydedilir; müşteriye gönderilecek metin iç nottan ayrıdır. Uygunluk ve süre kuralları işletmenin onaylı politikasından gelir; tasarımda keyfî bir yasal süre sabitlenmez. Para iadesiz ürün değişimi/yeniden satış gibi ek süreçler kapsam kararı olmadan otomatik eklenmez.

### 15.2 Para iadesi formu

Formda şu bilgiler aynı ekranda görülür:

1. Sipariş ve doğrulanmış tahsilat referansı.
2. Daha önce tamamlanan ve halen bekleyen iadeler.
3. Satır/adet seçimi ve orijinal indirim/vergi dağılımından hesaplanan tutar.
4. Varsa ayrı kargo iadesi seçeneği ve uygulanabilir politika açıklaması.
5. Bu işlemden sonra kalan iade edilebilir tutar.
6. Ürünün stoğa alınıp alınmayacağının **ayrı** durum bilgisi.
7. Gerekçe ve sağlayıcı yöntemi.

V1'de serbest tutar girişi yalnız backend'in izin verdiği senaryoda bulunur; varsayılan satır/adet hesabıdır. Sunucu kalanı işlem anında tekrar kontrol eder. “₺108,00 iade et” son eyleminden önce kısa bir özet ve gerekli yeniden doğrulama gösterilir. Yanlış siparişe işlem yapılmasını önlemek için sipariş no ve tutar onayda tekrar görünür.

### 15.3 Belirsiz sonuç ve sağlayıcıdan yapılan iade

İade komutu alındığında önce **İşleniyor** gösterilir. Sağlayıcı sonucu doğrulanınca Tamamlandı olur. Ağ zaman aşımında “İade başarısız” diye varsayılmaz; **Sonuç inceleniyor** görünür. Ekranda “Aynı iade yeniden gönderilmeden önce sonuç kontrol ediliyor” açıklaması yer alır.

Sağlayıcı yalnız kendi panelinden iade sunuyorsa “Sağlayıcı panelinden işlem yap” ve referanslı mutabakat adımları bulunur. “Referans ekle” işlemi kendiliğinden doğrulanmış para çıkışı oluşturmaz; yetkili karşılaştırma/onay durumu açıkça ayrılır. Desteklenmeyen iade API'si başarı taklidiyle kapatılamaz.

### 15.4 İptal onayı

Ödenmemiş siparişte iptal: rezervasyon, bekleyen ödeme durumu ve kupon hakkı etkileri gösterilir. Tahsil edilmiş siparişte iptal para iadesinden ayrı sonuçlanır; yöneticinin sadece “İptal”e basması para çıkışını olmuş gibi işaretlemez.

Etiket/gönderi oluşturulduysa iptal öncesi taşıyıcı etkisi açıklanır. İptal isteği alınmasıyla taşıyıcı iptalinin doğrulanması farklı durumdur. Yöneticinin hangi adımı tamamlaması gerektiği bekleyen iş listesine düşer.

## 16. Kampanya ve kupon yönetimi

### 16.1 Liste

Başlık **İndirimler**; sekmeler Kampanyalar ve Kuponlar. Liste sütunları ad/kod, uygulama türü, değer, kapsam özeti, kullanım/sınır, tarih ve durumdur. “%15” tek başına gösterilmez; hangi ürün/müşterilere uygulanacağı kısa metinle anlaşılır.

Ana eylem **İndirim oluştur**. Kısa ilk seçim: **Kodlu kupon** veya **Otomatik kampanya**. Duraklatılmış, planlı ve bitmiş indirimler aynı yeşil Aktif etiketi taşımaz.

### 16.2 Oluşturma / düzenleme formu

| Grup | Kontroller |
| --- | --- |
| Kimlik | Yönetim adı, açıklama; kuponsa kod ve benzersizlik |
| İndirim | Yüzde / sabit TRY / ücretsiz veya indirimli kargo; gerekiyorsa üst sınır |
| Kapsam | Bütün ürünler / seçili ürün-varyant / koleksiyon; açık hariç tutmalar |
| Koşul | Asgari uygun tutar, asgari uygun adet; hangi tutarın esas olduğu yardım metni |
| Müşteri | Herkes, doğrulanmış üye, yeni müşteri, seçili müşteriler, desteklenen segment |
| Zaman | Başlangıç, isteğe bağlı bitiş; Türkiye saati |
| Limit | Toplam kullanım, müşteri başına kullanım, varsa bütçe |
| Birleşme | Ürün, sepet ve kargo indirimleri için izinler; öncelik ve eşitlik politikası özeti |
| Yayın | Taslak kaydet, Planla/Etkinleştir; ayrı eylemler |

Yeni müşteri koşulu yalnız yazılan e-postaya dayanmaz. Form seçilen kimlik politikasını açıklar. Geçersiz bir kombinasyon seçilirse kullanıcı hangi koşulun çakıştığını görür; sunucu sessizce farklı indirim seçmez.

### 16.3 Sepet üzerinde önizleme

Sağ özet veya ayrı panelde test ürünleri/adetleri, müşteri bağlamı ve tarih seçilir. Sunucu **uygun / uygun değil** sonucu, gerekçe, satır indirimi, kargo etkisi, toplam indirim ve nihai tutarı verir. Bu önizleme kupon kullanımını tüketmez ve gerçek sipariş üretmez.

Önizleme sonucu formdaki kaydedilmemiş kural sürümüne bağlıysa “Kaydedilmemiş taslak önizlemesi” yazar. Yeni hesaplama sürümü kullanılmadan önceki sonuç kaybolmaz veya eski diye işaretlenir. Sadece istemcide elle hesaplanan indirim gerçek motor sonucu gibi sunulmaz.

### 16.4 Kullanım geçmişi

Kampanya ayrıntısında **kesinleşmiş kullanım**, **ödeme beklerken tutulan hak** ve **geri bırakılan hak** ayrıdır. “100/100 kullanıldı” ifadesi bekleyen rezervasyonları kesin satış gibi saymaz; gerekiyorsa “98 kullanım · 2 bekleyen” yazar. İptal ve iade sonrası hak politikası görüntülenebilir. Kural değişimi eski siparişin indirimini değiştirmez.

## 17. Kargo ve paket yönetimi

### 17.1 Operasyon ekranı

Gönderi listesinde sipariş, paket no, taşıyıcı, takip no, paket içeriği/adet, etiket durumu, gönderi durumu ve son güncelleme bulunur. Filtreler Hazırlanacak, Etiket hazır, Kargoda, Teslim edildi, Sorunlu. Taşıyıcı hata mesajı ham teknik yanıtla değil, kullanıcıya uygun açıklamayla gösterilir.

Paket oluşturma ekranı gönderilecek satır ve adetleri, teslimat adresini, ağırlık/ölçüleri ve taşıyıcı hizmetini gösterir. Aynı satırdan daha önce gönderilmiş adetler hesaba katılır. Kısmi gönderi sonrası kalan satırlar siparişte görünür.

### 17.2 API ve manuel süreç

| Sağlayıcı yeteneği | Ekran |
| --- | --- |
| API ile gönderi/etiket destekleniyor | Gönderi oluştur, ardından doğrulanmış etiket indirme |
| Yalnız takip destekleniyor | Takip kaydı; gönderi dış sistemde oluşturulur |
| API erişimi yok | **Manuel takip kaydı**; taşıyıcı, takip no, tarih ve gerekçe |
| Sonuç belirsiz | “Gönderi sonucu kontrol ediliyor”; çift etiket oluşmasına yol açacak tekrar yok |
| Geçici kesinti | Hata, son güvenilir durum, güvenli yeniden kontrol ve izinli dış süreç |

Manuel kayıtta yeşil “Otomatik entegrasyon tamamlandı” mesajı çıkmaz. Takip URL'si izinli taşıyıcı şablonundan kurulur; kullanıcıdan gelen keyfî bağlantı doğrulanmadan açılmaz. Etiket ve adres içeren belgeler özel erişimle sunulur.

### 17.3 Ayar ekranı

Taşıyıcı bağlantısı, hizmet seçenekleri, bölge/il/ilçe uygunluğu, sabit ücret, ücretsiz kargo eşiği ve gerekiyorsa ağırlık/desi tarifesi ayrı gruplardır. Birim ve formül açık yazılır. Test adresi/sepet ile fiyat önizlemesi sunulur.

“Bağlantıyı test et” gerçek sipariş/gönderi üretmez. Test yalnız bağlantıyı sınadıysa etiket üretimi veya teslim takibi de denenmiş gibi gösterilmez. Kesin teslim tarihi sağlayıcıdan ve işletme politikasından gelmeden taahhüt metni oluşturulmaz.

## 18. Ödeme, mutabakat ve fatura ekranları

### 18.1 Ödemeler

Liste sütunları ödeme denemesi referansı, sipariş, sağlayıcı, tutar/para birimi, doğrulanmış durum, deneme zamanı ve varsa farktır. Aynı siparişin farklı denemeleri ayrı satır olabilir; raporda bunların toplamı benzersiz sipariş sayısı diye gösterilmez.

Ayrıntıda deneme, sağlayıcı sonucu, doğrulama zamanı, olay geçmişi, tahsilat ve iadeler bulunur. Kart numarası/CVV gösterilmez ve saklanmaz. Ham callback yükü normal yöneticinin ekranına dökülmez. Hassas olmayan teknik referans için kopyala eylemi vardır.

“Ödendi yap” seçeneği yoktur. Sağlayıcı sonucu, imza/tutar/sipariş eşleşmesi ve sunucu kayıtlarıyla kesinleşir. Tarayıcının başarı sayfasına dönmesi yalnız başına yeşil Ödendi etiketi üretmez.

### 18.2 Mutabakat

Görünüm: eşleşenler, fark bulunanlar, sonuç bekleyenler, incelemede. Her farkta beklenen tutar, sağlayıcı tutarı, para birimi, referans, tarih ve gerekçe bulunur. Tahsilat, komisyon, net hakediş ve bankaya aktarım ayrı alanlardır.

Komisyon veya banka aktarımı alınmıyorsa “Veri yok / Sağlayıcı raporu gerekli” yazar. Önceki maliyet hesabındaki örnek komisyon gerçek işlem verisi diye kullanılmaz. Sağlayıcı raporunun içe aktarımı veya yetkili manuel karşılaştırma varsa kaynağı ve kontrol eden kişi görünür.

Bir farkı kapatma gerekçeli bir inceleme kararıdır; hatalı para kaydını silmez. Finansal kayıt ile operasyonel çözüm durumu ayrı kalır. İnceleme kapandığında hangi belgenin/referansın dayanak olduğu izlenebilir.

### 18.3 Faturalar

Liste sipariş no, belge türü, durum, belge no, tarih, sağlayıcı/dış süreç ve yetkili belge bağlantısını içerir. Durumlar Hazırlanacak, Dış süreçte, Oluşturuldu, İptal/İade sürecinde, Hata olabilir; kesin eşleme seçilen sürece bağlıdır.

Otomatik API etkin değilse ekranda **Manuel / dış sistem süreci** açıkça yazar. “Belge referansı ekle” ile “E-fatura oluştur” aynı işlem değildir. Sipariş özetinin PDF'si yasal fatura diye etiketlenmez.

Vergi ayarlarında işletmenin onaylı vergi sınıfları ve vergi dahil/hariç fiyat politikası bulunur. Bu belge vergi oranı veya hukuki belge kuralı belirlemez. İlgili alanlar mali müşavir/işletme girdileriyle tamamlanır; gerekmediği halde her müşteriden kimlik numarası istenmez.

## 19. Müşteri kayıtları ve destek

### 19.1 Müşteri listesi

Liste: ad/soyad veya kayıt etiketi, üye/misafir bağlamı, e-posta doğrulama, sipariş sayısı, tanımı belirli harcama, son sipariş ve izin durumu. Harcama toplamı net mi, vergi/kargo dahil mi olduğu sütun yardımında yazılır; varsayılan finans görünümü doğrulanmış tahsilat eksi doğrulanmış para iadeleridir. Farklı para birimleri toplanmaz.

Müşteri listesi, üyeler listesi ve pazarlama aboneleri aynı filtre değildir. Adminin açtığı müşteri kaydı e-postası doğrulanmış sayılmaz, iletişim izni üretmez ve Yeni üyeler metriğine otomatik girmez.

### 19.2 Müşteri ayrıntısı

Üstte ad, üye/misafir bilgisi ve doğrulama durumu. Bölümler iletişim/adresler, siparişler, iadeler, atanmış kuponlar, iç notlar ve izin geçmişidir. Ödeme kartı, parola veya doğrulama belirteci bulunmaz.

Profil adresini düzeltmek eski siparişin adres anlık kopyasını değiştirmez. Misafir siparişini hesaba bağlama yalnız doğrulanmış sahiplik akışından yapılır; admin aynı e-postayı gördü diye otomatik bağlama düğmesi sunulmaz.

Segment editörü yalnız V1'in sınırlı kurallarını sunar: yeni/tekrar alıcı, sipariş sayısı/harcama aralığı ve izin durumu. Müşteri başına gizli otomatik puan veya AI tahmini bu kapsamda yoktur. Dışa aktarma ayrı yetki ve kapsam onayı gerektirir.

### 19.3 İzinler ve veri talepleri

İzin kartında amaç/kanal, durum, kaynak ve tarih vardır. İşlemsel e-posta ile pazarlama izni farklıdır. Yönetici bir checkbox'ı işaretleyerek geçmiş onay kanıtı oluşturamaz. İzin düzeltmesi/reddi uygun kanıt ve denetim sürecine bağlanır.

Veri talebi kaydı: talep türü, kimlik/sahiplik doğrulama durumu, kapsam, sorumlu, işlem geçmişi ve sonuç. Silme/anonimleştirme finansal kayıt saklama yükümlülüklerini atlayan tek tıklama değildir. Kullanıcıya neyin yapılabildiği ve neden beklediği görünür.

### 19.4 Destek talepleri

Liste sütunları talep no, konu, doğrulanmış müşteri/sipariş bağlantısı, durum, son hareket ve sorumludur. Durumlar Açık, İşlemde, Yanıtlandı, Kapalı. Talep ayrıntısında müşteri mesajları ve iç notlar görsel olarak ayrılır.

Yanıt gerçekten e-postayla gönderiliyorsa gönderim durumu izlenir. Sadece iç not eklenmişse “Müşteriye yanıtlandı” olmaz. WhatsApp kısa yolu varsa işletmenin doğrulanmış numarasına gider; URL'ye açık adres veya siparişin kişisel ayrıntıları otomatik doldurulmaz. Bu ekran tam canlı sohbet/çağrı merkezi ürünü olarak sunulmaz.

## 20. İçerik, sözleşme ve SEO araçları

### 20.1 İçerik listesi ve editörü

Sayfalar listesi başlık, tür, yayın durumu, son güncelleme ve yayın tarihi içerir. Editör başlık, güvenli içerik, URL, SEO özeti ve yayın durumuyla çalışır. Taslak, önizleme ve yayın ayrı durumdur. Güvenli editör dışındaki keyfî script/HTML alanı V1'de açılmaz.

Menülerde bağlantı adı, hedef, sıra ve görünürlük bulunur. İç bağlantılar kayıt seçiciyle, dış bağlantılar doğrulanmış URL ile girilir. Sıralama sürükleme yanında klavye kontrolleriyle yapılabilir. Silinmiş ürün/sayfa hedefi için uyarı vardır.

### 20.2 Mağaza alanları ve tema ayarlarının bu teslimdeki sınırı

İşletme logosu, marka adı ve ortak renk bilgileri yönetim formunda tanımlanabilir. Ancak müşteri ana sayfasının bölüm tipleri, banner ölçüleri, yerleşimi ve önizlemesi müşteri tasarımı yapılmadan sabitlenmez. Bu alanlar için sahte çalışan bir site kurucu üretilmez.

Yönetici menüsünde “Mağaza alanları” gerekiyorsa geliştirme süresince **Müşteri tasarımı bekleniyor** durumu taşır. Bu durum, `CMS-01` gereksiniminin tamamlandığı anlamına gelmez. Sonraki müşteri tasarımı aşamasında bölüm şeması, güvenli alanlar, mobil görseller ve gerçek önizleme bu yönetim kalıplarına eklenir.

Admin temasının navigasyon, işlem durumu, odak ve finansal anlamları işletme markasına göre rastgele değişmez. Mağaza markasının ana rengi mavi değilse yönetim panelinin bütün başarı/hata renkleri markaya boyanmaz.

### 20.3 Sözleşmeler

Belge türüne göre liste: ön bilgilendirme, mesafeli satış, gizlilik/aydınlatma, çerez, teslimat, iptal/iade ve gerektiğinde üyelik koşulları. Bunlar hazır hukuk metni olarak bu dosyaya yazılmaz.

Her metinde sürüm, taslak/incelemede/yayında durumu, yayınlayan kişi, yürürlük tarihi ve değişiklik özeti bulunur. Yayınlanmış sürüm geçmiş siparişlere uygulanmak üzere yerinde ezilmez; yeni sürüm oluşturulur. Sipariş ayrıntısındaki metin bağlantısı sipariş anında sunulan kopyayı açar.

Firma alanı eksikse yayın kontrolünde somut eksik gösterilir. Hukuki inceleme durumu ve inceleme kaydı görünür olabilir; yalnız dosyayı kaydetmek “hukuken onaylandı” anlamına gelmez. Yeni sürüm yayınlama kritik bir onay özeti içerir.

### 20.4 SEO sorun listesi

Sorunlar: eksik başlık/açıklama/alt metin, bozuk hedef, yönlendirme sorunu, fiyat/stok yapılandırılmış veri uyuşmazlığı ve indeksleme yapılandırması. Her satır sorun, etkilenen kayıt, tespit zamanı, önem ve düzeltme hedefi içerir.

Gerçek tarama/denetim yapılmadıysa “0 sorun” yerine “Henüz taranmadı” gösterilir. “SEO puanı 98” gibi kaynağı olmayan değer üretilmez. Başlık/açıklama için alan uzunluğu yardım niteliğindedir; kesin arama sırası veya satış garantisi vermez.

## 21. Ayarlar ve bağlantı ekranları

### 21.1 Ayarlar başlangıcı

Liste veya küçük kategori kartları: Mağaza bilgileri, Kargo, Ödeme, E-posta ve bildirimler, Google girişi, Vergi/fatura süreci, Ekip ve yetkiler, Güvenlik, Sistem durumu. Ayarlar sayfası yeni bir satış dashboard'u gibi grafiklerle doldurulmaz.

İşletme adı, adresi, iletişim ve fatura bilgileri; alan adı ve gönderen kimliği; dil/para birimi; saat dilimi birbirinden anlaşılır gruplardır. Canlı işletmede para birimi veya kritik firma bilgisi değişikliğinin etkisi gösterilir; tarihsel siparişler dönüştürülmez.

### 21.2 Entegrasyon kartı

Her bağlantı kartı sağlayıcı adı, kapsam, test/canlı ortam, durum, son kontrol ve izinli eylemleri içerir. Örnek durumlar **Kurulmadı**, **Test bilgileri girildi**, **Bağlantı doğrulandı**, **Son işlemde hata**, **Devre dışı**.

Tek bir “Bağlı” etiketi bütün akışların test edildiği anlamına gelmez. PayTR bağlantı kontrolü, ödeme bildirimi, iade ve mutabakat yetenekleri ayrı kontrol satırlarıdır. Kargo için gönderi/etiket/takip; e-posta için gönderici doğrulama/test gönderimi gibi gerçek kontroller ayrılır.

### 21.3 Gizli bilgi girişleri

- Mevcut anahtar tam haliyle geri gösterilmez; maskeli tanım ve son değişim zamanı bulunur.
- “Yeni anahtar gir” kontrollü değişimdir; formda boş bırakmak mevcut anahtarı silmez.
- Anahtar URL, tarayıcı analitiği, hata mesajı, CSV veya normal audit içeriğine yazılmaz.
- Sağlayıcı/anahtar değişimi yetki ve yeniden doğrulama gerektirir.
- İşletme sahibinin UI'den düzenlemesine izin verilmeyen sunucu ayarı için “Teknik sorumlu tarafından yönetiliyor” yazılır; teknik komutlar müşteri akışına doldurulmaz.
- Test gönderimi/işlemi hedefi açıkça belirtilir; gerçek müşterilere habersiz test iletisi gönderilmez.

### 21.4 Bildirim şablonları

Sipariş, ödeme, kargo, iade ve hesap doğrulama e-postaları için şablon adı, durum, son değişim ve güvenli önizleme bulunur. Değişkenler tanımlı listeden seçilir; keyfî kod çalıştırılmaz. Önizleme test verisi olduğu açıkça belirtilir.

Telefon OTP/SMS menüsü V1'de bulunmaz. Müşteri giriş seçeneklerinde e-posta doğrulama ve hedeflenen Google girişi vardır; müşteri ekranlarının tasarımı bu belgenin boş bırakılan bölümündedir. Yönetici MFA'sı bu ayardan bağımsızdır ve açık kalır.

### 21.5 Sistem ve yedek durumu

İşletme sahibine gösterilen kompakt bilgiler: son başarılı yedek, son geri yükleme denemesi, başarısız işler, e-posta sorunu, medya kapasitesi ve son ölçüm zamanı. Bu bilgiler gerçek işletim kayıtlarından beslenmiyorsa “İzleme henüz kurulmadı” denir; yeşil sistem sağlıklı simgesi uydurulmaz.

“Yedek alındı” ile “Geri yükleme denendi” ayrı satırdır. Bu ekranda sıradan yöneticinin tek tıkla canlı veritabanını eski yedekle ezebileceği bir düğme bulunmaz. Geri yükleme teknik işletim prosedürüne gider; panel durum ve sorumluya erişimi sağlar. Ham sunucu konsolu/SQL çalıştırma alanı yoktur.

## 22. Yönetici erişimi ve yetkiler

### 22.1 Giriş ekranı

Yönetici girişi ortak renk/yazı sistemini kullanır: sade açık zemin, mağaza işareti, en çok 400 px giriş alanı, e-posta/parola, parola kurtarma. Müşteri kayıt formu veya “Yeni mağaza oluştur” akışı aynı ekranda bulunmaz.

Başarılı kimlik doğrulamasından sonra staff üyeliği ve izin kontrol edilir; ardından TOTP MFA adımı gerekir. Aynı kişinin müşteri hesabı olması yönetici erişimi vermez. Google girişi müşteri için hedeflenmiş olabilir; yönetici girişine kendiliğinden eklenmez ve MFA'yı atlatmaz.

Hata metni “Giriş bilgileri doğrulanamadı” gibi hesap varlığını gereksiz açmayan bir dildir. Oran sınırında bekleme açıklanır. Giriş işlemi sırasında çift gönderim engellenir; oturum açılmadan dashboard'a başarı animasyonu gösterilmez.

### 22.2 MFA, kurtarma ve oturum

İlk yetkili aktivasyonda doğrulama uygulaması kurulum adımları, güvenli QR/anahtar ve deneme kodu bulunur. Kurtarma kodları yalnız ilgili kullanıcıya kontrollü gösterilir; bir kez güvenli kaydetmesi açıklanır. Başka admin bu kodları listeden göremez.

MFA kodu girişi yapıştırmayı ve klavyeyi destekler; altı ayrı alan zorunlu değildir. Süresi geçmiş/hatalı kod anlaşılır açıklanır. Telefon doğrulaması veya SMS gideri eklenmez. Kurtarma koduyla giriş kullanıldığında kod tekrar kullanılamaz.

Oturumlar sayfası cihaz etiketi, son etkinlik ve iptal eylemi içerir; tam IP/konum gereksiz yere öne çıkarılmaz. Oturum sonlanınca özel veri temizlenir, girişe yönlendirilir. Yetkisiz tarayıcı geri düğmesiyle hassas ekran önbelleğine erişemez.

### 22.3 Hazır rol başlangıç matrisi

Bu tablo, uygulama için önerilen başlangıç izin kümesidir. Yeni bir özel rol editörü oluşturulmaz. İşletme girdileriyle verilen izinlerin son hali F03'te test edilir; sunucu doğrulaması olmadan tablo onaylanmış erişim modeli sayılmaz.

| İşlem | Sahip | Admin | Müdür | Eleman |
| --- | --- | --- | --- | --- |
| Operasyon özeti / izinli siparişler | Evet | Evet | Evet | Atanan görev kapsamı |
| Ürün oluşturma/düzenleme/yayın | Evet | Evet | Evet | Görme; düzenleme yok |
| Stok düzeltme | Evet | Evet | Evet | Yok; hazırlama görevi ayrı |
| Sipariş hazırlama / paket | Evet | Evet | Evet | Atanan görev kapsamı |
| Finansal rapor ve tahsilat görme | Evet | Evet | Varsayılan yok | Yok |
| Maliyet alanı görme | Evet | Ayrı izinle | Yok | Yok |
| Kampanya yönetme | Evet | Evet | Ayrı izinle | Yok |
| Ürün iadesi inceleme | Evet | Evet | Evet | Yalnız teslim alma görevi |
| Para iadesi başlatma | Evet + yeniden doğrulama | Ayrı izin + yeniden doğrulama | Yok | Yok |
| Müşteri kişisel verilerini görme | İş ihtiyacı kadar | İş ihtiyacı kadar | Operasyon ihtiyacı kadar | Görev için gereken alanlar |
| Kişisel veri dışa aktarma | Evet | Ayrı izinle | Yok | Yok |
| Güvenli içerik düzenleme/yayın | Evet | Evet | Ayrı izinle | Yok |
| Ekip davet / erişim kaldırma | Evet | Ayrı izin; sahip atayamaz | Yok | Yok |
| Rol ve gizli sağlayıcı ayarı | Evet + yeniden doğrulama | Varsayılan yok | Yok | Yok |
| Teknik destek erişimi verme | Evet; süre ve kapsamla | Yok | Yok | Yok |

“Atanan görev” uygulanacaksa atama veri modeli ve sunucu filtresi gerçek olmalıdır. Henüz görev ataması yoksa elemanın erişimi tanımlı sipariş hazırlama kapsamına açıkça sınırlandırılır; UI etiketiyle güvenlik varmış gibi davranılmaz. İzin kümesi ekranı, veriyi ve sunucu eylemini birlikte belirler.

### 22.4 Ekip ekranı

Liste ad, e-posta, rol, davet/aktif/pasif, MFA durumu ve son etkinliği içerir. Davet formu e-posta, hazır rol ve yetki özetiyle açılır. Davet gönderimi gerçekten başarılı olmadıysa “Davet gönderildi” yazılmaz; kayıt ve gönderim durumu ayrı gösterilebilir.

Kullanıcıyı devre dışı bırakma aktif oturumları da iptal eder. Son sahip kaldırılamaz; bu engel işlemden önce açıklanır ve sunucuda uygulanır. Geçici teknik destek erişimi kapsam, bitiş ve denetim kaydıyla görünür; gizli sürekli süper kullanıcı tasarlanmaz.

### 22.5 Hassas işlemde yeniden doğrulama

Para iadesi, rol/sağlayıcı değişikliği gibi işlemler için yeniden doğrulama ana işlemin özetini koruyan bir adımdır. Doğrulama başarılı olduğunda kullanıcı yanlış siparişe veya değiştirilmiş tutara yönlendirilmez; işlem bağlamı/sürümü sunucuda yeniden kontrol edilir. Süresi biten onay tekrar istenir; eski doğrulama sınırsız yetki sağlamaz.

### 22.6 İşlem geçmişi

İşlem geçmişi yalnız yetkili kullanıcılara açıktır. Filtreler tarih, aktör, işlem türü ve kayıt türüdür. Sütunlar zaman, aktör, işlem, hedef kayıt, sonuç ve gerekçe özeti; ayrıntıda izinli önce/sonra farklarıdır. Fiyat, stok, kampanya, para iadesi, rol, anahtar değişimi, sözleşme yayını ve kişisel veri dışa aktarımı izlenebilir.

Anahtar değişiminde anahtar değeri değil değişim olayı; rol değişiminde izin farkı; stokta miktar/gerekçe; iadede işlem referansı/tutar görünür. Kişisel veriler gerekmedikçe tekrar kopyalanmaz. Normal yönetici bu olayları düzenleyip silemez. Teknik hata günlükleri ile iş denetim izi ayrı ekran/erişim kapsamıdır.

## 23. Analiz ve raporlar

### 23.1 Rapor başlangıcı

Başlık **Analiz ve raporlar**. Rapor türleri solda kısa alt menü veya üst sekmelerde; raporun ana çalışma alanı tarih, metrik özeti, gerekiyorsa bir grafik ve detay tablosudur. Bütün raporları aynı anda 12 küçük grafikle göstermek yerine seçilen iş sorusu yanıtlanır.

| Rapor | Soru / alanlar |
| --- | --- |
| Satış | Brüt ürün satışı, ürün/sipariş indirimi, ürün iadesi, net ürün satışı; vergi/kargo/tahsilat ayrı döküm |
| Ürün | Ürün/varyant, satılan adet, indirim sonrası ürün tutarı, iade bilgisi, stok; kararlı sıralama |
| Müşteri | Yeni/tekrar alıcı, üyelik etkinleşmesi ve tanımlı harcama; kimlik birleştirme sınırı açıklaması |
| Kampanya | Kesin kullanım, bekleyen hak, indirim tutarı, uygun satış; izinli ilişkilendirme varsa kaynak |
| Operasyon | Hazırlama süresi/gecikme, gönderi sorunu, kritik stok, başarısız işlem; zaman tanımı görünür |
| Satış hunisi | İzinli görüntüleme/sepete ekleme/checkout ve doğrulanmış ödeme; ölçüm kapsamı ve eksik veri açıklaması |

Ana ekran kartı rapora geçerken tarih, saat dilimi ve metrik tanımını korur. Raporun tarih esası değiştirilebiliyorsa görünür bir kontrol ve açıklama vardır; sessizce oluşturulma tarihinden ödeme tarihine geçilmez.

### 23.2 Grafik ve tablo ilişkisi

Grafik ve tablo aynı sorgu bağlamını kullanır; toplamlar mutabık olmalıdır. Tabloda hangi satırların göründüğü, hangi filtrelerle toplam alındığı açıktır. Bir kovaya tıklayınca detay filtresi açılabilir; klavyeyle de aynı detay erişilebilir.

Uzun dönemlerde kova büyüklüğü değişebilir; metrik toplamları değişmez. Veri dışa aktarımı ekranda görünen tarih/filtre tanımını taşır. İade tarihi esaslı rapor ile satış kohortu esaslı rapor aynı başlık altında açıklamasız sunulmaz; V1 varsayılanı bölüm 8'deki olay tarihi yaklaşımıdır.

### 23.3 Ölçüm sınırları

Davranış ölçümüne izin vermeyen veya tarayıcısı olayı engelleyen ziyaretçiler huniye tam yansımayabilir. Raporda “İzinli ve ölçülebilen oturumlar” açıklaması bulunur. Huni toplamı bütün gerçek satışların zorunlu paydası gibi kullanılmaz; finansal kayıtlar ayrı doğrulanır.

Ürün maliyetleri yeterli değilse brüt kâr hesaplanmaz. Reklam harcaması yoksa ROAS gösterilmez. UTM ilişkilendirmesi kesin reklam etkisi diye etiketlenmez. Veri kalitesi sorunu olduğunda oran yerine neden ve mevcut güvenilir tutarlar görünür.

## 24. Bütün ekranlarda ortak durumlar

### 24.1 Durum matrisi

Her veri ekranı aşağıdaki durumları açık bir dal olarak ele alır. Sadece normal ve yükleniyor hali yapılmış bileşen tamamlanmış sayılmaz.

| Durum | Gösterim | İzinli eylem |
| --- | --- | --- |
| İlk yükleme | Ölçüsü korunmuş skeleton, yüklenme duyurusu | Gezinti mümkün; tehlikeli eylem başlamaz |
| Gerçek sıfır | Biçimlendirilmiş `0` / `₺0,00`; bağlam açıklaması | İlgili ayrıntıya geçiş |
| Hiç kayıt yok | İlk kullanım boş durumu | Yetkili oluşturma/kurulum |
| Filtre sonucu boş | Filtre ve arama korunur | Filtreleri temizle |
| Veri alınamadı | Alan bazlı hata; sıfır değil `—` | Güvenli okuma için Yeniden dene |
| Eski veri | Son başarılı zaman ve Eski veri/Güncelleniyor etiketi | Yenile; finansal işlemde güncel sunucu kontrolü |
| Yetki yok | Kişisel ayrıntı vermeyen açıklama | İzinli sayfaya dön; varsa yetki sorumlusuna yönel |
| Kayıt yok / silinmiş | Bulunamadı; önceki listeye dönüş | Listeye dön; yetkisiz kayıt varlığını açığa çıkarma |
| Kaydedilmemiş form | Değişiklik işareti ve ayrılma koruması | Kaydet / Düzenlemeye dön / Bırak |
| Kaydetme sürüyor | Tek gönderim, düğmede ilerleme | İşlemin niteliğine göre bekle/kapat |
| Kısmi başarı | Başarılı/başarısız sayıları ve kayıtları | Yalnız güvenli başarısız kısmı ele al |
| Sonucu belirsiz dış işlem | Kontrol ediliyor; önceki referans korunur | Sonuç kontrolü / inceleme; kör tekrar yok |
| Çevrim dışı | Kalıcı bağlantı uyarısı; korunabilen girdiler | Bağlantı gelince kontrollü yeniden okuma |
| Oturum sona erdi | Güvenli girişe dönüş; özel veri temizliği | Tekrar giriş; finans komutunu otomatik tekrarlama yok |

### 24.2 Başarısız yan etki

Ödeme doğrulandı ama e-posta gönderilemediyse sipariş Ödendi olarak kalır. Yanında bildirim sorunu gösterilebilir; finansal durum geri alınmaz. Kargo API'si kesildi diye sipariş kaydı kaybolmuş gibi davranılmaz. Bildirim, medya ve aktarım sorunları kendi iş kayıtlarına bağlanır.

### 24.3 Ağ kesintisi ve tekrar

Salt okuma için Yeniden dene kullanılabilir. Finansal, stok veya gönderi komutunun isteği sunucuya ulaşmış olabilir; aynı formun otomatik tekrar gönderilmesi yerine önce sonuç/komut referansı sorgulanır. UI aynı mantıksal komutta sunucunun tekrar güvenliği sözleşmesini korur; yeni anahtar yaratarak ikinci işlem başlatmaz.

Kullanıcı çift tıklarsa veya tarayıcı geri/ileri yaparsa ikinci yan etki oluşmaz. Düğmeyi disable etmek kullanıcı yardımıdır; gerçek güvence sunucudadır. Eski başarısız istek yanıtı daha yeni başarılı işlemi geriye çeviremez.

### 24.4 Eşzamanlı düzenleme

Bir ürün başka kullanıcı tarafından değiştirildiyse eski form kaydı sessizce ezmez. Mesaj “Bu kayıt siz düzenlerken güncellendi.”, seçenekler **Güncel kaydı görüntüle** ve **Girdilerimi karşılaştır** olabilir. Güvenli karşılaştırma hazır değilse en azından kullanıcının girdileri korunur ve güncel değerler yeniden yüklemeden önce açıklanır.

Fiyat/stok/rol/para iadesi için kör birleştirme yapılmaz. Sunucunun geçerli sürümü ve yeni tutar/limitleri yeniden hesaplanır. Kayıt değiştiği için kritik onay özeti de değişiyorsa yeniden onay gerekir.

### 24.5 İşlemden sonra güncelleme

Ürün kaydı, stok düzeltmesi veya sipariş eylemi başarılıysa ilgili liste/ayrıntı/özet verileri tutarlı yenilenir. Bütün sayfayı yeniden açmak zorunlu değildir. Fakat sunucu sonucu alınmadan kesin stok, tahsilat, iade veya kargo durumu iyimser olarak tamamlanmış gösterilmez.

Sadece geri alınabilir yerel seçimler ve görünüm tercihleri anında güncellenebilir. Yüklenme sırasında yerleşim büyük sıçrama yapmaz. Kullanıcının odağı ve tablodaki yeri, işlem gerçekten başka aşamaya götürmüyorsa korunur.

## 25. Cihaz uyumu ve erişilebilirlik

### 25.1 Ekran genişliği kuralları

| Genişlik | Navigasyon | KPI düzeni | Ana paneller | İçerik boşluğu |
| --- | --- | --- | --- | --- |
| 1.280 px ve üstü | 272 px açık sol menü | 4 sütun | Grafik ve ürünler yan yana | 28 px |
| 1.024–1.279 px | 80 px ikon menüsü; isteğe bağlı açılır geniş menü | 2 × 2 | Yer varsa yan yana, yoksa tek sütun | 24 px |
| 768–1.023 px | Butonla açılan örtülü menü | 2 × 2 | Tek sütun | 20 px |
| 320–767 px | Örtülü menü, sade üst çubuk | Tek sütun | Tek sütun | 16 px; 360 px altında 12 px olabilir |

Ana paneli yan yana tutmanın alt sınırı her birinin en az 420 px kullanılabilir genişliğe sahip olmasıdır. Bu sağlanmıyorsa breakpoint içinde de tek sütuna geçilir. Sabit tablo sütunları yüzünden bütün sayfa yatay kaymaz.

### 25.2 Mobil yönetim davranışı

- Menü ekranın solundan en çok 304 px genişlikle açılır; örtü ve Escape ile kapanır, odak düğmeye döner.
- Tarih filtresi tek özet düğmesine dönüşebilir; açılınca tam dönem seçimi vardır.
- KPI kartı bütün bilgiyi korur; küçük grafiğin boyu azalabilir. Finansal tutar kesilmez.
- Ürün/sipariş listeleri gerektiğinde kimlik + durum + birincil bilgi içeren satır kartına dönüşür. Ayrıntılar ayrı alandadır; para ve durum açıklaması kaybolmaz.
- Karşılaştırmalı yoğun tabloda yatay kaydırma yalnız tablo kabında olabilir; başlık ve kimlik sütunu gerektiğinde sabitlenir. Kaydırılabildiği anlaşılırdır.
- Karmaşık ürün/kampanya formu tek sütundur; özet alanı altta veya açılabilir bölümdedir.
- Drawer küçük ekranlarda tam genişlik kullanır; modal uzun içerikte tam ekran olabilir.
- Hover zorunlu hiçbir eylem kalmaz; satır menüsü ve tam metin dokunmayla erişilebilir.
- Sanal klavye açıkken kaydet düğmesi ve hata açıklaması tamamen gizlenmez.
- Referanstaki sağ hızlı araçlar tek menüye alınır; içerik üstünde dört kayan kutu bırakılmaz.

### 25.3 Klavye ve odak

“İçeriğe geç” bağlantısı ilk odaklanabilir öğedir. Menü, arama, filtre, tablo eylemleri, dosya seçimi, görsel sırası, grafik veri tablosu ve kaydetme klavyeyle çalışır. Odağı görünmez yapan CSS kullanılmaz.

Menüler uygun ok/Escape davranışı; modal odak sınırı ve geri dönüşü kullanır. Tablo anlamsız biçimde bütün hücreleri tab sırasına sokmaz; gerçek bağlantı ve kontroller odak alır. Hover ile açılan araçların odak karşılığı vardır.

Sayfa değişiminde başlık anlamlı biçimde duyurulur. Büyük form hatasında özet/ilk hataya yönlenilir. Veri yenilenmesi kullanıcının odaklandığı kontrolü sebepsiz yere kaldırmaz. Sürükleme işlemlerinin klavye alternatifi vardır.

### 25.4 Metin, renk ve semantik

Mevcut gereksinimdeki WCAG 2.2 AA hedefi korunur. Uygulama değerlendirmesinde en az normal metin için 4,5:1; büyük metin ve gerekli arayüz ayrımları için ilgili 3:1 eşikleri kontrol edilir. Soluk sınırlar tek etkileşim ipucu olarak kullanılmaz.

Durumlar renk + metinle; grafik serileri renk + çizgi/etiketle ayrılır. Sadece kırmızı/yeşil üzerinden anlam kurulmaz. Form etiketleri gerçek alanla bağlıdır; hata açıklaması `aria-describedby` gibi uygun ilişkiyle okunur. Dekoratif ikonlar ekran okuyucudan gizlenir.

Sayfanın tek H1'i vardır; panel başlıkları H2, alt başlıklar H3 olur. Tablo gerçek tablo semantiği kullanır; görsel amaçlı div yığınına dönüşmez. Checkbox'ın erişilebilir adı satır kimliğini içerir. Görsel alternatif metni işlevine uygun olur; bütün ürün kapaklarına “resim” yazılmaz.

### 25.5 Yakınlaştırma ve tarayıcı matrisi

%200 yakınlaştırmada temel görevler tamamlanır; metin ve düğme üst üste binmez. Dar genişlikte yeniden akış kontrol edilir. İşlevi gereği iki boyutlu veri gerektiren tablo kaydırması, bütün sayfanın taşmasıyla karıştırılmaz.

| Kontrol ortamı | Asgari kontrol |
| --- | --- |
| Windows / Chrome ve Edge | 1.440 × 900, 1.366 × 768; temel yönetim işleri |
| Firefox masaüstü | Tablo, dosya seçimi, form doğrulama ve klavye |
| macOS / Safari | Sabit alanlar, tarih/para alanı, modal ve dosya yükleme |
| Android / Chrome | Yaklaşık 360–412 px genişlik; menü, ürün, sipariş, kritik onay |
| iOS / Safari | Yaklaşık 375–430 px genişlik; klavye, alt eylem, yükleme |
| Yardımcı teknoloji | NVDA ile masaüstü temel görev; VoiceOver ile mobil menü/form örneği |

Test edilen gerçek tarayıcı/OS sürümleri `test/final.md`ye yazılır. “Son iki sürüm” destek politikası geliştirme başlangıcında kayda alınır; sürüm numarası bu belgeye tahminle sabitlenmez. Yukarıdaki liste test yapıldığını iddia etmez.

## 26. Performans ve veri yükleme davranışı

### 26.1 Görünüm bütçesi

Dashboard açılışında bütün katalog, bütün müşteriler veya bütün sipariş geçmişi indirilmez. Özet kartları ve ana rapor tek tutarlı bağlamdan, küçük toplulaştırılmış yanıtlardan gelir. Ürün listesinde kapak küçük resmi yüklenir; her satırın beş orijinali indirilmez.

Başlangıçta listeler 25/50 kayıt, çok satanlar 5, son siparişler en çok 8 kayıt gösterir. Medya dosyaları uygun küçük türevlerle, sabit boyutla sunulur; ekranda olmayanlar geciktirilebilir. Görselin dönüşümü her dashboard isteğinde yeniden yapılmaz.

### 26.2 Yenileme

- İlk açılış, tarih/filtre değişimi ve başarılı ilgili işlemde veri yenilenir.
- Manuel Yenile eylemi vardır; yeni veri kesim zamanı görünür.
- İsteğe bağlı otomatik yenileme yalnız görünür sekmede, başlangıç önerisi olarak en sık 60 saniyede bir ve toplu istekle ele alınır. Teknik ölçüm daha seyrek aralık gerektirebilir.
- Arka plandaki sekmede sürekli polling yapılmaz. Form düzenlenirken listeyi yenilemek girdileri ezmez.
- Uzun iş ilerlemesi yalnız açık iş ekranında kontrollü aralıkla okunur; kapalı bütün işler sürekli sorgulanmaz.
- Kullanıcıya özel veriler ortak/genel önbelleğe konmaz; çıkış/rol değişiminde istemci verisi temizlenir.

### 26.3 Etkileşim hedefleri

| İşlem | Tasarım hedefi; henüz ölçülmedi |
| --- | --- |
| Düğme/sekme/menü yerel geri bildirimi | Yaklaşık 100 ms içinde görünür tepki |
| Sorgu bekleme | Yerleşimi koruyan yüklenme durumu; bitiş süresi tahmini uydurulmaz |
| Çok dosyalı yükleme / CSV | Sayfayı kilitlemeden kayıt bazında gerçek ilerleme |
| Grafik değişimi | Aralık/birim korunur; yeni veriye açıklayıcı geçiş; ağır dekoratif animasyon yok |
| Katalog büyümesi | 500 ve 1.000 ürün setlerinde aynı sayfalı UI; şema veya bileşen değişimi gerektirmez |

Sunucu gecikme ve yük eşikleri mimari/test aşamasında cihaz, ağ, varyant sayısı ve eşzamanlılıkla birlikte ölçülür. Bu tasarım belgesi ölçülmemiş SLA, hosting yeterliliği veya ücretsiz kota garantisi vermez.

## 27. Uçtan uca yönetici görevleri

Bu adımlar kabul oturumunda gerçek işletme temsilcisine uygulanacak görevlerdir. İçerik müşterinin mağazasına ait görsel akış tasarımı değildir.

### 27.1 Ürün eklemek

Genel bakış → Ürün ekle → başlık/açıklama → beş görsel yükle → kapak ve sıra → varyant/fiyat/stok → sınıflandırma → Taslak kaydet → eksik alan kontrolü → Yayınla. Hatalı bir görselde diğer girdiler kalır. Varyant SKU hatası ilgili satırda düzeltilir. Yayın sonucu sunucudan doğrulanır.

### 27.2 Kritik stoku düzeltmek

Bekleyen işler → Kritik stok → ilgili SKU → Stok düzelt → Ekle/Azalt/Sayım sonucu → miktar ve gerekçe → yeni miktar önizlemesi → Kaydet → hareket ve yeni kullanılabilir stok. Aktif rezervasyon sınırı varsa hata işlemden önce/sonra doğru kaynaktan açıklanır.

### 27.3 Sipariş hazırlamak

Siparişler → Hazırlanacak → sipariş ayrıntısı → ödeme ve satırlar → Hazırlamaya başla → paket satır/adet seçimi → gönderi oluştur veya manuel takip süreci → doğrulanmış sonuç → müşteri bildirimi durumu. Kısmi gönderide kalan adet görünür; çift etiket üretilmez.

### 27.4 Kısmi iade yapmak

Sipariş → Ürün iadesi/Para iadesi uygun hedefi → satır ve adet → önceki iadeler ve kalan tutar → ürün inceleme/stok kararı ayrı → iade özeti → yeniden doğrulama → komut alındı → sağlayıcı sonucunu bekle → doğrulanmış sonuç. Ağ kesintisinde Sonuç inceleniyor hali denenir.

### 27.5 Kampanya hazırlamak

İndirimler → İndirim oluştur → kodlu/otomatik → değer/kapsam → koşul/müşteri → süre/limit → birleşme → sepet önizlemesi → Taslak kaydet → Etkinleştir/Planla → kullanım geçmişi. Uygun olmayan test müşterisi için somut neden görülür.

### 27.6 CSV hatasını düzeltmek

Ürünler → İçe aktar → şablona uygun dosya → doğrulama raporu → hatalı SKU/fiyat satırını indir/gör → dosyayı düzelt → tekrar önizle → uygula → sonuç sayıları. Daha önce tamamlanmış kayıtların tekrar çoğalmadığı kontrol edilir.

### 27.7 Rolü sınırlı çalışmak

Eleman girişi → MFA → operasyon özeti → izinli sipariş hazırlama → maliyet/para iadesi/ekip sayfasına erişim girişimi. Menü gizleme dışında doğrudan URL/API de reddedilmelidir. Oturum iptal edilince açık ekranda yeni işlem yapılamamalıdır.

### 27.8 İçerik değiştirmek

İçerik → kurumsal sayfa → taslak düzenleme → güvenli önizleme hazırsa kontrol → Yayınla → sürüm/zaman kaydı. Sözleşme seçildiyse eski sürüm korunur. Müşteri teması beklenen alanlarda önizlemenin henüz yokluğu doğru belirtilir.

## 28. AI ile uygulama sözleşmesi

### 28.1 Uygulama sırası

1. Ortak renk, boşluk, yazı ve katman tokenları.
2. `AdminShell`, sol menü, üst çubuk ve responsive geçişler.
3. Panel, düğme, durum etiketi, form alanı, tablo, modal/drawer, toast ve boş/hata durumları.
4. Genel bakışın gerçek veri sözleşmesi ve açık etiketli geliştirme verisiyle görsel kontrolü.
5. Ürün/medya/varyant, stok ve aktarım ekranları.
6. Sipariş, paket, ürün iadesi, para iadesi ve ödeme/mutabakat.
7. Kampanya, müşteriler/destek, raporlar, güvenli içerik ve ayarlar.
8. Rol matrisi, kritik durumlar, dar ekranlar ve görev kabul oturumları.

Bu sıralama testleri sona bırakmaz; geliştirilen akışta para/stok/yetki kontrolleri aynı aşamada doğrulanır. İşlem servisleri hazır olmadan çalışanmış gibi görünen sahte finans düğmeleri bırakılmaz. Henüz bağlanmamış bir işlem açık geliştirme durumu taşır ve canlıya çıkmaz.

### 28.2 Bileşen ve iş mantığı sınırı

`packages/ui` ortak görsel/erişilebilir bileşenleri sağlar. Yönetim ekranları `apps/web` tarafındadır. Para, stok, kupon, ödeme ve iade hesapları `packages/commerce` içindeki yetkili servislerden gelir; UI aynı hesabın ikinci ve farklı sürümünü yazmaz. Girdi sözleşmeleri `packages/contracts` ile uyumludur.

Tasarım amacıyla yeni mikroservis, ikinci backend, ayrı analitik veritabanı veya ücretli dashboard paketi eklenmez. Mevcut mimariye yeni bağımlılık gerekiyorsa işlevi, ağırlığı, lisansı ve bakım etkisi gerekçelendirilir. Uygulama başlamadan paket sürümleri bu belgede uydurulmaz.

### 28.3 Dashboard veri sözleşmesinin asgari alanları

Aşağıdaki adlar UI'nin ihtiyaç duyduğu sözleşmeyi tanımlar; mevcut backend API'sinin var olduğu iddiası değildir. Nihai endpoint/şema `arch.md` ile uygulanır.

| Alan | Beklenen içerik |
| --- | --- |
| `range` | Başlangıç/bitiş, saat dilimi, seçili preset, veri kesim zamanı |
| `comparisonRange` | Gerçek önceki eşit süre aralığı; eksikse nedeni |
| `metricDefinitionVersion` | Rapor tanımlarının sürümü; farklı sürümler sessizce karışmaz |
| `metrics` | İzinli kartlar; tür, değer/birim, tanım, veri durumu, karşılaştırma ve hedef |
| `series` | Metriğe bağlı tarih kovaları; gerçek sıfır ile eksik veri ayrımı |
| `topProducts` | En çok beş ürün; tarihsel kimlik/ad, küçük görsel, satış adedi ve tanımlı tutar |
| `recentOrders` | İzinli alanlarla sınırlı son siparişler |
| `openWork` | Güncel iş türü, sayı, önem, yetkili hedef; dönem bağımsızlığı |
| `freshness` | Son başarılı hesaplama ve varsa eski veri durumu |
| `permissions` | UI eylemlerini yönlendiren izinler; sunucu kontrolünün yerine geçmez |

Para alanı kesin küçük birim ve `TRY` taşır; büyük tamsayı API temsili mimariyle uyumludur. Metin biçimlendirme `tr-TR` bağlamındadır. Backend'in göndermediği alan ön yüzde sıfır varsayılarak tamamlanmaz. Hassas alanlar yetkisiz yanıtta bulunmaz.

### 28.4 Ortak görüntüleme yardımcıları

Tutar, adet, yüzde, tarih/saat, durum etiketi, veri yokluğu ve karşılaştırma metni ortak yardımcılarla biçimlendirilir. Örnekler: `₺12.450,75`, `1.000 ürün`, `7 Ekim 2026 · 14.32`, `Önceki eşit süreye göre %7,3 artış`. Kayıtlı ISO para birimi korunur; metinde TL işareti olması veriyi TRY'ye dönüştürmez.

Bir ekran `0`, diğeri boş string, diğeri `null` için “Yok” kullanarak aynı durumu farklı anlatmaz. Önerilen ortak ayrım: gerçek sıfır biçimlendirilir; uygulanamaz `Uygulanmaz`; ölçülmedi `Henüz ölçülmedi`; erişim engeli `Yetkiniz yok`; hata `Veri alınamadı`.

### 28.5 Tasarımın keyfî değiştirilmesini önleme

AI geliştirici aşağıdaki kararları kendi tercihiyle değiştirmez:

- Sol menüyü üst menüye çevirmek, dört kartı altıya çıkarmak, paneli baştan farklı bir görsel stile boyamak.
- Kart metriklerini “kâr”, “ciro”, “gider” gibi farklı tanımlarla değiştirmek.
- Puan, canlı ziyaretçi, reklam kazancı veya banka bakiyesi için veri uydurmak.
- Ödeme/gönderi sonucunu tek tıklamayla başarılıya çevirmek.
- İade talebini otomatik stok artışı saymak veya eski siparişi güncel katalogdan yeniden kurmak.
- Müşteri tarafını bu belgeye dayanarak tasarlamaya başlamak.
- Boş durumda demo değerleri canlı veriye karıştırmak veya test yapılmadığı halde kabul tablosunu geçti yazmak.

## 29. Metinler ve elle doğrulanabilir örnek veri

### 29.1 Arayüz metni örnekleri

| Bağlam | Kullanılacak dil örneği |
| --- | --- |
| Başarı | “Ürün kaydedildi.” |
| Kaydetme hatası | “Ürün kaydedilemedi. Girdiğiniz bilgiler korunuyor.” |
| Eksik alan | “Ürünü yayınlamak için satış fiyatını ve kapak görselini ekleyin.” |
| Belirsiz ödeme | “Ödeme sonucu henüz doğrulanmadı. Sonuç kontrol ediliyor.” |
| Belirsiz iade | “İade isteği alındı. Sağlayıcının sonucu bekleniyor.” |
| Filtre boş | “Bu filtrelere uyan sipariş bulunamadı.” |
| Geçersiz SKU | “Bu SKU başka bir varyantta kullanılıyor.” |
| Stok sınırı | “Kullanılabilir stok bu işlem için yeterli değil.” |
| Oturum bitişi | “Oturumunuz sona erdi. Devam etmek için tekrar giriş yapın.” |
| Yetki | “Bu işlemi yapma yetkiniz yok.” |
| Güvenli dışa aktarma | “Seçili filtrelerdeki 48 sipariş dışa aktarılacak. Dosya müşteri iletişim bilgileri içerir.” |

Hata metni kişiyi suçlamaz, teknik kelimeleri kullanıcıya yığmaz ve olmayan bir destek kanalı vaat etmez. “Harika!”, “Muhteşem satışlar!” gibi tekrar eden kutlama dili kullanılmaz.

### 29.2 Hesap kontrolü için küçük veri kümesi

Bu küme sentetiktir; ekran görüntüsündeki gerçek kişileri içermez. Amaç tanımların elle hesaplanabilmesidir. Test dönemi Türkiye saatinde **1 Ekim 2026 00.00 dahil – 8 Ekim 2026 00.00 hariç** alınır. Aşağıdaki vergi ayrımları test girdisidir; işletmeye vergi oranı önerisi değildir.

| Kayıt | Dönemdeki olay | Ürün tutarı / indirim / tahsilat |
| --- | --- | --- |
| Sipariş A | Dönemde oluşturuldu ve ilk kez ödendi; P1'den 2 adet | Vergi hariç brüt ürün 200,00 TRY; ürün indirimi 20,00 TRY; ürün vergisi 36,00 TRY; kargo toplamı 30,00 TRY; tahsilat 246,00 TRY |
| Sipariş B | Dönemde oluşturuldu ve ilk kez ödendi; P2'den 1 adet | Vergi hariç ürün 200,00 TRY; indirim yok; ürün vergisi 40,00 TRY; kargo yok; tahsilat 240,00 TRY |
| Sipariş C | Önceki dönemde oluşturuldu ve ödendi; dönem içinde ürün para iadesi doğrulandı | Ürün bedeli iadesi vergi hariç 100,00 TRY; vergi iadesi 20,00 TRY; toplam para iadesi 120,00 TRY |
| Sipariş D | Dönemde oluşturuldu, ödeme doğrulanmadı | Satış/tahsilat ve çok satan hesabına girmez; oluşturulan sipariş sayısına girer |
| Üyeler | Dönemde iki gerçek müşteri üyeliği ilk kez etkinleşti | Bir ayrı admin kaynaklı doğrulanmamış müşteri kaydı ve personel hesabı hariç |

Beklenen sonuçlar:

| Gösterge | Elle hesap | Beklenen değer |
| --- | --- | ---: |
| Siparişler | A + B + D | 3 |
| Ödenen sipariş | A + B | 2 |
| İndirim sonrası ürün satışı, iade öncesi | `(200 − 20) + 200` | ₺380,00 |
| Net ürün satışı | `380 − 100` | ₺280,00 |
| İade edilen tutar | `100 + 20` | ₺120,00 |
| Ortalama sipariş | `380 / 2` | ₺190,00 |
| Dönemdeki tahsilat | `246 + 240` | ₺486,00 |
| Dönemdeki tahsilat eksi para iadesi | `486 − 120`; ürün net satışı değildir | ₺366,00 |
| Yeni üyeler | İki etkinleşme | 2 |
| Çok satan ürün sırası | P1: 2 adet, P2: 1 adet | P1, ardından P2 |

P1 satış tutarı 180,00 TRY, P2 satış tutarı 200,00 TRY'dir. P1 adetçe önde olduğu için varsayılan Çok satan ürünler sıralamasında ilk gelir. Aynı ödeme bildirimi iki kez verilince bütün sonuçlar aynı kalmalıdır.

Ek stok örneği: fiziksel toplam 20, bunun içinde satılamaz 2, aktif rezerve 3 ise kullanılabilir stok `20 − 2 − 3 = 15`tir. UI bu alanları ayrı gösterir. İade talebi açmak bu 20'yi artırmaz; uygun fiziksel iade kabulü ayrı stok hareketidir.

Bu tablo uygulamada henüz çalıştırılmış bir test sonucu değildir. Otomatik/manuel karşılıkları geliştirildiğinde gerçek sonuç ve kanıt `test/final.md`ye eklenir.

## 30. Tasarım kabul ölçütleri

### 30.1 Görsel ve davranış kontrolleri

| No | Kontrol | Geçiş ölçütü |
| --- | --- | --- |
| UI01 | Referans bileşen eşleştirmesi | R01–R36 için tablodaki karşılık uygulanmış veya belirtilen koşul doğru gösterilmiş |
| UI02 | 1.400/1.440 px ana ekran | Koyu menü, beyaz üst çubuk, dört kart, iki ana panel; taşma/örtüşme yok |
| UI03 | Başlık ve ölçek | Tek H1, tutarlı font/boşluk; rakamlar ve Türkçe metin kesilmeden okunuyor |
| UI04 | Tarih ve karşılaştırma | Aynı aralık/kesim zamanı; önceki eşit sürenin sınırları doğru; güncel işler ayrı |
| UI05 | Dashboard hesapları | Bölüm 29'daki elle hesapla aynı; tekrar bildirim değerleri çoğaltmıyor |
| UI06 | Veri durumları | Sıfır, veri yok, hata, eski veri ve uygulanamaz durumları ayrı |
| UI07 | Kart/rapor bağlantısı | Tıklanan metriğin filtre/tanımı rapora doğru taşınıyor |
| UI08 | Grafik erişimi | Birimler doğru; negatif/eksik veri dürüst; tablo alternatifi var |
| UI09 | Liste standardı | Sayfalama sunucuda; filtre/geri dönüş/sıralama ve seçim kapsamı tutarlı |
| UI10 | Ürün ve medya | 0/1/5/8 görsel, sıra/kapak/alt metin/varyant, kısmi yükleme hatası çalışıyor |
| UI11 | Katalog ölçeği | 500/2.500 ve 1.000/5.000 ürün/kaynak görsel veri setlerinde aynı akış; bütün katalog indirilmemiş |
| UI12 | Stok | Fiziksel/satılamaz/rezerve/kullanılabilir ayrımı; gerekçeli hareket; iade talebi stok artırmıyor |
| UI13 | Sipariş | Ödeme/hazırlama/gönderi ayrı; tarihsel satır/adresler korunuyor |
| UI14 | İade | Kısmi tutar, önceki iadeler, kalan sınır, ürün/para ayrımı ve belirsiz sonuç doğru |
| UI15 | Kampanya | Kapsam/koşul/limit/birleşme, önizleme ve bekleyen kullanım hakkı anlaşılır |
| UI16 | Entegrasyon gerçeği | Test/canlı, manuel/API, doğrulanmış/belirsiz sonuçlar ayırt ediliyor |
| UI17 | Yetki | Menü, alan, API ve dosya birlikte korunuyor; maliyet/para iadesi erişimi atlatılamıyor |
| UI18 | Giriş/MFA/oturum | Yönetici MFA, kurtarma, oturum iptali ve yeniden doğrulama çalışıyor |
| UI19 | Form dayanıklılığı | Hatalı kayıtta veri korunuyor; eski sürüm yazması sessizce ezmiyor |
| UI20 | Mobil | 320/360/390/768/1.024 px; menü, filtre, form ve kritik onay tamamlanabiliyor |
| UI21 | Erişilebilirlik | Klavye, odak, kontrast, etiket, hata ve tablo/galeri alternatifleri manuel kontrol edilmiş |
| UI22 | İçerik/sözleşme | Taslak/yayın ve sürümler ayrılmış; eski sipariş metni değişmiyor |
| UI23 | Aktarım ve rapor | Hata satırları/sonuç sayıları doğru; özel dosyalar korumalı; tahmin gerçek veri değil |
| UI24 | Müşteri tarafının sınırı | Bu dosya müşteri ekranlarını tamamlandı saymıyor; boş bölüm korunuyor |

### 30.2 İşletme temsilcisiyle görev kontrolü

En az bir gerçek işletme temsilcisi 27. bölümdeki ürün ekleme, stok düzeltme, sipariş hazırlama, kısmi iade, kampanya ve CSV düzeltme görevlerini dener. Önce ek açıklama yapılmadan ilerlemesi izlenir; takıldığı etiket, yanlış hedef, geri dönüş ve aldığı yardım kaydedilir.

Geçiş hedefi: temel görevler geliştiricinin ekranı devralmasına gerek kalmadan tamamlanabilmeli; para, stok veya yetkiyi yanlış etkileyen kritik kullanım hatası kalmamalıdır. Süreler ilk gözlemde ölçülür; ölçülmemiş “30 saniyede ürün ekleme” garantisi yazılmaz. Yardım gerektiren bir görev, çalışan buton var diye kabul edilmiş sayılmaz.

### 30.3 Gereksinim bağlantıları

| `intent.md` gereksinimi | Bu belgedeki tasarım karşılığı |
| --- | --- |
| REP-01/02/03 | Yapılandırma sınırı, tek işletme bağlamı, marka/erişim ayrımı; 1, 6, 20–22, 28 |
| ADM-01, ANA-01/02 | Çerçeve, dashboard, metrik/rapor tanımı; 7–8, 23, 28–29 |
| CAT-01/02/03 | Ürün, varyant, medya, kategori/koleksiyon, CSV; 12–13 |
| INV-01 | Stok tanımları ve düzeltme; 13.1, 29.2 |
| ORD-01/02 | Sipariş, iptal, fiziksel ve finansal iade; 14–15 |
| PRM-01 | Kampanya/kupon kural ve önizleme; 16 |
| SHP-01 | Paket, kısmi gönderi, takip ve manuel/API ayrımı; 17 |
| PAY-01, FIN-01 | Ödeme, para iadesi, mutabakat ve fatura; 15, 18 |
| CRM-01, SUP-01 yönetici tarafı | Müşteri/izin ve destek yönetimi; 19 |
| IAM-01, SEC-01 | Alan/işlem yetkisi, MFA, oturum, gizli ayarlar; 21–22, 24 |
| CMS-01 | İçerik editörü/menü/yayın kalıpları 20.1; müşteri tema alanları 20.2 nedeniyle kısmen açık |
| LEG-01, SEO-01, MSG-01 | Sözleşme/SEO ve bildirim araçları; 19.3, 20–21 |
| UX-01, A11Y-01, PERF-01 | Ortak durumlar, cihaz/erişilebilirlik ve yükleme; 9–11, 24–26 |
| OPS-01/02 | Gerçek sistem/iş durumu ve denetim yüzeyleri; 14.5, 21.5, 22.4 |
| WEB-01/02/03, CART-01, CHK-01, ACC-01/02 | Müşteri ekranları bu teslimde tasarlanmadı; ilgili gereksinimler korunuyor |

### 30.4 Kabul kaydının sınırı

UI01–UI24 ölçütleri bir test planıdır; durumları şimdilik **Çalıştırılmadı**dır. Çalışan ürün, ekran görüntüleri, cihaz ölçümleri ve kullanıcı oturumu olmadan “tasarım doğrulandı” yazılmaz. Bu belgenin hazırlanmış olması yönetici yazılımının tamamlandığı veya bütün F02 çıktılarının kapandığı anlamına gelmez.

## 31. Uygulama kararları ve açık girdiler

### 31.1 Bu belgeyle uygulanabilecek kararlar

Referans yerleşimi, 272 px sol menü, dört ana kart, renk/yazı ölçeği, menü sırası, ana ekran metrik tanımları, liste/form standardı, ekran durumları, mobil geçişler ve görev akışları bu belgedeki varsayılan uygulama kararlarıdır. Geliştirici her ekran için bunları yeniden sormadan kullanabilir.

Bu detayların değişmesi gerekiyorsa gerekçe ve etkilenen bileşen/ekran kaydedilir. İşlev, para/stok doğruluğu veya erişilebilirlik sorunu çözmek için ölçü ayarlanabilir; referansla ilişki kaybedilmez. Görsel tercih bahanesiyle V1 gereksinimi atılmaz.

### 31.2 Gerçek girdiler geldikçe tamamlanacaklar

| Açık girdi | Şimdiki davranış | Kesinleşeceği aşama |
| --- | --- | --- |
| Mağaza adı, logo ve sektör | Tarafsız örnek isim/baş harf; sentetik veri | İşletme kurulumu |
| Gerçek varyant türü ve SKU hacmi | Dinamik seçenek editörü; sabit sektör varsayımı yok | Katalog örnekleriyle F03–F05 |
| Dosya/piksel/iş başına yükleme sınırı | Sunucu yapılandırmasından gösterilecek; sınırsız üretim kabulü yok | Gerçek fotoğraf ve hosting denemesi |
| PayTR hesabı ve yetenekler | Test/canlı ve yetenek durumu açık; sahte işlem yok | Entegrasyon denemesi |
| Kargo API ve etiket olanağı | Manuel süreç dürüstçe ayrılır | Taşıyıcı hesabı açılışı |
| Fatura sağlayıcısı / dış süreç | Belge referansı ve süreç durumu; otomasyon iddiası yok | Mali müşavir/işletme girdisi |
| Ekip izinlerinin son hali | Bölüm 22.3 başlangıç matrisi ve sunucu izin adları | F03 ve yetki testleri |
| İade/kargo/kampanya işletme politikaları | Form alanları ve açıklama noktaları hazır; rastgele hukuk kuralı yok | Canlıdan önce onaylı iş kuralları |
| Müşteri mağazası tasarımı | Son bölüm boş; tema önizlemesi/alanları tamamlandı sayılmaz | Kullanıcının sonraki tasarım çalışması |
| Kesin hız ve cihaz kanıtları | Hedef ve kontrol matrisi; sonuç yok | Çalışan uygulama üzerinde F10 |

Açık girdiler tasarımın geri kalanını geliştirmeyi engellemez. Gerçek sağlayıcı yeteneği, iş kuralı veya güvenlik sınırı gerektiren düğmeler bu bilgi gelmeden üretimde çalışıyormuş gibi açılmaz.

---

## B. Müşteri mağazası tasarımı

<!-- Kullanıcının 31 Ekim 2026 tarihli talebiyle bu bölüm bilerek boş bırakıldı. -->
