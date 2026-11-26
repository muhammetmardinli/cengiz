# roadmap.md — E-ticaret altyapısı geliştirme ve teslim planı

| Alan | Değer |
| --- | --- |
| Sürüm | 2.0 |
| Tarih | 2 Kasım 2026 |
| Gereksinim temeli | [intent.md](intent.md), sürüm 1.4 |
| Durum | IP-00–IP-03, IP-05/06/08/11 doğrulandı; IP-09/10 önceki açık maddeleri izleniyor; IP-12/13/14/15/16 işlev ve DB testleri geçti, yeni ekranlar kullanıcı incelemesinde; IP-17 tüm alt paketleriyle doğrulandı; IP-15 Google gerçek testi H04 bekliyor; IP-16 checkout bağı IP-18'de; IP-07 boyut matrisi açık |
| Hazır belgeler | `intent.md`, `roadmap.md`, [arch.md](arch.md) sürüm 0.9, [IP-03 kanıtı](ip03-technical-evidence.md), [IP-05 güvenlik kaydı](ip05-security.md), [IP-06 işletim kaydı](ip06-operations.md), [IP-07 UI kaydı](ip07-ui.md), [IP-08 ayar kaydı](ip08-settings.md), [IP-09 ürün](ip09-catalog.md), [IP-10 medya](ip10-media.md), [IP-11 gruplama](ip11-groups.md) ve [design.md](design.md) |
| Güncel çalışma sırası | IP-27–29 ve ek IP-36–38 yerel uygulamaları tamamlandı. IP-38 ile gelişmiş arama/SEO, kayan şerit ve hızlı dalga dahil müşteri eksikleri uygulandı: [rapor](ip38-search-seo-motion.md). IP-30 bütünsel kabul açıkları, gerçek sağlayıcı/hosting kanıtları ve görsel kullanıcı kabulü korunur; IP-31 için yeni görev/yayın girdileri gerekir. |
| Doğrulanmış girdiler | Önceki bütçe ≤$30/ay; yeni karşılaştırmalar TL; JS/TS/React ve Python; V1 Türkiye öncelikli, yurt dışı ertelenebilir |
| Kesinleşmemiş alanlar | Yerel yönetilen hosting/DB, KDV dahil TL toplam ve kaynaklar, sağlayıcı hesapları, takvim/bakım; yabancı pazar V1 koşulu değil |

**Okuma rehberi:** Genel sıra bölüm 3; aşama ayrıntıları 4–16; açık kararlar 17; gereksinim eşleştirmesi 18; risk ve değişiklik yönetimi 19–20; mevcut durum ve sonraki iş 21. Doğrudan uygulama planına geçmek için önce aşama tablosu ve karar kaydı okunabilir.

## 1. Yol haritasının amacı

Önce A işletmesinin güvenle satış yapabildiği bir mağaza teslim edilecektir. Aynı süreçte ortak ürün çekirdeği, işletmeye özel yapılandırma ve ikinci işletmenin kurulabilirliği doğrulanacaktır. Yeniden kullanım, bütün ilk müşteri işlerini bitirdikten sonra koda eklenen bir özellik değildir; yapılandırma, veri yalıtımı, tema ve sürüm yönetiminde başlangıçtan itibaren ele alınır.

Bu plan takvim garantisi değildir. Aşamalar iş sırası ve bağımlılığı gösterir. Tarih ve kişi-gün tahmini; katalog, ödeme/kargo erişimi, müşteri geri bildirim hızı, ekip kapasitesi ve ilk teknik denemeler görüldükten sonra F03 sonunda çıkarılır. Harici kurum onayı bekleme süresiyle geliştirme eforu ayrı hesaplanır.

Öncelik sırası: finansal/veri doğruluğu ve güvenlik → temel satın alma/operasyon → kullanıcı deneyimi → ölçüm ve maliyet → ek özellikler. Tasarım kalitesi temel kapsamın parçasıdır; sürecin sonunda yapılacak süsleme olarak bırakılmaz.

## 2. Sorumlular ve çalışma biçimi

| Kısaltma | Sorumluluk |
| --- | --- |
| ÜS | Ürün/proje sahibi: kapsam, öncelik, bütçe ve değişiklik kararı; başlangıçta projeyi müşteriye teslim edecek kişi |
| GEL | Geliştirme ve teknik sorumlu: uygulama, mimari, test, dağıtım ve ölçüm |
| İŞL | İlk işletmenin yetkili temsilcisi: firma bilgileri, operasyon politikaları, hesaplar, içerik ve kullanıcı kabulü |
| UZM | Gerektiğinde hukukçu, mali müşavir ve güvenlik inceleyicisi: kendi uzmanlık alanının doğrulanması |
| SAĞ | Ödeme/kargo/e-posta hizmet sağlayıcısı: hesap onayı, erişim ve entegrasyon koşulları |

Bunlar işlevsel sorumluluklardır; mevcut olmayan bir ekip varmış gibi düşünülmez. Tek geliştirici aynı anda birçok sorumluluk üstlenebilir. Ticari/hukuki onay işletmeye ve ilgili uzmana aittir. Bu plan kimseye mesaj göndermez veya üçüncü taraf sözleşmesi oluşturmaz.

Her iş kaydında şu alanlar bulunur: gereksinim kimliği, kapsam, sorumlu, bağımlılık, giriş koşulu, kabul örnekleri, tahmini efor, durum, doğrulama kanıtı ve açık risk. Durumlar: **planlandı / hazır / yapılıyor / engelli / incelemede / doğrulandı / teslim edildi**. “Kod yazıldı” doğrulandı anlamına gelmez.

Her aşamada tasarım, uygulama, uygun test ve işletme gösterimi birlikte ilerler. Bir finansal veya güvenlik gereğini yalnızca sonraki test aşamasında düşünmek kabul edilmez. Aşamalar arası bağımsız işler eşzamanlı ilerleyebilir; bağımlı akışlar hazır olmadan tamamlanmış gösterilmez.

## 3. Genel aşama ve bağımlılık haritası

| Aşama | Sonuç | Başlıca bağımlılık | Çıkış |
| --- | --- | --- | --- |
| F00 | İşletme ve iş yükü keşfi | İşletme girdileri | Açık varsayımlar ve karar sahipleri |
| F01 | Kapsam ve gereksinim temeli | F00 girdileri; mevcut belge taslakları | G0: kapsam değerlendirilmiş |
| F02 | Yönetici tasarım şartnamesi hazır; müşteri tasarımı IP-26'da | F01 ve mimari geri bildirim | Görsel kabul çalışan uygulama üzerinde tamamlanır |
| F03 | Mimari, veri ve maliyet kararı — öncelikli | F01 ve mevcut gereksinim/akışlar; müşteri görsel tasarımını beklemez | arch.md 0.4 hazır; yerel hizmet ve teknik kanıt bekliyor |
| F04 | Güvenli ortak temel | G1 | Kimlik, izinler, işletme ayarları, sürüm/izleme temeli |
| F05 | Katalog, stok ve mağaza içeriği | F04; F02 bileşenleri | Gerçek verili katalog ve stok hareketi |
| F06 | İndirim, sepet, checkout ve ödeme | F04–F05; sağlayıcı test erişimi | G2: sandbox satın alma bütünü |
| F07 | Sipariş sonrası operasyon | F06; kargo ve fatura süreçleri | Hazırlama, gönderi, iptal/iade/mutabakat |
| F08 | Üyelik, hesap, kupon ve destek | F04 kimlik; F06–F07 ticaret | Misafir/üye deneyimi tamam |
| F09 | Analitik, SEO ve hukuki yayın hazırlığı | Olay temeli F04–F08'de; F07–F08 son kurallar | G3: işlevsel V1 tamam |
| F10 | Kalite doğrulama ve ikinci işletme provası | G3 | G4: canlıya çıkışa hazır |
| F11 | Kontrollü canlı geçiş ve müşteri teslimi | G4; sağlayıcı/işletme onayları | G5: üretim kabulü ve devir |
| F12 | Bakım ve sonraki müşteri döngüsü | F11; F10 tekrar kullanım kanıtı | Sürümlü, yeniden kurulabilir ürünün sürdürülmesi |

Kritik bağımlılık: kapsam/veri kuralları → teknik mimari kanıt → güvenli temel → stok/checkout → doğrulanmış ödeme → iade/gönderi → bütünsel doğrulama → canlı teslim. Yönetici tasarım şartnamesi hazırdır; müşteri mağazası tasarımı IP-26'da tamamlanır. Temel kimlik/veri/iş kuralları ilerleyebilir. Ödeme/kargo hesabı başvuruları F00'da ele alınır. Hukuk ve ölçüm de F09'da başlamaz; o aşama, önceki kararların bütünleştirilmesidir.

## 4. F00 — İşletme keşfi ve başlangıç girdileri

**Sorumlu:** ÜS + İŞL; teknik değerlendirmede GEL. **İlgili gereksinimler:** REP-01, DAT-01/03, FIN-01, LEG-01, OPS-02.

