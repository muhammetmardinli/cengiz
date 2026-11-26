# IP-39 — Ana sayfa medya ve keşif düzeni

14 Kasım 2026 kullanıcı talebi. design.md yönetim form dili ve design müşeri.md B09/B24/B25 esas alındı. Kullanıcının yeni sırası B09'un eski kategori önceliğini günceller: hero → duyuru şeridi → stil görselleri → koleksiyonlar → kategoriler → ürün/hikâye alanları.

Stil alanı kategori boş durumundan ayrıldı; yayınlı kategori bulununca kaybolmaz. Masaüstünde 6 saniye varsayılan bekleme ve 800 ms opaklık geçişi; yönetimde 4–12 saniye ayarı vardır. Önceki/sonraki, sayaç, durdurma ve dokunmatik kaydırma desteklenir. Elle gezinme otomatik dönüşü durdurur. Hover, klavye odağı, görünmeyen alan/sekme ve ortak durdurma tercihi döngüyü durdurur. Mobilde otomatik dönüş kapalı; azaltılmış hareket tercihinde geçiş animasyonu da kapalıdır.

İçerik → Mağaza tasarımı → Ana sayfa görselleri: en fazla altı mevcut medya kaydı, sıralama ve süre seçilir. Yayın doğrulaması mağazaya ait hazır medya arar; genel medya erişimi yalnız yayımlanan sürümdeki galeri referanslarını açar. Seçim yoksa mevcut etiketli temsili görseller kullanılır. Taslak/yayın/audit süreci aynıdır.

Hero video altyapısı: isteğe bağlı `/storefront-video/ad.mp4` veya `.webm`; aynı origin statik dosya. Video yükleme/dönüştürme eklenmedi. Dosya ileride public/storefront-video içine yerleştirilir ve yönetimden yol yayımlanır. Mevcut hero kapak görseli korunur. preload=none, muted, loop, playsInline; masaüstü görünür alanda otomatik oynatma; hata/eksik dosyada fotoğraf. Mobil ve azaltılmış hareket tercihinde otomatik başlamaz; manuel düğme vardır. Gerçek video sağlanmadığı için codec/gerçek cihaz video kabulü açık.

Koleksiyonlar yalnız genel katalog servisinin yayımlanmış, homeVisible ve kapak koşullarını sağlayan kayıtlarından gelir. Aynı kural kategoriler için geçerli; üst kategori yayın denetimi korunur. Vitrin seçim sırası önce, diğer uygun kayıtlar kendi sırasıyla eklenir; tekrar yoktur. Boş bölümler gösterilmez. Koleksiyon 4:3, masaüstü üç sütun; kategori 3:4, dört sütun. Mobil iki sütun; tek kart bütün satıra büyümez. 64 px masaüstü / 40 px mobil bölüm aralıkları ortak palette kalır.

Doğrulama: web/content/catalog TypeScript başarılı; medya etkileşimi, sözleşme, kategori, sosyal ve arama/hareket regresyonları 12/12 başarılı. Gerçek tarayıcı araçları bulunmadığından piksel ve cihaz kabulü yapılmadı.

Üretim derlemesi geçti; yerel web sunucusu yeni sürümle yeniden başlatıldı. Ana sayfa HTTP 200, yeni slayt alanı ve video kapsayıcısı yanıt içinde doğrulandı; sunucu hata kaydı boş. Erkek vitrini ve kullanılan üç temsili görsel de HTTP 200 döndü.
