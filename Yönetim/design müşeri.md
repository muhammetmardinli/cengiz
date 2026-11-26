# design.md — Giyim mağazası ve yönetici paneli tasarım şartnamesi

| Alan | Değer |
| --- | --- |
| Sürüm | 1.0 |
| Tarih | 8 Kasım 2026 |
| Kapsam | A: Yönetici paneli (1–31); B: Kadın ağırlıklı giyim mağazası (B01–B36), ortak standartlar ve yayın bağlantısı |
| Müşteri mağazası | 8 Kasım talebiyle B bölümünde ayrıntılandırıldı; kadın öncelikli, erkek alanı mevcut; IP-26 örnek görselli yerel prototip incelemede |
| Durum | Geliştirmede kullanılacak ayrıntılı tasarım şartnamesi; çalışan arayüz veya tamamlanmış kullanıcı testi değildir |
| Görsel dayanak | Yönetim dashboard referansı ve 8 Kasım tarihli 18 müşteri mağazası/palet görüntüsü; B02 |
| Bağlı belgeler | intent.md 1.6, arch.md 0.6, roadmap.md 1.6, work-packages.md 1.1; IP-26 tasarım belgesi, IP-27–29 uygulama |
| İlk işletme | Türkiye, Türkçe, TRY, bir aktif depo; 500 ürünle başlangıç, 1.000 ürüne büyüme |
| Medya hedefi | Ürün başına ortalama beş kaynak görsel; beş sabit üst sınır değildir |