Toplanacak bilgiler:

| Girdi | Gerekçe |
| --- | --- |
| Firma unvanı, faaliyet ülkesi, sektör, vergi/fatura ve iletişim bilgileri | Sözleşme, ödeme hesabı, footer ve faturalama |
| Ürün türleri, örnek 10–20 ürün, varyantlar, SKU, katalog/medya hacmi | Veri modeli, form, filtre, import ve performans |
| Stok kaynağı, depo, sayım, iade ve hazırlama süreci | Stok hareketi ve operasyon kuralları |
| Hedef pazar, dil, para birimi ve vergi gösterimi | Checkout, fiyat, sözleşme ve kargo |
| Ödeme hesabı durumu, taksit/komisyon, para iadesi olanakları | Sağlayıcı seçimi ve ödeme mutabakatı |
| Taşıyıcı/entegratör, anlaşma, API/etiket/takip ve tarife | Otomatik ve manuel kargo iş akışı |
| Fatura/e-belge ve muhasebe yöntemi | Otomatik bağlantı veya onaylı dış operasyon |
| Üyelik ve kampanya örnekleri; görev alanları | Doğrulama, kuponlar, indirim ve rol matrisi |
| Marka, alan adı, görseller, metinler, mevcut site ve aktarım ihtiyacı | Tasarım, içerik, SEO/yönlendirmeler ve haklar |
| Beklenen günlük ziyaret, sipariş, kampanya yoğunluğu | Yük, maliyet, hız ve geri yükleme hedefleri |
| Kurulum bütçesi, aylık gider tavanı, işletme desteği ve hedef tarih | Gerçekçi teknik/ticari plan |
| Sonraki müşteriler için teslim ve lisans beklentisi | Ortak çekirdeğin sahipliği ve yeniden kullanım hakkı |

Ekran görüntüleri işlev referansı olarak incelenir. Yönetici listeleri, ürün düzenleme/CSV, koleksiyon, müşteri, analiz; mağazada header/footer, ürün, sepet, drawer ve checkout davranışları kapsama eşlenir. Örnek ekrandaki alanlar aynen çoğaltılmadan mevcut işletme ihtiyacı doğrulanır. Veri taşıma istenirse alan eşleme, eski sipariş/izin kanıtları, URL yönlendirmeleri ve geçiş kesintisi ayrıca planlanır.

**Çıktı:** Girdi envanteri, varsayım listesi, sağlayıcı erişim durumu, kapsam soruları ve risk kaydı. Gerçek anahtar/parola bu MD dosyalarına yazılmaz.

**Çıkış koşulu:** Eksik kritik bilgi için karar sahibi ve son karar noktası atanmış; Türkiye/tek para birimi/fiziksel ürün varsayımlarının geçerli olup olmadığı netleşmiş olmalıdır. Belirsiz uluslararası satış veya çok satıcılı kapsam V1'e fark edilmeden giremez.

## 5. F01 — Kapsamı ve teslim sözleşmesini netleştirme

**Sorumlu:** ÜS + İŞL; kabul ölçütleri GEL ile. **Girdi:** F00. **Mevcut durum:** Bu iki dosyanın ilk sürümü hazır; işletme incelemesi ve kapsam kabulü henüz yapılmadı.

1. intent.md gereksinimleri; **V1 / koşullu V1 / sonraki sürüm** olarak değerlendirilir. Kullanıcının istediği işlevler açıkça izlenir; teknik zorluk nedeniyle sessizce düşürülmez.
2. Koşullu modüller için “dahil / onaylı dış süreç / ertelendi” kararı yazılır. Ödeme, stok, iptal/iade, güvenlik ve hukuki satış gereklilikleri maket veya yer tutucuyla geçilemez.
3. Kritik örnekler belirlenir: bir varyantlı ürün, koleksiyon kampanyası, misafir satın alma, kuponlu üye satın alma, başarısız ödeme, son stok, kısmi gönderi, kısmi iade.
4. Teslim listesi, kaynak kod ve içerik hakları, sağlayıcı hesap sahipliği, garanti/destek kapsamı, bakım ve veri dışa aktarma koşulları netleştirilir.
5. Bütçe/tarih kabulü için hangi belirsizliklerin F03 denemeleriyle çözüleceği belirlenir. Her iş gereksinime bağlanır.

**Çıktı:** İncelenmiş intent.md/roadmap.md, önceliklendirilmiş iş listesi, ilk kullanıcı kabul senaryoları ve değişiklik yöntemi. Ayrı dosya üretimi bu teslimin konusu değildir; proje başladığında kayıt yeri seçilir.

**G0 kapısı:** V1'in sınırı, sonraki sürümler, roller, bütçe kısıtları ve kritik sorumlular bilinir. Açık konu “bir şekilde çözeriz” diye bırakılmaz; sahibi ve karara bağlanacağı aşama vardır.

## 6. F02 — design.md ve kullanıcı akışları

**Sorumlu:** GEL/tasarım sorumlusu + ÜS; iş akışı doğrulaması İŞL. **Girdi:** F01. **İlgili gereksinimler:** UX-01, A11Y-01, ADM-01 ve bütün müşteri/yönetici akışları.

`design.md`nin yönetici paneli bölümü hazırdır. Müşteri mağazası bölümü IP-26'da tamamlanacaktır. F02 kapsamı:

- Tasarım ilkeleri, tipografi, boşluk, renk, boyut, ikon, tablo, form, buton, durum etiketi, modal/drawer, toast ve grafik kuralları.
- Yönetici bilgi mimarisi: özet, siparişler, ürünler/koleksiyonlar/stok, müşteriler, büyüme/analitik, indirimler, kargo, ödemeler/fatura, içerik/sözleşmeler, kullanıcı/yetki ve ayarlar. Menü grupları görev önceliğiyle sadeleştirilir.
- Mağaza bilgi mimarisi ve tema alanları: ana sayfa, koleksiyon/tüm ürünler/arama, ürün, sepet, checkout, sonuç, hesap, sipariş/kupon, destek ve kurumsal/sözleşme sayfaları.
- Her ekran için normal, boş, yükleniyor, hata, yetkisiz, kaydedilmemiş ve başarılı işlem durumu; mobil ve masaüstü davranışı.
- Sipariş/ödeme/gönderi/iade durumlarının kullanıcıya çevrilmesi; hangi aşamada hangi eylemin gösterileceği.
- Guest checkout ile e-posta sahipliği doğrulanan üyeliğin ayrılması; kupon ve pazarlama izni akışları. Telefon OTP'si ilk sürümde yoktur.
- Kaydırmada header, yan menü, sepete ekleme bildirimi, filtre URL'si, sepet birleşimi, fiyat değişimi, ödeme bekleme ve geri dönüş davranışı.
- Klavye/ekran okuyucu, okunabilirlik, odak, hata metinleri ve WhatsApp'ın içeriği kapatmaması.
- Tema yapılandırma sözleşmesi: değiştirilebilir marka/bölüm alanları ve korunacak ortak ticari davranış.

**Görev doğrulaması:** İşletme temsilcisi ürün ekleme, CSV hata düzeltme, kampanya tanımlama, sipariş hazırlama, kısmi iade ve içerik değiştirme görevlerini; alıcı ise ürün bulma, varyant seçme, misafir sipariş ve sipariş takibi görevlerini dener. Görev başarısı, kritik hata, gereken yardım ve anlaşılmayan metin kayıt altına alınır. Örnek ekranları görmek tek başına tasarım kabulü değildir.

**Çıktı:** design.md, ekran/akış kapsam listesi, kararlaştırılmış bileşenler ve desteklenen cihaz/tarayıcı matrisi. Görsel prototip gerekiyorsa ayrıca üretilir; bu aşamada yalnızca planı tanımlanır.

**Çıkış koşulu:** Kritik görevlerin bütün hata/durum yolları tasarlanmış, adminin sade kullanım ilkeleri kontrol edilmiş ve F03'ün ihtiyaç duyacağı alan/akışlar belli olmalıdır. Veri doğruluğu gerektiren tasarım kararları F03'ten gelen sonuçlarla güncellenir.

## 7. F03 — arch.md, veri modeli ve uygulanabilirlik kanıtı

**Sorumlu:** GEL; bütçe ÜS/İŞL, hukuki ve mali koşullar UZM. **Girdi:** F01 kapsamı, F02 akış/alan ihtiyaçları. **İlgili gereksinimler:** DAT-01/02/03, REP-01/02/03, BR-01–BR-12, SEC-01, OPS-01.

### 7.1 Kesinleştirilecek mimari kararlar

