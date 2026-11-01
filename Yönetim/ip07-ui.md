# IP-07 — Yönetici çerçevesi ve ortak bileşenler

1 Kasım 2026. Yönetim başlangıcı `/yonetim`, giriş ve mevcut güvenlik ekranı `/yonetim/giris` adresindedir. Başarılı giriş/MFA sonrasında panel açılır; hesap menüsündeki güvenlik bağlantısı `/yonetim/giris?security=1` ile gerçek açık oturum ekranını açar. İlk MFA kurulumunda kurtarma kodlarının kaydedilmesi adımı korunur.

## Uygulama sınırı

Tasarımın ortak çerçevesi uygulandı: koyu 272 px menü, 72 px üst çubuk, marka baş harfleri, gerçek mağaza/kullanıcı bilgisi, ürün ekleme bağlantısı, genel arama yüzeyi, bildirim drawer'ı, sabit Türkçe bilgisi, hesap ve hızlı erişim menüleri. Kayıt oluşturma, ödeme veya kargo işlemi bu teslimde taklit edilmez. Gelecek modül bağlantıları, aynı çerçevede açık “Hazırlanıyor” durumu gösteren izinli sayfalara gider.

Geliştirmede dört renkli kart, grafik/ürün panelleri, son siparişler ve bekleyen işler açık etiketli **sentetik Ekim 2026** verisiyle görünür. Ürün çizimleri yerel SVG'dir; gerçek ürün fotoğrafı, müşteri kimliği veya satış kaydı değildir. Grafik metriği değiştirilebilir ve kesin değerler tabloyla açılabilir. Sparkline/ana grafik toplamları aynı örnek kaynakla sınanır. Örnek veri gerçek rapor hesabı değildir; IP-24'te ticari kayıtlara bağlanır.

Üretim build'inde örnek veriler verilmez; bilinmeyen değerler sıfır yapılmadan “—” ve hazırlık açıklaması gösterilir. Tarih alanı bu pakette sabit örnek dönemini açıklar; Bugün/Hafta/Ay/Yıl ve canlı tarih filtreleme henüz etkin değildir. Arama şimdilik yetkili panel sayfalarını bulur, gerçek ürün/sipariş/müşteri kaydı aradığını iddia etmez. İki karakter/300 ms, Enter, oklar ve Escape desteklenir; sorgu URL, günlük veya kalıcı tarayıcı deposuna yazılmaz. Bildirim yüzeyi henüz gerçek geçmiş veya uydurma sayaç üretmez.

## Yetkilendirme

Korunan route grubu `apps/web/src/app/yonetim/(panel)` altındadır. Hem layout hem her sayfa isteğinde Better Auth/DB oturumu, etkin staff üyeliği ve MFA güvencesi doğrulanır. React `cache` yalnız aynı istekteki tekrarları birleştirir. Sayfalar dinamiktir ve indekslenmez; yetkisiz doğrudan modül adresinde erişim kısıtlı görünüm üretilir. Menü gizlemek tek koruma değildir.

`panelContext` yalnız oturum sahibinin ad/e-posta/rol/izinlerini ve bağlı mağazanın adını verir. Session token'ı, MFA sırrı veya başkasının kimliği istemciye aktarılmaz. `admin-data.ts`, finans izni bulunmayan müdür/eleman için finansal kartları, grafik ve para alanlarını **sunucuda** çıkarır. Müşteri izni olmayan eleman müşteri adlarını da almaz. Finans yerine güncel operasyon kartları vardır.

Çerçeve ilk açılışta, sayfa değişiminde, odağa dönüşte ve 60 saniyede bir oturumu yeniden kontrol eder. İptal/süre bitiminde içerik kapatılıp girişe gidilir. İzin değişirse eski içerik kaldırılıp sunucu görünümü yenilenir. Bağlantı hatası kalıcı uyarıdır; yeni bir işleme istemci tarafında izin verilmiş sayılmaz. Çıkış gerçek sunucu sonucundan sonra görünümü temizler; başarısızlıkta başarı bildirimi gösterilmez.

