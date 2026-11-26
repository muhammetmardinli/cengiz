# IP-30 — Gerçek cihaz ve görev kabulü

Durum: **Çalıştırılmadı**. 9 Kasım 2026 oturumunda bağlı uygulama tarayıcısı yoktu. Aşağıdaki kayıt alanları gerçek oturumdan sonra doldurulmalıdır; otomatik DOM testleri bu boşlukları kapatmaz.

| Ortam | Kontrol | Gerçek sonuç / kanıt |
| --- | --- | --- |
| 320 / 360 / 390 px mobil | Menü-alt seviye-geri, filtre taslağı, PDP, beden, galeri, mini sepet | Bekliyor |
| Mobil klavye açık | Checkout hata/etiket, bağlı il/ilçe, fatura, CTA + çerez + WhatsApp örtüşmesi | Bekliyor |
| 768 / 1.024 px | Yan panel/menü geçişi, tablo kaydırma, modal ve odak | Bekliyor |
| 1.400 / 1.440 px | Tek H1, kartlar/tablolar, uzun Türkçe metinler, para hizası | Bekliyor |
| Yalnız klavye | Tab/Shift+Tab/Escape, focus trap/geri dönüş, filtre/galeri/form/takip | Bekliyor |
| NVDA + Chrome / VoiceOver + Safari | Başlıklar, menü/dialog isimleri, canlı hata/sonuç, tablo alternatifleri | Bekliyor |
| %200 zoom / reduced motion | Dar yeniden akış, sabit öğe, galeri, marquee durdurma | Bekliyor |
| PayTR gerçek test hesabı | CSP altında iframe/3DS, başarılı/başarısız/geç callback, geri/yenileme | H02/H06 bekliyor |

İşletme temsilcisiyle ürün ekleme, gerekçeli stok düzeltme, sipariş hazırlama, kısmi iade, kampanya ve hatalı CSV düzeltme görevleri gözlenir. Alıcı oturumunda kategori bulma, beden değerlendirme, sepete ekleme, misafir ödeme ve takip denenir. Her görevde başlangıç/bitiş, yardım, yanlış eylem, engel, toplamı doğru anlama ve kanıt bağlantısı kaydedilir. Gerçek kişi bilgileri test raporuna eklenmez.