1. Frontend/backend sınırları, mağazanın arama motoruna sunumu, yönetici API'si, dağıtım ve barındırma. Burada henüz framework veya bulut seçilmez.
2. Ayrı müşteri kurulumları mı ortak işletme sistemi mi; alan adı, kimlik, dosya, önbellek, iş ve anahtar yalıtımı.
3. İşlem veritabanı ve kimlik servisi; en az iki uygulanabilir adayın karşılaştırılması. Kimlik/veritabanı seçimleri zorunlu tek paket varsayılmaz.
4. Varlık ilişkileri, kısıtlar/benzersizlik, indeksler, listeleme/arama/rapor sorguları, anlık kopyalar ve silme/saklama politikası.
5. Stok rezervasyonu, kupon tutma, süre dolumu, ödeme kesinleştirme ve geç bildirim çözümü.
6. Sipariş/ödeme/gönderi/iade durum makineleri; izinli geçiş, aktör, veri güncelleme ve telafi adımları.
7. Para birimi, vergi dahil/hariç hesap, indirim sırası, dağıtım/yuvarlama ve iade örnekleri; sağlayıcı taksit/komisyon farkları.
8. Sağlayıcı adaptörleri, bildirim doğrulama, tekrar güvenliği, yeniden deneme, hata listesi ve mutabakat.
9. Medya, önbellek, arama ve rapor özetleri; hangi veri ne kadar eski olabilir, nasıl yenilenir.
10. Geliştirme/test/üretim ortamları, sır yönetimi, CI kontrolleri, veri geçişleri ve geri dönüş.
11. Gözlem/uyarı, yedekleme, geri yükleme, RPO/RTO ve veri aktarım konumları.
12. Gereksinim bazlı test stratejisi, ölçüm sözleşmesi, güvenlik tehditleri ve toplam maliyet.

Her karar için bağlam, alternatif, seçilen çözüm, gerekçe, maliyet, risk ve değiştirme koşulu kaydedilir. “Modern”, “ucuz” veya “kolay” tek başına gerekçe sayılmaz. Tek geliştirici ve ilk müşteri için bakım yükü değerlendirilir; mikroservis, çok veritabanı veya gerçek zamanlı abonelik varsayılan zorunluluk değildir.

### 7.2 Seçimden önce kısa teknik denemeler

| Deneme | Soruyu nasıl kapatır? | Gerekli kanıt |
| --- | --- | --- |
| Son stok yarışı | Stok 1, aynı varyanta en az 20 eşzamanlı rezervasyon | Tek geçerli tahsis; negatif stok/çift satış yok; hata ve tekrar davranışı |
| Son kupon hakkı | Kullanım limiti 1, eşzamanlı farklı checkout'lar | En fazla bir kesin kullanım; başarısız ödemede kontrollü hak çözümü |
| Ödeme bildirimi | Aynı olay tekrar, sıra değişimi, sahte imza ve kesinti | Tek finansal etki; dayanıklı kayıt; sağlayıcının doğru yanıt protokolü |
| İndirim/kısmi iade | Karışık vergi sınıfı, sabit/yüzde indirim, tek kuruş dağılımı | Elle hesapla eşleşen satır/sipariş/iade toplamları |
| Katalog sorguları | Birleşik filtre/sıralama/sayfalama ve admin araması | Sorgu/indeks planı, ölçülen süre, okuma/yazma ve veri boyutu |
| Sağlayıcı erişimi | Ödeme/kargo/e-posta test bağlantısı | Gerçek test hesabı veya açık engel; varsayımsal başarı yok |
| İkinci işletme | Ayrı kimlik ve yapılandırmayla küçük örnek | A/B veri ve önbellek yalıtımı; gerçek müşteri verisi kullanılmaz |

Denemeler ürünün tüm kodunun iki kez yazılması değildir. Kararı değiştirebilecek kritik belirsizliği sınayan küçük ve ölçülebilir uygulamalardır. Firestore seçeneğinde işlem yeniden çalışabileceği için transaction içine kontrolsüz ödeme/e-posta yan etkisi konulamayacağı özellikle ele alınır. Güncel sağlayıcı belgeleri intent.md K1–K4/K10 üzerinden yeniden kontrol edilir.

### 7.3 İş yükü ve maliyet modeli

Aşağıdaki sayılar işletmeden alınmış tahminler değildir; modeli karşılaştırmak için **varsayımsal başlangıç senaryolarıdır**. Gerçek değerler F00/F03'te değiştirilir.

| Senaryo | Oturum / gün | Sipariş / gün | Amaç |
| --- | --- | --- | --- |
| Düşük | 1.000 | 20 | Başlangıç gideri ve asgari hizmet maliyeti |
| Olağan | 10.000 | 200 | Günlük işletme maliyeti ve katalog/rapor erişimi |
| Kampanya | 100.000 | 2.000 | Trafik artışı, eşzamanlı stok ve bütçe baskısı |

Bu tablo %2 örnek oran içerir; dönüşüm beklentisi veya satış taahhüdü değildir. Günlük oturum tek başına yük testi tanımı değildir. Ürün görüntüleme/oturum, arama/filtre, sepete geçiş, başarısız ödeme/tekrar, eşzamanlı checkout, admin kullanımı, CSV işleri ve tepe süredeki istek/saniye ayrı girilir. Başlangıç deneme kataloğu için örneğin 5.000 ürün, 15.000 varyant ve 50.000 geçmiş sipariş kullanılabilir; kesin test hacmi işletme büyüklüğüne göre seçilir.

Hesap kalemleri:

- `Günlük veri erişimi = Σ(akış adedi × akış başına ölçülen okuma/yazma/indeks işi) + arka plan + yönetim + tekrarlar`.
- `Aylık toplam gider = sabit hizmetler + ölçülen kullanımlar + medya/ağ + yedek/izleme + e-posta + sağlayıcı ücretleri + bakım emeği`.
- E-posta doğrulamasında tekrar gönderim ve istismar girişimi hacmi de maliyet hesabına girer. SMS/telefon OTP'si ilk sürümün maliyet kalemi değildir.
- Ödeme komisyonu, taşıyıcı bedeli, vergiler ve döviz etkisi yazılım altyapısı giderinden ayrı gösterilir; toplam işletme tablosunda birleştirilir.
- Yeni müşteri başına kurulum maliyeti ve ortak bakım maliyeti ayrıca hesaplanır. Bir mağazanın trafiği diğerinin giderini gizlememelidir.
- Bütçe uyarısı otomatik harcama durdurma garantisi sayılmaz. Uygulanabilir kota, oran sınırı ve istismar kontrolleri ayrıca tasarlanır; ödeme/iade uzlaştırması kontrolsüz kapatılmaz.

F03 sonunda katalog/admin sorgu bütçeleri, kabul edilen performans yükü, aylık gider hedefi, RPO/RTO ve ölçekleme tetikleyicileri sayısal olarak belirlenir. Finansal doğruluk veya yalıtımı sağlayamayan aday, ucuz olduğu için ağırlıklı puanlamayla kabul edilemez.

**Çıktı:** arch.md, karar kayıtları, sorgu/işlem örnekleri, durum ve finansal hesap sözleşmeleri, entegrasyon envanteri, maliyet tablosu, test stratejisi ve güncellenmiş efor/takvim.

**G1 kapısı:** İş akışları ve veri sözleşmeleri mimariyi karşılar; kritik denemeler geçer; veritabanı/kimlik/kurulum/sağlayıcı kararı gerekçelidir; güvenlik/veri saklama ve aylık maliyet kabulü vardır. Kullanıcının ertelediği tam görsel tasarım bu teknik kapının önkoşulu değildir; arayüz görev ve tasarım kabulü yayın öncesinde tamamlanır. arch.md yazılmış olması G1'in geçildiği anlamına gelmez.

## 8. F04 — Ortak ürün ve güvenli geliştirme temeli

**Sorumlu:** GEL. **Girdi:** G1. **İlgili gereksinimler:** REP-01/02/03, IAM-01, SEC-01, OPS-01/02, DAT-01, ANA-01 temeli.

İşler:

- Sürümlü kaynak deposu, geliştirme yönergeleri, ortam ayrımı, otomatik kod/bağımlılık/gizli anahtar kontrolü ve kontrollü dağıtım hattı.
- İşletme yapılandırma şeması, zorunlu alan denetimi, gizli ayar referansları ve ilk kurulum adımları.
- Kimlik, yönetici daveti, MFA, oturum/kurtarma, hazır roller, sunucu izin kontrolü ve kaynak sahipliği. Müşteri kimlik bağlama temeli; son kullanıcı ekranları F08'de tamamlanır.
- Temel veri modeli ve kontrollü veri geçişi; gerçek kişileri içermeyen örnek veriler.
- Denetim izi, istek/olay ilişki kimliği, maskelenmiş günlük, hata izleme ve kritik uyarı temeli.
- Kalıcı işleri güvenle yürütme, tekrar/tekilleştirme ve başarısız işlerin görülmesi. Kullanılacak teknik yöntem F03 kararına uyar.
- Olay şeması/izin kontrolü temeli; sonradan her modüle farklı analitik mantığı eklenmez.
- Tasarım sistemiyle yönetici ve mağaza çerçevesi; boş/hata/yükleniyor durumları.

