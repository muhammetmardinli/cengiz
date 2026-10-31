# intent.md — Yeniden kullanılabilir e-ticaret altyapısı

| Alan | Değer |
| --- | --- |
| Sürüm | 1.4 |
| Tarih | 31 Ekim 2026 |
| Durum | İncelemeye hazır gereksinim temeli; henüz müşteri kabulü verilmedi |
| İlk teslim | Bir işletmenin gerçek satış yapabildiği müşteri mağazası ve yönetici paneli |
| Ürün hedefi | Aynı çekirdeği farklı işletmelere yapılandırarak teslim edebilmek |
| Eş belge | [roadmap.md](roadmap.md) |
| Mimari başlangıç tercihi | [arch.md](arch.md) 0.4: Next.js/TypeScript, PostgreSQL; TL fiyatlı yönetilen hizmet önceliği; firma seçimi ve teknik doğrulama açık |
| Açık alanlar | Hosting/DB hizmet kapsamı, nihai TL fatura, sağlayıcı hesapları, müşteri mağazası tasarımı ve kapasite kanıtı; yurt dışı ilk sürümde zorunlu değil |

**Okuma rehberi:** Amaç ve kapsam 1–5; yeniden kullanım 6; yönetici paneli 7; müşteri mağazası 8; hukuk/SEO/analitik 9; değişmezler ve veri kararı 10–11; kalite/işletme 12; sürüm sınırları, kabul ve kaynaklar 13–15. Gereksinim kimliklerinin aşama ve test karşılıkları roadmap.md bölüm 18'dedir.

## 1. Amaç ve başarı tanımı

Bu proje, müşteriye teslim edilip işletilebilen profesyonel bir e-ticaret sistemi ve sonraki müşteriler için tekrar kullanılabilen bir ürün çekirdeği oluşturur. İlk işletme A için geliştirilen sipariş, ürün, stok, ödeme, indirim, müşteri ve yönetim işlevleri; B işletmesi geldiğinde yeniden yazılmamalıdır. Firma bilgileri, tema, içerik, alan adı, sağlayıcı hesapları ve işletme politikaları değiştirilerek yeni mağaza kurulabilmelidir.

Shopify ve Ticimax örnekleri işlev ve kullanım alışkanlığı referansıdır. Bu proje için bağlayıcı kapsam, bu belgedeki gereksinimlerdir. İlk teslimde bu platformların bütün ekosistemini, bütün uygulamalarını veya bütün uluslararası satış özelliklerini yeniden üretmek hedeflenmez.

Başarı; arayüzlerin görünmesinden daha fazlasıdır. Gerçek ödeme doğru siparişe bağlanmalı, stok tutarlı kalmalı, yönetici yetkileri uygulanmalı, müşteri teslimat ve iade sürecini takip edebilmeli, kayıtlar dışarı aktarılabilmeli ve işletme bir sorun yaşandığında sistemi geri getirebilmelidir. Toplam sahip olma maliyeti ölçülmelidir. Paket lisans ücretinden kaçınmak; barındırma, bakım, SMS, ödeme komisyonu ve işletme giderlerinin sıfır olacağı anlamına gelmez.

### 1.1 Ürün düzeyinde kabul

| Başarı koşulu | İspat biçimi |
| --- | --- |
| Uçtan uca satış | Misafir ve üye müşteri için satın alma → ödeme → hazırlama → kargolama → teslimat senaryoları |
| Finansal tutarlılık | Sipariş, tahsilat, indirim, vergi, kargo ve kısmi/tam iade kayıtlarının mutabakatı |
| Stok güvenilirliği | Son ürüne eşzamanlı taleplerde fazla satış oluşmadığını gösteren test |
| İşletilebilirlik | Yetkiler, hatalı entegrasyon işlemlerini yeniden yürütme, uyarılar ve yedekten dönüş tatbikatı |
| Tekrarlanabilir teslim | B adlı örnek işletmenin çekirdek iş kuralları değiştirilmeden kurulması ve A verilerinden yalıtılması |
| Maliyet görünürlüğü | Tanımlı yükte ölçülmüş işlem hacmi, depolama, ağ, ileti ve işletme maliyeti hesabı |

## 2. Belge sınırları ve karar kuralları

- `intent.md`, neyin neden yapılacağını, kapsamı, iş kurallarını ve kabul ölçütlerini tanımlar.
- `roadmap.md`, bunların hangi bağımlılıklarla, hangi kanıtlarla ve hangi teslim kapılarından geçerek yapılacağını tanımlar.
- `design.md` yönetici panelinin bilgi mimarisi, ekranları, bileşenleri ve erişilebilirlik kurallarını tanımlar. Müşteri mağazası tasarımı henüz hazırlanmadı; IP-26'da tamamlanacaktır.
- `arch.md` sürüm 0.4; veri/mimari seçimini, Türkiye-TL piyasa incelemesini ve yönetilen hizmet önceliğini tanımlar. Hosting seçimi ve teknik denemeler açıktır.
- `test/final.md`; gereksinim–test eşleştirmesi, gerçek sonuçlar, açık kusurlar ve teslim kararını geliştirme boyunca kaydeder. Testler her pakette yapılır.
- Hazır belgeler `intent.md`, `roadmap.md`, `arch.md`, yönetici paneli `design.md` ve IP-00 ile açılan `test/final.md` dosyalarıdır. Müşteri tasarımı ile uygulama kodu henüz hazırlanmadı.

Belge etiketleri:

| Etiket | Anlam |
| --- | --- |
| V1 | İlk müşteriye üretim tesliminin parçası; sessizce ertelenemez |
| V1 / koşullu | İşletmenin seçimi veya hukuki/sağlayıcı koşulu oluşursa ilk teslimde zorunlu |
| Sonraki sürüm | Açıkça ertelenmiş geliştirme; V1 kabulünü engellemez |
| Karar bekliyor | Tercih henüz yapılmadı; karar sahibi ve son karar aşaması roadmap içinde izlenir |
| Önerilen hedef | Ölçüm ve maliyet değerlendirmesi sonrası kesinleştirilecek değer; verilmiş SLA veya garanti değildir |

Varsayımlar, kesin kararlardan ayrılır. Ekran görüntülerindeki müşteri adları, adresler, fiyatlar, ABD doları, ürün sayıları ve analiz değerleri gereksinim veya test verisi değildir. Referans görüntülerdeki gerçek kişi bilgileri geliştirme verisine taşınmaz.

## 3. İlk işletme için çalışma varsayımları

| Konu | Çalışma varsayımı | Kesinleştirme |
| --- | --- | --- |
| İş modeli | Tek satıcılı B2C fiziksel ürün satışı | F00 keşif |
| Hedef pazar | V1 önceliği Türkiye | Kullanıcının son düzeltmesi: yurt dışı açılışı ilk sürümde zorunlu değil |
| Dil ve para birimi | V1 için Türkçe / TRY önerisi | İngilizce/döviz/uluslararası operasyon sonraki sürüme alınabilir; model genişlemeye açık |
| Depo | İlk işletmede bir aktif depo | Veri kapsamı genişlemeyi engellemeyecek; çok depolu operasyon sonraki sürüm |
| Ödeme | En az bir seçilmiş sağlayıcıyla güvenli kartlı ödeme | PayTR adaydır; firma sözleşmesi ve teknik inceleme gerekir |
| Kargo | Birincil taşıyıcı veya aracı entegratör | API erişimi, etiket ve takip olanakları doğrulanır |
| Üyelik | Misafir alışveriş serbest; üyelikte e-posta sahipliği doğrulanır, telefon teslimat iletişimidir | Telefon doğrulaması/OTP ilk sürümde yok; kimlik ve kurtarma akışı IP-15 |
| İşletmeler arası kurulum | Aynı kaynak sürümü, işletme başına ayrı uygulama/DB/proje | Yönetilen platform veya kiralık VDS seçilebilir; fiziksel cihaz gerekmez |
| Bütçe ve tarih | Önceki tavan $30/ay; bundan sonraki karşılaştırma TL toplam fatura ile | Kesin TL tavanı henüz verilmedi. KDV/yenileme/uygulama/DB/worker/yedek birlikte hesaplanır; alan adı/SMS/e-posta/komisyon/kargo/insan emeği ayrı |

Firma adı, sektör, katalog büyüklüğü, varyant türleri, vergi durumu, kampanya politikası ve mevcut verilerin taşınıp taşınmayacağı açık girdilerdir. Takı ekranları, bütün müşterilerin takı satacağı anlamına gelmez.

## 4. Kullanıcılar ve sorumluluklar

| Rol | Temel ihtiyaç / sorumluluk |
| --- | --- |
| Ziyaretçi / misafir alıcı | Ürün bulmak, üye olmadan satın almak, siparişini güvenle takip etmek ve destek almak |
| Üye müşteri | Profil, adresler, siparişler, kuponlar, tercih ve izinlerini yönetmek |
| İşletme sahibi | Mağaza ayarları, yöneticiler, sağlayıcı hesapları, finansal görünüm ve teslim kabulü |
| Admin | Sahibin verdiği kapsamda mağaza yönetimi; kritik yetkiler ayrıca tanımlanır |
| Müdür | Sipariş, katalog ve operasyon yönetimi; finansal ve güvenlik işlemleri sınırlandırılabilir |
| Eleman | Kendisine verilen hazırlama, stok veya destek görevleri |
| Geliştirici / bakım sorumlusu | Güvenli geliştirme, dağıtım, izleme, olay müdahalesi ve sürüm bakımı |
| Hukuk / mali müşavir | İşletmeye uygun sözleşme, vergi, fatura, saklama ve mevzuat yükümlülüklerinin doğrulanması |

İşletme sahibi, yazılımı geliştiren kişi ve müşterinin son kullanıcıları birbirinden farklı kimliklerdir. Teknik destek için başka mağazalara sınırsız, sürekli erişim varsayılmaz.

## 5. Ürün ilkeleri