Görsel referans: [Kullanıcının paylaştığı dashboard](https://chatgpt.com/library?file_id=libfile_b437ed81ae8881918db9119836c9fde3&account_id=personal).

Bu belgeyi uygulayan geliştirici önce 1–8. bölümleri okuyarak ortak çerçeveyi ve ana ekranı kurar. 9–11. bölümler bütün ekranların bileşen sözleşmesidir. 12–23. bölümler modül ekranlarını, 24–31. bölümler durumları, cihaz davranışını, uygulama sınırlarını ve kabul ölçütlerini tanımlar. B01–B36 müşteri mağazasının uygulanacak tasarımını, araştırma kaynaklarını, yönetim bağlantılarını ve 48 kabul senaryosunu içerir. A bölümündeki renk/ölçüler admin içindir; storefront sf.* tokenlarını kullanır.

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
| Müşteri mağazası: marka, bütün sayfalar, hareket, admin bağlantısı, kaynaklar | [B bölümü](#b-müşteri-mağazası-tasarımı) — B01–B36 |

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
8. Müşteri mağazasının sayfa düzeni ve alışveriş akışı B bölümünde tanımlıdır. Yönetim paneli ile storefront veri/iş kurallarını paylaşır; farklı görsel tokenları açık kapsamda kullanır.

### 1.2 Belgeler arasındaki ilişki

| Soru | Yetkili belge |
| --- | --- |
| Hangi özellik ilk sürümde gerekli? | `intent.md` |
| İşlem ve veriler nasıl güvenilir yürütülür? | `arch.md` |
| Hangi sırayla geliştirilir, hangi aşamada doğrulanır? | `roadmap.md` |
| Ekran ne gösterir, nerede gösterir, nasıl tepki verir? | Bu belge |
| Hangi senaryo gerçekten çalıştırıldı, sonucu ne? | Geliştirmede tutulacak `test/final.md` |

Çelişki görülürse geliştirici sessizce yeni iş kuralı seçmez; etkilenen gereksinimle kaydeder. 31 Ekimde yalnız admin tasarlandı; 8 Kasım kullanıcı talebiyle müşteri bölümü açıldı. F02/IP-26 için belge hazırlanmıştır; gerçek arayüz/görev ve cihaz kabulü henüz yapılmış sayılmaz.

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

### 20.2 Mağaza alanları ve tema ayarları

İşletme logosu, marka adı ve onaylı storefront tema tokenları yönetim formunda tanımlanır. Ana sayfanın güvenli bölüm tipleri, banner yerleşimi ve menü/yayın bağlantıları B09 ile B25–B27 içindedir. Serbest HTML/JS çalıştıran genel amaçlı site kurucu gerekmez.

İçerik → Ana sayfa ve Menüler ekranları B26 şemasını kullanır. Kategori yayını, menü yerleşimi ve ana sayfa kürasyonu ayrı kontrollerdir; müşteri görünümüne etkisi yayın özetinde gösterilir. Şartnamenin varlığı CMS-01 kodu veya gerçek önizleme testinin tamamlandığı anlamına gelmez.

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

Telefon OTP/SMS menüsü V1'de bulunmaz. Müşteri giriş seçeneklerinde e-posta doğrulama ve hedeflenen Google girişi vardır; müşteri ekranlarının tasarımı B19 ve B32'de tanımlıdır. Yönetici MFA'sı bu ayardan bağımsızdır ve açık kalır.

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

İçerik → kurumsal sayfa → taslak düzenleme → güvenli önizleme hazırsa kontrol → Yayınla → sürüm/zaman kaydı. Sözleşme seçildiyse eski sürüm korunur. Müşteri teması uygulanmamış alanlarda önizleme gerçek durumu açıklar; B bölümündeki şartname uygulama tamamlandı anlamına gelmez.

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
- B bölümünün belirlediği müşteri tasarımını uygularken kendi başına başka tema, renk veya akış seçmek.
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
| UI24 | Admin/storefront sınırı | B tasarım sözleşmesi mevcut; ayrı tokenlar ve veri/yayın bağlantısı tutarlı; çalışan müşteri kabulü kanıtla veriliyor |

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
| CMS-01 | İçerik/menü/yayın 20.1–20.2; storefront güvenli bölüm şeması B09/B25–B27; gerçek uygulama ve test bekliyor |
| LEG-01, SEO-01, MSG-01 | Sözleşme/SEO ve bildirim araçları; 19.3, 20–21 |
| UX-01, A11Y-01, PERF-01 | Ortak durumlar, cihaz/erişilebilirlik ve yükleme; 9–11, 24–26 |
| OPS-01/02 | Gerçek sistem/iş durumu ve denetim yüzeyleri; 14.5, 21.5, 22.4 |
| WEB-01/02/03, CART-01, CHK-01, ACC-01/02 | B06–B23/B32 müşteri sayfa/akışları; B34 kabul senaryoları; uygulama kanıtı ayrı |

### 30.4 Kabul kaydının sınırı

UI01–UI24 ölçütleri bir test planıdır; durumları şimdilik **Çalıştırılmadı**dır. Çalışan ürün, ekran görüntüleri, cihaz ölçümleri ve kullanıcı oturumu olmadan “tasarım doğrulandı” yazılmaz. Bu belgenin hazırlanmış olması yönetici yazılımının tamamlandığı veya bütün F02 çıktılarının kapandığı anlamına gelmez.

## 31. Uygulama kararları ve açık girdiler

### 31.1 Bu belgeyle uygulanabilecek kararlar

Referans yerleşimi, 272 px sol menü, dört ana kart, renk/yazı ölçeği, menü sırası, ana ekran metrik tanımları, liste/form standardı, ekran durumları, mobil geçişler ve görev akışları bu belgedeki varsayılan uygulama kararlarıdır. Geliştirici her ekran için bunları yeniden sormadan kullanabilir.

Bu detayların değişmesi gerekiyorsa gerekçe ve etkilenen bileşen/ekran kaydedilir. İşlev, para/stok doğruluğu veya erişilebilirlik sorunu çözmek için ölçü ayarlanabilir; referansla ilişki kaybedilmez. Görsel tercih bahanesiyle V1 gereksinimi atılmaz.

### 31.2 Gerçek girdiler geldikçe tamamlanacaklar

| Açık girdi | Şimdiki davranış | Kesinleşeceği aşama |
| --- | --- | --- |
| Mağaza adı/logo ve kesin katalog | Sektör kadın ağırlıklı giyim olarak netleşti; kimlik varlıkları gerçek işletmeden gelecek | İşletme kurulumu |
| Gerçek varyant türü ve SKU hacmi | Dinamik seçenek editörü; sabit sektör varsayımı yok | Katalog örnekleriyle F03–F05 |
| Dosya/piksel/iş başına yükleme sınırı | Sunucu yapılandırmasından gösterilecek; sınırsız üretim kabulü yok | Gerçek fotoğraf ve hosting denemesi |
| PayTR hesabı ve yetenekler | Test/canlı ve yetenek durumu açık; sahte işlem yok | Entegrasyon denemesi |
| Kargo API ve etiket olanağı | Manuel süreç dürüstçe ayrılır | Taşıyıcı hesabı açılışı |
| Fatura sağlayıcısı / dış süreç | Belge referansı ve süreç durumu; otomasyon iddiası yok | Mali müşavir/işletme girdisi |
| Ekip izinlerinin son hali | Bölüm 22.3 başlangıç matrisi ve sunucu izin adları | F03 ve yetki testleri |
| İade/kargo/kampanya işletme politikaları | Form alanları ve açıklama noktaları hazır; rastgele hukuk kuralı yok | Canlıdan önce onaylı iş kuralları |
| Müşteri mağazası uygulaması | B01–B36 şartnamesi hazır; gerçek UI, ürün görselleri, görev/cihaz testi açık | IP-27–30 |
| Kesin hız ve cihaz kanıtları | Hedef ve kontrol matrisi; sonuç yok | Çalışan uygulama üzerinde F10 |

Açık girdiler tasarımın geri kalanını geliştirmeyi engellemez. Gerçek sağlayıcı yeteneği, iş kuralı veya güvenlik sınırı gerektiren düğmeler bu bilgi gelmeden üretimde çalışıyormuş gibi açılmaz.

---

## B. Müşteri mağazası tasarımı

**Güncelleme: 8 Kasım 2026.** Bu bölüm, kullanıcının yeni talebiyle hazırlanmıştır. İlk işletme kadın giyim ağırlıklıdır; erkek giyim aynı marka altında daha küçük bir ürün alanıdır. Önceki “müşteri bölümünü boş bırak” kararı bu bölümün hazırlanması için kaldırılmıştır. A bölümünün yönetim sistemiyle birlikte uygulanır.

**Durum:** Araştırmaya dayanan ayrıntılı uygulama şartnamesi. Belirlenen ölçüler, zamanlar ve içerik sınırları ürün kararlarıdır; çalışan mağazada doğrulanmış dönüşüm veya performans sonucu değildir. Renk/yerleşim seçimi yapılmıştır; gerçek marka adı, fotoğraflar, stok ve işletme politikaları geldikçe içerik tamamlanacaktır.

**Okuma sırası:** B01–B05 marka ve ortak standart; B06–B12 keşif/katalog; B13–B18 satın alma; B19–B23 hesap ve yardımcı sayfalar; B24 hareket; B25–B27 yönetim bağlantısı; B28–B31 pazarlama/veri/kalite; B32–B36 uygulama ve kabul. Kaynak etiketlerinin bağlantıları B35'tedir.

### B01. Amaç, hedef kitle ve tasarım kalitesi

#### B01.1 Mağazanın konumu

Amaç, kıyafetin kumaşını, kesimini, rengini ve bedenini rahat değerlendirebilen; toplam fiyatı ve teslimat koşulunu anlayıp güvenle alışveriş yapabilen bir mağazadır. Ana ürün fotoğrafları ve kategori düzeni, görsel etkinin ana kaynağıdır. Ürün içeriğini örten hareket veya bütün sayfayı dolduran tanıtım metni kullanılmaz.

Kadın ürünleri ana sayfada ve ilk kategori sıralamasında önceliklidir. Erkek bağlantısı bütün mağazada erişilebilirdir; erkek müşteriye ayrı hesap, ayrı sepet veya ayrı marka rengi dayatılmaz. Kullanıcının yaşı, bütçesi veya tarzı henüz araştırılmadığı için belirli bir demografik profil kesin veri gibi yazılmaz.

| Kullanıcı ihtiyacı | Tasarım cevabı | Ölçülecek sonuç |
| --- | --- | --- |
| Günlük kıyafeti hızlı bulmak | Ürün türüne dayalı menü, görünür arama, tutarlı kartlar | Kategori/arama görevi başarısı |
| Beden ve kalıptan emin olmak | Açık beden düğmeleri, ürün ölçüsü ve model/kalıp bilgisi varsa gösterim | Beden seçimi hatası; beden kaynaklı iade |
| Rengi/kumaşı doğru görmek | Tutarlı ışık, ayrıntı fotoğrafı, yakınlaştırma | Ürün bilgisinin anlaşılması; beklenti uyuşmazlığı |
| İndirim ve toplamı anlamak | Satır bazlı indirim ve açık sipariş özeti | Toplamı doğru söyleyebilme; ödeme öncesi terk |
| Telefonla rahat satın almak | İki sütun katalog, erişilebilir filtre, beden/CTA düzeni | Mobil görev başarısı; checkout hata oranı |
| Üye olmadan ilerlemek | Açık misafir satın alma, kısa kayıt | Misafir checkout tamamlanması |

#### B01.2 Bu projede “AI slop” nasıl denetlenir?

Bu ifade bir sertifika adı olarak kullanılmaz. Buradaki anlamı, ürünün içeriğini ve kullanımını düşünmeden üretilmiş, birbirine benzeyen ve ayrıntıda tutarsız arayüzdür. NN/g'nin değerlendirmesi; belirsiz tariflerde genel görünümler, daha ayrıntılı istemlerde ise daha uygun sonuçlar bulmuş; yine de hiyerarşi, boşluk ve bağlam hatalarını göstermiştir. Bu araştırma, kesin bileşen/durum tanımlamanın gerekçesidir [UX01, UX02].

| Kontrol | Uygulanacak karar | Reddedilecek sonuç |
| --- | --- | --- |
| İçerik önceliği | Ürün ve satın alma bilgisi önce | Büyük slogan yüzünden görünmeyen ürün |
| Görsel kimlik | Tek palet, yazı/boşluk ölçeği, gerçek ürün fotoğrafı | Her bölümde yeni renk ve farklı kart stili |
| Sayfa ritmi | İçerikle ilişkili bölüm yüksekliği | Aralarda gerekçesiz 200 px boşluk |
| Etkileşim | Kullanıcının eylemine kısa ve anlamlı cevap | Her öğenin bağımsız zıplaması veya parlaması |
| Metin | Somut ürün/teslimat/beden bilgisi | “Tarzını yeniden keşfet” gibi her yerde tekrarlanan soyut dolgu |
| Buton | Aynı rol aynı ölçü/renk/durum | Sepete ekle düğmesinin her sayfada başka şekli |
| Veri | Doğrulanmış stok, kampanya ve sonuç | Uydurma yorum, talep sayısı veya rezervasyon süresi |
| Uyumluluk | Mobilde görev tamamlanır | Masaüstünün küçültülmüş ve taşan kopyası |
| Detay | Uzun ad, eksik fotoğraf, hata ve boşluk tasarımı | Yalnız ideal örnek veride güzel görünen ekran |

Cam yüzey veya gradyan kullanmamak tek başına kalite kanıtı değildir. Bu mağazada düz yüzey seçilmesinin amacı kıyafetleri ve fiyatları daha rahat karşılaştırmaktır. Ortak bir UI kütüphanesi kullanılabilir; onun varsayılan stili marka kimliği yerine geçirilmez.

### B02. Gönderilen referansların kullanım haritası

Referanslar, kullanıcının paylaştığı ekran görüntüleri ve hareket hakkındaki açıklamalarıdır. Fotoğraf tek başına bir sitenin bütün hareketini veya kullanılabilirliğini kanıtlamaz. Buradaki davranışlar aşağıda ayrıca tasarlanmıştır. Görüntülerdeki müşteri adı/e-posta, ürün fiyatı, hesap bilgisi ve marka varlıkları test verisine kopyalanmaz.

| Ref | Dosya / görünüm | Alınacak ilke | Projeye uyarlama |
| --- | --- | --- | --- |
| V01 | `image(1).png` — Pura Vida ana banner | Büyük gerçek fotoğraf ve net kampanya odağı | Kadın giyim fotoğrafı, HTML başlık, tek ana CTA |
| V02 | `image(2).png` — Pura Vida kategoriler | Fotoğraflı kategori kartları, okunur alt etiket | Dört öncelikli kategori; stok/içeriğe göre kürasyon |
| V03 | `image(3).png` — Welly | Renkli yatay kayan şerit | Gül vizonu zeminli ince şerit, gerçek mesaj, duraklatma |
| V04 | `image(4).png` — ASOS üst menü | Koyu üst çerçeve, bölüm seçimi ve geniş arama | Espresso header; Kadın/Erkek; beyaz arama |
| V05 | `image(5).png` — Pura Vida footer | Dalgalı bölüm sınırı ve düzenli kolonlar | Espresso footer üzerinde tek düşük hareketli dalga |
| V06 | `image(6).png` — ASOS ikonları | Ortak çizgi kalınlığı, düzenli ikon alanı | Hesap ve sepet; favori yalnız özellik etkinse |
| V07 | `image(7).png` — LCW liste | Üst kapsam ve filtre bağlamı | Bölüm/kategori kırıntısı; az sayıda anlamlı alt kategori |
| V08 | `image(8).png` — LCW kategori açılımı | Grup → alt kategori → editoryal görsel | İçeriğe göre 2–3 metin sütunu ve tek görsel |
| V09 | `image(9).png` — Salomon liste | Solda filtre, geniş ve hizalı ürün ızgarası | Giyimde 3:4 fotoğraf; masaüstünde dört kart |
| V10 | `image(10).png` — Salomon liste sonu | Görülen/toplam ürün ve Daha fazla yükle | İlk 24, ek 24; geri dönüş ve URL durumu korunur |
| V11 | `image(20261108-095831).png` — ASOS ürün | Sol küçük resimler, büyük galeri, sağ satın alma | Dikey giyim fotoğrafları ve görünür beden düğmeleri |
| V12 | `image(20261108-095900).png` — Skechers mobil ürün | Kaydırılan galeri ve alt satın alma alanı | Tek ürün bilgisi kaynağı; görünürlüğe bağlı alt CTA |
| V13 | `image(20261108-095920).png` — Skechers bedenler | Görünür renk ve beden seçenekleri | 44 px ve üstü beden hedefleri; stok açık |
| V14 | `image(20261108-100035).png` — ASOS mini sepet | Eklenen varyantın özeti, iki net devam yolu | Kontrollü sağ panel; süreli stok tutulduğu iddiası yok |
| V15 | `image(20261108-100615).png` — palet | Espresso, ekru, gül vizonu birlikteliği | Birinci palet ana kimlik; koyu vurgu metin/CTA'da |
| V16 | `image(20261108-100714).png` — kayıt | Alanların açık etiketlenmesi ve ilgi alanı | Kısa kayıt; doğum tarihi zorunlu değil; tercih isteğe bağlı |
| V17 | `image(20261108-100754).png` — yüklenme | İşlemin sürdüğünün anlaşılması | Genel sayfada skeleton; kritik geçişte açıklamalı bekleme |
| V18 | `image(20261108-101133).png` — Suwen sepet | Solda satırlar, sağda özet/kupon/kampanya | Aynı hiyerarşi; sunucuyla doğrulanmış indirim ve toplam |

Markaların logo, metin veya fotoğrafları mağazaya taşınmaz. ASOS'taki yeşil, Suwen'deki pembe ve Pura Vida'daki turkuaz tek sitede ayrı CTA renkleri olarak birleştirilmez.

### B03. Marka paleti ve yazı sistemi

#### B03.1 Uygulanacak tek palet

**Karar: Espresso + beyaz/ekru + ölçülü gül vizonu.** Seçim, triko/günlük/iç giyim fotoğraflarına sakin bir çerçeve vermek içindir. “Kadınlar bu renkte daha çok satın alır” gibi ölçülmemiş bir neden ileri sürülmez. Erkek alanında aynı espresso CTA korunur; ürün fotoğrafları ve içerik seçimi farklılaşır.

| Storefront token | HEX | Kullanım |
| --- | --- | --- |
| `sf.canvas` | `#FFFFFF` | Ana çalışma/alışveriş zemini |
| `sf.cream` | `#F7F4EF` | Editoryal alan, kategori etiketi, hafif bölüm ayrımı |
| `sf.imageSurface` | `#F5F3F0` | Fotoğraf yüklenmeden önce ayrılmış galeri/kart alanı |
| `sf.espresso` | `#2C221E` | Header, footer, ana düğme, önemli başlık |
| `sf.espressoHover` | `#44342C` | Ana düğme hover |
| `sf.espressoPressed` | `#1B1512` | Basılı ana düğme |
| `sf.rose` | `#C89B8C` | Marquee ve küçük editoryal yüzey; üstünde espresso metin |
| `sf.roseSoft` | `#F3E7E2` | Kampanya açıklama alanı |
| `sf.stone` | `#7A7067` | Dekoratif çizgi/ikincil yüzey; küçük metin için otomatik kullanılmaz |
| `sf.text` | `#241E1A` | Gövde metni |
| `sf.textMuted` | `#6A625C` | Açıklama ve ikincil metin |
| `sf.border` | `#DDD7D0` | İçerik ayırıcı; form sınırı yerine tek başına yeterli sayılmaz |
| `sf.controlBorder` | `#81766E` | Girdi ve seçenek sınırı |
| `sf.focus` | `#2457CC` | Klavye odak halkası; sıcak paletten ayrı görünür işlev rengi |
| `sf.success` / `successSoft` | `#196B47` / `#EAF5EE` | Doğrulanmış başarı/uygulanan kampanya |
| `sf.warning` / `warningSoft` | `#805000` / `#FFF3D8` | Bekleyen bilgi veya gerçek uyarı |
| `sf.danger` / `dangerSoft` | `#A52A2A` / `#FCEDED` | Form hatası ve gerçek hata; indirim metni de bu koyu tonda olabilir |

Beyaz ve ekru alanlar birbirine büyük kalın kutularla bağlanmaz. Gül vizonu geniş sürekli zemin değildir. Ürün renk seçicisindeki renkler marka paletinden değil gerçek varyanttan gelir; “siyah” ürüne gül rengi swatch verilmez.

Admin `color.*` tokenları A bölümüne aittir. Müşteri tarafı `sf.*` kullanır. Adminin mavi düğmesi storefront'a yanlışlıkla taşınmaz; storefront paleti de durum etiketlerinin anlamını değiştirmez.

#### B03.2 Tipografi

Storefront için **Manrope**, yerel barındırılan Latin Extended font dosyasıyla başlangıç tercihidir; lisans ve Türkçe karakter dosyası uygulamada doğrulanır. Yedek `Arial, sans-serif`. Aynı sayfada ikinci dekoratif yazı ailesi zorunlu değildir. Admin Inter kullanmaya devam edebilir; iki font her route'ta birlikte yüklenmez.

| Rol | Masaüstü boyut / satır | Mobil boyut / satır | Ağırlık |
| --- | --- | --- | --- |
| Ana editoryal başlık | 48 / 56 px; geniş ekranda en çok 56 / 64 | 32 / 40 px | 600 |
| Sayfa H1 | 32 / 40 px | 26 / 34 px | 600 |
| Bölüm H2 | 28 / 36 px | 24 / 32 px | 600 |
| Ürün ayrıntı adı | 24 / 32 px | 20 / 28 px | 500–600 |
| Gövde / form | 16 / 24 px | 16 / 24 px | 400 |
| Ürün kartı adı | 14 / 20 px | 14 / 20 px | 400–500 |
| Ana fiyat | 22 / 30 px | 20 / 28 px | 600 |
| Kart fiyatı | 16 / 24 px | 15 / 22 px | 600 |
| Yardım metni | 13 / 20 px | 13 / 20 px | 400 |
| Menü / düğme | 14–16 / 20–24 px | 14–16 / 20–24 px | 500–600 |

İki satır ürün adı bir sonraki kartın fiyatını hizasız bırakmaz; kart adı alanı iki satırlık yer ayırır. Çok uzun ad üç noktada kesilebilir; tam ad erişilebilir bağlantı adında ve ürün sayfasında vardır. Para tabular rakamla yazılır. Türkçe başlıklarda büyük harf dönüşümü `tr-TR` ile doğru olmalıdır; bütün kelimeler elle büyük harfe zorlanmaz.

### B04. Ölçüler, ızgara ve boşluk mantığı

#### B04.1 Ana kapsayıcı

`container = min(1440 px, viewport − 2 × gutter)`. Gutter: 1.280 px ve üstünde 48 px; 1.024–1.279'da 32 px; 768–1.023'te 24 px; 320–767'de 16 px. 360 px altında 12 px kullanılabilir. Hero/banner onaylı kompozisyonda tam genişlik olabilir; metin ve kartlar ortak kapsayıcıyla hizalanır.

| Genişlik | PLP düzeni | Kart arası | Filtre |
| --- | --- | --- | --- |
| ≥1.280 px | 240 px sol sütun + 32 px boşluk + 4 ürün | 20 px yatay, 32 px dikey | Görünür sol panel |
| 1.024–1.279 px | 216 px sol sütun + 24 px boşluk + 3 ürün | 16 / 28 px | Görünür sol panel |
| 768–1.023 px | 3 ürün | 16 / 28 px | Butonla açılan panel |
| 320–767 px | 2 ürün | 12 / 24 px | Filtre/sıralama alt veya tam ekran paneli |

1.440 px örneği: içerik 1.344 px; filtre ve boşluk çıkarılınca 1.072 px; dört kart `(1.072 − 3 × 20) / 4 = 253 px`. 390 px mobilde içerik 358 px; iki kart `(358 − 12) / 2 = 173 px`. Kart başlıkları bu genişliklerde okunmalıdır.

#### B04.2 Dikey ritim

| İlişki | Masaüstü | Mobil |
| --- | --- | --- |
| İlişkili etiket/alan | 8 px | 8 px |
| Bir form grubu içi | 16 px | 16 px |
| Form grupları arası | 24 px | 24 px |
| Panel iç boşluğu | 24 px | 16–20 px |
| Bölüm başlığı ile içerik | 24 px | 16 px |
| Ana sayfa bölümleri arası | 64 px | 40 px |
| Liste başlığı → araçlar | 24 px | 16 px |
| Kart görseli → metin | 12 px | 10–12 px |
| Footer öncesi | 64 px; dalga kendi ayrılmış alanında | 40 px |

Metin ile ona ait kontrol birbirine, farklı bölümlere olduğundan daha yakındır. Her yere aynı 64 px boşluk konmaz. Footer'ı ekranın ortasına yapıştırmamak için kısa sayfalarda `min-height` çerçevesi kullanılabilir; boş kategori sayfasına sahte ürün veya uzun dolgu metni konmaz.

Köşe ölçeği: ürün görseli 0–2 px, ana düğme 4 px, input 4 px, sepet/özet paneli 6 px, büyük editoryal alan en çok 12 px. Arama alanı ASOS referansı doğrultusunda oval olabilir; bütün düğmeler otomatik hap şekline dönmez. Normal ürün kartında gölge yoktur.

### B05. Ortak buton, form ve ikon standardı

#### B05.1 Tek eylem hiyerarşisi

| Tür | Ölçü / görünüm | Metin örneği |
| --- | --- | --- |
| Ana satın alma | 52 px; mobil 52–56 px; espresso/beyaz; radius 4 px | Sepete ekle, Teslimata devam et |
| İkincil | 48–52 px; beyaz/espresso sınır; aynı radius | Alışverişe devam et, Sepeti gör |
| Küçük işlev | En az 44 px hedef; kompakt görünüm | Uygula, Filtrele, Sırala |
| Metin bağlantısı | Altı çizili veya açık bağlantı durumu | Beden tablosu, Teslimat ve iade |
| İkon | En az 44 × 44 px hedef; ikon 20–24 px | Menü, Ara, Hesabım, Sepetim |
| Beden | En az 44 px yüksek, en az 48 px geniş; 8 px aralık | XS, S, M, L |

44 px proje standardıdır. WCAG 2.2 AA'nın hedef boyut minimumu 24 CSS px ve tanımlı istisnalarla değerlendirilir; “AA her düğmeyi 44 px ister” denmez [UX12]. Satın alma alanında daha rahat hedef seçilmiştir.

Her butonda normal/hover/basılı/odak/devre dışı/yükleniyor/hata sonrası durum tanımlıdır. Ana düğme hover'da `sf.espressoHover`, basılıda `sf.espressoPressed`; yazı beyazdır. Hover şekli veya sayfa boyunu değiştirmez. Odak 2 px halka + 2 px boşluk; koyu zeminde önce açık ayırıcı halka kullanılır.

“Sepete ekle”ye basınca genişlik sabit kalır, küçük ilerleme ikonu ve “Ekleniyor…” görünür. Sunucu sonucu gelmeden sepet sayısı kesin artmaz. Başarıda bir kez duyuru; hata aynı alanın altında kalıcı açıklamadır. Ürün bedeni seçilmemişse eylem **Beden seç** olur ve beden alanına/paneline götürür; açıklamasız pasif kalmaz.

#### B05.2 Form standardı

- Üstte gerçek etiket; placeholder örnek olabilir, etiket yerine geçmez.
- Kontrol yüksekliği en az 48 px; mobil input yazısı 16 px.
- Doğrulama ilk çıkış/gönderimden sonra; ilk açılışta kırmızı form yok.
- Hata ilgili alanın altında, alanla programatik bağlı; gerekirse üstte bağlantılı hata özeti.
- E-posta `autocomplete=email`; parola yeni/mevcut bağlamına uygun; ad/adres/telefon otomatik doldurma desteklenir.
- Yapıştırma ve parola yöneticileri engellenmez. Parola göster/gizle erişilebilir düğmedir.
- Aynı veri farklı adımda tekrar istenmez. Sipariş telefonu hesap doğrulaması değildir.
- Kaydetme/ödeme hatasında hassas olmayan girdiler korunur; kart verisini bizim formumuz saklamaz.

#### B05.3 İkon, etiket ve durum

Tek çizgisel ikon ailesi; ortak stroke/ölçü. Kalp yalnız favori etkinse bulunur. Sepet sayacı **toplam ürün adedi**dir; farklı satır sayısı değildir. “Sepetim, 3 ürün” erişilebilir adı bulunur. İkon üstü sayaç yeni fiyatı/etiketi kapatmaz.

Ürün etiketi en çok iki tane: örneğin Yeni ve İndirim. Yeni etiketi yayın tarihi kuralından, İndirim geçerli fiyat/kampanya kaynağından gelir. “Popüler”, “Çok beğenildi” veya “Son fırsat” kaynaksız üretilemez. Durumlar renk yanında metin taşır.

### B06. Kadın/Erkek, kategori ve koleksiyon mimarisi

#### B06.1 Ayrı kavramlar

| Kavram | İşlev | Örnek |
| --- | --- | --- |
| Bölüm | Ürün keşfinin üst bağlamı | Kadın, Erkek |
| Kategori | Ürün türü hiyerarşisi | Kadın → Giyim → Triko → Hırka |
| Özellik | Filtrelenebilir ürün/varyant bilgisi | Beden M, renk ekru, kumaş pamuk |
| Koleksiyon | Elle veya açık kuralla seçilmiş grup | Yeni gelenler, Günlük seçki, İndirim |
| Menü öğesi | Bir hedefe verilen görünür bağlantı | Üst menüde Triko bağlantısı |
| Ana sayfa bölümü | İçeriğin sayfadaki seçilmiş yeri | Dört kategori kartı, Yeni gelenler şeridi |

Bir ürün birden fazla koleksiyona girebilir. Uygunsa Kadın ve Erkek bağlamlarında aynı ürün/SKU görüntülenebilir; ikinci stok kaydı oluşturulmaz. Bölüm tercihi kişinin cinsiyet kimliği olarak kaydedilmez. Menüde gösterim ürünün kategori üyeliğiyle aynı kayıt değildir.

#### B06.2 İlk işletme için başlangıç ağacı

Bu liste içerik planıdır; bulunmayan ürün grubu müşteriye boş menü olarak açılmaz. İç giyim, ev giyimi ve aksesuar dalları gerçek stok varsa etkinleşir.

| Bölüm | Grup | Alt kategoriler |
| --- | --- | --- |
| Kadın | Yeni gelenler | Son 30 günde ilk kez yayımlanan uygun ürünler |
| Kadın | Giyim / Triko | Kazak, Hırka, Süveter |
| Kadın | Giyim / Üst giyim | Tişört, Bluz, Gömlek, Sweatshirt |
| Kadın | Giyim / Alt giyim | Pantolon, Jean, Etek, Eşofman altı |
| Kadın | Giyim | Elbise, Takım |
| Kadın | Dış giyim | Mont/Kaban, Trençkot/Yağmurluk; yalnız stok varsa |
| Kadın | İç giyim | Sütyen, Külot, Atlet/Body; gerçek ürün türüne göre |
| Kadın | Ev giyimi | Pijama takımı, Gecelik, Sabahlık |
| Kadın | Çorap / aksesuar | Gerçek katalogda bulunan alt türler |
| Kadın | İndirim | Geçerli indirimli uygun ürünler |
| Erkek | Yeni gelenler | Aynı yayın tarihi kuralıyla erkek ürünleri |
| Erkek | Giyim | Kazak/Hırka, Tişört, Gömlek, Sweatshirt, Pantolon/Eşofman |
| Erkek | İç giyim | Boxer, Atlet; gerçek stok varsa |
| Erkek | Ev giyimi / çorap | Pijama, Çorap; gerçek stok varsa |
| Erkek | İndirim | Erkek kapsamındaki geçerli indirimler |

Çocuk, bebek, ev yaşam veya satılmayan markalar LCW ekranında bulunduğu için eklenmez. “Basic”, “Büyük beden”, “Ofis” gibi temalar ancak gerçek ürün özelliği/kürasyon varsa koleksiyon/filtre olarak açılır. Birbirini tekrar eden Kazak/Triko/Kışlık üç ayrı ana kategoriye bölünmez.

#### B06.3 URL ve bağlam

| Sayfa | Adres örneği |
| --- | --- |
| Ana sayfa | `/` — kadın öncelikli ortak vitrin |
| Bölüm vitrinleri | `/kadin`, `/erkek` |
| Kategori / alt kategori | `/kadin/giyim/triko`, `/kadin/giyim/triko/hirka` |
| Koleksiyon | `/kadin/yeni-gelenler`, `/erkek/indirim` |
| Ürün | `/urun/dugmeli-triko-hirka` — bölümden bağımsız tek ürün adresi |
| Arama | `/arama` ve hassas olmayan normalize sorgu durumu |
| Sepet / ödeme | `/sepet`, `/odeme` |
| Hesap | `/giris`, `/kayit`, `/hesabim` |

Ürün için bölüm/kategori başına kopya canonical URL üretilmez. Breadcrumb, geçerli keşif bağlamına göre kurulabilir; doğrudan ürün açılışında tanımlı birincil yol kullanılır. Kataloğa dönüş kullanıcının filtre/sayfa/kaydırma durumunu korur. Bölüm seçimini değiştirince sepet boşalmaz.

### B07. Masaüstü üst çerçeve ve mega menü

#### B07.1 Sıra ve ölçüler

1. **Duyuru:** 28–32 px, ekru zemin/espresso metin; tek kısa doğru mesaj ve gerekirse bağlantı.
2. **Ana çubuk:** 72 px, espresso zemin; logo → Kadın/Erkek → geniş arama → hesap → koşullu favori → sepet.
3. **Kategori satırı:** 44 px; espresso zemin, beyaz bağlantılar; seçili bölümün kategorileri.

Varsayılan kadın satırı: Yeni gelenler, Giyim, Triko, İç giyim, Ev giyimi, varsa Aksesuar, İndirim. Gerçek ürün olmayan bağlantı çıkarılır. 1.024 px altı masaüstü satırını sıkıştırmak yerine mobil menüye geçilir. Header tek seferde 200 px'lik çok katmanlı reklam alanına dönüşmez.

Arama masaüstünde kalan alanın ana kısmını kullanır; logo veya kullanıcı adıyla yarıştırılmaz. Hesap alanında “Giriş yap” veya Hesabım; sepet erişiminde ikon ve sayaç bulunur. Müşteri adının tamamı header'ı genişletmez.

#### B07.2 Mega menü

Giyim gibi geniş grupta sütunlar: **grup seçimi → alt kategoriler → tek editoryal kart**. En çok 3 metin sütunu ve bir görsel; az üründe tek/iki sütun yeterlidir. Menü yaklaşık 360–520 px yüksek olabilir; uzun içerik kontrollü kayar, alt bağlantılar erişilebilir kalır.

- Pointer hover açılışı varsayılan 350 ms; kapanış yaklaşık 180 ms. Bu seçim Baymard'ın 300–500 ms hover gecikmesi bulgusunu uygular [UX03].
- Menüye çapraz ilerlerken komşu başlık hemen menüyü değiştirmez; hedefe güvenli geçiş alanı vardır.
- Tıklama ve klavye ile de açılır. Hover tek erişim yolu değildir.
- Başlık metni kategoriye gider; yanındaki açık adı olan açma düğmesi alt menüyü açabilir. Aynı kontrolün ilk/ikinci tıklaması açıklamasız iki farklı iş yapmaz.
- Escape menüyü kapatır, açan öğeye odak döner. Dışarı tıklama kapatır. Menü açıkken sayfa içeriğine istemsiz tıklama geçmez.
- Masaüstü mega menü modal gibi her seferinde odak hapsetmez; sırayla erişilebilir disclosure navigasyonu kullanılır.
- Kampanya görseli kategori bağlantılarını gölgelemez; menüde dönen reklam videosu yoktur.

Seçili Kadın/Erkek alt çizgi ve metinle belirtilir. Bu seçim diğer cinsiyete ürün bakmayı engelleyen bir profil kuralı değildir. Başka kategoriyi açmak arama girdisini silmez; tamamlanmış gezinmede panel kapanır.

#### B07.3 Kaydırmada header

İlk görünümde bütün çerçeve görünür. Aşağı kaydırmada duyuru/kategori satırı doğal olarak geride kalabilir; 64 px kompakt ana çubuk yapışkan kalır. Yer ayrımı korunur; içerik bir anda yukarı zıplamaz. Yukarı kaydırmada kategori satırı gerektiğinde geri görünür. Klavye odağı içerideyken header saklanmaz.

### B08. Mobil üst çerçeve ve gezinme

Mobil ana çubuk 56 px; solda menü/arama, ortada logo, sağda hesap/sepet. Favori açıksa dar genişlikte hesap menüsüne veya PDP'ye taşınabilir; ikonlar 30 px'e küçültülerek sıkıştırılmaz. Duyuru en çok iki kısa satır; 36 px üstünü zorlamaz.

Menü tam yükseklikli sol paneldir: üstte kapat ve Kadın/Erkek; altında birinci düzey kategori; tıklayınca ikinci düzey, geri satırı ve “Tüm Triko ürünlerini gör”. Üç düzey bütün alt kategorileri aynı anda aşağı doğru yığmaz. Aktif yol korunur; geri düğmesi önce açık alt düzeye döner.

Arama ikonuyla tam genişlikli alan açılır. Yazı alanına odak gelir; mobil klavye içeriğin ana kontrolünü kapatmaz. Sonuç önizlemesi kategoriler ve sınırlı ürünlerle bölünür; Enter arama sonuç sayfasına gider. Oturumlar arasında kişisel veri içeren arama geçmişi kendiliğinden tutulmaz.

Mobilde sabit genel beş ikonlu alt menü varsayılan değildir. Ürün/sepet/checkout sayfalarındaki satın alma çubuğuna yer bırakılır. WhatsApp, çerez tercihi ve yukarı çık butonu aynı sağ alt köşeye yığılmaz; B31 katman kuralları uygulanır.

### B09. Ana sayfa ve bölüm vitrinleri

#### B09.1 Ana sayfanın kesin sırası

14 Kasım 2026 kullanıcı revizyonu: aşağıdaki eski sıralamanın kategori keşfi kısmı artık ayrı stil slayt alanı → yayınlı ana sayfa koleksiyonları → yayınlı ana sayfa kategorileri sırasındadır. Kart ölçüleri, video hazırlığı ve hareket davranışları [IP-39](ip39-home-media.md) kaydında tanımlıdır. Mobil otomatik slayt kullanılmaz.

| Sıra | Bölüm | Masaüstü | Mobil | Kaynak / sınır |
| --- | --- | --- | --- | --- |
| 1 | Üst çerçeve | B07 | B08 | Menü yayını ve mağaza ayarı |
| 2 | Ana editoryal banner | Yaklaşık 2/3 fotoğraf, 1/3 başlık/metin; 480–560 px yükseklik | Fotoğraf ve kısa metin; toplamı yaklaşık 440–560 px; gerçek görsele göre | Bir aktif taslak/yayınlı hero |
| 3 | Kayan marka şeridi | 40 px; tek kesintisiz hat | 32–36 px; duraklatılabilir | En çok 3 kısa mesaj; B24 |
| 4 | Kategori keşfi | 4 görsel kart; en çok 6 seçilebilir | 2'den biraz fazla görünen yatay manuel şerit veya 2×2; varsayılan 2×2 | Editörün seçtiği aktif kategoriler |
| 5 | Yeni gelenler | En çok 8 ürün, 4×2 | 2 sütun, en çok 8 ürün | Son 30 gün; ilk yayın tarihi |
| 6 | Sezon/ürün hikâyesi | Bir fotoğraf + kısa kumaş/kullanım anlatımı | Fotoğraf, sonra metin; tek CTA | En çok 1 blok |
| 7 | Öne çıkanlar / Çok satanlar | 4 ürün | 2×2 | Gerçek satış varsa tanımlı çok satan; yoksa Öne çıkanlar |
| 8 | Erkek koleksiyonuna geçiş | Daha kısa yatay editoryal alan | Tek sade kart/bağlantı | Erkek aktif katalog varsa |
| 9 | Hizmet bilgileri | Teslimat/iade/iletişim için 3 kısa bilgi | 3 küçük satır; gerektiğinde bağlantı | Gerçek işletme politikası |
| 10 | Dalga ve footer | B24/B22 kuralları | Daha alçak dalga, akordeon bağlantılar | Marka/iletişim ve izinli abonelik |

Hero carousel zorunlu değildir; varsayılan tek statik kompozisyondur. Ürün/hikâye değişikliği CMS yayınından gelir. Mobil otomatik dönen slayt kullanılmaz. Bu seçim, tüm carousel uygulamalarının yasak olduğu iddiası değildir; bu mağazanın dar odaklı ana sayfa tercihidir [UX11].

#### B09.2 Banner içeriği ve kadın önceliği

Kadın ürün fotoğrafı ana görseldir. Başlık en çok iki satır, açıklama en çok iki kısa cümle, ana CTA “Kadın koleksiyonunu keşfet”. Erkek bağlantısı header'da ve bölüm 8'de bulunur. Ziyaretçiye girişte “Kadın mısın erkek misin?” modalı açılmaz.

Metin mümkünse görselin dışında ekru alan üzerindedir. Üstüne yazılması gereken gerçek kompozisyonda kontrast ve odak noktası ayrı kontrol edilir. Metin fotoğrafa gömülmez. Masaüstü fotoğrafını mobilde rastgele ortadan kırpmak yerine ayrı mobil görsel/odak noktası yüklenir.

Banner linki boşsa bölüm yayımlanamaz. Kampanya bitince banner otomatik yanlış fiyat vaat etmeye devam etmez; yayın süresi ve bağlı kampanya birlikte denetlenir. İndirim yoksa sezon anlatımı kullanılır; hayalî kampanya açılmaz.

#### B09.3 Ürün seçme kuralları

Yeni gelenler ilk yayın tarihine göre sıralanır; açıklama değiştirmek ürünü yeniden yeni yapmaz. Varsayılan pencere 30 gün, admin yapılandırmasıyla değişebilir. Yeterli ürün yoksa daha az gösterilir; aynı ürün tekrarlanarak sekiz doldurulmaz.

Çok satanlar varsayılan son 30 gündeki doğrulanmış ödeme satırlarının satış adedidir; test/draft hariç, ürün bazında kararlı eşitlik kuralı. Bu, admin A/8.6 ile aynı satış adedi tanımıdır; iadeler ilgili raporda ayrıdır. Veri yetersizse elle seçilmiş ürünler **Öne çıkanlar** başlığıyla gösterilir. Sahte Çok satan etiketi kullanılmaz.

`/kadin` vitrini kadın kapsamını; `/erkek` erkek kapsamını kullanır. Erkek kataloğu küçükse 8 ayrı bölümle büyütülmez: hero → aktif kategoriler → ürünler → hizmet/footer yeterlidir. Ana sayfanın kadın ağırlığı bütün ürün listelerini kadın filtresine kilitlemez.

### B10. Kategori vitrini ile ürün listesi ayrımı

Kadın veya Giyim gibi geniş bir grup, kullanıcı alt tür seçmekten fayda görecekse **kategori vitrini** olabilir: breadcrumb → başlık/kısa açıklama → alt kategori kartları → öne çıkan ürünler → tüm ürünlere geçiş. Hırka gibi dar kategori doğrudan **ürün listesi** açar. İki yaklaşım arası rastgele değişmez; kategori kaydında `page_mode=hub/list` belirlenir [UX06].

Liste sayfası sırası: ortak header → breadcrumb → H1 ve gerçek sonuç sayısı → kısa alt kategori bağlantıları varsa → sıralama/filtre/aktif seçimler → ürün ızgarası → görülen/toplam + Daha fazla ürün yükle → gerekiyorsa kısa kategori açıklaması → footer.

PLP'nin üstüne 600 px tanıtım bannerı konmaz. Başlık ve araçlardan sonra ilk ürün sırası erken görünür. Dar kategoride alt kategori yoksa boş chip satırı ayrılmaz. Kategori açıklaması ilk görünümde birkaç satırdır; uzun SEO metni ürünleri aşağı itmez.

Boş kategorinin müşteri menüsünde ne zaman görüneceği B25'teki yayın/uygunluk kuralına bağlıdır. Filtre sonucunun sıfır olması ise bir gezinme hatası değildir; aktif filtreler ve geri dönüş önerisiyle açıklanır.

### B11. Ürün listesi: filtre, sıralama ve devam yükleme

#### B11.1 Filtre yapısı

Masaüstü solda görünür filtre; mobilde sonuç araç satırından açılan panel kullanılır. Filtre sırası: Beden → ürün türü/alt kategori → fiyat → renk → kumaş/kalıp → stok/indirim. Giyim için beden ilk ekranda açık gelir; seçenekler kullanıcı aramadan görülebilir [UX05]. İlgili kategoride bulunmayan özellik gösterilmez.

| Filtre | Gösterim / kural |
| --- | --- |
| Beden | XS–XXL veya gerçek kategori bedenleri; ayakkabı numarasıyla aynı gruba karıştırılmaz |
| Renk | Gerçek renk örneği + metin; yalnız renk dairesiyle seçim yapılmaz |
| Fiyat | Klavyeyle doldurulabilir alt/üst alan; slider varsa ek yöntem |
| Kumaş / kalıp | Gerçek ve normalize ürün özelliği; pazarlama sıfatı değil |
| Stok | “Stoktakiler” isteğe bağlı; varsayılan tükenmiş ürünü sona taşıma politikası |
| İndirim | Gerçek geçerli kampanya/fiyat kaynaklı |

Aynı filtrede seçilen değerler OR, farklı filtre türleri AND ile birleşir. Beden M ve ekru seçilmişse **aynı satılabilir varyantta** bu koşullar sağlanmalıdır; bir rengin M'si ve başka rengin stoğu yanlış sonuç üretmez. Diğer filtreler altında mümkün olmayan seçenekler sayı/disabled ile açıklanır; seçili seçenek gizlenmez.

Masaüstünde seçimden sonra kısa beklemeyle sorgu uygulanır; sonuç alanı güncelleniyor durumundadır. Mobilde seçimler panel içinde taslak olarak değişir; alt sabit **Sonuçları göster (N)** düğmesi uygular. Paneldeki sayım gecikiyorsa eski N yeni sonuçmuş gibi gösterilmez. Vazgeç/kapat taslak filtreyi uygulamaz. Mevcut uygulanmış filtreler listede chip olarak görünür; tek tek ve topluca kaldırılır.

#### B11.2 Sıralama

Seçenekler: Önerilen, En yeni, Fiyat artan, Fiyat azalan, Çok satan. Önerilen gerçek editör sırası ve açık bağlayıcı kurala dayanır; kişisel AI tahmini değildir. Çok satan verisi yoksa seçenek gizlenebilir veya neden açıklanır. Eşitlikte kararlı ürün kimliği kullanılır.

Fiyat sıralaması, etkin filtreyle satın alınabilen uygun varyantın fiyatını kullanır. Kart “₺X'den başlayan” diyorsa X seçili beden/renk bağlamında doğru olmalıdır. Liste içindeki fiyat ile ürün sayfasındaki seçili varyant tutarsız kalmaz.

#### B11.3 Sayfalama ve geri dönüş

İlk 24 ürün, her **Daha fazla ürün yükle** ile 24 ek ürün. Altında “48 / 137 ürün gösteriliyor” ve gerçek oran gösterilebilir. Tüm ürünler yüklendiğinde düğme kalkar; “Tüm ürünler gösterildi” yazar. Sonsuz otomatik kaydırma varsayılan değildir.

Teknik sözleşme: arka planda sayfalı sunucu sorgusu; kullanıcıya aşamalı birleşen liste. URL/sayfa kapsamı, sıralama, filtre, liste anlık görüntüsü ve kaydırma konumu geri dönüş için korunur. Ürün ayrıntısından Back aynı ürünün civarına döndürür [UX07]. Bağlantı yeni sekmede de açılabilir; bütün kartlar yalnız JS click handler değildir.

Filtre/sıralama değişince ilk 24'e dönülür, sonuç başlığına uygun odak/duyuru yapılır. Devam yükleme odağı düğmede veya ilk yeni kayda açık kontrollü yolda kalır; kullanıcı otomatik footer'a atılmaz. Tarayıcı yenilemesi/URL paylaşımı yüklenen kapsamı mantıklı yeniden üretir; arama motoru için gerçek sayfalı bağlantı ve indeksleme politikası ayrıca korunur.

### B12. Ürün kartı ve fotoğraf standardı

#### B12.1 Kart anatomisi

Sıra: 3:4 fotoğraf → ürün adı → gerekliyse kısa tür/kalıp bilgisi → fiyat/karşılaştırma fiyatı → renk sayısı veya sınırlı swatch. Fotoğraf üzerinde sol üstte en çok iki küçük etiket, sağ üstte yalnız etkin favori eylemi. Fiyat fotoğrafın içine yazılmaz.

- Giyim liste fotoğrafı 3:4; aynı sayfada her ürünün fotoğraf oranı aynıdır.
- Model/ürün kadrajı kategori içinde tutarlıdır. Kumaş rengini değiştiren filtre, yapay arka plan efekti veya üründe olmayan ayrıntı eklenmez.
- Ürün tek kareye sığmıyorsa kaynak fotoğraf uygun hazırlanır; keyfî baş/etek/paça kesimi yapılmaz. Otomatik `cover` kırpması her kaynağa kör uygulanmaz.
- Set veya çoklu paketse fotoğraf ve başlık içindeki adet açıkça belirtilir; tek ürünmüş gibi fiyat kıyasına sokulmaz.
- Başlık iki satır, ardından fiyat alanı hizalıdır; kısa başlık aynı satır yüksekliğini kullanır.
- Varyantlarda farklı fiyat varsa başlangıç tutarı açık etiketlidir. Geçerli olmayan eski fiyat çizilmez.
- Mevcut kartın birincil bağlantısı ürün sayfasıdır; içine düğme yerleştirilmiş ikinci iç içe anchor kullanılmaz.

#### B12.2 Hover ve dokunma

Masaüstünde `(hover:hover)`/ince pointer için, hazır ikinci görsel varsa 180 ms opacity geçişi yapılabilir. Önce ikinci görselin hazır olması beklenir; beyaz/kırık görsele geçilmez. Kartın kutusu yükselmez, gölge yayılmaz, komşu ürünler hareket etmez. İsteğe bağlı ölçek en çok 1,015 ve yalnız fotoğraf içinde; ilk sürüm varsayılanı **ölçeksiz ikinci fotoğraf geçişi**dir.

Mobilde hover taklidi veya ilk dokunuşu yutan bir fotoğraf değişimi yoktur; kart tek dokunuşla ürüne gider. İkinci görsel zorla indirilmez. Kart içinden kaydırmalı beş fotoğraf galerisi V1 varsayılanı değildir; ana galeri ürün sayfasındadır.

Giyimde beden seçmeden tek tık hızlı sepet varsayılan yapılmaz. Sonradan hızlı ekleme açılırsa küçük beden seçici, gerçek varyant/stoğa bağlı, aynı sepete ekleme servisi ve hata davranışıyla gelir. Bu, ana ürün sayfasını atlayan bağımsız fiyat hesabı değildir.

### B13. Masaüstü ürün ayrıntısı

#### B13.1 Yerleşim

Breadcrumb altında sol küçük resim sütunu, büyük ana görsel ve sağ satın alma paneli bulunur. Ürün alanı en çok 1.360 px. Küçük resim sütunu 64–72 px, galeriye boşluk 16 px; satın alma paneli yaklaşık 380–420 px; ana kolonlar arası 32–40 px. 1.024 px altında mobil düzen devreye girer.

Galeri giyim için 3:4 kadrajı korur; fotoğrafın tamamı değerlendirilebilir. Büyük görsel ilk görünümün altına uzayabilir; sağ panelde fiyat, varyant ve satın alma eylemi erken görünür. Satın alma paneli yalnız kendi yüksekliği izin veriyorsa header altında sticky olur; uzun panelin altını erişilmez yapan sabitleme yapılmaz.

#### B13.2 Satın alma panelinin kesin sırası

1. Ürün adı, kısa ürün kodu veya açıklayıcı tür.
2. Güncel fiyat, gerçek karşılaştırma fiyatı/indirim varsa; vergi gösterimi.
3. Renk adı ve renk/varyant küçük görselleri.
4. **Beden** başlığı, yanında **Beden tablosu**; altında görünür beden düğmeleri.
5. Varsa kısa kalıp bilgisi: “Model M beden giyiyor” yalnız gerçek veriyle.
6. Adet seçimi gerekiyorsa; varsayılan 1, sunucudaki adet sınırıyla.
7. Tam genişlik ana **Sepete ekle** veya **Beden seç**; koşullu favori ikincil eylemdir.
8. Güncel stok/teslimat ve kargo açıklaması; bilinmeyen bedel ücretsiz varsayılmaz.
9. Kumaş/ürün özellikleri; bakım, teslimat/iade ve ilgili metinler.

Taksit veya kampanya açıklaması ana fiyatın yanında tek kısa satırla özetlenebilir; üç büyük promosyon kutusu beden ve CTA'yı aşağı itmez. Taksit/ücretsiz kargo bilgisi sağlayıcı/işletme tarafından gerçekten sunuluyorsa görünür.

#### B13.3 Galeri ve yakınlaştırma

İlk resim satış kapak görselidir; seçili rengin uygun medyası öne gelir. Ortalama beş görsel beklenir; beş sabit kutu yoktur. Küçük resimler düğmedir; seçili çerçeve, sıra ve açıklama erişilebilir ad taşır. Ana görselde önceki/sonraki ve “2/5” bilgisi olabilir.

Yakınlaştırma tıklamayla açılan kontrollü lightbox'tır; Escape/kapat, odak geri dönüşü ve klavye okları desteklenir. Otomatik sürekli mouse-follow büyüteci varsayılan değildir. Mobil yakınlaştırmada tarayıcı zoom'u engellenmez. Ana görselin büyük kaynağı yakınlaştırma gerektiğinde alınır; bütün orijinaller ilk istekte indirilmez.

#### B13.4 Alt içerik

Ürün özellikleri, kumaş/bakım ve teslimat/iade alanları tek tutarlı akordeon düzenindedir. Ürün ölçüsü kritikse satın alma panelinde de açık bağlantısı bulunur; yalnız sayfa sonunda saklanmaz. Ardından en fazla bir **Benzer ürünler** grubu, gerçek ilgili kategoriden en çok 8 ürün. “Kombini tamamla” ancak editör tarafından gerçek ürün ilişkisi varsa; otomatik alakasız ürünler eklenmez.

Yorum/yıldız V1'de kapalıdır. Açılırsa doğrulanmış kaynak, değerlendirme sayısı, moderasyon ve erişim kapsamı ayrıca geliştirilir; bu tasarım 4,8/5 gibi örnek sayıyı üretime taşımaz.

### B14. Mobil ürün ayrıntısı ve alt satın alma alanı

Sıra: kompakt header → kısa breadcrumb → ürün adı → tam genişliğe yakın galeri → fiyat → renk → beden/tablo → adet → normal CTA → teslimat/iade özeti → özellik akordeonları → ilgili ürünler → footer.

Galeri yaklaşık 3:4 alan ayırır. Fotoğraf yüklenince yükseklik değişmez. Kaydırma yalnız yatay jestte galeriye gider; dikey hareket sayfa kaydırmasını zorlaştırmaz. Görsel sayacı ve manuel kontrol vardır; ürün fotoğrafları kendiliğinden ilerlemez.

**Alt satın alma çubuğu:** normal CTA görünüm dışında kaldığında 72–84 px artı cihaz safe-area kadar alanla açılır. Solda seçili varyantın fiyatı, sağda 52 px düğme. Beden yoksa **Beden seç**, varsa **Sepete ekle**. Normal CTA görünürken alt çubuk geri çekilir; iki farklı fiyat veya bağımsız seçim state'i oluşmaz.

Beden seç düğmesi kullanıcıyı boş bir pasif alanda bırakmaz: renk/beden ve stok seçeneklerini içeren alt panel açar veya görünür beden grubuna odaklar. Sonuçta aynı varyant kimliği kullanılır. Beden paneli açıkken WhatsApp/çerez butonu satın alma düğmesinin üstüne gelemez.

Galeri üzerinde kampanya puanı, sadakat kutusu, geri sayım ve büyük kargo kartları yığılmaz. Bunlar satın alma görevini geciktirmeyecek gerçek bilgiyse kısa metin olarak bulunabilir. Kullanıcının verdiği Skechers mobil örneğindeki alt erişim fikri alınır; sadakat programı V1'e eklenmez.

### B15. Beden, kalıp, renk ve ürün içeriği

#### B15.1 Beden seçimi

Bedenler dropdown yerine görünür düğmelerle sunulur; bu karar, seçeneklerin ve tükenmiş bedenlerin en baştan anlaşılması yönündeki araştırmayla uyumludur [UX04]. Hiçbir beden varsayılan seçilmez. Tek beden ürün açıkça “Standart beden” olarak satılır; kayıt gerçek tek varyanttır.

| Durum | Görünüm / davranış |
| --- | --- |
| Satılabilir | Beyaz yüzey, espresso yazı/sınır; seçilebilir |
| Seçili | Espresso dolgu, beyaz metin, erişilebilir seçili durumu |
| Tükenmiş | Açık yüzey, üstü çizgi ve “Tükendi” erişilebilir açıklaması |
| Seçimden sonra tükendi | Eski seçim korunup uyarılır; ekleme durur; alternatifler gösterilir |
| Hata | Beden grubunun altında somut metin; odağa uygun ilişki |

Tükenmiş bedende bekleme listesi yoksa çalışmayan “Haber ver” CTA'sı gösterilmez. Beden ölçü tablosu ürün kategorisi/kalıbına bağlıdır; bütün giysiler için aynı rastgele XS–XL tablosu üretilmez.

#### B15.2 Ölçü ve fotoğraf veri sözleşmesi

Admin alanları: ürün ölçü tablosu referansı, ölçü birimi, göğüs/bel/basen/uzunluk gibi uygulanabilir ölçüler, ölçümün **vücut mu giysi mi** olduğu; kumaş yüzdeleri, bakım talimatı, kalıp ve varsa model bilgisi. Eksik olan değer uydurulmaz; “bilgi yok” tüm satırları doldurmak yerine gerekli alanda gösterilir.

Örnek ideal beş fotoğraf: önden, arkadan, yan/kalıp, kumaş ayrıntısı, kullanım/ölçek. Bu sıra içerik rehberidir; her üründe aynı insan modeli veya tam beş görsel zorunluluğu değildir. İç giyim/çoklu paket gibi ürün türünde fotoğraf ve hijyen/iade açıklaması gerçek kategoriye uyarlanır.

Renk değişince görüntü, stok, fiyat ve SKU birlikte güncellenir. Yeni görsel gecikirse seçili rengin adı hemen anlaşılır; önceki renkteki fotoğraf yeni renkmiş gibi gösterilmez. Geç gelen önceki istek son seçimi ezmez. Ekran rengiyle gerçek kumaş farkı olabileceği kısa, makul bilgiyle açıklanabilir; yanlış görselin gerekçesi olamaz.

### B16. Sepete ekleme ve mini sepet

#### B16.1 İşlem akışı

Ürün/varyant/adet sunucuya gider → fiyat/stok/yayın doğrulanır → sepet güncellenir → doğru adet ve tutar yanıtı alınır → sepet sayacı değişir → kullanıcıya başarı ve devam yolları gösterilir. Sepete ekleme stok rezervasyonu garantisi değildir; ASOS örneğindeki “bir saat tutuyoruz” mesajı bu sisteme kopyalanmaz.

Masaüstünde sağdan 420–460 px mini sepet; mobilde tam genişlikli alt/yan panel. Üstte başlık ve kapat; altında eklenen ürünün fotoğrafı, ad, renk, beden, adet ve fiyatı; ürün ara toplamı; **Sepeti gör** ve **Ödemeye geç**; alışverişe dönme/kapat yolu. Kargo bilinmiyorsa kısa açıklama vardır.

Panel tıklama sonucu açıldığı için odak içine taşınabilir; modal semantiği, Escape ve odak dönüşü uygulanır. Kendiliğinden 3 saniyede kapanıp kullanıcıyı yarıda bırakmaz. Yalnız hover ile açılan ve fareyi kaçırınca kaybolan sepet varsayılan değildir.

#### B16.2 Hata ve tekrar

Çift tıklama aynı ekleme komutunu iki kez uygulamaz. Yeni ve kasıtlı ikinci ekleme ayrı kullanıcı eylemidir. İstek sürerken düğme yükleniyor; stok değiştiyse mevcut izinli adet ve seçenekler açıklanır. Ucuz, anlık yerel animasyon gerçek sunucu işini tamamlandı saydırmaz.

Mini sepetten Ödemeye geç güncel checkout teklifini alır. Giriş yapılmamış kullanıcı login duvarına yönlendirilmez. Boş sepet, fiyat değişimi veya yetersiz stok varsa ilgili düzenleme yolu açılır; sessizce eksik ürünle ödeme başlatılmaz.

### B17. Tam sepet: Suwen düzeninin uyarlanması

#### B17.1 Masaüstü yerleşimi

En çok 1.360 px kapsayıcı; yaklaşık 2/3 ürün satırları, 1/3 özet, arada 32 px. Başlık **Sepetim (N ürün)**; N toplam adettir. Özet yaklaşık 360–400 px genişliğinde, header altında uygun yükseklikte sticky olabilir.

Satır düzeni: 88–104 px ürün fotoğrafı → ad/renk/beden ve gerekiyorsa ürün kodu → 44 px hedefli adet kontrolü → fiyatlar/indirim → kaldır. Kart ince sınır ve 6 px köşe kullanır; büyük gölge yoktur. Uygulanan kampanya satırın altında kısa etiket olabilir.

Sağ sıra: **Sipariş özeti → Kupon kodu → Kampanyalar → Ödemeye geç**. Kupon ve kampanya alanı kapalı akordeonla başlar; mevcut uygulanmış kampanya özette zaten görünür. Kullanıcı indirim kodu aramaya zorlanmaz. Tek açık/kapalı kontrol ve erişilebilir başlık vardır.

#### B17.2 Tutar sözlüğü

| Satır | Anlam |
| --- | --- |
| Ürünler toplamı | Gerçek sipariş hesabındaki indirim öncesi ilgili ürün toplamı; hayalî referans fiyat değil |
| Ürün indirimi | Geçerli ürün fiyat indiriminin hesaplanan tutarı; zaten düşülmüş toplamdan tekrar düşülmez |
| Kampanya / kupon | Sunucu motorunun izinli satır/sepet indirimleri |
| Ürün net toplamı | Ürün ve sepet indirimleri sonrası ürün bedeli |
| Kargo | Adres/kurala göre gerçek tutar; bilinmiyorsa “Adresinize göre hesaplanacak” |
| Ödenecek toplam | Bilinen bütün kalemlerle nihai tutar; kargo eksikse “Kargo hariç toplam” diye açık etiket |

Vergi dahil fiyat kullanılıyorsa toplam üzerine ikinci vergi eklenmez. Vergi ayrıntısı açıklanır; indirimleri iki kez sayan “tasarruf” hesabı yapılmaz. Kampanya oranı satırda görünse bile toplamı motor hesaplar; tarayıcı yüzdeden ikinci toplam üretmez.

**Sentetik kontrol örneği:** Ürün toplamı 1.000,00 TRY; ürün indirimi −200,00; izinli ek sepet kampanyası kalan 800,00 üzerinden %10, yani −80,00; ürün net 720,00; bilinen kargo 79,90; ödenecek 799,90 TRY. Bu örnek oran/kargo teklifi değildir. Kampanyalar birleşmiyorsa aynı tabloyla iki indirim uygulanmaz; birleşme politikası belirleyicidir.

#### B17.3 Adet, çıkarma ve kampanya seçimi

- Adet 1 iken azaltma silmeye dönüşecekse simge/ad “Ürünü kaldır”dır. Geri alınabilir çıkarma için gereksiz modal yoktur; gerçek geri ekleme destekleniyorsa kısa Geri al yolu vardır ve yeniden fiyat/stok denetlenir.
- Artırma stok/ürün sınırıyla sınırlıdır. Hızlı art arda eylemler son adet sürümüne göre seri/tekrar güvenli işlenir; eski yanıt son adedi ezmez.
- Değişen toplam yakınında “Güncelleniyor” ve sonra sessiz duyuru vardır; bütün sayfa sıfırlanmaz.
- Kupon hatası “Geçersiz” tek sözcüğüyle bırakılmaz: süresi doldu, bu ürünlerde geçerli değil, alt tutar karşılanmıyor gibi güvenli sebep verilir.
- Kampanya seçimi yalnız motorun sunduğu uygun seçeneklerden yapılır. Otomatik en uygun kampanya seçiliyorsa “Uygulandı” doğru kaynaktan gelir; kullanıcı rastgele birden çok kampanyayı üst üste ekleyemez.
- Ücretsiz kargoya kalan tutar yalnız geçerli tarife tabanı biliniyorsa gösterilir; indirim öncesi/sonrası baz B17 açıklamasıyla uyumludur.

#### B17.4 Mobil sepet

Ürün satırları üstte; fotoğraf 80 px, metin yanında, adet/fiyat alt satırda. Özet ürünlerden sonra tam genişlikte, kupon/kampanya altında. 72–84 px alt çubukta toplam ve Ödemeye geç; tam özeti gör bağlantısı olabilir. Bu bar özetin son eylemi görünürken geri çekilir veya aynı eylemin tek görünür örneği olur.

Üç veya on ürün geldiğinde özet görünmez sanılmasın: üstte küçük “Özeti gör” bağlantısı alttaki özete gider. CTA, mobil klavye açıkken kupon alanını örtmez. Boş sepette ödeme çubuğu görünmez; Kadın/Erkek ve son keşif bağlamına anlamlı bağlantılar vardır.

### B18. Checkout ve ödeme

#### B18.1 Akış kararı

**İki ana adım:** 1) Adres ve teslimat, 2) Ödeme. Misafir kullanıcı doğrudan ilk adıma girer. Üstte küçük “Hesabın var mı? Giriş yap” seçeneği bulunur; alışverişe devam için kayıt istenmez. Bu yön, misafir yolunun görünür tutulması ve hesap teklifinin ödeme sonrasına bırakılması bulgularıyla uyumludur [UX08, UX09].