**Gösterim/kabul:** Yetkisiz API isteği engellenir; eleman yetki yükseltemez; oturum kaldırılır; A/B örnekleri birbirine erişemez. Bir test olayı tekrar işlendiğinde yan etki çoğalmaz. Ortamlar yanlışlıkla üretim alıcısına bildirim göndermez.

**Çıkış koşulu:** Kimlik/yetki/işletme bağlamı bütün sonraki modüllerin kullanacağı biçimde hazır; ilk veri geçişi ve sürüm geri dönüş yaklaşımı denenmiş; gizli anahtar istemci paketinde bulunmamalıdır.

## 9. F05 — Katalog, stok, içerik ve mağaza keşfi

**Sorumlu:** GEL; katalog ve içerik İŞL. **Girdi:** F04. **İlgili gereksinimler:** CAT-01/02/03, INV-01, CMS-01, WEB-01/02/03, UX-01, A11Y-01, SEO-01 temeli.

Uygulama sırası:

1. Ürün/varyant, kategori, fiyat/vergi sınıfı, medya, taslak/yayın/arşiv ve yönetici listeleri.
2. Stok hareketleri, mevcut/rezerve/satılabilir ayrımı, kritik eşik ve gerekçeli sayım düzeltmesi.
3. Elle ve kurallı koleksiyon; yayın/ürün sıralaması ve filtre alanları.
4. CSV şeması, örnek dosya/rehber, ön doğrulama, yeni/güncelle politikası, parçalı yürütme ve sonuç raporu.
5. Ana sayfa bölümleri, menü/footer/kurumsal sayfalar, tema alanları ve taslak/önizleme/yayın.
6. Tüm ürünler/koleksiyon/arama, filtre/sıralama/sayfalama, ürün ayrıntısı ve erişilebilir sepete ekleme geri bildirimi. Kalıcı sepet F06 ile tamamlanır.
7. Ürün/koleksiyon meta alanları, canonical/yapılandırılmış veri temeli, adres değişikliği yönlendirmeleri ve medya bütçesi.

**Gösterim/kabul:** Yönetici örnek kataloğu toplu ekler, hatalı satırı bulur, tekrar importta çoğaltma oluşmaz. Müşteri filtreleyip doğru varyantı görür. Taslak ürün yayımlanmadan görünmez. Önizleme/önbellek A/B mağazaları arasında karışmaz. Koleksiyon ve varyant bilgileri sonraki ödeme/indirim akışına hazırdır.

**Çıkış koşulu:** Gerçekçi katalogla yönetici ve müşteri görünümü çalışır; sorgu/medya ölçümleri bütçeye uyar; stok işlemleri ve tekrar import kanıtı bulunur. Sayfalama yerine bütün veri setini istemciye indiren geçici çözüm bırakılmaz.

## 10. F06 — Kampanya, sepet, checkout ve güvenilir ödeme

**Sorumlu:** GEL; fiyat/kampanya kuralları ÜS + İŞL, sağlayıcı erişimi SAĞ. **Girdi:** F04–F05; F03'te kesinleşen finansal/ödeme sözleşmesi. **İlgili gereksinimler:** PRM-01, CART-01, CHK-01, PAY-01, INV-01, ORD-01 temeli, MSG-01, BR-01–BR-11.

İşler:

- Sunucuda fiyat teklifi: ürün, varyant, adet, vergi, uygun kampanya, indirim dağılımı, kargo ve nihai toplam.
- Kupon/otomatik kampanya yönetimi, çakışma matrisi, tarih/segment/limit, önizleme ve kullanım rezervasyonu.
- Misafir/üye sepeti, aynı tarayıcıda koruma, girişte birleştirme, stok/fiyat değişikliği açıklaması.
- Adres, kargo seçimi, fatura alanları, isteğe bağlı pazarlama izni, sözleşme sürümü/teyidi ve ödeme yükümlülüğü metni.
- Sipariş niyeti ve ödeme denemeleri; stok/kupon rezervasyonu, süre dolumu ve bilinmeyen sonuç süreci.
- Seçilen sağlayıcının test entegrasyonu, imza/işletme/tutar denetimi, tekrar güvenliği ve doğru protokol yanıtı.
- Başarı/başarısız/bekleyen sonuç ekranları, hesap gerektirmeyen güvenli takip, işlemsel sipariş iletileri.
- Finansal olayın kalıcı kaydı ve yan etkilerin izlenmesi; tarayıcı dönüşünde tekrar tahsilata yol açmama.

**Kritik senaryolar:** Çift tıklama, iki sekme, stok son birim, kupon son kullanım, ödeme öncesi fiyat değişimi, kapatılan ödeme sayfası, yanlış imza, tekrarlı/geç bildirim, sunucu kesintisi ve e-posta kesintisi. İndirimli satırlarla toplam/iade hesabı F03 örneklerini aynen karşılamalıdır.

**G2 kapısı:** Sandbox ortamında gerçek sağlayıcı protokolüyle misafir ve doğrulanmış test üyesi siparişi oluşur, ödeme tek kez kesinleşir, stok/kupon tutarlıdır ve sipariş kaydı tekrar bulunur. Bu kapı canlı satış izni değildir. Test üyesi kullanılması, F08 üyelik ekranlarının tamamlandığı anlamına gelmez.

## 11. F07 — Sipariş sonrası operasyon, iade ve finans

**Sorumlu:** GEL + İŞL; fatura/vergi doğrulaması UZM. **Girdi:** F06. **İlgili gereksinimler:** ADM-01, ORD-01/02, SHP-01, PAY-01, FIN-01, INV-01, MSG-01, OPS-02.

İşler:

1. Sipariş listesi, filtre/toplu işlem, ayrıntı ve zaman çizelgesi; taslak/manual siparişin ortak finansal kurallara bağlanması.
2. Hazırlama, paket/adet ilişkisi, etiket/takip, kısmi gönderi ve taşıyıcı durum eşlemesi.
3. Kargo kesintisi/tekrar, iptal edilemeyen gönderi ve teslimat başarısızlığı için operasyon listesi.
4. İptal, iade talebi, satır/adet bazında para iadesi, önceki iade kontrolü ve ürün incelemesi sonrası stok kararı.
5. Ödeme denemesi/tahsilat/komisyon/hakediş/iade ayrımı, sağlayıcı raporu ve fark listesi; uyuşmazlık kaydı.
6. Fatura bilgileri, e-belge durumu, gerekiyorsa sağlayıcı API'si veya onaylı dış süreç; mali müşavir aktarımı.
7. İlgili e-posta şablonları, başarısız bildirim ve güvenli yeniden deneme.

**Gösterim/kabul:** Bir sipariş iki pakete bölünür, bir satırı kısmen iade edilir; finans ve stok ayrı ama tutarlı sonuçlanır. Tekrar istenen iade/gönderi ikinci işlem yaratmaz. Taşıyıcı veya ödeme sağlayıcısı cevap vermediğinde işlem beklemede ve izlenebilir kalır. Yetkisiz personel maliyet/ödeme bilgisine veya iade işlemine erişemez.

**Çıkış koşulu:** Satış sonrası bütün V1 yolları işletmenin operasyonuna uygundur; sağlayıcıdaki hareketler siparişle eşleştirilebilir; otomatik çalışmayan zorunlu dış işlemler sorumlu ve kayıtlı prosedürle tanımlıdır.

## 12. F08 — Üyelik, hesap, kupon ve destek

**Sorumlu:** GEL; iletişim ve operasyon İŞL. **Girdi:** F04 kimlik, F06–F07 siparişler. **İlgili gereksinimler:** ACC-01/02, CRM-01, SUP-01, PRM-01, MSG-01, SEC-01.

- Kayıt/giriş/kurtarma ekranları; e-posta sahipliği doğrulaması, başarısızlık/tekrar sınırları ve güvenli e-posta değişimi. Telefon doğrulaması ilk sürümde yoktur.
- Profil/adresler, sipariş listesi/ayrıntısı, kargo ve iptal/iade talebi. Misafir siparişin doğrulanmış hesap sahipliğine güvenle bağlanması.
- Müşteriler listesi ve kartı, sınırlı segmentler, izin durumu ve yetkili veri aktarımı. Admin ekledi diye doğrulanmış müşteri/iletişim izni üretmeme.
- Kuponlarım, kişiye atama, durum/kullanım koşulu; istenirse hoş geldin kuponu yapılandırması. Pazarlama izni kuponun veya üyeliğin zorunlu koşuluna dönüştürülmez.
- Destek talebi/durum/yanıt geçmişi, işletme özel WhatsApp ve alternatif iletişim yolu.
- Hesap silme/düzeltme/erişim talebi; hukuki saklama ve anonimleştirme operasyonu.

**Gösterim/kabul:** E-posta sahipliği doğrulanmadan hesap tam doğrulanmış sayılmaz; misafir alışverişe üyelik şartı eklenmez. Aynı e-posta yazılarak başkasının siparişi devralınamaz. E-posta kesintisi/tekrar gönderim istismarı, adres değişikliği ve hesap kurtarma olumsuz senaryoları geçer. Kupon ataması, uygunluk ve ödeme sonrası kullanım birbirinden ayrılır.