1. **Ortak çekirdek, açık yapılandırma:** İşletmeye özel marka ve bağlantılar iş kurallarına gömülmez.
2. **Önce doğruluk:** Para, stok, yetki ve sipariş kayıtları; daha az yazma uğruna tutarsızlaştırılmaz.
3. **Sade kullanım:** Yönetici önce işini ve gereken eylemi görür. Ayrıntı ihtiyaç anında açılır.
4. **Sunucuda doğrulama:** Fiyat, indirim, stok, rol ve ödeme sonucu tarayıcı beyanına göre kesinleştirilmez.
5. **Kontrollü genişleme:** Modül sınırları korunur; her özellik için ayrı servis veya aşırı soyutlama zorunlu değildir.
6. **Ölçerek optimizasyon:** Veritabanı, önbellek ve analitik kararları gerçek erişim örüntülerine göre verilir.
7. **Taşınabilir teslim:** İşletme kendi verisini dışarı alabilir; sağlayıcı hesapları ve bakım sorumlulukları bellidir.
8. **Gerçek durumu gösterme:** Başarısız işlem başarılı gösterilmez; bilinmeyen ödeme sonucu beklemede gösterilir ve çözüm sürecine alınır.

## 6. Yeniden kullanım ve işletme yalıtımı

### REP-01 — İşletme yapılandırması · V1

Yapılandırılabilir alanlar: marka adı, logo, renk/yazı/görsel kuralları, alan adı, e-posta göndereni, iletişim ve WhatsApp numarası, sosyal bağlantılar, firma/fatura bilgileri, para birimi, dil, vergi gösterimi, kargo tarifeleri, ödeme hesabı, sözleşme sürümleri ve etkin modüller. Gizli anahtarlar tema dosyası veya herkese açık yapılandırma içinde tutulmaz.

**Kabul:** Yeni işletme, doğrulanmış bir kurulum formu ve ortam ayarlarıyla hazırlanır. Eksik zorunlu firma/entegrasyon bilgisi varsa canlı satış açılmaz. Marka değişimi için sipariş/ödeme kodu düzenlenmez.

### REP-02 — Veri ve hesap yalıtımı · V1

A ve B işletmelerinin müşterileri, siparişleri, dosyaları, arama sonuçları, kuponları, önbellekleri, iş kuyrukları, günlükleri ve sağlayıcı anahtarları birbirine karışamaz. Ortak veya ayrı kurulum tercihinden bağımsız olarak bu sonuç zorunludur. İstemciden gelen işletme kimliği tek başına güven kaynağı değildir.

**Kabul:** A kullanıcısının B kaydını, medya dosyasını, dışa aktarımını veya yönetim işlemini URL/API isteği değiştirerek elde edemediği kanıtlanır. Sağlayıcı bildirimi doğru işletme ve ödeme denemesine bağlanır.

### REP-03 — Sürümleme ve yeni müşteri teslimi · V1

Tekrarlanan teslim bir klasörün kontrolsüz kopyalanmasına dayanmaz. Ortak çekirdek sürümü, yapılandırma şeması, uyumlu tema sürümü, veri geçişleri, etkin modüller ve kurulum adımları kayıt altındadır. Lisanslı kod/görsel/fontların yeniden dağıtım hakları kontrol edilir. İlk müşteriden sonra çekirdeğe yapılan düzeltmeler diğer mağazalara kontrollü taşınabilir.

**Kabul:** İkinci örnek işletme için kurulum ve güncelleme provası yapılır; firma verileri çoğaltılmaz, ortak düzeltmenin iki kurulumda çalıştığı gösterilir. Teslimde kaynak kod kullanım hakkı, veri sahipliği ve bakım modeli yazılıdır.

## 7. Yönetici paneli gereksinimleri

### ADM-01 — Özel erişim ve operasyon özeti · V1

- Yönetici paneline işletmeye özel adres üzerinden, herkese açık mağaza navigasyonundan ayrı erişilir. Özel bağlantı; kimlik doğrulama ve yetkilendirmenin yerine geçmez.
- Ana ekran: seçili tarih aralığında siparişler, satış özeti, bekleyen ödeme/iadeler, hazırlanacak gönderiler, kritik stoklar ve entegrasyon hataları.
- Her özetin tanımı, veri zamanı, saat dilimi ve ilgili ayrıntıya geçişi bulunur. Operasyon için gerekmeyen grafikler varsayılan görünümü doldurmaz.
- Arama, filtreler, sıralama, sayfalama ve toplu işlem davranışı liste ekranlarında tutarlıdır. Dışa aktarma yetkiye tabidir; kapsam ve kişisel veri içeriği görünürdür.

**Kabul:** Yetkisiz kullanıcı panel verisini alamaz. Yetkili kişi bekleyen bir siparişe, kritik stok kaydına ve başarısız entegrasyon işlemine özetten ulaşabilir. Boş veri ile sıfır değer birbirinden ayrılır.

### CAT-01 — Ürünler ve varyantlar · V1

- Ürün listesi: görsel, başlık, SKU/varyant, durum, kullanılabilir stok, kategori, koleksiyon, fiyat, güncelleme ve filtreler.
- Ürün düzenleme: başlık, kalıcı adres parçası, temizlenmiş açıklama, kategori, marka/tedarikçi, etiket, taslak/aktif/arşiv durumları ve yayınlama.
- Görseller: yükleme, sıralama, kapak, alternatif metin, varyantla eşleştirme, boyut/tür doğrulama ve kullanımda olan medyayı koruma. Video için V1 kapsamı F00'da kararlaştırılır; 3B ürün görüntüleme sonraki sürümdür.
- Varyantlar: renk/beden gibi seçenekler; varyant bazında SKU, opsiyonel barkod, fiyat, stok, ağırlık/ölçü ve görsel. Varyantsız görünen ürünün de tutarlı bir satılabilir birimi vardır.
- Fiyat: satış fiyatı, vergi sınıfı, opsiyonel karşılaştırma fiyatı ve maliyet. Maliyet bilgisi müşteri tarafına ve yetkisiz personele gönderilmez. Sahte indirim algısı oluşturacak referans fiyatlar kullanılmaz; fiyat geçmişi gereği LEG-01 kapsamında doğrulanır.
- Fiziksel ürün: paket ağırlığı, ölçüler ve gerekiyorsa menşe/ürün bilgileri. Zorunlu alanlar ürün türüne göre belirlenir.
- Kullanılmış ürün/varyant silinince geçmiş sipariş bozulmaz; arşivleme ve yeniden yayınlama davranışı tanımlıdır.

**Kabul:** Bir ürün farklı varyantlarla satılır; stok ve fiyat doğru varyanta uygulanır. Aynı işletmede mükerrer SKU engellenir. Eski siparişin ürün adı, fiyatı ve vergi bilgisi sonradan ürün düzenlenince değişmez.

### CAT-02 — Kategoriler ve koleksiyonlar · V1

Kategori ürünün sınıflandırmasıdır; koleksiyon mağazada gösterilen, elle veya kuralla oluşturulan ürün grubudur. Bir ürün birden çok koleksiyona girebilir. Yönetici başlık, açıklama, görsel, SEO bilgisi, yayın durumu ve ürün sırasını yönetir. Otomatik koleksiyonların desteklenen koşulları, AND/OR davranışı ve güncellenme süresi sınırlı ve açık tanımlanır; rastgele sorgu yazdırılmaz.

**Kabul:** Elle ve kural tabanlı koleksiyonlar doğru ürünleri gösterir. Gizli/arşiv ürün sızmaz. Koleksiyon değişikliği geçmiş sipariş veya kullanılmış indirim kaydını yeniden hesaplamaz.

### CAT-03 — Toplu içe/dışa aktarma · V1

Sürümlü UTF-8 CSV standardı hazırlanır: ürün anahtarı, varyant/SKU, seçenekler, fiyat, para birimi, vergi sınıfı, başlangıç stoku, koleksiyon ve medya referansları. Kesin alan şeması F03–F05'te belirlenir. Ön doğrulama, önizleme, hata satırı/alanı, yeni kayıt–güncelleme ayrımı, mükerrer politikası ve sonuç raporu bulunur. Dosya büyüklüğü ve satır sınırı ölçülerek konur. Büyük işlemler ilerlemesi görülen işler olarak yürütülür.

Tek ürün ve varyant grubu içindeki kayıtlar tutarlı uygulanır; bütün büyük dosyanın tek işlemde uygulanacağı varsayılmaz. Aynı aktarımın yeniden çalıştırılması ürünleri çoğaltmaz. Mevcut stok değişikliği sessiz alan ezme yerine gerekçeli stok hareketine dönüşür. Haricî görsel adresleri için erişim ve güvenlik sınırları bulunur; CSV dışa aktarımlarında formül çalıştırma riski giderilir.

**Kabul:** Hatalı fiyat/SKU/varyant içeren dosya önce raporlanır. Kesilen aktarım güvenle sürdürülebilir. Oluşturulan/güncellenen/atlanmış/hatalı kayıt sayıları eşleşir. Shopify CSV uyumluluğu ayrıca doğrulanmadıkça iddia edilmez.

### INV-01 — Stok, hareketler ve rezervasyon · V1

- Fiziksel mevcut stok, rezerve stok, satılabilir stok ve satılamaz/iade incelemesindeki miktar birbirinden ayrılır.
- Giriş, satış, rezervasyon, rezervasyon çözümü, iptal, iade kabulü ve sayım düzeltmesi gerekçeli hareketlerle izlenir.
- Rezervasyonun ne zaman başladığı, süresi, ödeme denemeleriyle ilişkisi ve süre dolumu F03'te kesinleştirilir. Sepete eklemek varsayılan olarak stok garantisi değildir.
- Stok eksiye inemez; ön sipariş/stoksuz satış ayrı bir özellik olarak açıkça etkinleştirilmedikçe kullanılamaz.
- Düşük stok eşiği, tükenmiş görünümü ve yeniden stok girişi desteklenir. Bildirimler aynı olayı sınırsız tekrarlamaz.
- Ödeme geç bildirilirse süresi dolmuş rezervasyon otomatik olarak var sayılmaz. Stok yeniden kontrol edilir; karşılanamayan tahsilat alarm ve iade/çözüm sürecine alınır.

**Kabul:** Stok 1 iken eşzamanlı satın almada en fazla bir satış için stok tahsis edilir. Süresi dolan veya başarısız denemenin rezervasyonu çözülür; geç gelen bildirim gizli fazla satış oluşturmaz. İade talebi açılması tek başına ürünün stoğa geri girmesine yol açmaz.