Checkout çerçevesi sade: logo, iki adım bilgisi, güvenli iletişim bağlantısı ve sepete dönüş. Mega menü, kayan şerit, hareketli dalga, newsletter ve çapraz satış kutuları kaldırılır. Aynı font/renk/düğme standardı sürer.

Masaüstünde yaklaşık 760 px form + 360 px özet, arada 32 px; mobilde tek sütun, üstte kısa açılır sipariş özeti. Kullanıcı ödeme öncesi toplamı, kargoyu ve ürünleri görebilir; sürpriz son ücret eklenmez [UX10].

#### B18.2 Adres ve teslimat bileşen sırası

1. İletişim e-postası; isteğe bağlı mevcut hesap girişi.
2. Alıcı ad/soyad; teslimat telefonu ve amacı.
3. Ülke Türkiye sabit bağlam; il → ilçe → gerekiyorsa mahalle/posta kodu → açık adres. Ek adres satırı isteğe bağlı açılır.
4. Adrese uygun kargo seçenekleri: ad, tutar ve yalnız doğrulanmışsa tahmini süre.
5. **Fatura adresi teslimat adresimle aynı** varsayılan; farklıysa açılan alanlar.
6. Bireysel/kurumsal fatura tercihi; yalnız seçilen tipe gerekli alanlar.
7. **Ödemeye devam et**; alan hataları ve kısa veri kullanımı açıklaması.