## Yeniden kullanım

`packages/ui` React 19 peer bağımlılığıyla ortak token/CSS ve erişilebilir bileşenleri sunar. Yeni ücretli UI paketi veya ikon bağımlılığı eklenmedi. `@cengiz/ui/styles.css` kök layout'ta bir kez yüklenir; temayı `.ui-theme` sınırlar.

| Bileşen | Sözleşme |
| --- | --- |
| Button, Badge, Panel | Düğme türü/busy/disabled, metinli durum, ilişkili H2 panel başlığı |
| TextField, SelectField | Bağlı etiket; yardım ve hata için benzersiz kimlikler; alan değeri çağıranda |
| FilterBar, FilterChip | Ortak filtre grubu ve kaldırma eylemi; gerçek filtre mantığı ekranın sorumluluğunda |
| DataTable | Gerçek caption/th/td, sayısal hizalama, isteğe bağlı `aria-sort`; kaydırma tablo kabında |
| Dialog | Native modal/drawer; kontrollü açılış, Escape/backdrop, ilk odak/Tab sınırı/geri dönüş ve arka plan kaydırma kilidi |
| Dropdown | Oklar/Home/End/Escape, ilk odak, dış tık ve engelli öğeleri atlama |
| ToastProvider, useToast | Tek canlı bölge, yeni mesajla yenileme, kapatma; hata kendiliğinden kaybolmaz |
| DataState, Skeleton | Boş/hata/erişim/yükleniyor ayrımı; hata için ekranın gerçek yeniden deneme eylemi |
| formatTry, formatCount | Türkçe gösterim; büyük kuruş tamsayılarını Number'a çevirmeden biçimlendirme |

Yeni gerçek modül eklendiğinde `admin-model.ts` izin/hedef eşlemesi korunur, geçici sayfa o modülün korunan route'u ile değiştirilir. Her endpoint/action aynı izin kontrolünü ayrıca kullanmalıdır. UI bileşenleri ticari para/stok hesabı yapmaz ve işlem sonucunu kendiliğinden başarılıya çevirmez.

## Responsive ve doğrulama

1.280 px üstünde 272 px menü ve dört kart; 1.024–1.279 px arasında 80 px ikon menüsü ve iki kart; 768–1.023 px örtülü menü/iki kart; daha darda örtülü menü/tek kart uygulanır. İç boşluklar sırasıyla 28/24/20/16 px'tir. 1.024–1.099 px'te ana paneller tek sütundur; okunabilir grafik alanı korunur. Mobil drawer en çok 304 px menü, diğer paneller tam genişlik kullanır. Grafik eksenleri, SVG ile küçülmeyen 12 px HTML metnidir.

Modal/drawer ve menü odak davranışları gerçek React + Happy DOM ile, rol/veri sınırları saf veri testleri ve gerçek PG/üretim HTTP istekleriyle sınanır. React 19 SVG `title` çoklu metin düğümü uyuşmazlığı düzeltme öncesinde testte üretildi; tek başlık metniyle SSR→hydrate regresyonu geçti. Test ortamı Next Link etkileri için DOM `self` sağlar; bu bir gerçek Chrome ekran testi değildir.

Kullanıcı panelin açıldığını, masaüstü ve pencereyi daraltma kontrolünde görünümün düzgün olduğunu bildirdi. Bu oturumun Browser listesi boş olduğundan 1.400/1.440 ve 390/768/1.024 px boyutlarında otomatik taşma/ekran görüntüsü testi ve gerçek tarayıcı odak/zoom matrisi çalıştırılamadı. CSS ölçü hesabı ve DOM odağı bu görsel kontrollerin yerine geçmiş sayılmaz. Ayrıntılı sonuçlar ve paket durumu [test/final.md](../test/final.md) ve [iş paketleri](work-packages.md) içindedir.