### ORD-01 — Sipariş listesi ve sipariş ayrıntısı · V1

Liste: sipariş no, tarih, müşteri/misafir, kanal, toplam/para birimi, ödeme, hazırlama, gönderim ve teslimat durumları; etiket, arama, tarih/durum filtreleri, sıralama, sayfalama ve yetkili dışa aktarım. V1 satış kanalı kendi mağazasıdır; çok kanallı satış sonraki sürümdür.

Ayrıntı: satır ve varyantlar, adetler, sipariş anındaki ürün/fiyat/vergi/indirim dökümü, teslimat ve fatura adresleri, ödeme denemeleri, gönderiler, iadeler, sözleşme kayıtları, iç notlar ve zaman çizelgesi. İç not müşteri mesajından ayrıdır. Kişisel veri görüntüleme yetkisi uygulanır.

Sipariş, ödeme, hazırlama, gönderim ve iade durumları tek bir serbest metin alanıyla yönetilmez. Yetkili durum geçişleri ve önkoşulları vardır. Adminin oluşturduğu taslak/manual sipariş, ödeme alınmış gibi işaretlenmez; fiyat, stok ve ödeme kurallarını kullanır. Ödenmiş siparişi yerinde değiştirip tarihi kaydı bozmak yerine kontrollü iptal/iade ve gerekirse yeni sipariş uygulanır.

Teslimat adresindeki operasyonel düzeltme, önceki adresi silmeden yeni sürüm ve gerekçeyle kaydedilebilir; paket/etiket oluşturulmuşsa taşıyıcı etkisi kontrol edilir. Ücret veya sözleşme içeriği etkileniyorsa ilgili ticari süreç uygulanır. Sipariş anındaki adres ve metin kanıtı korunur.

**Kabul:** Bir siparişin hangi tarihte, hangi yetkili tarafından neden değiştirildiği izlenir. Müşteri ve operasyon ekranı aynı doğrulanmış durumu gösterir. Ödenmeyen sipariş yanlışlıkla gönderime hazır kabul edilmez.

### ORD-02 — İptal, iade ve kısmi iade · V1

İptal talebi, ürün iadesi, para iadesi ve stoğa geri alma ayrı işlemlerdir. Satır/adet bazında kısmi iade, sebep, talep–inceleme–sonuç, uygunluk bilgisi ve müşteri bildirimi desteklenir. Ödenmemiş iptal ile tahsil edilmiş siparişin para iadesi birbirine karıştırılmaz.

İade edilebilir tutar, orijinal satır indirim/vergi dağılımından ve önceki iadelerden hesaplanır. Kargo iadesi ve kampanya bozulduğunda uygulanacak politika işletmeye ve mevzuata göre belirlenir. Sağlayıcı sonucu kesinleşmeden iade tamamlandı gösterilmez. Sağlayıcı yalnızca panelden iade sunuyorsa referanslı, denetlenebilir mutabakat akışı gerekir; taklit API başarısı üretilmez.

**Kabul:** İki parçalı kısmi iadenin toplamı tahsilatı aşamaz; aynı iade talebi tekrar işlendiğinde ikinci para çıkışı oluşmaz. Ürün incelemesi tamamlanmadan stok artmaz. Başarısız/bekleyen iade operasyon listesinde görünür.

### PRM-01 — İndirim ve kampanya yönetimi · V1

| Boyut | V1 gereksinimi |
| --- | --- |
| Uygulama | Kodlu kupon ve otomatik kampanya |
| Değer | Yüzde, sabit tutar, ücretsiz/indirimli kargo |
| Kapsam | Bütün ürünler, seçili ürün/varyantlar, seçili koleksiyonlar; açık hariç tutmalar |
| Koşul | Asgari sepet tutarı, asgari uygun adet, müşteri uygunluğu |
| Hedef | Herkes, doğrulanmış üye, yeni müşteri, seçili müşteri veya tanımlı segment |
| Süre | Başlangıç/bitiş ve işletme saat dilimi; taslak/planlı/aktif/durmuş/bitmiş durumları |
| Sınır | Toplam kullanım, müşteri başına kullanım, indirim üst sınırı; istenirse toplam kampanya bütçesi |
| Birleşme | Ürün/sepet/kargo indirimlerinin izin matrisi, önceliği ve eşitlikte seçim kuralı |
| Geri alma | Ödenmemiş sipariş, iptal ve iade sonrası kullanım hakkı politikası |
| Yönetici araçları | Sepet üzerinde sonuç önizlemesi, açıklama, kullanım geçmişi, yetki ve işlem kaydı |

Koşullar yalnızca uygun satırlar üzerinde, sunucuda ve belirlenmiş hesaplama sırasıyla değerlendirilir. Yüzde/sabit tutar dağılımı, kuruş yuvarlama, vergiyle ilişki, indirimli ürünleri hariç tutma ve kargo eşiğinin hangi tutara baktığı F03'te örneklerle kesinleştirilir. İndirim toplamı uygun tutarı aşamaz. İndirimler aynı girdiye aynı sonucu vermelidir.

Ödeme beklerken kupon kullanım hakkının tutulması ve süre dolunca bırakılması, son kullanım için yarışan sepetlerde limitin aşılmamasını sağlamalıdır. Yeni müşteri tanımı yalnızca yazılan e-postaya bakmaz; misafir uygunluğu ve doğrulanmış kimlik koşulu açıkça belirlenir.

**Kabul:** Ürün, koleksiyon ve mağaza geneli kampanyalar; çakışan indirim, süre sınırı, eşzamanlı son kullanım, kısmi iade ve uygun olmayan müşteri senaryolarıyla doğrulanır. Kullanılamayan kuponun sebebi müşteriye anlaşılır gösterilir. “Yeni üyeye %15” yalnızca yapılandırılabilir bir örnektir; kendiliğinden açılmaz.

### SHP-01 — Kargo ve gönderi yönetimi · V1

- Bölge/il/ilçe uygunluğu; sabit ücret, tutar eşiği ve gerekiyorsa ağırlık/desi tarifesi. Kullanılan formül, birimler ve taşıyıcı istisnaları belgelidir.
- Teslimat seçenekleri ve ücretler adres/sepetle hesaplanır. Taşıyıcı bir taahhüt vermiyorsa kesin teslim tarihi gösterilmez.
- Paket hazırlama, gönderi oluşturma, etiket/barkod, takip no, taşıyıcı bağlantısı, iptal, teslimat başarısızlığı, hasar/kayıp ve iade gönderisi kayıtları.
- Seçilmiş bir kargo/entegratör API'siyle bağlantı; erişim sağlanamıyorsa yetkili manuel takip girişi ve kayıtlı dış işlem süreci. Manuel yöntem otomatik entegrasyon tamamlandı diye sunulmaz.
- Hangi adetlerin hangi pakette olduğu izlenir. Kısmi gönderim desteklenir; çok depolu otomatik yönlendirme sonraki sürümdür.
- API kesintisi, yeniden deneme ve çifte etiket/gönderi oluşmasını önleme. Taşıyıcı durumları ortak durum sözlüğüne eşlenir.

**Kabul:** Adres/sepette değişiklik kargo teklifini yeniler. Aynı gönderi isteğinin tekrarı iki gönderi üretmez. Müşteri takip linki doğru pakete gider. API kesildiğinde sipariş ve takip kaydı kaybolmaz.

### PAY-01 — Ödemeler ve mutabakat · V1

Panelde ödeme denemeleri, sağlayıcı işlem no, sipariş bağlantısı, tutar/para birimi, doğrulanmış sonuç, hata, iade ve mutabakat farkları bulunur. Tahsilat, komisyon, net hakediş ve banka hesabına aktarım aynı kavram değildir. Sağlayıcının vermediği komisyon/hakediş verisi tahmin olarak gerçekmiş gösterilmez; rapor içe aktarma veya manuel karşılaştırma yolu tanımlanır.

Kart verisi ve CVV uygulama veritabanına/günlüklere alınmaz. Sağlayıcının barındırdığı veya güvenli gömülü ödeme yaklaşımı adaydır; kesin yöntem ve PCI kapsamı F03'te değerlendirilir. Sağlayıcıya özgü protokol, imza, yanıt, taksit ve para birimi kuralları uygulanır.

Başarı dönüş sayfası tek başına ödeme kanıtı değildir. Sunucular arası bildirim doğrulanır, beklenen işletme/sipariş/deneme ve tutarla eşleştirilir. Tekrarlanan bildirim tekrar sipariş, stok düşümü, kupon kullanımı veya bildirim yan etkisi oluşturamaz. Beklenmeyen taksit/komisyon farkları sağlayıcı sözleşmesine göre açıklanır; doğrulanmamış fark sessizce kabul edilmez. PayTR'nin bildirim, tekrar ve hash kontrolü kuralları bu gereğin somut örneğidir. [K1]

Sağlayıcıya başarılı alındı yanıtı, gerekli doğrulanmış sonuç veya güvenilir iş kaydı kalıcılaştırıldıktan sonra verilir; erken yanıt nedeniyle işlem kaybolamaz. E-posta veya analitik gönderimi bu yanıtın önkoşulu değildir. Her ödeme denemesi, sağlayıcının benzersizlik kurallarıyla uyumlu bir referans taşır; tekrar ödeme ile tekrar bildirim birbirinden ayrılır.

**Kabul:** Başarılı, başarısız, yarım bırakılmış, bilinmeyen, geç gelen, tekrarlanan ve imzası bozuk bildirimler denenir. Doğrulanmış ödeme kesintiden sonra bulunup işlenebilir. Tahsilat bulunup sipariş kapanmamışsa uyarı oluşur. Ters ibraz/uyuşmazlık için en azından referans, durum ve operasyon kaydı tutulur.

### FIN-01 — Vergi, faturalama ve muhasebe aktarımı · V1 / koşullu

V1'de vergi sınıfları, fiyatın vergi dahil/hariç gösterimi, bireysel/kurumsal fatura bilgileri, yetkili sipariş dışa aktarımı ve fatura durumu/ref/linki vardır. Fatura sağlayıcısı API'si müşteri ihtiyacına göre koşulludur. Otomatik e-belge entegrasyonu yapılmazsa mali müşavirce kabul edilen dış süreç ve takip kaydı canlı öncesi hazır olmalıdır. Sipariş özeti, ödeme makbuzu ve yasal fatura birbirinin yerine sunulmaz.