İl değişince geçersiz ilçe korunmaz; bağlı seçim kontrollü sıfırlanır ve kullanıcı bilgilendirilir. Otomatik doldurma doğru il/ilçe ilişkisini bozmaz. Şehir ve adres doğrulaması sağlayıcıya gönderilebilecek biçimde sunucuda yapılır. Kaydedilmiş üye adresi seçilebilir; misafir adresi hesap adresi diye sessizce saklanmaz.

#### B18.3 Ödeme adımı

Üstte adres/kargo özetleri ve Düzenle; sonra toplam/sözleşme teyitleri; ardından **Siparişi onayla ve ödemeye geç**. Düğme yanında ödenecek kesin TRY tutarı ve ödeme yükümlülüğü anlaşılırdır; işletmeye uygulanacak nihai hukuki metin uzman kontrolünden geçer.

Bu düğme güncel teklif, stok/kupon, sözleşme ve tekrar anahtarıyla sipariş/ödeme niyetini oluşturur; PayTR güvenli alanını açar. Kart bilgileri sağlayıcının barındırdığı/gömülü alanındadır. Gerçek kart tahsilatını yapan sağlayıcı eylemi ayrıca anlaşılır olmalıdır; bizim sayfada birbirine rakip iki bağımsız “Öde” düğmesi oluşturulmaz. Sağlayıcının iç arayüzünü tasarımla tamamen kontrol edebildiğimiz varsayılmaz.

