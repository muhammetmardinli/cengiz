# IP-30 — Kabul kapsamı ve kanıt sınırları

9 Kasım 2026. Bu matris [roadmap.md](roadmap.md), [design.md §30](design.md#30-tasarım-kabul-ölçütleri) ve [müşteri şartnamesi B34](design%20müşeri.md#b34-müşteri-tasarımı-kabul-senaryoları) ile birlikte okunur. Güncel koşu sonuçları [IP-30 raporu](ip30-quality-capacity.md) ve `test/ip30/*.json` içindedir.

**O**: otomatik yerel kanıtı bulunan kapsam; gerçek sağlayıcı/cihaz kabulü anlamına gelmez. **K**: otomatik bölüm var, belirtilen manuel/dış bölüm açık. **D**: dış ortam veya gerçek görev oturumu gerekiyor. Dosya bağlantısı tek başına geçiş sonucu değildir; son koşunun başarılı olması gerekir.

## AT-01–AT-34

| Ölçüt | Kapsam | Kanıt / kalan bölüm |
| --- | --- | --- |
| AT-01 | K | `checkout/tests/storefront-db.test.ts`: misafir/üye aynı gerçek DB akışı; gerçek PayTR sandbox H02/H06 açık |
| AT-02 | O | `scripts/spikes/ip03.test.ts`, `catalog/tests/inventory.test.ts`: son stok ve eşzamanlı rezervasyon |
| AT-03 | K | Checkout/worker DB: tekrarlı callback ve tek stok/finans/outbox etkisi; gerçek sağlayıcı uçları ayrıca |
| AT-04 | O | Checkout DB ve PayTR adaptör testleri: imza/tutar/para birimi/sipariş/mağaza olumsuzları |
| AT-05 | K | Checkout/worker DB: tekrar ve kısmi işlem toparlama; dağıtılmış süreçte gerçek çökme/restore IP-31/32 |
| AT-06 | O | Checkout DB: rezervasyon sonrası geç ödeme; serbest bırakılmış stokta inceleme |
| AT-07 | K | Storefront DB ve UI: eski sürüm, tekrar submit, taslak/sonuç; gerçek tarayıcı iki sekme/geri akışı açık |
| AT-08 | O | Commerce/promotions: kuruş, vergi, dağıtım, öncelik ve birleşme |
| AT-09 | O | Promotions DB: son kullanım, tutulan hak, tarih/uygunluk ve eşzamanlılık |
| AT-10 | O | Commerce ve checkout DB: karışık vergi, kısmi/tam iade, kalan sınır |
| AT-11 | K | Checkout/worker DB: idempotent iade/gönderi; gerçek sağlayıcı bilinmeyen sonuç H02/H03 |
| AT-12 | O | Checkout DB: kısmi hazırlama/gönderi, eski durumun geri ilerlememesi |
| AT-13 | O | Checkout DB: ürün/fiyat/adres/fatura ve sürümlü sözleşme kopyaları |
| AT-14 | O | Transfer CSV + PostgreSQL: hatalı satır, kesinti/tekrar, kısmi sonuç; yükte 1.000 satırlık devam edebilir import |
| AT-15 | O | Staff/admin/catalog/settings/checkout DB + IP-30 negatifleri: maliyet, export, para iadesi, MFA/rol |
| AT-16 | K | A/B DB, arama, varlık/özel dosya, token, encrypted context ve worker kapsamı; ayrı hosting/cache dağıtımı IP-32 |
| AT-17 | K | Auth/customers DB: süre, tek kullanım, parola ve e-posta sahipliği; gerçek posta teslimi H06 |
| AT-18 | O | Customers/storefront DB: aynı e-posta tek başına misafir siparişini hesaba bağlamıyor |
| AT-19 | O | Customer/checkout/UI: ayrı pazarlama, ret/geri çekme ve alışverişin devamı |
| AT-20 | O | Analytics/checkout DB: izin ve tekrar ayrımı, finansal satış ile davranış olayının ayrılması |
| AT-21 | K | Analytics/commerce DB: dönem sınırları ve bilinen veri hesabı; işletme temsilcisiyle rapor incelemesi açık |
| AT-22 | K | İki ölçek, 50 soğuk/50 eşzamanlı okuma + 20 checkout, gerçek görsel/CSV ve SQL planları kaydedildi. Yüklü katalog 293,2 ms / 498,0 ms; 1.000 ürün soğuk sıralama ve submit öneri sınırları açık. HTTP/SSR/Web Vitals/hosting ayrıca ölçülmeli |
| AT-23 | K | DOM/klavye/odak/form regresyonları; gerçek ekran okuyucu, mobil/sabit öğe ve WhatsApp kabulü açık |
| AT-24 | K | Storefront DB: eski yollar/SEO veri kaynağı; HTTP canonical/robots/sitemap; gerçek ürünle tarayıcı/arama motoru incelemesi açık |
| AT-25 | D | Gerçek yedek/restore, RPO/RTO ve sağlayıcı mutabakatı IP-32 |
| AT-26 | D | Yerel build/health var; gerçek dağıtım/migration/rollback IP-31/32 |
| AT-27 | K | A/B sentetik mağaza ve aynı servis çekirdeği; ikinci bağımsız kurulumun kabulü IP-32 |
| AT-28 | K | Worker: tekrar, karantina ve başarısız yerel adaptör; gerçek e-posta/kargo kesinti kabulü H03/H06 |
| AT-29 | K | XSS temizleyici, Origin, bounded upload, dosya/secret/log/context, rate/session, CSP HTTP; gerçek tarayıcı CSP/PayTR uyumu ve dinamik güvenlik taraması açık |
| AT-30 | K | Customers DB: gizlilik isteği, export/erişim; gerçek saklama politikası/işletme-uzman onayı açık |
| AT-31 | D | En az bir gerçek işletme temsilcisinin ürün/stok/sipariş/iade/kampanya/CSV görev oturumu yapılmadı |
| AT-32 | O | Shipping/checkout sözleşmeleri: Türkiye il/ilçe/posta kodu ve adres uygunluğu |
| AT-33 | O | Commerce/UI + şemalar: Türkçe, TRY ve tam sayı kuruş; Unicode arama/para gösterimi |
| AT-34 | D | Hosting PostgreSQL/worker/kalıcı disk/bütçe kanıtı H01, IP-04/31 |

## Yönetici UI01–UI24

| Ölçüt | Kapsam | Kanıt / kalan bölüm |
| --- | --- | --- |
| UI01 | K | Admin model/bileşen testleri ve IP-07 eşleştirmesi; R01–R36 tam görsel görev incelemesi açık |
| UI02 | D | 1.400/1.440 px gerçek render/örtüşme kontrolü bu oturumda yapılamadı |
| UI03 | K | DOM başlık/etiket testleri; uzun Türkçe içerikle gerçek ölçekte kesilme kontrolü açık |
| UI04 | O | Analytics dönem/kesim zamanı ve karşılaştırma DB testleri |
| UI05 | O | Analytics/commerce bilinen veri hesapları ve tekrar güvenliği |
| UI06 | K | UI veri durumları testleri; görünüm ve eski veri etiketlerinin manuel incelemesi açık |
| UI07 | K | Admin model bağlantıları/filtreler; gerçek görev oturumu açık |
| UI08 | K | Tablo alternatifi ve DOM; kontrast/ekran okuyucu incelemesi açık |
| UI09 | K | Sunucu sayfalama/filtre DB testleri; görsel seçim ve Back davranışı manuel açık |
| UI10 | K | Gerçek medya/bağlantı testleri, IP-30 negatifleri; 0/1/5/8 görselin tarayıcı görünümü açık |
| UI11 | K | 500/2.500 ve 1.000/5.000 fiziksel kaynak veri seti; sınırlı sayfa; görsel tarayıcı performansı ayrıca |
| UI12 | O | Inventory + checkout/returns DB: fiziksel/satılamaz/rezerve ve gerekçeli hareket |
| UI13 | O | Order/fulfillment DB: ayrı durumlar, tarihsel kopya |
| UI14 | K | Finans/iade DB sınırları; işletme görevi ve sağlayıcı iadesi ayrıca |
| UI15 | K | Promotion DB/önizleme; gerçek operatörün etiketleri anlaması açık |
| UI16 | K | Adaptörlerin sahte başarı vermemesi ve durum modeli; gerçek entegrasyon kabulü açık |
| UI17 | O | Rol/API/alan/dosya kapsamları ve IP-30 A/B/employee negatifleri |
| UI18 | O | Gerçek TOTP, kurtarma, iptal, yeniden doğrulama; IP-30 dolu havuzda güncel MFA tekrar kontrolü |
| UI19 | K | UI veri koruma/eski sürüm testleri; gerçek tarayıcı form incelemesi açık |
| UI20 | D | 320/360/390/768/1.024 px gerçek cihaz/görünüm doğrulaması açık |
| UI21 | K | DOM/odak/klavye otomatik kısmı; gerçek ekran okuyucu, kontrast ve zoom açık |
| UI22 | O | Content/storefront/checkout DB: taslak/yayın/sürüm ve eski metin |
| UI23 | K | CSV/rapor/özel indirme DB ve yük ölçümü; operatör görevi açık |
| UI24 | Güncellendi | Eski yönetici belgesinin müşteri kapsamını dışlayan sınırı korunur. Müşteri kabulü B01–B36 ve aşağıdaki SF matrisiyle izlenir; eski “boş müşteri bölümü” üretimin eksik sayılması için kullanılmaz |

## Güncel müşteri SF01–SF48

Her kimlik aşağıda kapsanır. DOM simülasyonu tarayıcı yerleşimi/ekran okuyucu kanıtı değildir. “K” grupları tamamlandı sayılmaz.

| Senaryolar | Kapsam | Yerel kanıt / kalan |
| --- | --- | --- |
| SF01, SF02, SF03, SF05, SF08, SF13, SF14, SF15 | K | Tasarım/DOM örnekleri var; gerçek görsel, hedef ölçüleri, fotoğraf doğruluğu ve 390/1440 px kabulü açık |
| SF04, SF06, SF07 | K | Departman/menü/odak bileşen testleri; gerçek pointer gecikmesi/mobil kullanım açık |
| SF09, SF10, SF11 | O | Aynı varyant filtreleme, taslak filtre/temizle, 24'lü sunucu sayfalama DB+UI |
| SF12 | K | URL ve liste kapsamı bileşen testleri; tarayıcı Back/kaydırma geri dönüşü açık |
| SF16, SF18 | K | Satın alma barı/galeri klavye ve durum testleri; safe-area/gerçek viewport/zoom açık |
| SF17, SF19, SF20, SF22 | K | Beden/adet/tek etki/eski cevap ve sepet DB+UI; fiziksel dokunma/odak geri dönüşü ayrıca |
| SF21, SF23, SF24 | O | Kesin kuruş, kampanya/kupon ve kargo hariç/açık toplam sözleşmesi |
| SF25, SF26, SF27 | K | Misafir, adres/fatura ve ayrı izin UI+DB; gerçek otomatik doldurma/mobil klavye açık |
| SF28 | K | Sunucu ödeme gerçeği, yanlış dönüş/callback/geç sonuç; gerçek PayTR iframe/3DS açık |
| SF29, SF30, SF31, SF32, SF33 | K | Sahiplik, veri azaltma, token/kurtarma ve tarihsel kayıt DB+UI; gerçek posta/Google yapılandırması ayrıca |
| SF34, SF35, SF36, SF37, SF38, SF40 | O | Yayın/önizleme/boş-stok ayrımı ve eski yol DB/HTTP; yayımlanmamış medya/özel veri erişimi reddi |
| SF39 | D | Gerçek dağıtımda ≤60 saniye yayın yayılımı ölçülmedi |
| SF41, SF42 | K | Duraklatma/azaltılmış hareket ve bekleme DOM testleri; gerçek tarayıcı animasyon/route geçişi açık |
| SF43, SF44 | D | Çerez/WhatsApp/CTA/klavye birlikte örtüşme, ekran okuyucu, %200 ve dar yeniden akış açık |
| SF45 | K | Servis p95, medya dosya ölçüleri ve yük kanıtı var; LCP/INP/CLS gerçek tarayıcı/saha ölçümü yok |
| SF46, SF47 | O | İzin/finans ayrımı, koşullu özelliklerin gerçek veri ve etkinlik kontrolü |
| SF48 | D | Gerçek alıcıyla bul/beden/sepet/misafir ödeme/takip gözlem oturumu yapılmadı |

## Manuel kapatma kaydı

`test/ip30/manual-checklist.md` cihaz ve görev kayıt formudur. Browser skill çalıştırıldı; bağlı tarayıcı listesi boş döndü. Bu nedenle ekran görüntüsü, gerçek mobil veya ekran okuyucu testi yapılmış gibi işaretlenmedi. Eksik sağlayıcı/hosting işleri IP-31–34'ün kabulünü devralmaz.