**Kabul:** Örnek satış ve kısmi iade mali müşavirce kontrol edilen dökümle uyumludur. Vergi oranı veya belge sağlayıcısı koda sabitlenmez. TCKN/VKN gibi alanlar her ziyaretçiden gereksiz yere zorunlu istenmez; gerekli alanlar işlem türü ve güncel düzenlemeyle belirlenir.

### CRM-01 — Müşteriler, izinler ve geçmiş · V1

Müşteri listesi, arama/filtre, profil, doğrulama durumu, adresler, sipariş sayısı, tanımı belirli harcama toplamı, iadeler, notlar ve izin geçmişi. Segmentler V1'de yeni/tekrar alışveriş yapan, sipariş sayısı/harcama aralığı ve izin durumu gibi sınırlı kurallarla oluşturulur. Ziyaretçi, alıcı, üye ve pazarlama abonesi aynı şey değildir.

Admin müşteri ekleyebilir veya kontrollü aktarabilir; bu işlem iletişim izni, doğrulanmış e-posta/telefon veya açık rıza üretmez. Misafir siparişin hesaba bağlanması doğrulanmış sahiplikle yapılır; yalnızca aynı e-posta yazılması yeterli değildir. Verilerin dışa aktarılması, düzeltilmesi, silinmesi/anonimleştirilmesi talebi ve yasal saklama istisnası takip edilir.

**Kabul:** Bir müşteri kaydı olmadan pazarlama izni verilmiş sayılmaz. Müşteri kartı başka müşterinin siparişini açamaz. Silme talebi, tutulması gereken finansal kayıtları kontrolsüz silmeden sonuçlandırılır.

### IAM-01 — Yönetici hesapları ve yetkilendirme · V1

Yetki adları işleme göre tanımlanır: görme, oluşturma, değiştirme, yayınlama, dışa aktarma, fiyat/maliyet görme, stok düzeltme, indirim yönetme, para iade etme, kullanıcı daveti, rol değiştirme ve gizli ayar yönetimi. Sahip/admin/müdür/eleman hazır rolleri farklı izin kümeleridir; gerçek matrisi F02–F03 belirler. Özel rol editörü sonraki sürümdür.

Davet, etkinleştirme, çok faktörlü doğrulama (MFA), oturum kapatma/iptali, erişim kaldırma ve kurtarma süreçleri bulunur. Yönetici MFA'sı V1 güvenlik gereğidir. Kritik para iadesi ve sağlayıcı/rol değişikliği için yeniden doğrulama ve denetim kaydı gerekir. Son sahibin yanlışlıkla devre dışı bırakılması engellenir. Geliştirici desteği gerektiğinde kapsamı belirlenmiş, süreli ve kayıtlı yetki verilir.

**Kabul:** Eleman doğrudan API çağırarak para iade edemez veya rol yükseltemez. İptal edilmiş oturumla korunan işlem yapılamaz. Menü gizlemek yetkilendirme testi yerine kabul edilmez.

### CMS-01 — İçerik, tema alanları ve navigasyon · V1

Ana sayfa bölümleri, bannerlar, koleksiyon bağlantıları, duyuru şeridi, menü, footer, hakkımızda, iletişim, SSS ve ürün bakım gibi sayfalar panelden yönetilir. Bölüm sırası, görünürlük, görsel/alternatif metin, bağlantı ve yayın durumu düzenlenebilir. Taslak/önizleme/yayın ayrımı vardır. Sözleşmeler ayrıca LEG-01'e tabidir.

Tema güvenli bileşen ve tanımlı alanlardan oluşur. Yöneticiye sınırsız JavaScript/HTML çalıştırma veya ilk sürümde genel amaçlı sürükle-bırak site kurucu sunmak zorunlu değildir. Kullanıcı girdisi temizlenir; bağlantı ve yayınlanan dosyalar doğrulanır.

**Kabul:** İşletme sahibi geliştirici çağırmadan ana bannerı, ana sayfa sırasını, menüyü, footerı ve kurumsal sayfayı değiştirebilir. Önizleme değişikliği yayımlanmadan müşteriye görünmez. Yanlış bağlantı ve eksik görsel anlaşılır uyarıyla bulunabilir.

## 8. Müşteri mağazası gereksinimleri

### WEB-01 — Ortak çerçeve, ana sayfa ve navigasyon · V1

- Mobil, tablet ve masaüstüne uyumlu mağaza; ana banner, çok satanlar, koleksiyonlar, yeni gelenler, marka anlatımı, güven/iletişim alanları ve footer.
- Çok satanlar için zaman penceresi, adet/ciro tercihi ve iade/iptal etkisi tanımlıdır. Yeni gelenler yayın tarihine göre belirlenir. Veri yoksa dürüst boş durum veya yönetici seçkisi gösterilir; uydurma satış/sayaç kullanılmaz.
- “Tüm ürünleri gör” geçişi; logo, arama, hesap ve doğru ürün/adet sayısı gösteren sepet erişimi.
- Üst çerçeve kaydırmayla küçülebilir; içerik sıçraması veya kontrollerin kaybolması kabul edilmez. Yan menü koleksiyon/kategorileri gösterir; klavye odağı, Escape ve geri dönüş davranışı tanımlıdır.
- Footer: firma/iletişim bilgileri, kargo/iade/ödeme/sözleşmeler, hakkımızda, SSS, sosyal bağlantılar ve koşullu e-posta aboneliği. Etkin olmayan dil/para birimi veya ödeme yöntemi gösterilmez.

**Kabul:** Menü, arama, sepet ve temel bağlantılar desteklenen ekranlarda çalışır. Mobilde yatay taşma olmaz; bağlantılar örnek metin veya boş hedef olarak bırakılmaz.

### WEB-02 — Ürün listeleme, arama, filtre ve sıralama · V1

Tüm ürünler ve koleksiyon sayfalarında görsel, ad, uygun fiyat, indirim açıklaması ve stok durumu bulunur. Fiyat aralığı, kategori/koleksiyon, stok ve ürünün tanımlı özellikleriyle filtreleme; fiyat artan/azalan, yeni ve tanımlı çok satan sıralaması desteklenir. Filtreler sonuç sayısı, seçili ölçütler ve temizleme kontrolüyle anlaşılırdır. Farklı fiyatlı varyantlarda “başlangıç fiyatı” doğru gösterilir.

Arama ürün adı, SKU ve tanımlı alanlarda çalışır; Türkçe karakter, boş sonuç, yazma geciktirmesi ve kötüye kullanım sınırları düşünülür. İlk sürümde yapay zekâ araması zorunlu değildir. Sayfa boyutu performans ölçümüyle seçilir; bütün kataloğu tarayıcıya indirip filtrelemek kabul edilmez. Sayfa/filtre/sıralama URL'de paylaşılabilir ve geri tuşuyla korunur.

**Kabul:** Koleksiyonda yalnızca yayımlanmış uygun ürünler görünür. Filtre/sıralama birlikte ve sayfalar arasında kararlı çalışır; ürün atlama/çoğaltma oluşmaz. İndekslenebilir liste bağlantıları SEO-01 politikasına uyar.

### WEB-03 — Ürün ayrıntısı ve sepete ekleme · V1

Görsel galeri, ürün adı, açıklama/özellikler, fiyat ve vergi açıklaması, varyant seçimi, adet, stok/teslimat bilgisi, sepete ekle ve uygun olduğunda hemen satın al. Bakım, kargo/iade ve ilgili sözleşme bağlantıları; aynı koleksiyon veya yönetici seçkisiyle ilgili ürünler. Gerçek veri olmadan yorum/yıldız üretilmez.

Sepete eklemede başarı/hata geri bildirimi; eklenen varyant/adet, sepet toplam adedi, sepete git, ödemeye geç ve alışverişe devam eylemleri görünür. Tükenmiş/geçersiz varyant satın alınamaz; ekran okuyucu geri bildirimi alır.

**Kabul:** Varyant değişimi fiyat/stok/görseli doğru günceller. Tekrarlı tıklama istenmeyen fazla adet oluşturmaz. Hemen satın al aynı fiyat/stok/ödeme kurallarından geçer.

### CART-01 — Sepet ve fiyat teklifi · V1

Sepette ürün/varyant, birim fiyat, adet, satır toplamı, silme, kupon, ara toplam, indirim ve kargo/vergi açıklaması vardır. Boş sepet ve alışverişe devam yolu bulunur. Misafir sepeti aynı tarayıcıda politika süresince korunur; üye girişinde birleştirme ve stok sınırı kuralları tanımlıdır. Cihazlar arası misafir sepeti sözü verilmez.

Fiyat ve stok sepete ekleme anında sonsuza kadar sabitlenmez. Checkout öncesinde sunucu yeniden hesaplar. Ürün yayından kalkmış, fiyat değişmiş veya yeterli stok kalmamışsa müşteri açıkça bilgilendirilir ve güncel teklifi kabul eder. Adres bilinmiyorsa kargo “ücretsiz” diye varsayılmaz.

**Kabul:** İstemci fiyatı/kuponu/toplamı değiştirilse bile sunucu doğru tutarı üretir. Girişte sepet birleşmesi aynı satırı yanlış çoğaltmaz. Stok ve fiyat değişiklikleri müşteri onayı olmadan gizli tutar artışına yol açmaz.

### CHK-01 — Misafir ve üye ödeme adımı · V1

| Bölüm | Gerekli davranış |
| --- | --- |
| İletişim | Sipariş iletişimi için geçerli e-posta ve teslimat telefonu; giriş isteğe bağlı |
| Pazarlama tercihi | Ayrı, isteğe bağlı, önceden seçili olmayan izin; siparişin koşulu yapılmaz |
| Teslimat | Ad/soyad, desteklenen ülke, il/ilçe, adres; mahalle/posta kodu gereği taşıyıcı ve pazara göre |
| Kargo | Uygun yöntem, tutar ve varsa tahmini teslimat; desteklenmeyen adresi açıkça engelleme |
| Fatura | Teslimatla aynı veya farklı adres; bireysel/kurumsal alanlar |
| Özet | Ürün/varyant/adet, fiyat, indirim, vergi, kargo, toplam ve işlem para birimi |
| Sözleşmeler | Güncel ön bilgilendirme ve mesafeli satış metni; gerekli beyan/teyit ve sürüm kaydı |
| Ödeme | Seçilmiş sağlayıcıya güvenli geçiş; süreç ve olası yönlendirme açıklaması |
| Sonuç | Sipariş referansı, doğrulanmış durum, takip erişimi ve destek yolu |