**Çıkış koşulu:** Hesap/misafir/CRM kayıtları tutarlı; destek, kupon ve izin akışları çalışır; ileti sağlayıcılarının test ve üretim ayarları ayrıdır.

## 13. F09 — Ölçüm, SEO ve hukuki yayın hazırlığını bütünleştirme

**Sorumlu:** GEL + İŞL; hukuk/mali doğrulama UZM. **Girdi:** F04'ten beri üretilen olaylar, F07–F08 operasyonu. **İlgili gereksinimler:** ANA-01/02, SEO-01, LEG-01, CMS-01, PERF-01.

### Analitik ve büyüme

- Olay sözleşmesi: ad/şema, kaynak, izin, tekilleştirme, saklama, kimlik ilişkilendirme, gecikme ve kabul edilen eksiklik.
- Gereken davranış olayları, yetkili ticari olaylar ve dönemsel özetlerin tamamlanması.
- Sipariş/satış/iade, ortalama sipariş, huni, tekrar müşteri, ürün/koleksiyon/kampanya ve operasyon raporları.
- Gösterge formülü, tarih esası, saat dilimi, para birimi, son güncelleme ve dışa aktarım.
- Elle hesaplanan küçük veri kümesiyle rapor toplamlarının doğrulanması; istemci olayından gerçek satış üretmeme.
- Toplu gönderim/örnekleme ve veri azaltma; eksik izinli oturum verisi için kapsama açıklaması. Karmaşık reklam yönetimi sonraki sürümde kalır.

### SEO ve içerik

- Ürün/teklif/Breadcrumb işaretleme, meta alanlar, sitemap/canonical, yönlendirme ve sayfalama/filtre tarama politikası.
- Admin/hesap/checkout/test ortamının indekse açılmaması; erişim kontrolünün ayrıca korunması.
- Bozuk bağlantı/eksik metin/görsel taraması, gerçek fiyat/stok uyumu ve SEO sorun listesi.
- Gerçek firma ve kurumsal metinler, görsellerin hakları ve Search Console teslim planı. Varsa eski site URL eşlemesi.

### Hukuk, izin ve saklama

- İşletmeye uygun onaylanmış sözleşme sürümleri, siparişe sunulan metin ve teyit kanıtı.
- Çerez/iletişim tercihleri; zorunlu olmayan izleyicilerin ön izin, ret ve geri alma davranışı.
- Firma kimliği/KEP/ETBİS, fatura/vergi ve ürün istisnalarının uygulanabilirliğinin doğrulanması.
- Veri aktarım konumu, saklama süreleri, müşteri hak talepleri ve sağlayıcı sözleşmeleri. Gerekli olmayan kişisel verinin kaldırılması.

**G3 kapısı:** Bütün V1 gereksinimlerinin çalışan karşılığı vardır; açık kalanlar yalnızca bilinen kusurlar olarak listelidir. Yasal metinlerin boş taslak olması veya ölçüm ekranının örnek değer göstermesi işlevsel tamamlanma sayılmaz. Mevcut kusurların canlı engeli olup olmadığı F10'da kanıtla karara bağlanır.

## 14. F10 — Bütünsel doğrulama ve test/final.md

**Sorumlu:** GEL; kullanıcı kabulü İŞL/ÜS; gerektiğinde bağımsız güvenlik/mali inceleme UZM. **Girdi:** G3. **İlgili gereksinimler:** Bütün V1; özellikle SEC-01, PERF-01, OPS-01/02, REP-02/03 ve BR-01–BR-12.

Bu aşama önceki aşamalarda yapılan testleri bir araya getirir ve kalan entegrasyon risklerini kapatır. Geçmişte geçmiş bir testi gerekçesiz tekrar tekrar çalıştırmak yerine; değişen alan, yeni kusur ve sürüm adayının riskleri doğrulanır. Para, stok, yetki ve dış entegrasyonlar anlamlı otomatik testlerle korunur; her görsel ayrıntı için uygulamayı tekrar eden test yazılması gerekmez.

### 14.1 Asgari kabul senaryoları

| Test kimliği | Senaryo | Beklenen sonuç / kanıt |
| --- | --- | --- |
| AT-01 | Misafir ve üye, normal satın alma | Doğru varyant/adet/toplam, tek sipariş ve doğrulanmış ödeme |
| AT-02 | Stok 1; ≥20 eşzamanlı rezervasyon/checkout | En fazla bir geçerli stok tahsisi; negatif stok yok |
| AT-03 | Aynı ödeme bildirimi 100 kez ve sıra değiştirerek gönderilir | Bir tahsilat etkisi, bir stok/kupon kesinleştirme; tekrarlı gönderi/e-posta yok |
| AT-04 | Yanlış imza, işletme, sipariş, tutar veya para birimi | Ödenmiş durumuna geçilmez; red/fark ve inceleme kaydı |
| AT-05 | Ödeme kesinleşirken sunucu/ağ kesilir | Sağlayıcı tekrarı veya mutabakatla kayıt bulunur; ikinci iş etkisi yok |
| AT-06 | Rezervasyon bittikten sonra başarılı ödeme gelir | Stok yeniden değerlendirilir; karşılanamıyorsa açık alarm ve çözüm/iade |
| AT-07 | Aynı checkout'a çift tıklama/iki sekme/yenileme | Yeni denemenin kasıtlılığı korunur; kazara iki sipariş/tahsilat üretilmez |
| AT-08 | Ürün/koleksiyon/genel indirim, hariç tutma ve çakışma | Tanımlı öncelik ve yuvarlama; tekrar hesapta aynı sonuç |
| AT-09 | Kupon son kullanımına eşzamanlı istek ve sınır tarihi | Limit aşılmaz; saat dilimi/süre ve başarısız ödeme çözümü doğru |
| AT-10 | İndirimli karışık sepet, ardışık kısmi/tam iade | Satır/vergi dağılımı korunur; kalan tahsilattan fazla iade yok |
| AT-11 | Aynı iade veya gönderi isteği tekrar edilir | İkinci para çıkışı/etiket oluşmaz; önceki sonuç izlenir |
| AT-12 | Kısmi gönderi, taşıyıcı hata/iptal/teslimat bildirimi | Adetler doğru pakete bağlı; durum geriye yanlış dönmez |
| AT-13 | Ürün/fiyat/adres/sözleşme sonradan değiştirilir | Eski siparişin anlık kopyası ve kanıtı aynı kalır |
| AT-14 | Bozuk/tekrar/yarıda kesilen CSV | Satır hatası ve sonuç sayıları doğru; tekrar ürün/stok çoğaltmaz |
| AT-15 | Her rol için doğrudan yetkisiz API ve dosya erişimi | Para iadesi, maliyet, dışa aktarım ve rol yükseltme sınırları uygulanır |
| AT-16 | A kullanıcısıyla B veri/dosya/arama/önbellek/işine erişim | Hiçbir yoldan işletmeler arası sızıntı yok |
| AT-17 | E-posta doğrulama bağlantısı/kodu yanlış, süresi geçmiş veya tekrar; adres ve kurtarma değişimi | Ele geçirme/maliyet istismarı engellenir; güvenli kurtarma |
| AT-18 | Misafir siparişini aynı e-postayla ele geçirme girişimi | Sahiplik doğrulanmadan hesap bağlantısı veya ayrıntı erişimi yok |
| AT-19 | Çerez/iletişim iznini reddetme ve geri çekme | Alışveriş sürer; izin gerektiren takip/ileti durur |
| AT-20 | İstemci + sunucu aynı satışı üretir; analitik kesilir | Ticari rapor çift saymaz; ödeme kayıtları korunur |
| AT-21 | Elle hesaplanan rapor veri kümesi ve tarih sınırları | Sipariş/iade/tahsilat göstergeleri tanımlı formüllerle eşleşir |
| AT-22 | Yük, büyük katalog, filtre/sıralama ve içe aktarma | F03 kabul edilen gecikme/hata/veri erişimi bütçesi sağlanır |
| AT-23 | Klavye, ekran okuyucu, mobil, form/drawer/WhatsApp | Temel görevler erişilebilir; odak kaybı/örtülen eylem yok |
| AT-24 | SEO taraması ve fiyat/stok işaretleme | Doğru canonical/yönlendirme; gizli sayfa sızıntısı ve bozuk fiyat yok |
| AT-25 | Yedekten temiz ortama dönüş ve ödeme uzlaştırma | Kabul edilen RPO/RTO ölçülür; sağlayıcı farkı bulunup çözülür |
| AT-26 | Sürüm/veri geçişi ve geri dönüş provası | Üretim verisi kaybedilmez; şema uyumu ve geri dönüş sınırı bilinir |
| AT-27 | A'dan sonra B adlı örnek işletme kurulumu | Çekirdek ticaret kodu değişmeden farklı marka/ayar; ayrı veri/anahtar |
| AT-28 | E-posta/kargo kesintisi ve işlerin yeniden yürütülmesi | Sipariş kaybolmaz, hata görünür, toparlanınca mükerrer yan etki yok |
| AT-29 | XSS/CSRF/SSRF, zararlı dosya, gizli anahtar ve oran sınırı | Güven sınırları ve korumalar doğrulanır; açık kritik/yüksek bulgu yok |
| AT-30 | Müşteri hak talebi ve dışa aktarma | Yetkili/sınırlı veri; yasal saklama korunarak sonuçlandırma |
| AT-31 | İşletme temsilcisinin temel görevleri ve devir provası | Ürün, kampanya, gönderi, iade ve içerik görevleri yardımsız tamamlanır |
| AT-32 | V1 Türkiye adres/pazar; yabancı ülke açılışında ek test | Türkiye doğrulaması zorunlu; yabancı ülke senaryoları sonraki sürüme bağlı |
| AT-33 | V1 Türkçe/TRY; ek dil/döviz etkinleştirilirse genişletme | Türkçe/TRY zorunlu; yabancı dil/döviz kabulü o özelliğin açıldığı sürümde |
| AT-34 | Yönetilen uygulama/worker/PG uyumu ve TL toplam | CPU/RAM/DB/bağlantı/yedek, KDV/yenileme dahil toplam ve bütçe uyumu; VDS ise Docker uyumu |

