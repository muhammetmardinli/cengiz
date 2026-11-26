# IP-40 — Mağaza etkileşimleri ve ana sayfa ritmi

16 Kasım 2026 kullanıcı talebi. Mevcut özellikleri ve görünümü koruyarak etkileşim kalitesini artırma. `design.md` ortak erişilebilirlik/durum ilkeleri ve `design müşeri.md` B03–B05, B16, B24 esas alındı. IP-39 ana sayfa sırası, video altyapısı, şerit/dalga, sosyal bağlantılar ve yönetim yayın kuralları korunur.

## Uygulama

- Mevcut Next Link navigasyonunun gerçek bekleme durumuna bağlı, 180 ms gecikmeli küçük bildirim. Tam ekran bekletme, sahte yüzde ve yapay navigasyon gecikmesi yok. Ana içerik 140 ms solmayla girer; ortak başlık/footer animasyona dahil değildir. Filtre/sıralama Next transition durumuyla geri bildirim verir.
- Düğme, ikon, adet ve beden seçeneklerinde ortak 140 ms renk tepkileri; görünür klavye odağı, devre dışı/bekleyen durumlar. Düğmeler yer değiştirmez. Destekleyen tarayıcıda doğal yüksekliğini koruyan 200 ms akordeon geçişi; diğerlerinde native details davranışı.
- Panellerde kısa açılış/kapanış ve örtü geçişleri; benzersiz erişilebilir başlık, native dialog odak sınırı, Escape/kapatma, kaydırma kilidi ve önceki odağa kaydırmadan dönüş. Navigasyon panelin kapanışını beklemez. Reduced-motion açıkken kapanış beklemez.
- Mini sepet tıklamada hemen açılır. Sunucu yanıtı beklenirken yanlış boş sepet gösterilmez; hata ve tekrar deneme ayrı durumdur. Başarı mesajı yalnız ekleme onayından sonra görünür. Eski arka plan okumasının ekleme sonucunu ezmesi engellenir; ekleme diğer sekmelere bildirilir. Sepet sayfasında adet/kaldırma sırasında bekleme mesajı ve aria-busy vardır. Para/stok/ödeme kuralları değiştirilmedi.
- Ürün galerisi yeni fotoğraf yüklenene kadar önceki fotoğrafı tutar, 200 ms solma kullanır; başarısız dosya kullanıcıya açıklanır. Ana sayfa slaytı da hazır fotoğrafa geçer. Sol/sağ klavye tuşları ve yatay dokunma hareketi desteklenir; dikey kaydırma slayt değiştirmez. Zaman göstergesi durdurma/görünürlük tercihlerine bağlıdır.
- Ana sayfada küçük “Keşfet” satırı: stil seçkisi, yalnız gerçekten bulunan yayımlanmış koleksiyon/kategori bölümleri ve yeni gelenler. Bölüm bağlantıları odağı hedefe taşır; sadece bu açık kullanıcı eyleminde yumuşak kaydırma, reduced-motion durumunda anlık kaydırma. Mevcut bölümler kaldırılmadı. Üst üste gelen margin/padding giderilerek 64 px masaüstü / 40 px mobil bölüm ritmi korundu.

## Doğrulama

- Node 24.11.1 ile web arayüzü testleri: **42/42 geçti**. Geciken/hatalı/boş sepet, tekrar deneme, panel odağı, yüklenmeyen galeri, satın alma, sosyal bağlantı ve önizleme regresyonları dahil. Node 26 sistem kurulumu yerine proje dizininde izole Node 24 çalıştırıcısı kullanıldı; bağımlılık/lockfile değişmedi.
- Değişen bileşenler/testler ESLint ve web TypeScript kontrolünden geçti. Üretim webpack derlemesi doğrulandı.
- Gerçek Chrome, 1440×1000 masaüstü ve 390×844 mobil: yatay taşma yok; hero görseli yüklü; sepet açılıyor, gövde kaydırması kilitleniyor ve kapanınca odak sepet simgesine dönüyor. Reduced-motion slayt geçişi 0 s; yakalanan JavaScript istisnası yok.
- Yerel kanıtlar: `local-data/ip40-all-final.log`, `ip40-scoped-tests.log`, `ip40-lint.log`, `ip40-build-final.log`, `ip40-browser.json` ve `ip40-*.png`. Bunlar geliştirici makinesindeki gözlem kayıtlarıdır.
- Son üretim build: `aZb17osz2lFLmXidCcXDU`. HTTP regresyonu: 22 müşteri rotası, 2 mevcut ürün sayfası ve katalog/görsel/anonim erişim/Origin/ödeme sonucu korumaları geçti (`local-data/ip40-http.log`). Son CSS ve bölüm navigasyonu değişikliğinden sonra tarayıcı kontrolleri tekrar geçti. PostgreSQL ve mağaza `http://127.0.0.1:3000` üzerinde çalışır bırakıldı.

Gerçek telefon dokunma/ekran okuyucu kabulü, farklı tarayıcılar, Web Vitals ve canlı PayTR/e-posta kabulü bu çalışmanın sonucu sayılmaz. Canlı dağıtım yapılmadı; gerçek ürün/yayın kayıtları değiştirilmedi.
