# IP-27 / IP-28 — Gerçek mağaza ve müşteri hesabı

8 Kasım 2026. Yerel uygulama kaydı; gerçek sağlayıcı/hosting yayını değildir.

## Kullanım

- Mağaza: `http://127.0.0.1:3000/`. Kadın/erkek ana sayfaları, katalog, kategori, koleksiyon, arama ve ürün sayfaları gerçek kayıtları okur.
- Görselli tasarım örneği: `/magaza-tasarim`. Sentetik örnek ürünler ticari servislere gönderilmez. Mağazada henüz tema yayımlanmamışsa ana sayfada temsili olduğu belirtilen yerel kapak fotoğrafı kullanılır.
- Yönetim → İçerik → Mağaza tasarımı: `/yonetim/icerik/magaza`. Görsel yükleme/seçme, bölümleri sıralama ve kadın/erkek kapsamı, menü bağlantıları, marka metinleri ve SEO alanları bulunur. Logo ve iletişim bilgileri mevcut mağaza ayarlarından alınır.
- Taslağı kaydet → kadın/erkek önizleme → Kaydet ve yayımla. Kaydedilen taslak, yayımlanana kadar genel görünümü değiştirmez. Yayınlar değiştirilemeyen sürümlerdir; eşzamanlı eski sürüm komutu reddedilir. Yetki `content.publish`.
- Ürün ekranında mağaza bölümü, kumaş, kalıp, bakım ve beden rehberi; kategori ekranında bölüm, liste/alt kategori görünümü ve menü görünürlüğü düzenlenir.
- Müşteri giriş/kayıt/doğrulama/kurtarma: `/giris`, `/kayit`, `/dogrulama`, `/parolami-unuttum`, `/hesap/parola-yenile`.
- Hesap: `/hesabim`; profil, adresler, sipariş/kargo/iade, atanmış kuponlar, iletişim tercihleri, güvenlik ve destek talepleri.
- Misafir: `/siparis-takip`; sipariş referansı ve e-posta yalnızca bağlantı istemeye yarar. Bilgiler, e-postadaki tek kullanımlık kanıt doğrulandıktan sonra süreli HttpOnly oturumla açılır. Eşleşen e-posta hesabı siparişleri otomatik sahiplenmez.
- İletişim: `/destek`; gerçek destek talebi ve müşteri mesajı oluşturur. Gönderim hatasında kaydedilmiş talep korunur, e-posta kesintisi açıklanır.

## Veri ve güvenlik

Katalog yalnız yayımlanmış, etkin pozitif fiyatlı varyantı ve hazır kapak görseli olan ürünleri döndürür. Beden, renk, fiyat ve stok aynı varyant üzerinde değerlendirilir. Sunucuda sabit sıralama ve 24 ürünlük sayfalar; URL ile filtre ve yüklenen sayfa aralığını geri açma vardır. Yeni gelenler ilk yayın tarihinden itibaren 30 gün, çok satanlar son 30 günün ödenmiş sipariş adetlerine dayanır; satışsız ürünler bu seçkiye alınmaz. Kartlar 360 px türev kullanır.

Ürün fiyatı/stoku ve sepete ekleme sunucuda tekrar okunur. İstemci fiyat göndermez; seçilen varyant, adet ve sepet sürümü gönderir. Çifte/stale ekleme ve stok değişimi açıklanır. Sepete eklemek stok ayırmaz. Bu pakette sepet özeti gerçek veridir; miktar düzenleme, checkout ve ödeme sonuç ekranları IP-29 kapsamındadır.

Ürün SSR içeriği, meta/canonical, gerçek varyant fiyat/stoklarıyla Product/Offer JSON-LD, sitemap ve robots vardır. Eski yayımlanmış ürün/kategori/koleksiyon yolları Proxy ile 301 döner. Taslak/özel sayfalar sitemap'e eklenmez; yerel HTTP ortamı tümüyle noindex'tir. Genel medya uçları yalnız izin verilen hazır türevleri sunar; taslak önizleme medyası yetkilidir. Fatura dosyası okunmadan önce sipariş sahipliği kontrol edilir.

Hesap ve misafir kapsamı her sipariş, destek, kupon, iade ve fatura isteğinde doğrulanır. Destek iç notları müşteri yanıtından çıkarılır. İade talebi mevcut ödenmiş/gönderilmiş sipariş ve satır miktarı kurallarını kullanır; doğrudan para veya stok işlemez. Google gerçek hesap testi H04 kapsamında açık olduğundan müşteri ekranında Google seçeneği gösterilmez.