Tekrar gönderimin yan etkisini tekilleştirmek, bütün iletilerin internette fiziksel olarak yalnızca bir kez taşınacağı garantisi değildir. Testler iş sonucunu ve kalıcı kayıtları kontrol eder; sahte sağlayıcı yanıtıyla sınırlı kalmaz, sandbox sözleşme testleriyle desteklenir.

### 14.2 Hız, gider ve kurtarma kanıtı

F03'te kabul edilen katalog hacmi, trafik karışımı, eşzamanlı checkout ve tepe istek/saniye ile ölçüm yapılır. Önbellek sıcak/soğuk, müşteri/admin ve harici sağlayıcı süreleri ayrılır. Bütçe/ölçülen okuma-yazma farkı açıklanır. Saha verisi henüz yokken Web Vitals için laboratuvar sonucu raporlanır; yeterli saha verisi sonrası kontrol F11–F12'ye konur.

Yedekten dönüşün yalnızca “yedek dosyası var” kontrolü olmadığı gösterilir: temiz ortam, veri/medya/yapılandırma, yetkili erişim, örnek sipariş ve sağlayıcı mutabakatı doğrulanır. Gerçek üretim verileri test ortamına taşınacaksa maskeleme ve yetki kuralları uygulanır.

### 14.3 test/final.md içeriği

İleride oluşturulacak dosyada şunlar bulunmalıdır:

- İncelenen kaynak/uygulama sürümü, ortam, tarih, veri kümesi ve test kapsamı.
- Her V1 gereksinimi → test/senaryo → beklenen/gerçek sonuç → kanıt bağlantısı → kusur → karar.
- Otomatik test, sağlayıcı sözleşme testi, kullanıcı kabulü, güvenlik, erişilebilirlik, performans, maliyet ve kurtarma özeti.
- Yalıtım ve B işletmesi kurulum provası; çekirdek sürümü/yapılandırma/tema bilgisi.
- Açık kusurların etkisi, sorumlusu, çözüm planı ve teslimi engelleyip engellemediği.
- Hukuki/mali ve sağlayıcı onayları; işletme teslim listesi.
- Canlıya geçiş/erteleme kararı, sorumlular, geri dönüş koşulu ve üretim sonrası takip işleri.

Kanıtlar maskelenmiş olmalıdır; gerçek müşteri, kart, oturum ve gizli anahtar rapora konmaz. Henüz çalıştırılmamış test “başarılı” olarak işaretlenmez. Bu teslimde test/final.md oluşturulmamıştır.

### 14.4 Kusur ve teslim kuralı

| Düzey | Örnek | Karar |
| --- | --- | --- |
| S0 — Kritik | Fazladan tahsilat, veri kaybı/sızıntısı, işletmeler arası erişim | Canlı durur; giderilip yeniden doğrulanır |
| S1 — Yüksek | Sipariş kaybı, stok/kupon yarış hatası, iade yetki atlatma, checkout'ın kullanılamaması | G4/G5 geçilemez |
| S2 — Orta | Güvenli alternatif yolu olan operasyon kusuru, eksik ikincil rapor | Etki ve geçici süreç yazılır; V1 kabulünü engelliyorsa kapatılır |
| S3 — Düşük | Temel görevi bozmayan görsel/metinsel kusur | Sorumlu/tarih ile takip; kabulü bozacak birikim değerlendirilir |

Açık kritik/yüksek güvenlik bulgusu, eksik ödeme mutabakatı, doğrulanmamış stok/yetki/yalıtım, zorunlu hukuki eksik veya denenmemiş kurtarma varsa görsel ekranlar bitmiş olsa bile G4 geçilmez. V1 gereksinimi bir kusura “düşük” etiketi verilerek atlanamaz.

**G4 kapısı:** Bütün V1 kabul ölçütleri kanıtlı, kritik/yüksek kusurlar kapalı, bütçe/performans/kurtarma ölçümleri kabul edilmiş, B işletmesi provası geçmiş ve canlı/devir planı hazır olmalıdır.

## 15. F11 — Kontrollü canlıya geçiş ve müşteri teslimi

**Sorumlu:** GEL + İŞL + ÜS. **Girdi:** G4 ve sağlayıcı/işletme hazırlığı. **İlgili gereksinimler:** OPS-01/02, REP-03; bütün V1 üretim kabulü.

### Canlı öncesi

- Üretim alan adı/DNS/TLS, güvenli ortam ayarları, gönderen alan adı doğrulaması, gerçek sağlayıcı hesapları ve bildirim adresleri.
- Firma ve iletişim bilgileri, teslimat/kargo tarifesi, vergi/fatura süreci, sözleşmeler, fiyatlar ve gerçek stok.
- Test hesap/anahtar/örnek verilerin üretime karışmaması; arama motoru ayarının ortamla uyumlu olması.
- Yedek, gözlem/uyarı, destek sorumlusu, erişim kurtarma ve geri dönüş prosedürü.
- Mevcut siteden aktarım varsa son veri farkı, URL yönlendirmeleri, geçiş anı ve kesinti iletişimi.

### İlk üretim doğrulaması

İşletmenin yetkilendirdiği kontrollü gerçek düşük tutarlı işlem ve iade ile sağlayıcı–sipariş–stok–bildirim–mutabakat zinciri doğrulanır. Gerçek para hareketi sandbox sonucu varsayılarak geçilmez. Bu roadmap böyle bir işlemi şu anda gerçekleştirme talimatı değildir; canlı geçişin gelecekteki kabul adımıdır.

Pilot izleme süresi ve destek kapsamı F03/F10'da kararlaştırılır. Bu sürede ödeme bekleme/fark, sipariş kaybı, stok, iade, iş kuyruğu, hata, ileti teslimi, maliyet ve kullanılabilirlik takip edilir. İlk gerçek kullanımda bulunan kusurlar gereksinim kimliğine bağlanır. Kritik sorun halinde yeni ödeme başlatmayı durdurma ile mevcut ödeme/iade bildirimlerini işlemeye devam etme davranışı önceden tanımlıdır; tüm sistemi kontrolsüz kapatmak çözüm sayılmaz.

### Müşteriye devir

| Teslim kalemi | Kabul kanıtı |
| --- | --- |
| Yönetici ve kurtarma erişimi | İşletme sahibi hesabı, MFA, erişim devri ve gereksiz geliştirici erişiminin kaldırılması |
| Kullanım eğitimi | Ürün/CSV, stok, indirim, sipariş/gönderi, iade, içerik/sözleşme görevleri |
| Operasyon ve olay kılavuzu | Bekleyen ödeme, başarısız iade, kargo/e-posta kesintisi ve kim müdahale edecek bilgisi |
| Veri ve çıkış | Ürün/müşteri/sipariş dışa aktarımı, medya erişimi, saklama ve sağlayıcı hesap sahipliği |
| Teknik teslim | Kaynak kullanım hakkı, çekirdek/tema/yapılandırma sürümü, kurulum/dağıtım/veri geçişi yönergeleri |
| Ticari bakım | Aylık giderler, destek saatleri, güvenlik güncellemeleri, hata/özellik ayrımı ve sorumlular |
| Doğrulama kaydı | test/final.md, açık düşük riskli konular ve üretim doğrulama sonucu |

**G5 kapısı:** Kontrollü üretim işlemi/mutabakat ve izleme kabul edilmiş; İŞL temel görevleri yapabiliyor; erişim, veri ve bakım sorumlulukları devredilmiş; açık konular görünürdür. Bu aşamaya gelmeden üretim tamamlandı veya müşteri teslimi yapıldı denmez.

## 16. F12 — Bakım ve sonraki müşterinin kurulumu