Fiyat/kargo değişmişse yeni toplam açıklanır ve kullanıcı yeniden onaylar. Aynı checkout çift tıklama/yenilemede yeni sipariş çoğaltmaz. Geri dönmek bütün adresi silmez. İzinli ödeme yöntemi yoksa baştan açıklanır; çalışmayan taksit/ödeme logosu görünmez.

#### B18.4 Sonuç sayfaları

| Durum | Başlık / içerik | Ana yol |
| --- | --- | --- |
| Sunucu doğrulamalı başarı | “Siparişiniz alındı”; referans, tutar, ürün ve teslimat özeti, bildirim bilgisi | Siparişi takip et |
| Başarısız deneme | “Ödeme tamamlanamadı”; güvenli hata açıklaması; siparişin gerçek durumu | Sonuç kesinleşmişse güvenli yeni deneme |
| Belirsiz/bekleyen | “Ödeme sonucu kontrol ediliyor”; aynı işlemi tekrar başlatmama açıklaması ve referans | Durumu kontrol et / destek |
| Geç ödeme, stok karşılanamıyor | Durum dürüstçe açıklanır; kayıtlı çözüm/iade süreci | Destek ve takip |

Tarayıcı başarı URL'si tek başına başarı sayfasını kesinleştirmez. Belirsiz işlemde sahte yüzde veya “Ödemeniz kesin alınmadı” iddiası yoktur. Bekleyen ekranı tekrar/geri/yenilemede güvenli referansı korur.

Başarı sonrasında misafire isteğe bağlı hesap oluşturma önerilebilir; sipariş zaten tamamlanmıştır. E-posta sahipliği doğrulanmadan geçmiş siparişleri aynı adrese dayanarak hesaba bağlama yapılmaz. Kutlama animasyonu zorunlu değildir; kısa doğrulanmış başarı ikonu yeterlidir.

### B19. Giriş, kayıt, doğrulama ve toplanacak bilgiler

#### B19.1 Kayıt sayfası

Kapsayıcı 440 px; üstte marka, H1 **Hesap oluştur**, kısa fayda metni. Sıra: test edilmiş/etkin Google ile devam et → “veya” → e-posta → parola/göster → gerekiyorsa ayrı üyelik koşulu teyidi ve aydınlatma bağlantısı → **Hesap oluştur** → Giriş yap bağlantısı. Pazarlama izni ayrı ve önceden seçili değildir.

Zorunlu başlangıç bilgisi e-posta/paroladır. Ad profil için isteğe bağlı olabilir; ad/soyad ve telefon ilk kez teslimat gerektirdiğinde istenir. Referans ASOS formundaki doğum tarihi bu mağazaya zorunlu alan olarak alınmaz. Yaş kuralı gerçekten gerekiyorsa işletme/hukuki amaç ve uygun veri yöntemi ayrıca kararlaştırılır; rastgele 16/18 yaş sınırı kopyalanmaz.

Kadın/Erkek ilgi tercihi kayıt engeli değildir. Doğrulama sonrası isteğe bağlı küçük alan: “Hangi koleksiyonları görmek istersin?” → Kadın, Erkek, Her ikisi; hiçbirini seçmeden devam edilebilir. Bu bir cinsiyet alanı değildir; tercihin nerede kullanıldığı açıklanır. İlk ana sayfada varsayılan kadın vitrini, kişisel tercih çıkarımı yapmadan çalışır.

#### B19.2 Giriş ve kurtarma

Giriş sayfası e-posta/parola, göster/gizle, Parolamı unuttum, Giriş yap, etkinse Google ve Hesap oluştur yolunu sunar. Checkout'tan gelindiyse güvenli dönüş hedefi korunur. “Beni hatırla” eklenirse gerçek oturum politikasını karşılamalıdır; otomatik sürekli giriş varsayımı yoktur.

Kurtarma ekranı tek e-posta alanı ve genel sonuç mesajı kullanır; kayıtlı hesap varlığını gereksiz açığa çıkarmaz. Geçersiz/süresi dolmuş bağlantıda yeni istek yolu vardır. Doğrulama ekranı e-postanın maskeli özeti, gönderim bilgisi, yeniden gönderim ve adres düzeltme yolu içerir; süre/deneme sınırı sunucudan gelir.

Google butonu yalnız uygulama hesabı ve testler hazırsa görünür. Aynı e-posta ile çakışan hesapta güvenli bağlama gerekir. Google hatası e-posta yöntemini ve misafir alışverişi kapatmaz. Telefonla doğrulama/kurtarma V1'de yoktur.

#### B19.3 Alanların amacı ve zamanı

| Bilgi | Gerekli olduğu yer | Varsayılan zorunluluk | Kullanıcıya açıklama |
| --- | --- | --- | --- |
| E-posta | Kayıt; sipariş iletişimi | İlgili akışta gerekli | Doğrulama/sipariş güncellemeleri |
| Parola | E-posta ile hesap | Gerekli; Google akışında kendiliğinden ikinci parola istenmez | Hesap erişimi |
| Alıcı ad/soyad | Teslimat | Gerekli | Paketin teslimi |
| Telefon | Teslimat | V1 teslimat akışında gerekli; OTP yok | Kargo iletişimi; doğrulanmış hesap kimliği değil |
| Açık adres | Checkout | Teslimat için gerekli | Siparişin gönderilmesi |
| Fatura alanları | İşlem türü | Bireysel/kurumsal ve güncel gereğe göre | Belge düzenlenmesi |
| Koleksiyon tercihi | Profil / kayıt sonrası | İsteğe bağlı | Görmek istenen içerik; cinsiyet çıkarımı yok |
| Pazarlama izni | Ayrı tercih | İsteğe bağlı; boş başlar | İzinli kampanya e-postaları |
| Doğum tarihi / medeni durum / gerçek cinsiyet | Varsayılan formda yok | Toplanmaz | Somut ayrı amaç olmadan eklenmez |

Bu alan azaltma kararı, KVKK'nın amaçla bağlantılı/sınırlı/ölçülü veri ilkesiyle uyumluluk hedefler; bu belge tek başına hukuki değerlendirme değildir [UX17]. Verinin hangi hukuki sebebe dayandığı ve saklama süresi işletme envanterinde belirlenir.

### B20. Hesabım ve sipariş takibi

Masaüstü kısa sol hesap navigasyonu + ana içerik; mobil üstte sayfa başlığı ve açılır/geri gezinme. İlk ekran kampanya dashboard'u değildir: son sipariş durumu, hesap doğrulama gereği varsa, adreslere ve kuponlara kısa erişim.

| Sayfa | Bileşen sırası |
| --- | --- |
| Profil | Başlık → ad/isteğe bağlı tercih → e-posta/doğrulama → değişiklik kaydet → güvenlik bağlantısı |
| Adresler | Kayıtlı kartlar → düzenle/sil → yeni adres; boş durumda ekle |
| Siparişlerim | Tarih/durum filtresi → sipariş kartları → sayfalama |
| Sipariş ayrıntısı | Referans/durum → paketler/takip → tarihsel ürün/tutar → adres/fatura → uygun iptal/iade/destek |
| Kuponlarım | Kullanılabilir/gelecek/geçmiş → koşullar → uygun alışverişe git |
| Güvenlik | Parola/bağlı giriş yöntemi → güvenli yeniden doğrulama → oturumlar/çıkış |
| Tercihler | Kanal izinleri → koleksiyon tercihi → kaydet/geri çekme sonucu |

Sipariş kartında ödeme/hazırlama/gönderi kullanıcıya anlaşılır ama ayrı gösterilir. Çok paketli siparişte her paketin adet ve takibi vardır. Profil adresini değiştirmek geçmiş siparişi değiştirmez. Fatura/etiket ve özel dosya erişimi yetkilidir; indirme URL'si tek başına herkese açık değildir.

Misafir takip ekranında sipariş numarası tek başına bilgi açmaz. Süreli ve güvenli bağlantı/doğrulama yöntemi kullanılır; yanlış/süresi geçmiş bağlantı sakin hata ve yeniden erişim yolu verir. Sipariş takip URL'sine açık adres, telefon veya e-posta konmaz.

### B21. Kuponlar, favoriler ve kapsam kontrollü seçenekler

Kupon kartı: kod, tür/değer, kapsam, alt tutar, son tarih ve durum; **Koşulları gör** ve uygunsa ilgili koleksiyona git. Kodu kopyalamak kullanım hakkını tüketmez. Kullanıcıya atanmış kupon başka müşterinin isteğiyle görüntülenmez. Aynı kuponun bulunması bütün sepetlere uygulanabilir olduğu anlamına gelmez.

Favoriler önceki V1 planında sonraki sürümdür. Bu tasarım kalp için bir bileşen sözleşmesi içerir; varsayılan özellik bayrağı kapalıdır. Açılacaksa kapsam kaydıyla küçük ayrı görev gerekir: misafir yerel liste/hesap listesi, birleştirme, sahiplik ve boş/hata durumu. Kayıt olmadan beğenme isteniyorsa yerel liste desteklenmelidir; kalbe basınca açıklamasız kayıt duvarı kurulmaz. Özellik kapalıyken header/kartta boş veya çalışmayan kalp görünmez.

Sadakat puanı, stok gelince haber ver, ürün yorum sistemi, hediye kartı/bakiye ve AI stil önerisi bu referanslar nedeniyle kendiliğinden açılmaz. Satın almayla doğrudan ilgili önerilen ürün/koleksiyon bağlantıları mevcut katalog sınırlarıyla kullanılabilir.

### B22. Destek, kurumsal içerik ve footer

#### B22.1 İletişim ve yardım

İletişim sayfası: başlık → işletme iletişim/çalışma saati → konu seçimi/mesaj → gerekiyorsa doğrulanmış sipariş ilişkisi → gönder → gerçek gönderim sonucu. Telefon zorunluluğu somut destek yöntemi gerektiriyorsa uygulanır; sırf form uzun görünsün diye eklenmez. E-posta yanıtı ve iç ticket kaydı ayrıdır.

SSS: sipariş/ödeme, teslimat, beden/ürün, iade ve hesap grupları; kısa arama isteğe bağlı, anlaşılır akordeon. Yardım metni gerçek politikaya dayanır. Hakkımızda sayfası işletmenin kendi metni/fotoğrafı; kaynağı olmayan kuruluş hikâyesi veya sertifika eklenmez.

Sipariş iadesi: sipariş/satır/adet → gerekçe → politika/uygunluk bilgisi → varsa taşıma bilgisi → talep sonucu. Müşteri talep açınca para iadesi tamamlandı veya stok geri geldi gösterilmez. İç giyim için bütün ürünlere genel “iade yok” hükmü bu tasarımla üretilmez; işletmeye uygulanacak gerçek ürün/politika metni uzman incelemesiyle gösterilir.

#### B22.2 Footer düzeni

Dalganın altında espresso zemin; ilk satır logo/kısa marka bilgisi. Masaüstü bağlantı grupları: **Alışveriş** (Kadın/Erkek/yeni/aktif indirim), **Yardım** (sipariş, teslimat, iade, beden, iletişim), **Kurumsal** (hakkımızda/firma), **Gizlilik ve koşullar**. Ayrı alanda isteğe bağlı e-posta aboneliği; altında gerçek sağlayıcı/ödeme ve firma bilgileri.

Mobilde gruplar akordeon olabilir; iletişim ve önemli koşul bağlantıları erişilebilir kalır. Newsletter'ın uzun metni bütün footer'ı kaplamaz. Alan adı, telefon ve sosyal bağlantılar gerçek işletme ayarlarından gelir. Satılmayan hediye kartı, bulunmayan mağaza ağı veya yapılmayan ödül programı bağlantıları yoktur.

Abonelik tek e-posta ve ayrı izin açıklamasıyla çalışır; kayıtlı üyelik oluşturmaz. İlk sipariş indirimi ancak gerçek aktif kampanya varsa tutarı/koşuluyla gösterilir. Pura Vida'daki %15 ve SMS kulübü kopyalanmaz. Sipariş e-postasıyla pazarlama aboneliği birbirine karıştırılmaz.

Checkout'ta footer kısa metin/iletişim/koşullardan oluşur; dalga, newsletter ve geniş alışveriş kolonları gösterilmez.

### B23. Arama, boş/hata ve stok durum sayfaları

Arama önizlemesi varsayılan iki karakter ve yaklaşık 250–300 ms gecikmeyle başlar. Türler sınırlı ürünler ve uygun kategori/koleksiyonlar. En çok 6 ürün + kısa kategori listesi; Enter tam sonuç sayfası. Sonuçlarda eşleşme bağlamı anlaşılır; SKU tam eşleşmesi doğru ürüne gider. Eski isteğin geç yanıtı yeni sorguyu ezmez.

Arama sonuç sayfası PLP'nin aynı kart/filtre/sıralama standardını kullanır. Serbest metin kişisel veri içerebileceği için telemetri/günlükte ham tutulmaz; URL'ye kişisel veri yazma riski engellenir. URL'de ürün keşif sorgusu kullanılacaksa normalize/sınırlandırılır, hassas içerik korunur; hesap/sipariş bilgisi genel aramaya konu olmaz.

| Durum | Bileşen sırası / davranış |
| --- | --- |
| Arama sonucu yok | Sorgu başlığı → düzeltme önerisi → kategori yolları → filtreyi temizle |
| Filtre sonucu yok | Seçili filtreler → neden → tek tek/ tümünü kaldır; gizli otomatik gevşetme yok |
| Kategori gerçekten boş | Başlık → kısa bilgi → üst kategori veya ilgili yayınlı koleksiyon |
| Ürün tükendi | Ürün ve özellikler korunur → renk/beden durumu → gerçek alternatifler; sahte Haber ver yok |
| Ürün arşiv/silinmiş | Tanımlı 404/410/ilgili yönlendirme; bütün kayıtlar rastgele ana sayfaya atılmaz |
| Ağ/sunucu okuma hatası | Kapsamlı başlık → etkilenmiş alan → güvenli Yeniden dene; gerçek sıfırla karışmaz |
| Çevrim dışı | Kalıcı durum; doldurulmuş hassas olmayan alanlar korunur; ödeme otomatik tekrar başlamaz |
| Oturum bitişi | Girişe güvenli dönüş; özel veri temizliği; hesap eylemi otomatik tekrarlanmaz |
| 404 | Kısa açıklama → arama/kategori/ana sayfa; uzun dekoratif animasyon yok |

### B24. Hareket, yüklenme ve sayfa geçişleri

#### B24.1 Hareket sistemi

Hareketin işlevi değişimi göstermek ve sürekliliği korumaktır. Birden fazla büyük blok aynı anda uçuşmaz. Eğri başlangıcı için `cubic-bezier(0.2,0,0,1)`; çıkış daha kısa olabilir. Aşağıdaki süreler uygulama kararıdır; her arayüz için evrensel en iyi değer olduğu ileri sürülmez.