Misafir siparişte hesap oluşturmak zorunlu değildir. Telefon OTP'si ilk sürümde kullanılmaz. İşletmenin özel dolandırıcılık politikası ayrıca onaylanmadıkça bu akışa sonradan üyelik engeli eklenmez. Hesapsız sipariş takibi, tahmin edilemeyen/süreli bağlantı veya e-posta sahipliği doğrulamasıyla korunur; sipariş no tek başına yeterli değildir.

“Sonraki sefer için kaydet” davranışı cihaz/hesap bağlamını ve saklama süresini açıklamalıdır; kart bilgisi saklama izni anlamına gelmez. Siparişi tamamlama düğmesi ödeme yükümlülüğünü anlaşılır biçimde belirtir. Ödeme yönlendirmesinde geri dönüş, sayfayı yenileme, iki sekme ve bağlantı kopması ele alınır.

**Kabul:** Üye olmadan alışveriş tamamlanır. Aynı checkout isteği tekrarlandığında tek sipariş niyeti korunur. Gerçek ödeme sonucu gelmeden sipariş ödenmiş görünmez; beklemedeki sonuç sonradan güvenle kesinleştirilebilir.

### ACC-01 — Üyelik, doğrulama ve hesap güvenliği · V1

Hesap için Gmail dahil geçerli e-posta alınır ve sahipliği doğrulanır. Teslimat için telefon numarası ayrıca alınabilir; telefon sahipliği doğrulanmış kimlik sayılmaz. “Gmail” isteği Google hesabını zorunlu kılacak şekilde yorumlanmaz; Google ile giriş ayrıca kararlaştırılabilir. Telefon doğrulaması, telefon OTP'si ve telefonla kurtarma ilk sürümde yoktur; pazarlama izni kendiliğinden doğmaz.

Kayıt, giriş, çıkış, parola/kodsuz giriş tercihi, e-posta doğrulamasını tekrar gönderme, bağlantı/kod süresi, deneme sınırı, hesap kurtarma ve e-posta değişimi tanımlanır. E-posta değişiminde yeni adres yeniden doğrulanır. Aynı kişinin farklı giriş yöntemleri ve misafir geçmişi kontrollü bağlanır. Telefonun yeniden başka kişiye tahsis edilebilmesi göz önüne alınır; yalnızca numara yazılarak eski hesap devralınamaz.

**Kabul:** Yanlış/süresi geçmiş e-posta doğrulama bağlantısı veya kodu, yeniden kullanım, fazla deneme, ileti gönderim kesintisi ve hesap kurtarma denenir. Tekrar e-posta gönderimi maliyet ve istismar açısından sınırlandırılır. Kayıt/giriş yanıtları hesap varlığını gereksiz ifşa etmez.

### ACC-02 — Hesabım, siparişlerim ve kuponlarım · V1

Profil, doğrulama durumu, adres defteri, sipariş listesi/ayrıntısı, kargo takibi, iptal/iade talebi ve iletişim tercihleri. Eski sipariş adresi, adres defteri düzenlenince değişmez. Hassas değişiklikler yeniden doğrulama gerektirir.

Kuponlarım: atanmış kod, indirim türü, kapsam, alt limit, bitiş, birleşme koşulları ve uygun/henüz başlamadı/kullanıldı/süresi doldu durumu. Sadece kişiye ait kuponlar görünür. Kupon ataması ile gerçekten kullanımı ayrı izlenir. Hoş geldin kuponu etkinleştirilirse ACC-01 ve PRM-01 kurallarını kullanır.

**Kabul:** Kullanıcı başka müşterinin siparişini veya kuponunu kimlik değiştirerek alamaz. Kuponun gösterilmesi bütün sepetlerde kullanılabilir olduğu anlamına gelmez; uygunluk gerekçesi belirtilir.

### SUP-01 — Destek ve WhatsApp erişimi · V1

Mağazanın kontrolündeki bütün müşteri sayfalarında WhatsApp erişimi bulunur; checkout'ta formu/ödeme düğmesini kapatmayan biçimde sunulur. Sağlayıcının kendi ödeme sayfasının arayüzü üzerinde kontrol vaat edilmez. Numara ve çalışma saatleri işletmeye özeldir. Üçüncü taraf sohbet betiği kullanılacaksa izin, veri paylaşımı ve performans etkisi değerlendirilir; basit bağlantı varsayılan adaydır.

İletişim/destek sayfası; konu, mesaj, iletişim ve gerekiyorsa doğrulanmış sipariş referansıyla talep oluşturur. Yönetici talep no, açık/işlemde/yanıtlandı/kapalı durumu ve geçmişi görür. Sipariş bilgileri WhatsApp URL'sine veya herkese açık sohbet başlangıcına otomatik dökülmez. Tam canlı sohbet/çağrı merkezi ürünü sonraki sürümdür.

**Kabul:** Mobil ve masaüstü WhatsApp bağlantıları doğru işletmeye gider; üçüncü taraf servis çalışmadığında alternatif iletişim yolu vardır. Destek formu spam, yetkisiz dosya ve veri sızıntısına karşı sınırlandırılır.

### INT-01 — Türkiye ve yabancı pazarlar · Yabancı pazar sonraki sürüm / opsiyonel

Kullanıcının en son düzeltmesiyle V1 Türkiye satışlarına odaklanır; yurt dışı açılışı ilk sürümde zorunlu değildir. İleride açılacak pazar için teslimat ülkesi, dil, fiyat listesi, ödeme, kargo, vergi/gümrük ve sözleşme birlikte tanımlanır. Desteklenmeyen ülkeye ödeme başlatılmaz. V1 yayını için Türkiye satın alma/satış sonrası doğrulaması gerekir.

**Kabul:** V1 Türkiye adres/kargo/ödeme/iade yolu çalışır. Yabancı pazar etkinleştirileceği sürümde ilgili ülke için aynı doğrulama yapılır; yabancı ülke listesi V1 yayın engeli değildir.

### INT-02 — Dil ve para birimi bağlamı · V1 Türkçe/TRY; ek dil/döviz opsiyonel

Başlangıç önerisi Türkçe içerik ve TRY fiyat listeleridir. İkinci dil ve döviz tahsilatı sonraki sürüme alınabilir. Ekran gösterimi, gerçek tahsilat ve muhasebe para birimi ayrılır. Her sipariş tek para birimindedir. Döviz tahsilatı sağlayıcı hesabında doğrulanmadan açılmaz; canlı kur servisi veya bütün dünya para birimleri ilk sürüm zorunluluğu değildir.

**Kabul:** Ürün, sepet, checkout, ödeme ve iade aynı teklif para birimini kullanır. Dil URL/SEO/metin ve ileti bağlamında korunur. Farklı para birimleri açıklanmayan kurla raporda toplanmaz.

### INT-03 — Uluslararası operasyon ve veri aktarımı · Yabancı pazar açılışına bağlı

Hedef pazarlardaki taşıyıcı/tarife, vergi-gümrük bedelleri, ürün kısıtları, tüketici metinleri ve veri aktarımı koşulları işletme/uzman tarafından doğrulanır. Yabancı sunucu ve ileti/ödeme/dosya alt sağlayıcıları veri akış envanterine girer. Bu kapsamın mimari karşılığı arch.md bölüm 7'de tanımlıdır.

**Kabul:** Yabancı pazar açılacağı sürümde onaylı operasyon ve metinler gerekir; belirsiz vergi veya teslimat ücreti gizlice eklenmez. V1'deki hosting/e-posta/dosya sağlayıcılarının veri akışı, yabancı satış kapalı olsa da LEG-01 kapsamında değerlendirilir.

## 9. İçerik, SEO, hukuk ve analitik

### LEG-01 — Sözleşmeler, izinler ve işletme yükümlülükleri · V1

- Panelde ön bilgilendirme, mesafeli satış, gizlilik/KVKK aydınlatma, çerez, teslimat, iptal/iade/değişim ve gerekiyorsa üyelik koşulları yönetilir.
- Metinler firma bilgileriyle doldurulur; taslak, inceleme, yayın tarihi, sürüm ve yürürlük durumu vardır. Siparişte görülen nihai metnin yeniden üretilebilir kopyası ve gereken teyit kanıtı tutulur. Sonradan düzenleme eski siparişin sözleşmesini değiştirmez.
- Aydınlatma, sözleşme teyidi, açık rıza ve ticari ileti izni ayrı amaç ve kayıtlardır. Her metni tek bir “hepsini kabul et” kutusuna toplamak kabul edilmez.
- Gerekli olmayan analitik/reklam araçları uygun izin alınmadan çalıştırılmaz; reddetme ve sonradan geri alma yolu bulunur. Zorunlu teknik kayıtlarla pazarlama izleme kayıtları ayrılır. [K6]
- Ticari ileti izni, kanal bazında ret/geri çekme ve gerekiyorsa İYS süreciyle yönetilir. Sipariş bildirimiyle reklam mesajı aynı iş akışı değildir. [K8]
- Canlı öncesi firma kimliği/iletişimi, KEP/ETBİS gereği, vergi/e-belge, ürün türüne özgü ön bilgi/iade istisnaları ve saklama süreleri işletme özelinde doğrulanır. Mevcut düzenleme üzerinden sorumlu atanır. [K5, K7]
- Yurt dışı sağlayıcı/depoda kişisel veri işlenmesi için konum, alt işleyenler, aktarım yöntemi ve sözleşmeler değerlendirilir. Gerçekte gerekmeyen kişisel veri toplanmaz.

**Kabul:** Örnek siparişin sözleşme sürümü ve teyit kaydı geri bulunabilir. İzni reddeden müşteri alışveriş yapabilir. İzin geri çekilince ilgili takip/pazarlama durur. Güncel mevzuata uygun metin ve süreç onayı bulunmadan canlı satış açılmaz; bu doküman hazır hukuk metni değildir.