**Sorumlu:** ÜS/GEL; yeni işletme kendi girdilerinden sorumlu. **Girdi:** F11 teslimi, F10'daki tekrar kullanım kanıtı. Bu aşama ilk müşteriden sonra süren ürün yaşam döngüsüdür; temel yeniden kurulabilirlik kanıtı canlı öncesinde zaten alınmış olmalıdır.

Yeni işletme için tekrarlanan akış:

1. Standart firma/marka/katalog/operasyon/sağlayıcı bilgilerini al ve doğrula.
2. Çekirdek sürümü, etkin modüller, uyumlu tema ve kurulum modelini seç.
3. Ayrı işletme kimliği/verisi/anahtarlarıyla ortamı kur; A firmasının canlı veri veya izinlerini çoğaltma.
4. Tema ve içerik alanlarını, firma bilgilerini, sözleşmeleri, kargo/vergi/ödeme hesaplarını yapılandır.
5. Katalog aktarımı, fiyat/stok kontrolü ve işletmeye özel sağlayıcı testlerini yap.
6. Ortak testlerden etkilenenleri ve yeni işletmenin kritik senaryolarını çalıştır; yalıtımı doğrula.
7. Hukuki/mali/sağlayıcı hazırlığını işletme özelinde yeniden doğrula; önceki firmanın onayını devralma.
8. Kontrollü canlı geçiş, eğitim, gider tablosu ve erişim devrini yinele.

Bir müşterinin benzersiz iş kuralı gerektiğinde önce bunun yapılandırma, genel bir modül veya kontrollü uzantı olarak ifade edilip edilemeyeceği değerlendirilir. Firma adlarına bağlı koşulların çekirdeğe yayılması ve her müşterinin kalıcı ayrı kod dalında geride kalması önlenir.

Bakım döngüsü; güvenlik/bağımlılık güncellemeleri, sağlayıcı API değişimleri, maliyet ve saha performansı, veri büyümesi, yedekten dönüş tatbikatları ve lisans/hizmet koşullarını izler. Sıklık ve hizmet seviyesi bakım sözleşmesinde belirlenir; bu plan kendiliğinden periyodik otomasyon oluşturmaz.

## 17. Karar kayıtları ve son karar noktaları

**Açık** durum, kararın henüz verilmediği anlamına gelir. Bu tabloda tek seçenek belirtilmesi teknoloji seçimi sayılmaz.

| Karar | Konu | Sahip | Son karar noktası | Durum |
| --- | --- | --- | --- | --- |
| D01 | İlk müşteri, sektör, ürün türü, ülke/dil/para birimi | ÜS + İŞL | G0 | Son tercih: V1 Türkiye/Türkçe/TRY; yurt dışı ve ek dil/döviz ertelenebilir |
| D02 | İlk katalog/medya/sipariş hacmi ve eski veri aktarımı | İŞL + GEL | G1 | Açık |
| D03 | İlk V1 kapsamı, koşullu entegrasyonlar ve sonraki sürümler | ÜS + İŞL | G0 | Taslak kapsam var |
| D04 | Admin bilgi mimarisi, görsel sistem, tema sınırları ve cihaz matrisi | ÜS + GEL | Yayın öncesi | Yönetici `design.md` hazır; müşteri mağazası tasarımı IP-26'da, kullanıcı kabulü açık |
| D05 | Ayrı kurulum/ortak sistem, işletme ve destek erişim yalıtımı | GEL + ÜS | G1 | İşletme başına ayrı uygulama/DB; yönetilen platform veya VDS; prova bekliyor |
| D06 | Veritabanı, kimlik servisi, barındırma ve sunum yaklaşımı | GEL + ÜS | G1 | arch.md 0.4: Next.js/TS + PostgreSQL + Better Auth; TL fiyatlı yönetilen hizmet öncelikli, hosting firması açık |
| D07 | Ödeme sağlayıcısı, tahsilat yöntemi, taksit/iade/mutabakat | İŞL + GEL + SAĞ | G1; üretim hesabı G4 | Açık; PayTR aday |
| D08 | Taşıyıcı/entegratör, tarife, etiket/takip ve manuel dış süreç sınırı | İŞL + GEL + SAĞ | G1; erişim G3 | Açık |
| D09 | Vergi/fatura/e-belge, hukuki metin, kayıt/aktarım/saklama gerekleri | İŞL + UZM + GEL | G1 plan; G4 son doğrulama | Açık |
| D10 | Stok/kupon rezervasyonu, süreler ve geç ödeme çözümü | GEL + İŞL | G1 | IP-03 koşullu PG güncelleme yarışı geçti; süre/geç ödeme politikası açık |
| D11 | Kampanya birleşmesi, yeni müşteri tanımı, kargo eşiği ve iade etkisi | ÜS + İŞL + GEL | G1 | Ürün indirimi + sepet kuponu birleşmeyecek; diğer koşullar açık |
| D12 | Finansal hesap/yuvarlama, tarih ve rapor sözlükleri | GEL + UZM + İŞL | G1 temel; G3 rapor kabulü | IP-03 küçük birim/dağıtım ve KDV dahil gösterim örnekleri geçti; vergi/iade ticari kabulü açık |
| D13 | E-posta doğrulama, kurtarma ve istismar limitleri | GEL + İŞL | G1 | Staff için IP-05 davet/tek kullanım, TOTP/kurtarma, oturum ve oran limitleri; IP-06 kalıcı kuyruk/yerel posta uygulandı. Üretim göndericisi henüz bağlı değil; müşteri kimliği IP-15; telefon OTP yok |
| D14 | Olay listesi, izin, rapor, özet güncelliği ve dış analitik bağlantıları | ÜS + GEL + UZM | G1 plan; G3 tamam | Açık |
| D15 | Trafik/yük bütçesi, aylık gider sınırı, RPO/RTO ve işletme desteği | ÜS + İŞL + GEL | G1 | Önceki $30 tavanı referans; yeni TL toplam/KDV/yenileme ve kesin TL limit doğrulanacak; RPO/RTO denemeleri bekliyor |
| D16 | Kaynak/lisans/veri sahipliği, bakım ve tekrar satış modeli | ÜS + İŞL | G0 ticari esas; G5 devir | Açık |
| D17 | Kabul edilen takvim, efor ve harici beklemeler | ÜS + GEL + İŞL | F03 sonu | Açık |

Kapı günü kritik bir karar hâlâ açıksa ilgili kapı geçilmez. Taslak, varsayım, teknik deneme ve kesin karar birbirinden ayrılır. Yeni gereksinim eski kararın koşullarını değiştirirse etki analiziyle yeniden açılır.

## 18. Gereksinim–aşama–kanıt eşleştirmesi

Bu tablo uygulamaya iz bırakır. Ayrıntılı test kayıtları test/final.md içinde her V1 kimliğine bağlanacaktır. “Ana aşama”, diğer aşamalarda da kontrol edilmesini engellemez.