| Olay | Varsayılan | Azaltılmış hareket |
| --- | --- | --- |
| Düğme renk/odak durumu | 120–160 ms; yer değiştirme yok | Anlık veya kısa renk geçişi |
| Kart ikinci fotoğrafı | 180 ms opacity; yalnız hover ve hazır dosya | Anlık değişim veya kapalı |
| Akordeon | 180–220 ms; içerik sonunda doğal yükseklik | Anlık aç/kapat |
| Drawer / beden paneli | 220–280 ms, kısa konum + örtü geçişi | Konum animasyonu yok; kısa opacity |
| Filtre sonucu | 120 ms görsel durumu; bütün kartlar sırayla uçmaz | Anlık güncelleme |
| Normal route içeriği | Destekli yol için 120–160 ms çapraz solma; çerçeve kalır | Anlık; odak ve başlık güncellenir |
| Ürün galeri elle geçişi | 180–220 ms; dokunma hareketine bağlı | Anlık/çok kısa solma |
| Mini sepet başarı bildirimi | Bir kez, yaklaşık 150 ms; gerçek sonuçtan sonra | Anlık |
| Logo bekleme ikonu | 32–40 px ince çizgi, yaklaşık 900 ms döngü; gerekirse | Sabit ikon + açıklama |

Hızlı cevap gelmişse animasyon tamamlansın diye bekletilmez. Navigasyonda header/footer her seferinde yeniden beyaz flaşla açılmaz. Browser Back, kaydırma restorasyonu veya filtre yükleme için global smooth scroll uygulanmaz. Yumuşak kaydırma yalnız kullanıcının istediği sayfa içi hedeflerde ve azaltılmış hareket kapalıyken kullanılabilir.

#### B24.2 Yüklenme geri bildirimi

- Anlık yerel seçim en geç yaklaşık 100 ms içinde görsel tepki verir. Bu, sunucu işleminin bitmiş olduğu anlamına gelmez [UX20].
- 150–250 ms'den kısa beklemede skeleton zorunlu gösterilmez; boş/yanıp sönen yüklenme alanı yaratılmaz.
- Veri gecikirse gerçek kart/görsel ölçüsünü koruyan mat skeleton; büyük hareketli parlama yerine sakin yüzey. Hareketli shimmer gerekiyorsa hafif, azaltılmış harekette sabit.
- Ödeme alanı veya Google yönlendirmesi hazırlanırken kısa marka ikonu ve “Güvenli ödeme alanı hazırlanıyor…” gibi somut metin kullanılabilir. Her kategori geçişinde tam ekran logo bekletme yoktur.
- Uzun gecikmede yaklaşık 8–10 saniye sonrası açıklama/sonuç kontrol yolu görünür. Bilinmeyen işte sahte %87 ve kalan süre üretilmez.
- Para işlemi belirsizse Yeniden öde otomatik sunulmaz; komut referansıyla durum denetlenir.

Bekleme animasyonu mağazayı hızlı yapmaz; hissedilen beklemeyi doğru açıklamaya yardım eder. Gerçek hız bütçeleri B30'dadır.

#### B24.3 Welly esinli kayan şerit

Varsayılan yer ana hero'nun altıdır; 40 px masaüstü, 32–36 px mobil. Gül vizonu zemin/espresso metin; en çok üç kısa içerik. Örnek: “Yeni sezon triko · Günlük giyim · Ev giyimi”. Gerçek olmayan hızlı kargo veya indirim vaadi yoktur.

Akış hızı yaklaşık 24 px/sn masaüstü, 18 px/sn mobil; doğrusal ve kesintisiz. Tekrarlanan görsel kopya erişilebilir ağaçtan gizlenir; ekran okuyucu aynı cümleyi sonsuz okumaz. Metin bir kez statik erişilebilir içeriktir. Bütün bandın birden fazla çakışan bağlantı katmanı olmaz.

Görünür **Hareketi durdur / Başlat** düğmesi bulunur. Hover ve klavye odakta durabilir; yalnız hover ile durdurma yeterli kabul edilmez. Seçim oturum içinde korunur. Sekme görünmezken veya şerit viewport dışındayken hareket durur. `prefers-reduced-motion: reduce` durumunda statik şerit olur [UX14, UX15].

#### B24.4 Pura Vida esinli footer dalgası

Footer üstünde 64 px masaüstü/40 px mobil ayrılmış SVG alanı; espresso dolgu. Küçük faz hareketi, 9 Kasım 2026 kullanıcı talebiyle yaklaşık 6 saniyelik belirgin döngü; genlik en çok 14 px masaüstü, 8 px mobil. Metin, input veya tıklanabilir alan dalgayla hareket etmez. Dalga içerik yüksekliğini sürekli değiştirmez.

Animasyon dekoratiftir ve `aria-hidden` olur; hareket azaltma açıkken statik dalga. Görünür “Hareketi durdur” kontrolü dekoratif hareketi de durdurur. Sadece footer görünürken çalışır; modal/checkout durumunda kapalıdır. Bu, kullanıcının sevdiği görsel imzayı koruyan proje tercihidir; dönüşümü artırdığı ölçülmüş değildir.

Sürekli hareketli bilginin kullanıcı denetimi için WCAG koşulları dikkate alınır [UX14]. Dalga saf dekor olsa da aynı durdurma tercihiyle kontrol edilmesi ürün standardımızdır. Başka bütün bölümlere ek dalga/paralaks konmaz.

### B25. Yönetim panelinden müşteri mağazasına yayın mantığı

#### B25.1 Ana kural

**Kategori oluşturmak ≠ müşteriye yayımlamak ≠ menüye koymak ≠ ana sayfaya eklemek.** Bunlar ayrı kararlar, ancak aynı panel akışında anlaşılır kontrollerdir. Yönetici kod düzenlemeden her birini yapabilir. Varsayılan yeni kategori taslaktır; yanlışlıkla boş navigasyon oluşmaz.

| Admin işlemi | Doğrudan kategori URL'si | Menü | Ana sayfa | Arama / filtre |
| --- | --- | --- | --- | --- |
| Yeni taslak kategori | Herkese kapalı; yetkili önizleme | Yok | Yok | Yok |
| Kategori yayımlandı, uygun ürün var | Açık | Menü bağlantısı ayrıca seçildiyse | İlgili bölümde seçildiyse | İlgili kapsamda kullanılabilir |
| Menüde göster seçildi | Değişmez | Seçilen bölüm/üst grup/sırada | Otomatik eklenmez | Değişmez |
| Ana sayfa kategori grubuna eklendi ve bölüm yayımlandı | Değişmez | Otomatik eklenmez | Seçilen kart grubunda | Değişmez |
| Son ürün kaldırıldı/arşivlendi | Anlamlı boş/üst yola dönüş; SEO politikası uygulanır | Ürün içermeyen dal için görünürlük kuralı | Boş kart kaldırılır veya editörce seçilmiş geçerli yedek | Boş kategori seçeneği gösterilmez |
| Kategoride stoklar sıfır | Yayınlı ürünler ve Tükendi durumu kalabilir | Sırf stok sıfır diye dal kaybolmaz | Yayın kurallarıyla; tükenmiş ürün tercihi açık | Stok filtresi sonuçları etkiler |
| Kategori yayından alındı | Yeni herkese açık kategori yayını kapanır | Bağlı öğeler devre dışı kalır | Bağlı kartlar kaldırılır/uyarılır | Genel keşiften çıkar |

Uygun ürün: yayınlı, ilgili mağaza/kanal ve bölüm kapsamında, yetkili genel katalog kaydı. Uygunluk ürünün mutlaka stokta olmasıyla aynı değildir. Üst kategori alt dallardaki uygun ürünleri de sayabilir; aynı ürün iki kez sayılmaz. Kampanya süresi ve ürün durumu filtrelerden bağımsız doğru hesaplanır.

#### B25.2 Yönetici kategori formuna eklenecek kontrol grubu

1. **Bölüm:** Kadın/Erkek/uygunsa birden fazla; kategori hiyerarşisinin bağlamına göre.
2. **Üst kategori** ve **Sayfa türü:** Kategori vitrini / Ürün listesi.
3. **Yayın:** Taslak / Yayımla; tarih planı varsa açık.
4. **Müşteri menüsünde göster:** Varsayılan kapalı. Açılırsa menü, üst öğe, etiket ve sıra seçilir.
5. **Ana sayfada kullan:** Var olan kategori bölümüne ekleme veya içerik editörüne geçiş. Bölüm taslaksa “Ana sayfa bölümü henüz yayımlanmadı” gösterilir.
6. **Önizleme:** Masaüstü/mobil, menü yolu ve kategoriye gidecek gerçek hedef.

Yayın özeti örneği: “Kadın → Giyim → Triko altında Hırka menü bağlantısı açılacak. Ana sayfaya eklenmeyecek. 18 yayınlı ürün var.” Bu özet gerçek kayıtlardan gelir; sabit örnek metin değildir.

#### B25.3 Uçtan uca örnek

Yönetici Hırka kategorisini açar, Kadın/Giyim/Triko yolunu seçer; ürünleri ilişkilendirir. Kategori yayımla ve Menüde göster işaretlenir; hedef Triko menüsü, sıra 2. Sunucu kategori/menü referanslarını tutarlı kaydeder; ilgili katalog/menü önbelleklerini yeniler. Müşteri header'da Kadın bağlamında Triko menüsünü açınca Hırka'yı görür. Ana sayfanın dört kategori kartı bu eylemle kendiliğinden beşe çıkmaz; onun seçimi İçerik → Ana sayfa alanından yapılır.

Ürün eklemek de benzer: taslak ürün hiçbir genel alana girmez; yayımlanınca bağlı uygun kategori/kurallı koleksiyona girer. İlk yayın zamanı Yeni gelenler'i besler. “Öne çıkanlar” manuel grubuna girmek ayrı kürasyon; “Çok satanlar” gerçek satış verisidir. Stok/fiyat sonucu checkout'ta yeniden kontrol edilir.

### B26. İçerik yönetim şeması ve admin ekranları

#### B26.1 Güvenli bölüm türleri

| Tür | Düzenlenebilir alanlar | Yayın önkoşulu |
| --- | --- | --- |
| `hero` | Başlık, kısa metin, masaüstü/mobil görsel, alt metin/odak, CTA/hedef, tarih | Görsel, okunur metin, geçerli hedef |
| `marquee` | En çok 3 mesaj, izinli hedef, hareket açık/kapalı | Doğru/aktif mesaj; durdurma kontrolü hazır |
| `category_tiles` | 2–6 kategori referansı, sıra, görsel/etiket override | Yayınlı kategori ve uygun ürün; mobil görsel |
| `product_rail` | Başlık, manuel/yeni/çok satan kaynağı, bölüm, sınır, tümünü gör | Kaynak tanımı doğru; mükerrer ürün yok |
| `editorial` | Görsel, başlık, kısa içerik, tek CTA | Fotoğraf hakkı ve geçerli hedef |
| `department_teaser` | Erkek/Kadın hedefi, görsel, kısa başlık | İlgili bölümde uygun katalog |
| `service_strip` | Onaylı teslimat/iade/iletişim referansları | Gerçek politika; yanlış taahhüt yok |
| `footer` | Grup/bağlantılar, firma bilgileri, abonelik ayarı, dalga | Gerçek iletişim ve aktif linkler |

Genel amaçlı sürükle-bırak site kurucu gerekmez. Bölüm sırası ve görünürlük güvenli sınırlarla değiştirilebilir; header/checkout'un finansal/hukuki temel davranışı serbest editörle bozulamaz. Serbest JS/CSS/HTML enjekte etme alanı açılmaz.

#### B26.2 Admin ekran akışı

İçerik → Ana sayfa: bölüm listesi, sırala, görünürlük, taslak düzenle, Önizle, Yayınla. Her bölümde eksik alan ve hedef hatası kendi satırındadır. Bir görsel yüklemek tek başına ana sayfayı yayımlamaz. Yayın önceki sürümden farklıysa kısa değişiklik özeti gösterilir.

İçerik → Menüler: Kadın/Erkek/ortak header, footer ve mobil bağlamları tek hedef kayıtlarından türetilir. Mobil için ayrı elle tekrarlanan kategori ağacı tutulmaz; görünüm aynı yayımlanmış menüyü cihaz biçimine çevirir. Özel mobil öğe varsa gerçek kapsam ve hedef kaydı bulunur.

Ürün formunda temel katalog alanlarına ek olarak bölüm üyeliği, ana kategori, beden tablosu, yapılandırılmış kumaş/kalıp, bakım, renk-medya ilişkisi ve ilgili ürün seçkisi bulunur. Genel ürün özellikleri normalize alan/şemayla; keyfî satırları her sayfada farklı isimle kullanma yapılmaz.

#### B26.3 Önizleme ve roller

Önizleme üretim yayınına karışmaz. Yetkili staff veya süreli/sınırlı önizleme yetkisiyle açılır, indekslenmez, genel önbelleğe girmez. Taslak ürün/fiyat ve müşteri özel verisi genel ziyaretçiye açılmaz. Yönetici ve editör yayın yetkileri ayrı olabilir; yayın/ağır ayar değişiklikleri audit kaydı üretir.

Adminde kod gerektirmeyen alanlar tanımlıdır; font, palet ve hareket şiddeti sınırsız rastgele değer girilen form değildir. Onaylı tema tokenları/şiddet seçenekleri kullanılır. Erişilebilirlik eşiklerini bozan renk kombinasyonu yayın doğrulamasında engellenir veya somut düzeltme gerektirir.

### B27. Veri, yayın, önbellek ve SEO sözleşmesi

Category, Collection, Product, Variant, MenuItem, HomeSection ve StoreConfig ayrı sorumlulukları korur. `MenuItem.target_id` gerçek kategori/koleksiyon/sayfaya bağlanır; sunucu tarafından doğrulanmış hedef URL üretilir. Görsel etikette bir kelimeyi değiştirmek ürün kimliği veya SKU'yu değiştirmez.

Yayın olayında ilgili detay/liste/menü/ana sayfa cache etiketleri yenilenir. İçerik yayınının bütün ilgili alanlara yansıması için başlangıç kabul hedefi **en fazla 60 saniye**dir; gerçek hostingde test edilmeden garanti değildir. İş sürerken admin “Yayımlandı, mağaza görünümü güncelleniyor” görebilir; dağıtım hatası ayrı uyarılır. Başarısız yenileme sessizce sonsuz eski içerik bırakmaz.

Fiyat/stok/kampanya için cache kesin işlem kaynağı değildir; sepet/checkout otoritatif servisleri kullanır. Görünür tutar değişmişse müşteri bilgilendirilir. İlgili ürün ve görsel sorgusu bütün kataloğu tekrar taramaz; sınırlı ve indeksli erişim kullanır.

IP-30 uygulamasında yalnız mağazanın çok satanlar sıralama puanları 5 saniye bellekte tutulur; eşzamanlı yenileme istekleri tek hesaplamada birleşir. Fiyat, stok ve yayın durumu her liste isteğinde güncel veritabanından okunur. Bu bellek sepet/checkout veya özel hesap verisine kaynak olmaz.

| Değişiklik | Yenilenecek alanlar | Korunacak tarihsel veri |
| --- | --- | --- |
| Ürün yayını/arşivi | Ürün, kategori/koleksiyon listesi, arama, ilgili vitrin | Eski sipariş satırları |
| Fiyat / kampanya | Kart/PDP/listeler, uygun sepet teklifi, yapılandırılmış veri | Siparişin özgün fiyat/dağılımı |
| Stok | Varyant/PDP, stok filtreleri, checkout doğrulaması | Eski stok hareketi ve tahsis kanıtı |
| Kategori / menü | Menü, breadcrumb, kategori hub/list, ilgili vitrin | Sipariş ürün/kategori anlık politika kaydı |
| URL değişimi | Yönlendirme, canonical, sitemap, hedef referansları | Kayıt kimliği ve geçmiş kaynak |
| Görsel / sıra | İlgili kart/galeri, yeni sürümlü dosya anahtarı | Korunan orijinal ve geçmiş bağımlılıklar |
| Sözleşme yayını | Yeni siparişe sunulan güncel sürüm | Önceki siparişte sunulan nihai metin |

Filtre kombinasyonları kontrolsüz milyonlarca indekslenebilir sayfa üretmez. Ürün/kategori canonical ve sitemap politikası mevcut SEO gereksinimiyle uyumludur; admin/hesap/sepet/checkout/önizleme için arama motorundan gizleme erişim kontrolünün yerine geçmez. Fiyat/stok işaretlemesi gerçek görünümle aynı kaynağı kullanır.

### B28. Pazarlama, hedef kitle ve ölçülebilir hipotezler

Burada nöropazarlama, kanıtlanmamış beyin/renk iddialarıyla satış garantisi vermek için kullanılmaz. Karar yükünü azaltma, görsel hiyerarşi, ürünün uygunluğunu anlama ve güvenilir bilgiyle karar verme hedeflenir. Kadın ağırlığı bir katalog/öncelik kararıdır; bütün kadınların aynı renge veya reklama tepki verdiği varsayılmaz.

