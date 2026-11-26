# IP-22 — İptal, ürün/para iadesi ve mutabakat

## Tamamlanan uygulama kapsamı (4 Kasım 2026)

- Ödenmemiş sipariş iptali stok rezervasyonunu ve varsa kupon rezervasyonunu bırakır, gönderilmemiş paketleri iptal eder ve sonucu zaman çizelgesine yazar. Ödenmiş sipariş doğrudan iptal edilmez, parasal iadeye; gönderilmiş sipariş ürün iadesine yönlendirilir.
- Ürün iadesi `requested → reviewing/waiting_item → received → accepted/rejected` zinciriyle ve satır/adet bazında tutulur. Talep açmak veya ürünü teslim almak stok değiştirmez.
- Fiziksel kabul ayrı bir stok kararı ister: satılabilir stoğa alma, satılamaz/karantina stoğuna alma veya stok artırmama. Stok hareketinin kaynak anahtarı tekrar güvenlidir.
- Parasal iade yalnız `refund.issue` yetkisi ve parola + MFA yeniden doğrulamasıyla açılır. Tutar, sipariş anında saklanan adet bazlı `refundableUnitsMinor` dağılımından hesaplanır; önceki başarılı, bekleyen ve belirsiz iadeler aynı adetleri ve tutarı yeniden kullanamaz.
- PayTR iade hesabı/API kanıtı bulunmadığı için istek `manual_external / pending_external` açılır. Dış işlem referansı ve kesin başarılı/başarısız/belirsiz sonucu ayrıca kaydedilir. Belirsiz sonuç `review` kalır; kör tekrar yapılmaz ve sipariş iade edilmiş gösterilmez.
- Kesin başarılı sonuç tek bir `financial_entries/refund` hareketi üretir. Aynı sonuç tekrar gönderildiğinde ikinci hareket oluşmaz. Siparişin kısmi/tam iade durumu yalnız başarılı toplamla güncellenir.
- Tahsilat, iade, komisyon, hakediş ve banka aktarımı finans defterinde ayrı türlerdir. Mutabakat kaydı beklenen/gözlenen tutarı isteğe bağlı tutar; alınmayan alanlar arayüzde `Veri yok` görünür, fark/gerekçe/çözüm ayrı saklanır.
- Migration 0021; ürün iadesi, parasal iade, adet dağılımı, finans hareketi ve mutabakat tablolarını mağaza kapsamı ve tekrar güvenli anahtarlarla ekledi. Uygulama rolünde silme, finans hareketi ve iade dağılımı güncelleme kapalıdır.

## Doğrulama

- Gerçek PostgreSQL zincirinde talep açıldıktan ve fiziksel teslim alındıktan sonra stok değişmedi; yalnız `restock` kararı stok artırdı.
- İki ayrı adet için iki kısmi iade orijinal dağılımdan ayrı ayrı 12.000 kuruş hesaplandı. Üçüncü adet denemesi reddedildi; toplam tahsilatı/adedi aşamadı.
- Aynı iade isteği ve aynı başarılı dış sonuç tekrarlandı; tek iade kaydı ve tek finans hareketi oluştu.
- `unknown` dış sonuç başarılı sayılmadı ve `review` durumunda kaldı.
- Ödenmemiş manuel sipariş iptali gerçek stok rezervasyonunu bıraktı.

## Dış doğrulama sınırı

PayTR başvurusu ve test hesabı olmadığı için gerçek PayTR iade API yeteneği doğrulanmadı. Sistem bu yeteneği varmış gibi göstermez; referanslı manuel dış süreç uygular. PayTR hesabı geldiğinde sağlayıcı adaptörü, zaman aşımı sorgusu ve gerçek test iadesi ayrıca kanıtlanmalıdır.