| intent.md kimliği | Ana aşama | Temel kabul kanıtı |
| --- | --- | --- |
| REP-01 | F03–F04, F10 | Yapılandırma doğrulama ve B kurulumu; AT-27 |
| REP-02 | F03–F04, F10 | Veri/dosya/arama/önbellek/iş yalıtımı; AT-16 |
| REP-03 | F03–F04, F10–F12 | Sürüm/geçiş/kurulum ve hak/devir kaydı; AT-26/27 |
| ADM-01 | F04, F07, F09 | Yetkili özet/liste/işlem; AT-15/21/31 |
| CAT-01 | F05 | Varyant/fiyat/yayın/medya ve snapshot; AT-01/13 |
| CAT-02 | F05–F06 | Elle/kurallı koleksiyon, kampanya kapsamı; AT-08/22 |
| CAT-03 | F05 | Ön doğrulama, tekrar ve kesinti; AT-14 |
| INV-01 | F05–F07 | Rezervasyon/stok ve iade hareketi; AT-02/06/10 |
| ORD-01 | F06–F07 | Durum, ayrıntı, geçmiş ve manual sipariş; AT-01/07/13/31 |
| ORD-02 | F07 | İptal/kısmi iade/tutar/stoğa dönüş; AT-10/11 |
| PRM-01 | F06, F08 | Kapsam/çakışma/limit/kişiye atama; AT-08/09/10 |
| SHP-01 | F06–F07 | Teklif, paket/adet, etiket/takip; AT-11/12/28 |
| PAY-01 | F03, F06–F07, F11 | Bildirim, tek etki, iade/mutabakat; AT-03/04/05/06/10 |
| FIN-01 | F03, F07, F09 | Vergi/fatura dökümü ve onaylı operasyon; AT-10/21 |
| CRM-01 | F08 | İzin/geçmiş/kimlik ve hak talepleri; AT-18/19/30 |
| IAM-01 | F04, F10 | Rol/MFA/oturum ve kaynak yetkisi; AT-15/17 |
| CMS-01 | F05, F09 | İçerik/tema önizleme-yayın ve bağlantılar; AT-24/31 |
| WEB-01 | F02, F05, F10 | Ana sayfa, navigasyon/footer; AT-23/24/31 |
| WEB-02 | F05, F09 | Arama/filtre/sayfalama; AT-22/24 |
| WEB-03 | F05–F06 | Varyant, fiyat/stok ve sepet geri bildirimi; AT-01/07/23 |
| CART-01 | F06, F08 | Yeniden hesaplama, kalıcılık ve birleşme; AT-01/07/08 |
| CHK-01 | F06, F09 | Misafir ödeme, adres/fatura/teyit; AT-01/04/07/19 |
| ACC-01 | F04, F08 | E-posta doğrulama ve kurtarma; telefon OTP'si yok; AT-17/18 |
| ACC-02 | F08 | Hesabım/siparişler/kuponlar; AT-15/18/31 |
| SUP-01 | F08, F10 | Destek/WhatsApp/alternatif yol; AT-23/29/31 |
| LEG-01 | F00–F03, F06, F09 | Metin sürümü, izin, işletme doğrulaması; AT-13/19/30 |
| SEO-01 | F05, F09–F10 | Tarama, işaretleme, yönlendirme; AT-24 |
| ANA-01 | F03–F04, F06–F09 | Olay/izin/tekilleştirme; AT-19/20 |
| ANA-02 | F09 | Formüller, küçük veri kümesi; AT-21 |
| MSG-01 | F06–F08 | Olay/şablon, kesinti ve tekrar; AT-03/28 |
| DAT-01 | F03–F04 | İlişki/kısıt/anlık kopya ve saklama; AT-13/16/30 |
| DAT-02 | F03, F05–F10 | Ölçülmüş sorgu/yazma ve gider bütçesi; AT-22 |
| DAT-03 | F03 | En az iki adayın kritik test ve maliyet karşılaştırması |
| UX-01 | F02, F04–F10 | Bileşen/ekran tutarlılığı ve görev kabulü; AT-23/31 |
| A11Y-01 | F02, F04–F10 | Klavye/ekran okuyucu ve cihaz matrisi; AT-23 |
| PERF-01 | F03, F05–F12 | Yük/laboratuvar ve sonra saha ölçümü; AT-22 |
| SEC-01 | F03–F10 | Yetki, saldırı ve sır denetimi; AT-04/15/16/17/29 |
| OPS-01 | F03–F04, F10–F12 | Uyarı/kesinti/yedekten dönüş; AT-05/25/26/28 |
| OPS-02 | F04, F07, F10–F12 | Denetim izi, eğitim, devir; AT-15/30/31 |
| INT-01 | V1 Türkiye; yabancı açılış sonraki sürüm | Türkiye kabulü AT-32; yabancı ülkeler açılışında ek doğrulama |
| INT-02 | V1 Türkçe/TRY; ekleri sonraki sürüm | Dil/fiyat listesi/tahsilat/iade bağlamı; AT-33 |
| INT-03 | Yabancı pazar açılışına bağlı; veri akışı V1'de LEG-01 | Uluslararası operasyon sonraki sürüm; hosting/veri koşulları V1'de kontrol edilir |
| BR-01–BR-12 | F03, F05–F10 | Finansal/stok/yetki değişmezleri; AT-01–AT-21 |

## 19. Riskler ve karşılıkları

| Risk | Erken belirti | Planlanan karşılık | Sahip |
| --- | --- | --- | --- |
| Shopify/Ticimax ekosisteminin tamamına yayılan kapsam | Her toplantıda yeni modül | V1 sözleşmesi ve değişiklik etkisi; sonraki sürüm ayrımı | ÜS |
| Sağlayıcı onayı veya API erişimi gecikir | Hesap/anahtar/iadeye erişim yok | F00'da başlat, F03'te sınayıp engeli kaydet; maket başarı sayma | İŞL + GEL |
| Firebase/başka hizmet düşük hacimde ucuz, kampanyada pahalı olur | Okuma/e-posta/egress artışı | Üç yük senaryosu, işlem bütçesi, ölçüm ve istismar limitleri | GEL |
| Fazla soyutlama tek geliştiriciyi yavaşlatır | İlk ürün yerine platform altyapısı büyür | Küçük uygulanabilir çekirdek; gerçek A/B farklarıyla yapılandırma sınırı | GEL + ÜS |
| Sipariş/ödeme/stok ayrışır | Bekleyen ödeme ve uyumsuz stok artar | Tek etki, rezervasyon, mutabakat ve kritik uyarılar | GEL |
| Firma verisi/anahtarı diğer mağazaya taşınır | Kopya ortamda gerçek hesap/ileti | Ayrı yapılandırma/sırlar, yalıtım ve kurulum provası | GEL |
| Hukuk ve fatura son güne bırakılır | Footerda hazır olmayan metinler | F00–F03 sorumlu/plan, F09 doğrulama, G4 yayın engeli | İŞL + UZM |
| Analitik gereksiz veri ve kalıcı yazma üretir | Her tıklamada çoklu kayıt | Amaç/izin/şema, toplu gönderim ve rapor özetleri | GEL |
| Eski veri aktarımı görünmez iş olur | CSV dışında geçmiş/izin/URL talebi | Ayrı eşleme, deneme aktarımı ve son fark planı | ÜS + GEL |
| Teslimden sonra bakım sahipsiz kalır | Güncelleme/olay sorumlusu yok | G5 öncesi bakım, erişim, gider ve destek koşullarını belirle | ÜS + İŞL |
| İçerik ve marka girdileri gecikir | Örnek görsel/metinler kalır | F00 girdi envanteri; yayın öncesi içerik kabulü | İŞL |

## 20. Değişiklik ve kapsam yönetimi

Yeni istek kaydı şu bilgileri içerir: talep, gerekçe, ilgili intent kimlikleri, V1/sonraki sürüm önerisi, veri/entegrasyon/tasarım/test etkisi, ek gider ve takvim etkisi, karar sahibi ve sonuç. Aynı isteğin yeni kargo/para birimi/kimlik veya finansal kural gerektirmesi küçük görsel iş gibi değerlendirilmez.

Kapsam değişince intent.md ve roadmap.md birlikte güncellenir; design.md/arch.md/test kayıtları ilgili aşamada izler. Eski kabul kanıtının geçerliliğini yitirdiği durumlar işaretlenir. Karar kaydı olmadan “geçici olarak” güvenlik veya finansal değişmez devre dışı bırakılmaz.

## 21. Bu teslimin durumu ve sıradaki iş

Tamamlanan: kapsam ve yönetici tasarım belgeleri; IP-00–IP-03 yerel temel ve teknik denemeler. Türkiye/Türkçe/TRY, e-posta doğrulaması, telefon OTP'sinin ilk sürüm dışında tutulması, müşteriye KDV dahil fiyat ve ürün indirimi+sepet kuponunun birleşmemesi kaydedildi. Hosting firması henüz kesinleştirilmedi.

Henüz yapılmayan: Gerçek sağlayıcı hesabı/ücretli deneme/satın alma, firma destek teyidi, tamamlanmış ticaret akışları, hizmet/kapasite/yedek testleri veya canlı dağıtım. Raporlanan fiyatlar ürün sayfası verileridir; performans ve hizmet kalitesi testi değildir.

Sıradaki sıralı IP-04 hosting denemesi H01 erişimi bekliyor. IP-05 gerçek sahip parola/MFA kurulumu, IP-06 worker/outbox ve IP-08 işletme/bağlantı/ekip ayarları doğrulandı. IP-07 çerçeve/ortak bileşenlerin geniş ekran ve zoom matrisi, IP-09 ürün/veri kayıtlarının önceki açık incelemesi ve IP-10 medya worker sertleştirmesi ayrı izlenir. IP-11 kategori, koleksiyon ve açık katalog sorgusu gerçek DB'de 500/1.000 ürünle sınandı; kullanıcı iki yönetim ekranını düzgün buldu ve paket doğrulandı. IP-12 stok hareketleri/rezervasyonlar gerçek DB, worker ve üretim erişim testlerinden geçti; ekranın kullanıcı görünüm incelemesi açık. IP-11 kayıtları IP-16/19 sipariş ve kampanya anlık kopyalarının ilerideki uçtan uca testinin yerine geçmez. Müşteri mağazası tasarımı IP-26'da hazırlanır.

### 14 Kasım 2026 — Ana sayfa medya revizyonu

Hero video altyapısı, yönetilebilir stil slaytları ve koleksiyon → kategori sırası eklendi. Ayrıntı ve test sınırları: [IP-39](ip39-home-media.md).

### 14 Kasım 2026 — Ana sayfa / sosyal iletişim revizyonu

Kullanıcının yarım kalan arayüz talebi kapsamında kategori alanı, gerçek yeni gelenler seçkisi, sağ alt WhatsApp ve footer sosyal simgeleri düzenlendi. Yönetim sosyal hesapları mevcut taslak/yayın sözleşmesine eklendi. Kapsam ve doğrulama: [IP-38 devam kaydı](ip38-catalog-ui-followup.md). Mevcut taslaklar ve işletme yayın tercihleri değiştirilmedi.