### SEO-01 — Teknik SEO ve içerik denetimi · V1

Ürün/koleksiyon/sayfa bazında düzenlenebilir başlık ve açıklama, açıklayıcı URL, canonical, uygun yönlendirme, sitemap, robots, sosyal paylaşım verileri ve geçerli ürün/teklif/Breadcrumb yapılandırılmış verileri. Görünür fiyat/stok ile yapılandırılmış veri uyumlu olmalıdır. Ürün sayfası içeriği arama motorunun okuyabileceği biçimde sunulur; yöntem arch.md'de seçilir. [K9]

Ürün/koleksiyon adres değişiminde 301 yönlendirme; silinen/arşiv ürünlerde uygun 404/410 veya ilgili hedef politikası; filtre/sıralama/sayfalama URL'lerinde tarama ve indeksleme politikası tanımlanır. Stok tükenmesi otomatik olarak bütün ürün sayfasını silmek anlamına gelmez. Hesap, checkout ve admin arama sonuçlarına açılmaz; `noindex` erişim kontrolü yerine kullanılmaz.

Panelde eksik başlık/açıklama/alt metin, bozuk bağlantı, hatalı canonical, indeksleme ve yapılandırılmış veri sorunları eyleme dönük listelenir. Fiyat/stok güncellemesinde sitemap/veri/önbellek yenileme davranışı belirlenir. Search Console doğrulama ve teslim adımı bulunur. Sıralama veya satış garantisi verilmez.

**Kabul:** Örnek ürün, koleksiyon, filtreli liste ve arşiv sayfaları taranarak doğrulanır. Yanlış fiyat içeren işaretleme, döngülü yönlendirme veya test ortamının indekslenmesi bulunmaz.

### ANA-01 — Ölçüm ve veri toplama sözleşmesi · V1

Ölçüm planı ekranlara sonradan gelişigüzel etiket eklenerek kurulmaz. Her olay için amaç, üretim yeri, şema sürümü, kimlik, zaman, izin koşulu, saklama, tekilleştirme ve rapor kullanım yeri tanımlanır.

| Olay grubu | Örnekler | Güven / kaynak |
| --- | --- | --- |
| Davranış | Ürün/liste görüntüleme, arama, filtreleme, sepete ekleme/çıkarma | İzin ve örnekleme politikasına bağlı istemci olayı; kesin satış kanıtı değildir |
| Satın alma niyeti | Checkout başlangıcı, teslimat seçimi, ödeme başlatma | İstemci ve sunucu olayları gerekirse eşlenir |
| Ticari gerçek | Sipariş oluşturuldu, ödeme doğrulandı/başarısız, iade doğrulandı | Yetkili sunucu kaydı |
| Operasyon | Gönderi oluşturuldu, teslim edildi, kritik stok, entegrasyon hatası | İç sistem / doğrulanmış sağlayıcı olayı |
| İzin ve üyelik | İzin verildi/geri çekildi, hesap doğrulandı, kupon atandı/kullanıldı | İlgili yetkili kayıt |

Asgari ortak alanlar: `event_id`, `event_name`, `schema_version`, `occurred_at`, `received_at`, işletme bağlamı, üretici, izin bağlamı ve gerektiğinde ürün/varyant, anonim oturum veya müşteri iç kimliği, sipariş/ödeme/para birimi. Her olay bütün alanları taşımaz. E-posta, telefon, açık adres, OTP, kart veya gizli anahtar analitik yüküne konmaz. UTM ve sayfa adresleri izinli alanlara indirgenir; URL'deki kişisel veriler taşınmaz. Ham arama metninin kişisel veri içerebilmesi dikkate alınır.

Davranış olayları toplu gönderilebilir, seyrekleştirilebilir ve aynı hareket için tekilleştirilebilir. Finansal olaylar kayıpsız, tekrar işlenebilir ve tekilleştirilmiş tutulur. Analitik aksaması ödeme/sipariş kesinleştirmesini engellemez. Her ekran açılışında tüm siparişlerin okunması yerine dönemsel özetler planlanır; yöntem arch.md'de seçilir.

**Kabul:** İstemci ve sunucunun aynı satışı iki kez saymadığı gösterilir. İzni olmayan ziyaretçinin izlenebilir davranış olayı beklenmez. Tarayıcı engeli nedeniyle eksik davranış ölçümü ile finansal kayıt toplamının farklı olabileceği raporda belirtilir.

### ANA-02 — Raporlar ve büyüme görünümü · V1

| Gösterge | Ürün sözleşmesi |
| --- | --- |
| Sipariş / ödenmiş sipariş | Oluşturulan, ödenen, iptal edilen ayrı; test siparişleri üretim raporundan çıkarılır |
| Brüt ürün satışı | Seçilen tarih esasına göre, ürün bedelinin indirim/iade öncesi ve vergi/kargo hariç toplamı |
| Net ürün satışı | Brüt ürün satışı − ürün indirimleri − iade edilen ürün bedeli; dönem ve iade tarih esası açıklanır |
| Vergi, kargo, toplam tahsilat | Ayrı kalemler; iade/ters ibraz ve sağlayıcı farklarıyla mutabakat |
| Ortalama sipariş değeri | Tanımı sabit uygun satış tutarı / uygun ödenmiş sipariş sayısı; payda sıfırsa “veri yok” |
| Dönüşüm ve satış hunisi | Tanımlı oturum/checkout paydaları, izin kapsamı ve ödeme doğrulanmış siparişlerin hangi oturumlara bağlanabildiği açıklanır |
| Tekrar müşteri oranı | Dönemdeki alıcılardan geçmişte tamamlanmış alışverişi bulunanların oranı; kimlik bağlama sınırları belirtilir |
| Ürün/koleksiyon performansı | Satılan adet, net tutar, iadeler, stok durumu; tarihsel koleksiyon ilişkisi politikası açıklanır |
| Kampanya performansı | Kullanım, indirim maliyeti, uygun satış; izinli UTM/referrer ile sınırlı ilişkilendirme |
| Operasyon | Hazırlama/gecikme, gönderim ve teslimat, başarısız ödeme/iade ve kritik stok |

Tarih filtresi, önceki dönem karşılaştırması, saat dilimi, son güncelleme ve yetkili dışa aktarım bulunur. Farklı para birimleri kur politikası olmadan toplanmaz. İlk sürümde tek mağaza satış para birimi varsayımı kesinleştirilecektir. Brüt kâr yalnızca maliyet ve iade verisi yeterliyse gösterilir; ROAS reklam harcaması alınmadan hesaplanmaz. Reklamı görüntülemiş her kişinin satışını kesin olarak belirleme iddiası yoktur.

**Kabul:** Küçük, elle hesaplanan bir sipariş/iade veri kümesinde göstergeler beklenen toplamı verir. Huni ve ilişkilendirme sınırları görünürdür. Veri olmayan grafikler uydurma değerle doldurulmaz.

### MSG-01 — İşlemsel bildirimler · V1

Sipariş alındı, ödeme sonucu, kargoya verildi, teslimat/iade güncellemesi ve doğrulama/kurtarma iletileri olaylara bağlı şablonlarla gönderilir. İşlemsel e-postalar V1'dir; SMS ve üyelik telefon doğrulaması ilk sürümde planlanmaz. Şablonlar firma/alan adıyla uyumludur; gönderim başarısızlıkları, yeniden deneme ve aynı mesajı gereksiz tekrar göndermeme yönetilir. Pazarlama içerikleri işlemsel iletilere gizlenmez.

**Kabul:** E-posta kesilse de tahsilat/sipariş kaydı korunur. Gönderilemeyen bildirim izlenir ve güvenle yeniden denenir. Üretim/test ortamları gerçek müşterilere yanlış ileti göndermez.

## 10. Finansal ve operasyonel değişmezler

Bu bölüm teknoloji seçiminden bağımsızdır ve V1'in bütün modülleri için bağlayıcıdır.

| Kimlik | Değişmez |
| --- | --- |
| BR-01 | Para, para birimiyle birlikte ve kesin ondalık/küçük birim yaklaşımıyla hesaplanır; ikili kayan nokta yuvarlama hatası siparişe taşınmaz. |
| BR-02 | İndirim/vergi/kargo sırası ve satırlara kuruş dağılımı tanımlıdır; satır toplamları sipariş toplamını yeniden üretir. |
| BR-03 | Bir siparişte birden fazla ödeme denemesi olabilir; aynı mantıksal ödeme başarı kaydı tekrar yan etki üretmez. Fazladan gerçek tahsilat varsa silinmez, fark olarak çözülür. |
| BR-04 | Ödeme doğrulanmadan ödenmiş durumuna geçilmez; tarayıcı dönüşü tek başına yeterli değildir. |
| BR-05 | Siparişin ürün, fiyat, indirim, vergi, adres ve sözleşme anlık kopyaları sonradan katalog/profil düzenlenince değişmez. |
| BR-06 | İade edilebilir toplam, doğrulanmış tahsilatın önceki iadeler ve varsa uyuşmazlık etkileri düşüldükten sonra kalan tutarını aşamaz. |
| BR-07 | Aynı stok birimi eşzamanlı işlemlerde iki müşteriye tahsis edilmez; stok düzeltmeleri izlenebilir. |
| BR-08 | Bir siparişin iptali ödeme, rezervasyon, kupon ve gönderi etkilerini tanımlı sonuçlandırma/uzlaştırma adımlarıyla yönetir. |
| BR-09 | Başarılı finansal işlem ile e-posta/analitik/kargo yan etkisinin başarısı ayrı izlenir; hata sipariş kaybına yol açmaz. |
| BR-10 | Üçüncü tarafın sırası değişmiş/tekrarlı/geç bildirimi, daha yeni doğrulanmış durumu yanlışlıkla geriye götüremez. |
| BR-11 | Tarihler tutarlı zaman bilgisiyle saklanır; gösterim ve raporlama işletme saat diliminde yapılır; sınır günleri test edilir. |
| BR-12 | Yetki ve işletme yalıtımı bütün okuma/yazma/iş/dosya yollarında uygulanır; müşteri kendi kaydına erişir. |