| Uygulama | Kullanıcıya fayda | Hipotez / ölçüm | Sınır |
| --- | --- | --- | --- |
| Kadın odaklı hero, görünür Erkek | Ana stoğa hızlı erişim; alternatif kaybolmaz | Bölüm seçimi ve kategori bulma görevi | Zorunlu cinsiyet ekranı yok |
| Kısa kategori seçkisi | İlk seçim daha anlaşılır | Kategoriye ulaşma süresi ve hatası | Gerçek stok dışı kategori yok |
| Beden/kumaş/model bilgisi | Uygunluğu değerlendirme | Beden seçimi başarısı, iade gerekçesi | Bilgi yoksa uydurma ölçü yok |
| Görsel tutarlılık | Ürünleri karşılaştırma | Ürün karşılaştırma görevi | Gerçek renk/kumaş bozulmaz |
| Toplamın erken görünmesi | Fiyat belirsizliğini azaltma | Kargo/toplamı anlama, ödeme terk adımı | Bedel bilinmiyorsa açıkça belirtilir |
| Gerçek ücretsiz kargo eşiği | Mevcut avantajı değerlendirme | Sepet değeri ve kârlılık ayrı ölçülür | Ulaşılamayan/yanlış tabanlı eşik yok |
| İlgili ürün önerisi | Alternatif keşfi | İlgili ürün etkileşimi ve satın alma | Checkout'ta zorunlu ek satış yok |
| Gerçek süreli kampanya | Teklif koşulunu anlama | Kupon hata/kullanım ve net satış | Yenilenen sahte sayaç yok |
| İsteğe bağlı e-posta/kupon | Sonradan tekrar erişim | İzinli abonelik/geri çekme | Sipariş şartı veya önceden seçili izin yok |

İlk açılışta e-posta toplama modalı varsayılan kapalıdır; teklif footer/kayıt sonrası uygun bağlamdadır. “Hayır, indirim istemiyorum” gibi utandıran ret metni kullanılmaz. Gerçek olmayan “12 kişi bakıyor”, sahte son stok, rastgele yorum ve geri sayım güven unsuru değildir [UX18].

A/B deneyi ancak yeterli trafik, tanımlı ana metrik ve yanlış başarı riskini değerlendiren örneklem/analiz planıyla açılır. Bir hafta veya birkaç sipariş otomatik kazanan üretmez. Az trafikte önce görev gözlemi ve hata düzeltme yapılır. Ana ölçüler satın alma başarısı/gelir olabilir; iade, hata, performans, izin geri çekme ve destek talebi denge metrikleridir. Sepet tutarını artırırken iadeyi yükselten değişiklik tek başına başarı sayılmaz.

### B29. Veri amaçları, izin ve olay ölçümü

Gerekli sipariş/kimlik kayıtları ile izin gerektiren davranış/pazarlama ölçümü ayrılır. Reddet seçeneği görünür ve anlaşılırdır; reddeden kullanıcı alışveriş yapabilir. İzin kategorileri ve gerçek sağlayıcılar işletme girdileriyle tanımlanır; tasarım kendi başına bütün işlemler için tek hukuki dayanak üretmez.

| Olay / veri | Kaynak | Kullanım | İzin / doğruluk sınırı |
| --- | --- | --- | --- |
| Ürün/liste görüntüleme | Uygun istemci olayı | Keşif/huni | Gereken izin ve kapsama bağlı; kesin satış kanıtı değil |
| Filtre/arama kullanımı | Sınırlı olay | Bulma sorununu ölçme | Ham kişisel sorgu tutulmaz |
| Sepete eklendi | Sunucu sonucu + izinli UI olayı | Sepet başarısı | Aynı eylem çift sayılmaz |
| Checkout başladı | Sunucu/izinli bağlam | Huni | Kart/telefon/adres analitik yüküne girmez |
| Ödeme doğrulandı | Yetkili ticari kayıt | Satış/rapor | İstemci geri dönüşü yerine geçmez |
| İade doğrulandı | Yetkili finans kaydı | Net tutar/iade analizi | Talep açılmasıyla aynı değil |
| E-posta doğrulandı | Kimlik kaydı | Üyelik ve güvenlik | İletişim izni üretmez |
| Pazarlama tercihi | Ayrı kanıt kaydı | İzinli gönderim | Kanal/amaç/kaynak/zaman; geri çekilebilir |

E-posta, telefon, açık adres, parola, kart veya doğrulama belirteci analitik/URL/yüklenme mesajına konmaz. Özel sipariş çıktıları genel medya alanında saklanmaz. Ölçüm engellenirse finansal gerçekler kaybolmaz; huni “izinli/ölçülebilen kapsam” diye açıklanır.

Kişisel tercih, izin geri çekme ve hak talebi ekranları Hesabım/yardımdan erişilir. Yasal saklama nedeniyle hemen silinemeyen kayıtların işlemi kontrollü takip edilir. Gerekli saklama süreleri ve sağlayıcı aktarım konumları işletme/uzman envanterinde kesinleşir; bu belgede rastgele süre yazılmaz.

### B30. Hız ve görsel yükleme bütçesi

Hedefler: mobil ve masaüstü ayrı ölçülerek saha verisinin 75. yüzdeliğinde **LCP ≤2,5 sn, INP ≤200 ms, CLS ≤0,1** [UX16]. Bunlar bu mağazanın şimdiden geçtiği değerler değildir. Saha verisi oluşmadan laboratuvar ölçümü ayrıca etiketlenir; yerel bilgisayardaki sonuç gerçek hosting sonucu diye yazılmaz.

| Alan | Başlangıç uygulama hedefi |
| --- | --- |
| Liste sayfası | İlk 24 ürün; ilk ekran dışındaki fotoğraflar geciktirilir |
| Kart türevi | Yaklaşık 360 px genişlik; 40–80 KB kalite hedefi |
| Orta görsel | Yaklaşık 720 px genişlik; 100–180 KB hedef |
| Büyük galeri | Yaklaşık 1.280 px genişlik; 220–350 KB hedef; yakınlaştırma gereğinde daha büyük kaynak |
| Hero | Ayrı mobil/masaüstü kaynak; mobil yaklaşık ≤200 KB, masaüstü ≤350 KB başlangıç hedefi |
| Font | Gerekli aile/karakter/ağırlıklar; yerel WOFF2; yerleşimi bozmayacak fallback |
| Hareket | Transform/opacity ağırlıklı; bütün sayfa ölçülerini her karede yeniden hesaplama yok |
| Dış betik | Amaç/izin ve maliyet gerekçesi; widget yığılması yok |

Byte boyutları gerçek fotoğrafla kalite/kumaş ayrıntısı kontrolünden sonra kesinleşir; sırf hedefe uysun diye ürün yanıltıcı bulanıklaştırılmaz. Üç sınırlı web türevi mevcut mimarideki yaklaşımla uyumludur; küçük orijinal gereksiz büyütülmez. WebP başlangıç; AVIF ancak işleme/kalite ölçümü uygunsa.

İlk büyük görselin boyutu yer ayrılarak ve uygun öncelikle yüklenir; LCP görseli lazy yapılmaz. Diğer dört kaynak ilk açılışta orijinal boyutla indirilmez. Kart ikinci fotoğrafı ihtiyaç/boşta kaynakla alınır; mobilde gereksiz bütün hover görselleri yüklenmez. Her istekte orijinalden yeniden dönüşüm yapılmaz.

Admin/hesap/sepet/checkout yanıtları paylaşılan genel cache'e girmez. Günlük ürün listesi sorgusu bütün stok/sipariş geçmişini taramaz. Performans düzeltmesi fiyat/stoğu yanlış cache'ten kesinleştiremez. 500/1.000 ürün ve 2.500/5.000 kaynak için disk, inode, DB ve worker yükü birlikte ölçülür.

### B31. Erişilebilirlik ve sabit öğelerin birlikte çalışması

#### B31.1 Renk ve okunabilirlik kontrolü

| Ön plan / zemin | Hesaplanan kontrast | Karar |
| --- | ---: | --- |
| Beyaz / espresso | 15,50:1 | Ana düğme/header yazısına uygun |
| Beyaz / espresso hover | 11,84:1 | Hover yazısına uygun |
| Espresso / gül vizonu | 6,29:1 | Marquee metnine uygun |
| Gövde / ekru | 15,01:1 | Uzun metne uygun |
| İkincil metin / beyaz | 5,98:1 | Küçük açıklama metnine uygun |
| İkincil metin / ekru | 5,45:1 | Yardım metnine uygun |
| Kontrol sınırı / beyaz | 4,42:1 | Gerekli sınır için uygun; küçük yazı rengi olarak kullanılmaz |
| Beyaz / gül vizonu | 2,46:1 | Normal metin/ana CTA yazısı için kullanılmaz |

Normal metin için 4,5:1, büyük metin için ilgili 3:1 eşiği kaynak standartla değerlendirilir [UX19]. Yukarıdaki yuvarlatılmış oranlar yalnız düz renk çiftlerinin hesabıdır; gerçek font, hover, görsel üstü yazı ve devre dışı durumların çalışan UI kontrolünü tamamlamaz.

#### B31.2 Katman ve odak

| Alan | Katman | Birlikte çalışma kuralı |
| --- | ---: | --- |
| İçerik / tablo | 0 | Normal akış |
| PLP araç satırı | 10 | Header altında; sonuç satırını örtmez |
| Header | 20 | Odak içindeyken saklanmaz |
| Yardım/WhatsApp erişimi | 25 | Satın alma barının üstündeki ayrılmış konum veya satır içi bağlantı |
| Mobil satın alma barı | 30 | Alt içerik boşluğu + safe-area; form/klavye kontrolü |
| Menü / arama | 40–50 | Tek aktif gezinme yüzeyi |
| Sepet / filtre / beden paneli | 60 | Aynı anda tek modal panel; arka satın alma barı etkileşmez |
| Kritik modal / izin tercih paneli | 70–80 | Gereken odak/örtü; alt alanlar pasif |
| Toast | 90 | Kapat/kritik CTA ve alan hatalarını örtmez |

Çerez ilk tercih alanı ile satın alma barı birlikte ekranı kapatıyorsa satın alma alanı, tercih paneli açıkken geri çekilir. Kullanıcı tercih sonrası işine döner. WhatsApp müşteri checkout'unda satır içi yardım olabilir; ödeme sağlayıcısının kendi ekranında kontrol vaat edilmez.

Odağın sticky alan altında tamamen kaybolmaması temel gerektir [UX13]; proje hedefi odaklanan kontrolün tamamını görünür tutmaktır. İçeriğe geç bağlantısı, tek H1, mantıklı başlık sırası, gerçek form etiketleri, hataya odak ve ekran okuyucu duyuruları bulunur. Görsel geçiş ve skeleton ekran okuyucuyu tekrar tekrar konuşturmaz.

#### B31.3 Cihaz ve kullanım matrisi

320, 360, 390/393, 430, 768, 1.024, 1.280, 1.440 ve 1.920 px genişlikler kontrol edilir. En az gerçek Android/Chrome ve iOS/Safari üzerinde ürün-bedeni seçme/sepet/checkout; masaüstü Chrome/Edge, Firefox ve Safari üzerinde temel görevler denenir. Ekran görüntüsündeki iPhone emülasyonu gerçek cihaz testinin yerine geçmez.

%200 yazı/zoom ve dar yeniden akış; klavye-only; NVDA/VoiceOver temel akış; azaltılmış hareket ve yavaş ağ kontrolü yapılır. Hover olmayan cihazda kaybolan kontrol veya iOS klavyesinin örttüğü alan kalmamalıdır. Hareketi kapatmak işlevi kapatmaz.

### B32. Sayfa ve bileşen sıralama envanteri

Bu tablo uygulama ekran listesidir. Aynı bileşenin ölçü ve durumları B03–B05'ten gelir; her sayfa yeniden stil üretmez. “Yönetim kaynağı”, o içeriği panelde nereden yöneteceğimizi gösterir.

| Sayfa / route grubu | Ana içerik sırası | Yönetim/veri kaynağı |
| --- | --- | --- |
| `/` | Header → kadın hero → marquee → kategoriler → yeni → editorial → öne çıkan/çok satan → erkek → hizmet → footer | Ana sayfa bölümleri/menü/katalog |
| `/kadin`, `/erkek` | Header → bölüm başlığı/hero → aktif kategoriler → bölüm ürünleri → hizmet/footer | Bölüm kapsamı ve seçki |
| Geniş kategori hub | Breadcrumb → H1 → alt kategori kartları → kısa ürün seçkisi → tüm ürünler | Kategori page mode / alt dallar |
| Kategori/koleksiyon PLP | Breadcrumb → H1/sayı → araçlar/filtre → grid → yükle → kısa açıklama/footer | Kategori/Collection sorgusu |
| Arama | Arama alanı/sorgu → sayı → filtre/sıralama → aynı grid → yükle | Genel katalog arama |
| Ürün desktop | Breadcrumb → küçük resimler/galeri + satın alma → özellik → benzer ürün → footer | Product/Variant/media/size chart |
| Ürün mobil | Başlık → galeri → fiyat/renk/beden → CTA → açıklamalar; koşullu alt bar | Aynı ürün sözleşmesi |
| Mini sepet | Başlık/kapat → eklenen ürün → ara toplam/açıklama → iki devam yolu | Cart sunucu sonucu |
| `/sepet` | Başlık → satırlar + özet → kupon/kampanya → checkout; mobil alt bar | Cart/Quote/Promotion |
| `/odeme` adım 1 | Sade header → adımlar → iletişim/adres → kargo → fatura → devam → kısa footer | Checkout/adres/kargo/fatura |
| `/odeme` adım 2 | Adres/kargo özeti → toplam/metin teyidi → başlat → sağlayıcı güvenli alan | QuoteRevision/OrderLegalSnapshot/PaymentAttempt |
| Ödeme başarı | Durum → referans/tutar → teslimat/ürün özeti → takip → isteğe bağlı hesap | Doğrulanmış Order/Payment |
| Ödeme bekleme | Durum → işlem referansı → kontrol/açıklama → destek | Gerçek işlem durumu |
| Ödeme başarısız | Güvenli hata → korunmuş sipariş/sepet → izinli tekrar/geri | Kesinleşmiş başarısız deneme |
| `/giris` | H1 → etkin Google → e-posta/parola → kurtarma → giriş/kayıt yolu | Auth/oturum |
| `/kayit` | H1 → etkin Google → e-posta/parola → ayrı koşul/tercih → oluştur | Auth/Consent |
| Doğrulama / kurtarma | H1 → kısa neden → ilgili tek alan/durum → yeniden gönder/geri | Süreli kimlik işlemi |
| `/hesabim` | Hesap özeti → doğrulama gereği → son sipariş → kısa yollar | Müşteri sahiplikli kayıtlar |
| Profil | Başlık → ad/tercih → e-posta → kaydet → güvenlik | CustomerProfile/Auth |
| Adresler | Başlık → kartlar → ekle/düzenle formu → sonuç | CustomerAddress |
| Siparişlerim | Başlık/filtre → kartlar → sayfalama | Order müşteri kapsamı |
| Sipariş ayrıntısı / misafir takip | Durum/referans → paket → satır/toplam → uygun işlem → destek | Sipariş snapshot/gönderi/iade |
| İade talebi | Uygun satır/adet → neden → politika/taşıma → gönder → durum | ReturnRequest; para iadesi ayrı |
| Kuponlarım | Başlık/durum → kuponlar → koşul → keşif yolu | CouponAssignment/Redemption |
| Tercihler / güvenlik | İzin/tercih veya güvenlik grubu → yeniden doğrulama gerekirse → kaydet | Consent/Auth audit |
| İletişim / talep | İletişim saatleri → konu/mesaj → isteğe bağlı güvenli sipariş → gönder | SupportTicket/StoreConfig |
| SSS | Başlık → konu grupları → akordeon → iletişim yolu | Yayınlı içerik |
| Hakkımızda / kurumsal | H1 → gerçek metin/fotoğraf → ilgili mağaza/iletişim yolu | Page/işletme bilgileri |
| Teslimat/iade/beden rehberi | H1 → uygulanabilir politika/ölçü → bağlamsal yardım | Sürümlü metin/SizeChart |
| Gizlilik/koşullar/çerez | H1/sürüm → okunur belge → ilgili tercih/iletişim | LegalDocumentVersion/Consent |
| Favoriler | Yalnız etkinse başlık → aynı ürün kartları → gerçek boş durum | Açılmışsa yerel/hesap favori kaydı |
| 404 / erişim / ağ hatası | Kısa durum → güvenli eylem → anlamlı geri dönüş | Route/erişim/istek durumu |

Her sayfada gerekli ortak durumlar: ilk yükleme, gerçek boş, filtre boş, hata, yetki/sahiplik, eski veri, başarı ve gerekiyorsa kaydedilmemiş form. Her route için hepsi uygulanabilir değildir; örneğin Hakkımızda sayfasında sepet işlemi yoktur. Uygulanabilirlik açık kaydedilir, hatalar sessizce genel ana sayfaya yönlenmez.

### B33. Uygulama sırası ve değişiklik kaydı

