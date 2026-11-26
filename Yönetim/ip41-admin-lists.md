# IP-41 — Yönetim listelerinde seçim ve toplu işlemler

16 Kasım 2026. Ürün listesindeki mevcut sunucu sorguları ve toplu seçim sözleşmesi korunmuştur. `design.md` 10. bölüm temel alınmıştır.

Ortak DataTable: yüklenen kayıtlar üzerinde sütun filtreleri, başlık sıralaması, görünen kayıtları seçme, seçilenleri inceleme ve seçim temizleme. Filtre değişiminde seçim sıfırlanır. Toplu işlem öncesinde somut kayıt kimlikleri, uygun/atlanacak kayıt sayısı gösterilir; açık onaydan sonra kayıt başına mevcut yetkili sunucu uç noktası çağrılır. Yinelenen tıklama engellenir, başarısız kayıtlar nedenleriyle listelenir. Ürün listesinin özel başlık/seçim ve sunucu sıralaması bu katmana alınmaz.

| Sayfa | Seçilen kayıtlara uygun işlem |
| --- | --- |
| Siparişler | Ödenmiş ve henüz hazırlanmayan, iptal edilmemiş siparişleri hazırlamaya başlatma |
| Destek | Çözüldü olarak kapatma / yeniden açma; teslim koşullarını sunucu doğrular |
| İndirimler | Aktif kampanyaları sürüm kontrolüyle duraklatma |
| Kategori / koleksiyon | Liste görünümü seçeneği, yayımlanan kayıtları sürüm kontrolüyle taslağa alma; açık form kirliyse engellenir |
| Stok | Seçilen varyantların kritik stok eşiğini sürüm kontrolüyle güncelleme; fiziksel adet değişmez |
| Medya | Liste görünümünde kullanılmayan dosyaları kaldırma; kullanım ve yetki sunucuda tekrar doğrulanır; görsel seçici içinde toplu kaldırma yok |
| Müşteriler, içerik, ekip/davetler, denetim, aktarım işleri, raporlar, genel operasyon/finans listeleri, hak talepleri | Sütunlara göre yüklenen kayıtları filtreleme/sıralama, seçim ve seçilenleri inceleme; mevcut tekil eylemler korunur |

Para iadesi, ödeme durumu, hukuki metin yayını, rol/izin değişikliği ve kişisel veri anonimleştirme toplu komut yapılmadı. Kayıt bazında inceleme gerektiren mevcut akışlar korunur. Yeni dışa aktarma veya e-posta gönderimi eklenmedi.

## Kapsam sınırı

Yeni sütun filtreleri **sunucudan yüklenen sayfa/kayıt kümesini** daraltır; bu sınır her listede yazılıdır. Mevcut sunucu araması ve sayfalama devam eder. Ürünler dışındaki bütün sütunlarda veri tabanı genelinde sorgulama/sıralama veya “tüm sonuçları seç” henüz eklenmiş değildir. Bu, tasarımın bütün liste sorgularını sunucuda yürütme hedefinin tamamlandığı anlamına gelmez. Sayfa dışındaki kayıtlar sessizce toplu işleme alınmaz. Bu genişletme ayrı sorgu/sayfalama sözleşmeleri gerektirir.

## Doğrulama

Web arayüzü 43/43 test, ortak UI 6/6 test geçti. Son medya/hak talebi değişikliklerinden sonra liste/ürün/medya hedefli regresyonları tekrar geçti. Web/UI TypeScript ve lint kontrolleri yapıldı. Liste testi önizlemeden önce mutasyon olmadığını, uygun olmayan satırların atlandığını, başarısız kaydın seçili kaldığını, sayısal sıralamayı ve filtre değişiminde seçim temizliğini denetler.

Günlükler: `local-data/admin-lists-tests-final.log`, `admin-lists-last-tests.log`, `admin-lists-lint-final.log`, `admin-lists-release.log`. Gerçek işletme kayıtlarında toplu komut çalıştırılmadı. Yetkili gerçek tarayıcı görsel kabulü yapılmadı; mevcut sunucu yetki/iş kuralları yeniden yazılmadı.