Örnek doğrulama hesabı, hukuki vergi oranı önerisi değildir: vergi dahil iki aynı ürünün birimi 120,00 TRY ise satır 240,00 TRY'dir. Uygun satıra %10 indirim 24,00 TRY, ürün toplamı 216,00 TRY, vergi dahil kargo 30,00 TRY kabul edilirse tahsilat 246,00 TRY olur. Bir ürünün iade edilebilir ürün bedeli, diğer koşullar sabitken 108,00 TRY'dir. Vergi iç ayrıştırması ilgili sınıfa göre ayrıca yapılır; vergi dahil toplamın üzerine ikinci kez vergi eklenmez. Bir kuruşun birden fazla satıra paylaştırıldığı örnekler F03'te tabloyla kesinleştirilir.

## 11. Veriler, erişim örüntüleri ve veritabanı kararı

### DAT-01 — Kavramsal veri kapsamı · V1

Bu liste fiziksel tablo/koleksiyon şeması değildir. Tasarlanacak ilişkileri ve değişmez kayıt ihtiyacını gösterir:

- İşletme → yapılandırma, kullanıcı/rol, gizli entegrasyon referansları, tema/içerik ve alan adı.
- Ürün → varyantlar → fiyat/vergi sınıfı, medya ve stok hareketleri/rezervasyonlar; kategori ve koleksiyonlarla ilişkiler.
- Müşteri/üye → doğrulanmış kimlikler, adresler, izinler, kupon atamaları; misafir siparişleri doğrulanmış bağlama ile ilişkilendirilir.
- Sepet/checkout → hesaplanmış teklif → sipariş/satır anlık kopyaları → ödeme denemeleri/tahsilat/iade kayıtları.
- Sipariş satırı → hazırlanan/gönderilen/iade edilen adetler; gönderi, takip ve iade talebi bağlantıları.
- Kampanya → uygunluk kuralları, kullanım rezervasyonu ve kesinleşmiş kullanımlar; siparişe uygulanan kural/sürüm ve dağılım kopyası.
- Sözleşme → sürüm → siparişe sunulan nihai metin ve gereken teyit kaydı.
- İşlemsel olay → yeniden denenecek entegrasyon/bildirim işi; işlem kaydı, analitik olay ve rapor özetleri.

Tarihsel/finansal kayıtlar için silme yerine korunacak referans ve düzeltme stratejisi gerekir. Kişisel veri saklama gerekleriyle uyuşmayan sınırsız saklama varsayılmaz.

### DAT-02 — Okuma/yazma ve maliyet disiplini · V1

| Akış | Tasarım beklentisi |
| --- | --- |
| Ana sayfa/koleksiyon | Yayımlanmış küçük okuma modelleri, sınırlı sayfalama, medya optimizasyonu ve kontrollü önbellek |
| Ürün ayrıntısı | Her alt bileşen için aynı ürün tekrar tekrar okunmaz; güncellik süresi tanımlıdır |
| Sepet | Her tuş vuruşunda kalıcı yazma yapılmaz; birleştirme/geciktirme kullanılabilir; checkout'ta kesin kontrol korunur |
| Stok/ödeme/kupon | Eşzamanlı ve güvenilir işlem; gereksiz tekrar azaltılır, zorunlu doğruluk kayıtları atlanmaz |
| Yönetici listeleri | İndeksli/sınırlı arama, filtre ve sayfalama; N+1 erişim ve sınırsız canlı abonelik engellenir |
| Analitik | Davranış olayları toplu/sınırlı; ticari gerçekler tekilleştirilmiş; raporlar her açılışta tüm geçmişi taramaz |
| İçe/dışa aktarma | Parçalı işler, ilerleme ve kaynak limitleri; ana satın alma trafiğini boğmama |
| Medya | Dosya deposu ve uygun dağıtım; her liste sorgusuna büyük dosya gömmeme |

Her kritik akış için beklenen okumalar/yazmalar, indeks sorguları, iletiler, dış API çağrıları, veri boyutu ve ağ çıkışı hesaplanır; gerçek ölçümle karşılaştırılır. Önbellek anahtarı işletme/dil/para birimi/erişim bağlamını korur. Fiyat/stok/taslak içerik güncellemesinde geçersizleştirme ve checkout doğrulaması vardır. Finansal işlerde “tam olarak bir kere teslim” varsayımı yerine tekrar teslim altında tek iş etkisi hedeflenir.

**Kabul:** Belirlenmiş yükte istek başına veri erişimi ve maliyet bütçesi vardır; sınırsız sorgu veya açıklanamayan kalıcı yazma döngüsü bulunmaz. Bir optimizasyon stok veya finansal testleri bozarsa kabul edilmez.

### DAT-03 — Firebase ve alternatifler için seçim çerçevesi · Başlangıç tercihi var, doğrulama bekliyor

Firebase bir ürün ailesidir. Kimlik doğrulama servisini seçmek, ticari verinin mutlaka Firestore'da tutulmasını gerektirmez. Firestore işlemleri destekler; “ilişkisel değil, dolayısıyla stok işlemi yapılamaz” sonucu doğru değildir. Ancak işlem tekrarları ve veri modeli/sorgu maliyeti hesaba katılmalıdır. [K2, K3]

| Aday yaklaşım | Aynı örnek iş yükünde kanıtlanacak konular |
| --- | --- |
| Firestore + seçilen kimlik servisi | Stok/kupon yarışı, ilişkilerin okunması, çok alanlı filtreler, raporlama, indeks/okuma maliyeti, tekrar çalışan işlemde yan etki güvenliği |
| Yönetilen ilişkisel veritabanı + seçilen kimlik servisi | İşlem ve kısıtlar, katalog/rapor sorguları, bağlantı/ölçek, yedekleme, asgari işletme maliyeti |
| Firebase Authentication + ilişkisel ticaret verisi | Kimlik eşlemesi, sunucu yetkilendirmesi, iki hizmetin yönetim/izleme ve maliyet yükü |

Firebase'in PostgreSQL tabanlı SQL Connect seçeneği de bulunmaktadır; değerlendirmede “Firebase veya ilişkisel veritabanı” ikilemi kurulmaz. Bu ek seçeneğin uygunluğu ve güncel hizmet koşulları F03'te incelenir. [K4]

Karar ölçütleri: işlem doğruluğu, erişim örüntüleri, veri bütünlüğü, raporlama, yalıtım, bölge/aktarım koşulları, geri yükleme, ekip becerisi, kurulum kolaylığı, taşınabilirlik ve düşük/olağan/kampanya yükünde toplam maliyet. Firestore için belge ve indeks okumaları, yazma/silme, depolama ve ağ kalemleri; kimlik servisi için e-posta doğrulama giderleri modele girer. Telefon doğrulaması ancak sonraki sürümde istenirse ayrıca fiyatlandırılır. Ücretsiz kota, üretim maliyet garantisi sayılmaz. [K2, K10]

**Kabul:** En az iki uygulanabilir aday aynı kritik senaryolar ve maliyet modeliyle karşılaştırılır. arch.md sürüm 0.4'te PostgreSQL tercihi korunmuş, TL fiyatlı yönetilen hizmet önceliği ve yerel adaylar yazılmıştır; firma/kapasite/kurtarma doğrulaması ve kısa teknik denemeler henüz yapılmadı. Yazılı tercih, performans veya doğruluk kanıtı yerine geçmez.

## 12. Tasarım, kalite ve işletme gereksinimleri

### UX-01 — Sade ve profesyonel kullanım · V1

Yönetici arayüzünde tutarlı boşluk, tipografi, hizalama, tablo/form davranışı ve sınırlı vurgu rengi kullanılır. İşlem önceliği belirgindir; gereksiz kart/gradient/dekor, dev karşılama alanı ve anlamı olmayan gösterge bulunmaz. Yüksek veri yoğunluğu, okunabilir tablo ve kademeli ayrıntı açma ile yönetilir. Referansların işlevsel güçlü yanları alınır; marka ve düzen birebir kopyalanmaz.

Müşteri arayüzü tema ile değişebilir; ürün–sepet–checkout davranışı tutarlı kalır. Yükleniyor, boş, hata, yetkisiz, devre dışı, kaydedilmemiş değişiklik ve başarılı işlem durumları tasarlanır. Tehlikeli işlemlerde sonuç ve etkilenen kayıtlar belirtilir; rutin geri alınabilir işlemler gereksiz onaylarla yavaşlatılmaz.

**Kabul:** Temel görevler gerçek işletme temsilcisiyle denenir: ürün ekleme, stok düzeltme, kampanya oluşturma, sipariş hazırlama, iade ve içerik güncelleme. Kritik görevler yardımsız tamamlanır; ayrıntılı ölçütler design.md içinde belirlenir.

### A11Y-01 — Erişilebilirlik ve cihaz uyumu · V1

WCAG 2.2 AA hedef alınır. [K12] Klavye kullanımı, görünür odak, form etiketleri, hata ilişkisi, kontrast, ekran okuyucu duyuruları, görsel alternatifleri ve hareket azaltma ele alınır. Sepet/menü/modal odağı geri döndürür. Desteklenen tarayıcı/cihaz matrisi F02'de belirlenir. Otomatik tarama tek başına yeterli değildir; manuel klavye ve temel ekran okuyucu kontrolü gerekir.

**Kabul:** Desteklenen cihaz/tarayıcı matrisinde arama, ürün seçimi, sepet, checkout ve temel yönetici görevleri klavyeyle tamamlanır; form hataları ve durum değişimleri yardımcı teknolojiyle anlaşılır. Bulunan uygunluk eksikleri teslim kaydında kapatılır.

### PERF-01 — Performans hedefleri · V1

Önerilen kullanıcı deneyimi hedefi: yeterli saha verisi oluştuğunda mobil ve masaüstü ayrı p75 ölçümünde LCP ≤ 2,5 sn, INP ≤ 200 ms, CLS ≤ 0,1. Bunlar güncel Web Vitals iyi deneyim eşikleridir. [K11] Canlı öncesi tanımlı cihaz/ağ koşullarında laboratuvar bütçesi kullanılır; laboratuvar sonucu saha ölçümü diye sunulmaz.