8 Kasım tasarım kararı `IP-26`nın belge kısmını sağlar. Yerel admin bileşenlerinin uygulanmış olması, gerçek müşteri görevi gösterimi ve cihaz testleri bu metinle tamamlanmış sayılmaz. IP-26 durumu belge ve yerel etkileşimli prototip incelemesidir; IP-27–29 kod/test durumu kendi kanıtını bekler.

| İş | Paket / etki |
| --- | --- |
| Tokenlar, bileşen ve responsive kabuk | IP-07 ortak temel; storefront `sf.*` varyantı IP-27 |
| Kategori/bölüm/menu hedefi ve uygunluk | IP-09/11/14; CMS alanları ve migration |
| Ürün fotoğrafı/kalıp/beden tablosu | IP-09/10; stok/renk IP-12 |
| Kategori ve ürün/arama UI | IP-27 |
| Hesap ve veri alanları | IP-15/28; Consent IP-14 |
| Sepet/checkout/mini sepet | IP-18/19/20/29; Suwen düzeni frontend sözleşmesi |
| Fiyat/kargo/iade açıklaması | IP-16/17/22/23; gerçek iş politikaları |
| Hareket, erişilebilirlik ve ölçüm | Her ekran; IP-30/31 bütünsel kontrol |
| Favori veya yorum gibi ek özellik | Varsayılan kapalı; ayrı kapsam kaydı ve iş gerekir |

Görsel referanslar farklı renk/şekle sahip olsa da tek mağazada tek `StorefrontButton`, `ProductCard`, `VariantPicker`, `PriceBreakdown`, `CartDrawer`, `CheckoutSummary`, `LoadingState`, `ErrorState` ve `PublicationPreview` kalıbı kullanılır. Backend'de ikinci fiyat/indirim motoru yazılmaz. İşletme adıyla koşullar çoğaltılmaz; tema/departman/menü şeması yapılandırmadır.

### B34. Müşteri tasarımı kabul senaryoları

Aşağıdaki SF01–SF48 test planıdır; hepsi bu belge hazırlanırken **Çalıştırılmadı** durumundadır. `test/final.md` gerçek sonuç/kanıtı tutar. Tasarım hazırlanması, testte “Geçti” yazdırmaz.

| Kimlik | Kontrol | Geçiş ölçütü |
| --- | --- | --- |
| SF01 | Tek palet ve eylem rolleri | Bütün müşteri sayfalarında aynı espresso ana CTA; admin mavi stili karışmıyor |
| SF02 | Tipografi/boşluk | 1.440 ve 390 px hesaplarıyla taşma yok; fiyat/etiket hiyerarşisi tutarlı |
| SF03 | Hero ve ana sayfa sırası | Gerçek hedef/görsel; tanımlı bölüm sırası; ilk açılışta ürün erişimi anlaşılır |
| SF04 | Kadın/Erkek bağlamı | Kadın öncelikli; Erkek görünür; bölüm değiştirmek sepeti silmiyor |
| SF05 | Ortak buton hedefleri | Dokunma hedefleri proje 44 px standardını karşılıyor; durumlar erişilebilir |
| SF06 | Masaüstü mega menü | 350 ms tasarım gecikmesi; çapraz geçişte titreme yok; klavye de çalışıyor |
| SF07 | Mobil menü | Alt seviye/geri/kapat ve odak doğru; bütün ağaç kontrolsüz yığılmıyor |
| SF08 | Ürün ızgarası | Belirlenen genişliklerde 2/3/4 sütun; fotoğraf oranı ve fiyat hizası korunuyor |
| SF09 | Aynı varyantta filtre | M/ekru seçimi farklı varyantlardan birleştirilip yanlış sonuç üretmiyor |
| SF10 | Filtre boş ve mobil uygulama | Taslak filtre kapanınca uygulanmıyor; gerçek boş sonuç açık; temizleme çalışıyor |
| SF11 | Daha fazla ürün | İlk 24 + ek 24; görülen/toplam doğru; bütün katalog indirilmemiş |
| SF12 | Geri dönüş | Üründen Back aynı filtre/sıra/yüklenen kapsam ve kaydırma noktasına dönüyor |
| SF13 | Fotoğraf ve içerik | Gerçek renk/kadraj/set adedi korunuyor; kaynaksız malzeme/ölçü yok |
| SF14 | Hover / mobil dokunma | Hazır ikinci görsele yumuşak geçiş; dokunmada ilk tık kaybolmuyor |
| SF15 | Desktop PDP | Galeri ve satın alma paneli belirlenen sırada; uzun panel erişilebilir |
| SF16 | Mobil alt CTA | Normal CTA görünürlüğü, safe-area ve aynı varyant/fiyat kaynağı doğru |
| SF17 | Beden seçimi | Varsayılan beden yok; seçmeden Beden seç; tükenmiş durum ve hata açık |
| SF18 | Galeri / zoom | Manuel geçiş, klavye, sayaç, azaltılmış hareket; orijinaller ilk yükte yığılmıyor |
| SF19 | Sepete ekleme tekrarı | Çift tıklama bir etki; kasıtlı ikinci ekleme ayrı; sunucu sonucu esas |
| SF20 | Mini sepet | Doğru varyant/adet; iki devam yolu; otomatik kapanmıyor; odak geri geliyor |
| SF21 | İndirim/tutar örneği | 1.000 −200 −80 +79,90 =799,90 TRY; izinli birleşme; çift indirim sayma yok |
| SF22 | Adet değişimi | Hızlı +/− sonrası son adet ve toplam doğru; eski yanıt ezmiyor |
| SF23 | Kupon/kampanya | Uygunluk/limit/çakışma sunucuda; sebep doğru; uygulandı etiketi gerçek |
| SF24 | Bilinmeyen kargo | Ücretsiz yazılmıyor; toplam kargo hariçse açık; adreste gerçek tutar |
| SF25 | Misafir checkout | Giriş/kayıt engeli yok; misafir yolu ana akış olarak anlaşılır |
| SF26 | Checkout alanları | Gerekli adres/iletişim; bağlı il/ilçe, oto doldurma ve aynı fatura seçimi doğru |
| SF27 | Ayrı izinler | Pazarlama önceden seçili değil; ret alışverişi engellemiyor |
| SF28 | Ödeme sonucu | Tarayıcı dönüşü yeterli değil; bekleyen/başarısız/başarılı doğru ayrılıyor |
| SF29 | Sipariş sonrası hesap | Sipariş korunuyor; hesap isteğe bağlı; sahipliksiz geçmiş bağlama yok |
| SF30 | Kayıt veri azaltma | Varsayılan DOB/cinsiyet yok; tercih isteğe bağlı; telefon OTP yok |
| SF31 | Google ve kurtarma | Etkin olmayan seçenek gizli; çakışan hesap güvenli; süre/tekrar sınırları |
| SF32 | Özel hesap/sipariş | Başkasının kayıt/dosya/kuponuna erişim yok; misafir takip güvenli |
| SF33 | Tarihsel sözleşme/adres | Profil/metin değişikliği eski sipariş kopyasını değiştirmiyor |
| SF34 | Taslak kategori | Genel URL/menü/arama/ana sayfaya sızmıyor; yetkili önizleme çalışıyor |
| SF35 | Menü yayını | Kategori yayını ve seçili menü üst grubu/sırası doğru; otomatik istenmeyen ana öğe yok |
| SF36 | Ana sayfa bağımsızlığı | Menüye ekleme ana sayfaya eklemiyor; bölüm yayını ayrıca doğru |
| SF37 | Boş ürün / sıfır stok ayrımı | Stok sıfır diye bütün kategori kaybolmuyor; gerçekten boş dal açık davranıyor |
| SF38 | Yayından alma / URL | Bağlı menü/kartlar ve yönlendirme/SEO politikası tutarlı; ürün geçmişi korunuyor |
| SF39 | Yayın dağıtımı | Hedef ≤60 sn gerçek ortamda ölçülüyor; gecikme/hata admin'de görünür |
| SF40 | Önizleme erişimi | Taslak/özel veri genel cache veya yetkisiz URL ile açılmıyor |
| SF41 | Marquee ve dalga | Durdur/başlat, viewport dışı durma, azaltılmış harekette statik görünüm |
| SF42 | Bekleme / route | Hızlı veri yapay bekletilmiyor; gecikme dürüst; sahte yüzde/ödeme tekrarı yok |
| SF43 | Sabit öğeler | Çerez, WhatsApp, satın alma barı, panel ve klavye CTA/odağı örtmüyor |
| SF44 | Erişilebilirlik | Kontrast, klavye/ekran okuyucu, %200 ve dar yeniden akış kontrolü |
| SF45 | Performans | LCP/INP/CLS ve görsel bütçesi gerçek ortam/yükle ölçülüyor; hedef-sonuç ayrımı |
| SF46 | Ölçüm / izin | Reddedilince gereken takip duruyor; finansal satış çift sayılmıyor |
| SF47 | Koşullu özellikler | Favori/yorum/puan/indirim vaatleri etkin ve gerçek veri yokken görünmüyor |
| SF48 | Gerçek görev oturumu | Kategori bul, bedeni değerlendir, sepete ekle, misafir öde ve takip et görevleri gözlenmiş |

**İlk görev araştırması:** Örnek olarak beş farklı alışveriş alışkanlığına sahip kişiyle nitel görev oturumu planlanabilir; bu sayı bütün hedef kitleyi istatistiksel temsil ettiği iddiası değildir. Kadın/erkek alışveriş bağlamı, mobil/masaüstü ve beden belirsizliği senaryoları kapsanır. Tamamlama, yardım, yanlış eylem, hata ve kullanıcının toplamı doğru anlaması kaydedilir; örnek ekranı beğenmek tek kabul ölçüsü değildir.

**Varyant kontrol verisi:** P101'de ekru/M stok 3, siyah/L stok 2; P102'de siyah/M stok 1 olsun. Siyah + M filtresinde P102 görünmeli, P101 görünmemelidir. Bu, renk ve bedenin farklı varyantlarından yanlış eşleşme üretilemediğini kanıtlayan sentetik senaryodur.

### B35. Araştırma kaynakları ve kanıt sınırları

Erişim tarihi: **8 Kasım 2026**. Aşağıdaki kaynaklar genel UX/teknik ilkeleri destekler. Bu mağazanın net renkleri, grid ölçüleri, iki adımlı checkout'u ve animasyon süreleri kaynakların zorunlu reçetesi değil, bu katalog için seçilmiş ve uygulamada sınanacak kararlardır. Paywall arkasındaki tam araştırmanın okunmuş olduğu iddia edilmez; erişilebilen makale/özetler kullanılmıştır. Konuya ilişkin her yayının tarandığı iddiası yoktur.

| Etiket | Birincil kaynak | Bu tasarıma etkisi |
| --- | --- | --- |
| UX01 | [NN/g — AI Prototyping in Real Design Contexts](https://www.nngroup.com/articles/ai-prototyping/) | Genel istem yerine bağlam, hiyerarşi ve ayrıntı kontrolü |
| UX02 | [NN/g — Prompt to Design Interfaces](https://www.nngroup.com/articles/vague-prototyping/) | Referans + ölçü + durum sözleşmesi |
| UX03 | [Baymard — Hover Delay 300–500 ms](https://baymard.com/research-articles/dropdown-menu-flickering-issue) | Menünün istemsiz açılıp kapanmasını azaltma |
| UX04 | [Baymard — Buttons for Size Selection](https://baymard.com/research-articles/use-buttons-for-size-selection) | Görünür beden ve stok seçenekleri |
| UX05 | [Baymard — Size Filter Near Top](https://baymard.com/research-articles/apparel-put-size-filter-near-top-and-expand-for-sidebar-filtering) | Giyimde beden filtresinin görünürlüğü |
| UX06 | [Baymard — Product Listing Page UX](https://baymard.com/blog/product-listing-page-plp-ux) | Hub/PLP ayrımı, filtre ve liste düzeni |
| UX07 | [Baymard — Return to Same Place](https://baymard.com/research-articles/return-same-place) | Geri tuşunda liste durumunun korunması |
| UX08 | [Baymard — Make Guest Checkout Prominent](https://baymard.com/research-articles/make-guest-checkout-prominent) | Görünür misafir satın alma |
| UX09 | [Baymard — Delayed Account Creation](https://baymard.com/research-articles/delayed-account-creation) | Hesap teklifini alışverişi bölmeden sunma |
| UX10 | [Baymard — Reduce Cart Abandonment](https://baymard.com/blog/reduce-cart-abandonment) | Kargo ve toplam maliyetin açıklığı |
| UX11 | [Baymard — Homepage Carousel Requirements](https://baymard.com/research-articles/homepage-carousel) | Statik hero tercihi ve mobil otomatik dönüşten kaçınma |
| UX12 | [W3C — Target Size Minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) | AA minimumu ve proje 44 px tercihini ayırma |
| UX13 | [W3C — Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) | Sabit header/alt bar/çerez örtüşmelerini kontrol |
| UX14 | [W3C — Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) | Sürekli kayan içeriğin denetlenmesi |
| UX15 | [MDN — prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) | Kullanıcının hareket azaltma tercihine uyma |
| UX16 | [Google web.dev — Web Vitals](https://web.dev/articles/vitals) | LCP/INP/CLS eşikleri ve saha/laboratuvar ayrımı |
| UX17 | [KVKK — Yayın No. 29, genel ilkeler](https://www.kvkk.gov.tr/SharedFolderServer/CMSFiles/a23bfe08-9b3a-4c2f-8a97-a259dcc0e667.PDF) | Amaçla bağlantılı, sınırlı ve ölçülü veri hedefi |
| UX18 | [NN/g — Deceptive Patterns](https://www.nngroup.com/articles/deceptive-patterns/) | Sahte kıtlık, yönlendirme ve zorlamayı dışarıda tutma |
| UX19 | [W3C — Contrast Minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) | Metin kontrastı kontrolü |
| UX20 | [NN/g — Response Time Limits](https://www.nngroup.com/articles/response-times-3-important-limits/) | Hızlı tepki ve dürüst bekleme geri bildirimi |

Manrope dosyası/lisansı uygulama sırasında doğrulanacak girdidir. Kaynaklar bu mağazada satış artışı veya hukuki uygunluk garantisi değildir; genel ilke ve test yaklaşımının dayanağıdır.

### B36. Kesinleşenler ve gerçek girdilerle kapanacaklar

**Kesinleşen başlangıç tasarımı:** espresso/ekru/gül vizonu, tek CTA standardı, kadın öncelikli ortak marka, ASOS esinli header/desktop galeri, LCW mantığında kategori hiyerarşisi, Salomon esinli PLP, Skechers esinli mobil satın alma erişimi, Suwen esinli sepet, iki ana adımlı checkout, kısa kayıt, kontrollü marquee/dalga, B25 yayın mantığı.

| Gerçek girdi | Tasarımda hazır olan karşılık | Üretimden önce tamamlanacak |
| --- | --- | --- |
| Marka adı/logo | Değişebilir logo alanı ve tema tokenları | Gerçek varlıklar ve marka kullanım hakkı |
| Kesin ürün ağacı | Kadın/Erkek ve açık kategori rehberi | Gerçek stokla etkin dallar/sıralama |
| Fotoğraflar/ölçüler | Kadraj, beş görsel rehberi, beden/kalıp alanları | Gerçek örnek kalite ve dosya ölçümü |
| Kargo/iade/vergi/fatura | Bağlı açıklama/form ve durumlar | İşletme/uzman tarafından onaylı gerçek kurallar |
| Kampanyalar | Kural motoru ve tutar bileşenleri | Gerçek oran/limit/süre/uygunluk; kendiliğinden indirim yok |
| Google/PayTR/e-posta | Koşullu kontrol ve hata/bekleme durumu | Hesap, callback ve gerçek test |
| Ticari hedef kitle bilgisi | İhtiyaç/görev tablosu ve ölçüm planı | Gerçek kullanıcı görüşmesi/görev kanıtı |

Bu belgeyle uygulanacak tasarım yönü vardır. Açık girdiler varsayılan görsel kararı her oturumda baştan seçtirmez; ilgili içerik/entegrasyon tamamlandığında şartnameye bağlanır. Rakiplerle yarışacak sonuç için gerçek fotoğraf kalitesi, içerik doğruluğu ve görev testleri tasarımla birlikte tamamlanmalıdır.

### B37. IP-26 yerel tasarım önizlemesi — 8 Kasım 2026

`/magaza-tasarim` altında sekiz imagegen fotoğrafıyla ana sayfa, katalog/ürün, mini/tam sepet, misafir checkout, üç sonuç, kısa kayıt/hesap, destek/içerik ve boş/hata örnekleri hazırlandı. Ekranlar menüsü görünümleri açar. İçerik sentetiktir; gerçek kayıtlar okunmaz, işlem/ödeme/e-posta oluşturulmaz. Bu prototip IP-27–29 üretim uygulaması sayılmaz. Manrope ağ kısıtı nedeniyle indirilemedi; B03 Arial yedeği kullanılıyor.

[IP-26 uygulama ve içerik/yayın sözleşmesi](ip26-storefront-design.md) kapsamı ve sınırlamaları; [test/final.md](../test/final.md) gerçek sonuçları tutar. Kullanıcı görsel/görev kabulü ve gerçek tarayıcı/cihaz doğrulaması açıktır; SF01–SF48 üretim kabulü tamamlanmış sayılmaz.