İsteğe bağlı ölçüm, sunucuda kaydedilmiş güncel analitik izni olmadan olay kaydetmez. Ürün görüntüleme/sepete ekleme olayları tekil olay kimliğiyle ve kişisel veri olmadan saklanır. İzin metni yürürlükte değilse kabul seçeneği açılmaz. WhatsApp bağlantısı alt bilgidedir, mobil içeriğin üstünü kapatmaz.

## Geçiş ve testler

`0024_omniscient_franklin_richards.sql` geliştirme ve test veritabanına uygulandı; ilgili dar tablo yetkileri güncellendi. Geçmiş ürünlerin bilinmeyen ilk yayın tarihi uydurulmadı. `npm.cmd run db:verify` geçti.

`packages/catalog/tests/storefront.test.ts`, gerçek PostgreSQL üzerinde geri alınan bir işlemde 27 ürün, farklı varyantlar, medya, yayın sürümleri ve müşteri/misafir/sipariş/destek/iade örnekleri kurar. Katalog görünürlüğü, aynı varyantta filtre, 24+2 sayfalama, taslak yayın ayrımı, hatalı yayın ve sürüm çakışması, yetki reddi, aynı e-postayla erişememe, tek kullanımlık/süresi dolmuş/sahte misafir kanıtı, başka talebe erişememe, iç not gizliliği ve iade miktarı/sahipliği doğrulandı: **5/5**.

Mevcut müşteri PostgreSQL testi kayıt, e-posta doğrulama/değiştirme, parola yenileme ve tekrar kullanımı, misafir sahiplenme, adresler, posta kesintisi ve sahte OAuth dönüşünü doğruladı: **1/1**. Gerçek e-posta sağlayıcısı/Google uçtan uca testi yerine yerel posta yakalayıcı ve test göndericisi kullanıldı.

Web etkileşim testleri: **19/19**. Üç yeni kontrol; zorunlu beden seçimi ve doğru varyant/sepet sürümü, TL fiyat filtresi, reddedilen girişte form ve erişilebilir hata. Diğer 16 yönetim ve sentetik önizleme testi de geçti.

HTTP kontrolü: `node apps/web/tests/storefront-live-http.mjs` (üretim sunucusu açıkken). Önizleme regresyonu: `node apps/web/tests/storefront-preview-http.mjs`.

Son üretim çıktısı `npm.cmd run build -w @cengiz/web -- --webpack` ile başarıyla oluşturuldu. Tüm paketlerin tip kontrolleri ve genel lint geçti; son değişen kaynaklar ayrıca kontrol edildi. Genel test zincirindeki **70 test** geçti. Ana sayfa değiştiği için eski geliştirici açılış metnini bekleyen sağlık kontrolü güncellendi; ayrı çalıştırılan `node scripts/smoke-health.mjs` de geçti.

Üretim HTTP sonucunda **20/20 mağaza/hesap sayfası**, anonim hesap/yönetim/taslak medya/fatura reddi, yabancı Origin reddi, geçersiz doğrulama bağlantısının 303 ile hata ekranına yönlenmesi, sitemap/robots ve bilinmeyen sayfaların 404 yanıtı doğrulandı. Mevcut mağazada yayımlanmış ürün sayısı **0** olduğundan bu HTTP çalıştırmasında ürün URL/JSON-LD ve ürün görseli kontrolü örnek çalıştırmadı; ilgili ürün/varyant/stok sözleşmesi DB ve arayüz testlerinde örneklendi. Gerçek kataloğa sentetik ürün eklenmedi.

Önizleme HTTP regresyonu **37 ekran, 24 görsel, 2 stil dosyası** ile geçti; yönetim yönlendirmesi 307 doğrulandı. Yerel sunucu `127.0.0.1:3000` üzerinde üretim modunda açık bırakıldı.

Tarayıcı aracı bu oturumda kullanılabilir bir tarayıcı döndürmediğinden masaüstü/mobil ekran görüntüsüyle görsel kabul bu kayda dahil değildir. Kullanıcı görsel incelemesi ve IP-30 kapsamındaki kapsamlı erişilebilirlik/kapasite matrisi ayrıca izlenir.