API gecikmesi, hata oranı, eşzamanlı kullanıcı, katalog hacmi ve satın alma yükü F03'te somutlaştırılır. Özellikle katalog, yönetici listeleri ve stok yarışı ölçülür. Ödeme/kargo sağlayıcısının gecikmesi ayrı raporlanır. Üçüncü taraf betikleri, görseller, fontlar ve WhatsApp/sohbet çözümü sayfa bütçesine dahildir.

**Kabul:** F03'te kesinleşen yük ve gecikme bütçesi F10'da sağlanır. Canlı öncesi laboratuvar, yeterli veri oluştuktan sonra saha sonuçları ayrı raporlanır; ölçüm yapılmadan “hızlı” veya “optimize” kabulü verilmez.

### SEC-01 — Güvenlik ve kişisel veri koruması · V1

HTTPS, güvenli oturum, sunucu yetkilendirmesi, kaynak düzeyinde erişim kontrolü, girdi doğrulama, XSS/CSRF/SSRF ve dosya yükleme önlemleri, oran sınırı, brute force/OTP istismarı kontrolü ve bağımlılık/gizli anahtar taraması. Anahtarlar sunucu tarafında ve ortamlar arası ayrı tutulur; gerekli dönüşüm/iptal süreci vardır. Günlüklerde kişisel veri azaltılır/maskelenir; parola, oturum belirteci ve kart bilgisi bulunmaz.

**Kabul:** Kimlik/rol/işletme atlatma, bozuk webhook, zararlı yükleme ve OTP sınırları olumsuz testlerle doğrulanır. Açık kritik/yüksek güvenlik bulgusu, ödeme veya yalıtım kusuru varken canlıya geçilmez.

### OPS-01 — İzleme, yedekleme ve süreklilik · V1

Geliştirme, test ve üretim ayrıdır. Dağıtım, veri geçişi ve geri dönüş adımları sürümlenir. Uygulama sürümü geri alınırken veri kaybı veya eski şemayla uyumsuzluk oluşturulmaz. Hata/performans, ödeme bekleme, başarısız iade, biriken işler, stok uyumsuzluğu, e-posta ve maliyet uyarıları tanımlanır; kimin müdahale edeceği bellidir.

Yedekler veritabanıyla sınırlı değildir: dosyalar, gerekli yapılandırma ve şifreli/korunan gizli ayar kurtarma süreci düşünülür. Yedekleme ile işletme dışa aktarımı aynı şey değildir. Önerilen hedefler: ticari kayıtlar için RPO ≤ 15 dakika, RTO ≤ 4 saat; kesin değerler bütçe ve seçilen hizmetle F03'te kabul edilir. RPO kabul edilebilen veri kaybı aralığı, RTO geri getirme süresidir. Sağlayıcı kayıtlarıyla geri yükleme sonrası ödeme mutabakatı ayrıca yapılır.

**Kabul:** Üretim benzeri yedekten temiz ortama dönüş tatbikatı yapılır; ölçülen RPO/RTO ve finansal uzlaştırma kanıtı bulunur. Uyarılar sorumlu kişiye ulaşır. Başarısız iş ve mükerrer bildirim güvenle yeniden işlenebilir.

### OPS-02 — Denetim izi, teslim ve bakım · V1

Yetki/anahtar, fiyat/kampanya, stok, sipariş, iade, sözleşme ve veri dışa aktarımı gibi kritik işlemler aktör, zaman, işletme, kaynak, gerekçe ve gereken önce/sonra özetiyle kayıt altına alınır. Denetim izine erişim sınırlandırılır; sıradan admin kaydı sessizce silemez. Gereksiz hassas alanlar kayda kopyalanmaz.

İşletmeye yönetici eğitimi, operasyon/kurtarma kılavuzu, sağlayıcı ve alan adı sahipliği, veri dışa aktarımı, kaynak kullanım hakkı, açık kısıtlar, destek saatleri, bakım/güncelleme modeli ve maliyet sorumlulukları teslim edilir. Hata düzeltme ile yeni özellik talebi ayrılır.

**Kabul:** İşletme temel operasyonu yardım almadan yürütebilir. Bakım sorumlusu ve erişim devri bellidir. “Teslim edildi” kararı, test/final.md kanıtı ve işletme kabulüne dayanır.

## 13. İlk sürüm kapsamı ve sonraki sürümler

V1; yukarıda V1 işaretli mağaza ve yönetim akışlarını, güvenli ödeme, stok rezervasyonu, iadeler, temel faturalama süreci, detaylı tanımlanmış kampanya motoru, üyelik/kupon, içerik/sözleşme, ölçüm/SEO ve işletme teslimini içerir. Koşullu dış entegrasyonlar sağlayıcı erişimi ve müşteri kararıyla netleşir; ekran maketi entegrasyonun yerine geçmez.

Sonraki sürüme bırakılanlar:

- Çok satıcılı pazaryeri; satıcı hakedişi ve komisyon platformu.
- Ortak sistemde otomatik mağaza açma, paket aboneliği, bayi/ajans faturalaması. Yeniden kullanılabilir çekirdek V1'de vardır; tam SaaS işletmesi ayrıca projedir.
- Kullanıcının son tercihiyle uluslararası satış, ek diller, döviz tahsilatı ve ülkeye özgü kargo/vergi/gümrük entegrasyonları ilk sürümde zorunlu değildir. INT-01/02/03 sonraki açılış için korunur; V1 Türkiye/Türkçe/TRY'ye odaklanır.
- Çok depo optimizasyonu, ERP/WMS, pazaryeri stok senkronu, POS ve gelişmiş tedarik.
- Hediye kartı/bakiye, puan/sadakat, referans programı, abonelikli/tekrarlayan ödeme ve dijital ürün.
- “X al Y kazan”, paket/bundle, karmaşık kademeli kampanya ve kampanya editörü için serbest kural dili.
- Tam canlı sohbet, mobil uygulama, ürün yorumları/moderasyonu, istek listesi ve stok gelince haber ver.
- Reklam platformu bütçe yönetimi, çok temaslı ilişkilendirme, A/B test altyapısı, AI öneri/sohbet ve otomatik SEO metni.
- Genel amaçlı sürükle-bırak site oluşturucu ve sınırsız eklenti pazarı.

Bu maddelerden birinin ilk işletme için zorunlu çıkması; kapsam, maliyet, bağımlılıklar ve teslim planında açık değişiklik gerektirir.

## 14. Tamamlanma ve değişiklik yönetimi

Bir gereksinim tamamlandı sayılmak için uygulanmış, uygun olumlu/olumsuz senaryoyla doğrulanmış, ilgili tasarım/mimari kayıtları güncellenmiş ve işletilebilir olmalıdır. Ekranda bir düğmenin bulunması yeterli değildir. Kanıt yoksa durum “doğrulanmadı” olarak kalır.

Gereksinim kimlikleri değiştirilmez; yeni gereksinim yeni kimlik alır. Kullanıcı/müşteri değişiklik istediğinde gerekçe, etkilenen akışlar, veri/entegrasyon/test etkisi ve takvim/maliyet etkisi roadmap üzerindeki değişiklik kaydına işlenir. V1 maddesi tek taraflı olarak sonraki sürüme taşınmaz. Hukuk, para, stok, yetki ve yalıtım kusurları görsel iyileştirme önceliğiyle yarışmaz; teslimi durdurur.

## 15. Resmî kaynaklar ve doğrulama sınırı

Kaynak kontrol tarihi: **30 Ekim 2026**. Aşağıdaki kaynaklar belirli teknik/hukuki gereksinimlerin gerekçesidir. İleride sağlayıcı protokolü, fiyatı ve mevzuat yeniden kontrol edilir. Bütçe hesabında bu belgede eskiyen sabit fiyat veya ücretsiz SMS varsayımı kullanılmaz.

| Kaynak | Resmî başvuru | İlgili gereksinim |
| --- | --- | --- |
| K1 | [PayTR iFrame API — ödeme sonucu bildirimi](https://dev.paytr.com/iframe-api/iframe-api-2-adim) | PAY-01, BR-03/04/10 |
| K2 | [Firestore faturalandırma](https://firebase.google.com/docs/firestore/pricing) | DAT-02/03 |
| K3 | [Firestore işlemleri ve toplu yazmalar](https://firebase.google.com/docs/firestore/manage-data/transactions) | DAT-03, INV-01 |
| K4 | [Firebase SQL Connect](https://firebase.google.com/docs/sql-connect) | DAT-03 |
| K5 | [Ticaret Bakanlığı — mesafeli sözleşmeler bilgilendirmesi](https://tuketici.ticaret.gov.tr/yayinlar/tuketici-bilgi-rehberi/mesafeli-sozlesmeler-hakkinda-bilgilendirme) | LEG-01, CHK-01, ORD-02 |
| K6 | [KVKK — Çerez Uygulamaları Hakkında Rehber](https://www.kvkk.gov.tr/Icerik/7353/Cerez-Uygulamalari-Hakkinda-Rehber) | LEG-01, ANA-01 |
| K7 | [Ticaret Bakanlığı — elektronik ticaret soruları](https://ticaret.gov.tr/ic-ticaret/sikca-sorulan-sorular/elektronik-ticaret) | LEG-01; işletmeye özgü kayıt/kimlik gerekleri |
| K8 | [Ticaret Bakanlığı — elektronik ticaret mevzuatı ve ticari ileti](https://www.ticaret.gov.tr/ic-ticaret/elektronik-ticaret/mevzuat) | LEG-01, CRM-01, MSG-01 |
| K9 | [Google Search Central — e-ticaret rehberi](https://developers.google.com/search/docs/specialty/ecommerce) | SEO-01 |
| K10 | [Firebase fiyatlandırma — alternatif hizmet maliyeti](https://firebase.google.com/pricing) | DAT-03; telefon doğrulaması V1 kapsamı dışında |
| K11 | [Web Vitals ölçütleri](https://web.dev/articles/vitals) | PERF-01 |
| K12 | [W3C — Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/) | A11Y-01 |

Kaynaklara dayanılarak önerilen ürün kuralları, doğrudan yasal metnin aynısı değildir. İşletmeye uygulanacak yükümlülük ve istisnalar sorumlularınca doğrulanacaktır.
