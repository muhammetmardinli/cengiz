# IP-26 — Müşteri mağazası tasarım önizlemesi

Tarih: **8 Kasım 2026**. Durum: **İncelemede**; kullanıcının görsel ve görev kabulü açık.

Dayanak: design müşeri.md B01–B36. Kadın öncelikli ortak marka, espresso/ekru/gül vizonu ve 3:4 ürün fotoğrafları uygulandı. CE Giyim geçici örnek markadır.

## Önizleme ve kapsam

Başlangıç: **http://127.0.0.1:3000/magaza-tasarim**. Proje kökünde npm.cmd run dev ile açılır. Kök geliştirme sayfasında da bağlantı bulunur. Üstteki **Ekranlar** menüsü bütün örneklere ulaşır.

Bu adres yalnız sentetik tasarım verisi gösterir; gerçek mağaza/müşteri/hukuki taslak okunmaz. Metadata noindex,nofollow kullanır; bu bir erişim kontrolü değildir. IP-27'deki gerçek CMS taslak önizlemesi ayrıca staff/süreli yetkiyle korunmalıdır.

Aşağıdaki bütün kısa yollar /magaza-tasarim öneki altındadır.

| Görünüm | Örnek yol | Denenebilen davranış |
| --- | --- | --- |
| Ana vitrin | / | Hero → marquee → dört kategori → altı ürün → editorial → öne çıkanlar → erkek → hizmet → footer |
| Bölüm | /kadin, /erkek | Bölüm değiştirme, ortak sepet |
| Liste / arama | /kadin/tum-urunler, /arama | Filtre, sıralama, URL durumu, örnek sayısı, boş sonuç |
| Ürün | /urun/dugmeli-triko-hirka | Fotoğraf büyütme, örnek ölçü tablosu, boş/tükenmiş beden, sepete ekleme, mobil alt CTA |
| Mini / tam sepet | Header sepeti, /sepet | Doğru ürün/beden/adet, çıkarma, kuruşla ara toplam, boş durum |
| Checkout | /odeme | Misafir, iki adım, il/ilçe, ayrı fatura ve izinler, geri dönüşte alan koruma |
| Sonuçlar | /sonuc/bekliyor, /sonuc/basarili, /sonuc/basarisiz | Açıkça örnek etiketli üç sonuç; gerçek ödeme yok |
| Hesap | /giris, /kayit, /dogrulama, /parolami-unuttum, /hesabim alt sayfaları | Kısa kayıt, profil, adres, sipariş, boş kupon ve tercihler; oturum açılmaz |
| Yardım / içerik | /destek, /sss, /bilgi/* | Gönderimsiz form, akordeon ve uzun metin düzeni |
| Durumlar | /durumlar | Boş, okuma hatası, çevrim dışı, skeleton ve stok değişimi |
| Yayın sözleşmesi | /yayin-sozlesmesi | Kategori/menü/ana sayfa kararlarının bağımsızlığını gösteren simülasyon |

Yedi örnek ürün vardır (altı kadın, bir erkek); 24/48 ürün sayfalaması veya sunucu sorgusu taklit edilmez. Her üründe bir fotoğraf vardır; başka kıyafet fotoğrafı aynı ürünün galerisiymiş gibi kullanılmaz. İkinci fotoğraf hover'ı gerçek galeri gelince IP-27'de bağlanır.

Sepet React layout belleğindedir: rota/bölüm değişiminde korunur, tam yenilemede sıfırlanır. Üretim sepeti veya stok rezervasyonu değildir. Kupon/ödeme/kimlik/destek/abonelik servisleri çağrılmaz. Checkout sentetik ara toplamı ve açıkça etiketlenen **79,90 TL örnek teslimat** ücretini gösterir; indirim motoru yeniden yazılmadı.

## Görseller ve tema

Sekiz bağımsız fotoğraf yerleşik **imagegen** aracıyla üretildi: hero, cardigan, stripe, trousers, dress, pajamas, blouse, men. Gerçek ürün/malzeme beyanı değildir. WebP dosyaları apps/web/public/storefront-demo/ içinde yereldir; dış görsel URL'sine bağımlı değildir. İstemlerin tamamı aynı dizinin README dosyasında kayıtlıdır. 360/720/1440 px türevleri kaynak boyutunu aşmadan hazırlanmıştır; portre kaynak 1086×1448, hero 1536×1024'tür.

Kart 3:4'tür. Desktop hero 37/63 kompozisyon; mobil fotoğraf ardından metindir. Başlık fotoğrafa gömülmedi. Gerçek marka/ürün/ölçüler geldiğinde örnek veri ve medya bağlantıları değiştirilir.

B03 renk rolleri --sf-* değişkenleri ve ayrı CSS kapsamında kullanılır; admin etkilenmez. Manrope indirmesi ağ kısıtı nedeniyle yapılamadı; belgede izin verilen Arial yedeği kullanılır. Yerel Latin Extended Manrope ve lisansı IP-27'de eklenip Türkçe metinle kontrol edilmelidir.

Hareket tek kontrolle durdurulur. Sekme gizlenince veya marquee/dalga viewport dışında kalınca hareket durur; prefers-reduced-motion statik görünüm verir. Mobil alt ürün çubuğu normal CTA görünüm dışındayken aynı beden/fiyat kaynağını kullanır; dialog açıkken gizlenir.

## IP-27 içerik/yayın sözleşmesi

B25/B26 uygulama kaynağıdır; bu paket veri tabanı veya admin formunu değiştirmedi.

| Tür | Güvenli alanlar | Görsel / sınır |
| --- | --- | --- |
| hero | En çok iki satır başlık, kısa açıklama, alt metin, odak, tek CTA/hedef, başlangıç/bitiş | Desktop 3:2; ayrı mobile 3:2 veya 3:4 odaklı kaynak. Mobil ≤200 KB, desktop ≤350 KB hedef |
| marquee | En çok 3 kısa mesaj, izinli hedef, açık/kapalı | Tek durdurma tercihi; tekrarlar erişilebilir ağaçtan gizli |
| category_tiles | 2–6 kategori ID, sıra, etiket, fotoğraf | 3:4, iki mobil sütun; yayın/uygun ürün denetimi |
| product_rail | Bölüm, manuel/yeni/gerçek çok satan kaynağı, başlık, sınır, hedef | En çok 8; aynı blokta mükerrer ürün yok |
| editorial / department_teaser | Görsel/alt metin/odak, başlık, kısa metin, tek hedef | Gerçek katalog bağlamı, aynı palet |
| service_strip / footer | Onaylı politika/sayfa hedefleri, firma bilgisi, abonelik ve dalga ayarı | Sahte hizmet, sağlayıcı veya indirim vaadi yok |

Tema onaylı palet/font/ölçü/hareket enumlarıyla sınırlanır; serbest HTML/JS/CSS alanı yoktur. Kaydetme taslaktır; önizleme yetkilidir; yayın ayrı doğrulama/audit işlemidir. Kategori yayını menüye veya ana sayfaya otomatik eklemez. Yayın özeti gerçek hedefleri ve uygun ürün sayısını açıklar. Sunucu geçersiz hedefi ve eksik görseli reddeder. Fiyat/stoğun son kararı mevcut commerce/checkout servislerinindir.

## Kabul ve devam

Gerçek kontrol sonuçları [test/final.md](../test/final.md) son IP-26 kaydındadır. Happy DOM testi gerçek tarayıcı/cihaz testi değildir. Bu oturumda Browser listesi boş olduğundan ekran görüntüsü, responsive yeniden akış, NVDA/VoiceOver, Safari/Android/iOS ve performans ölçümü yapılamadı; geçti işaretlenmez.

Kullanıcı inceleme yolu: ana sayfa → Triko → hırka → M beden → Sepete ekle → Sepeti gör → Ödemeye geç → örnek adres → ödeme tasarımı. Ekranlar menüsünden hesap/destek/sonuçlara geçilir. Görsel/görev geri bildirimiyle IP-26 kabulü kapanır. Gerçek katalog/CMS/SEO IP-27, kimlik/destek IP-28, üretim sepeti/ödeme IP-29 kapsamında kalır.

Son otomatik sonuç: 16/16 web UI regresyonu, son düzenlemelerle 5/5 önizleme etkileşimi, üretim build/TypeScript ve lint geçti. HTTP kanıtı 37 tasarım adresi, 24 görsel ve 2 CSS dosyasını doğruladı. Tekrar çalıştırma: önce build, ardından proje kökünde node apps/web/tests/storefront-preview-http.mjs. Ek yönetim gözlemi HTTP 500/EPERM nedeniyle doğrulanamadı; korumalı yerel veri erişimi ayrı ortam sınırıdır. Geçici HTTP sunucuları kapatıldı.

### Açılış düzeltmesi — 8 Kasım 2026

Önizleme, arama parametresini istemci tarafında okuduğu için bütün mağaza ilk yüklemede Suspense perdesinin arkasında kalabiliyordu. Yavaş geliştirme derlemesinde kullanıcı yalnız “Mağaza görünümü hazırlanıyor” durumunu görüyordu. Arama parametresi route sunucu bileşenine taşındı ve hazır içerik ilk HTML yanıtına dahil edildi. Temiz geliştirme başlangıcında disk derlemesi yaklaşık 44 saniye sürerken üretim önizlemesi 2,2 saniyede hazır oldu; sıcak ana mağaza yanıtı yaklaşık 294 ms ölçüldü. Port 3000 üretim önizlemesiyle çalışır durumda bırakıldı.
