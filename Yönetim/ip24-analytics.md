# IP-24 — Gerçek dashboard, analitik ve raporlar

## Rapor arayüzü yenilemesi (6 Kasım 2026)

`/yonetim/raporlar` ana sayfanın mavi, yeşil, sarı ve turkuaz renkleriyle yeniden düzenlendi. Yetkiye göre görünen sekmeler, hızlı tarih seçimleri, özet kartları, seçilebilir satış/sipariş/iade grafiği, ürün ve müşteri sıralamaları, kampanya durumu, operasyon iş listesi ve okunabilir veri tabloları eklendi. Boş dönemlerde grafik veri uydurmaz. Haftalık kova etiketleri hafta başlangıç tarihini gösterir. CSV ve mevcut metrik tanımları korunur.

## Uygulama (4 Kasım 2026)

- Yönetici ana sayfasındaki sentetik rakamlar canlı görünümden çıkarıldı. Seçili Türkiye saati tarih aralığında gerçek sipariş, ilk doğrulanmış ödeme, kesinleşmiş iade ve üyelik etkinleşme kayıtları okunur. Aralık en fazla 366 gündür; bitiş günü dahildir.
- Net ürün satışı sipariş satırının tarihsel indirim sonrası tutarından satır vergisi ve aynı dönemde kesinleşen iadenin ürün payı çıkarılarak hesaplanır. Para iadesi ayrı toplamdır; vergi/kargo içerebilir. Negatif net tutar korunur. Ortalama sipariş, dönemde ödenen ürün tutarı / benzersiz ödenmiş sipariş sayısıdır. Önceki eşit süre karşılaştırması gerçek kayıtlardan hesaplanır.
- Grafik gün/hafta/ay kovaları, boş dönemde sıfır ve negatif sonuç gösterir; altındaki tablo aynı kovaları verir. Çok satanlar doğrulanmış satış adedine, sonra tarihsel ürün tutarına göre sıralanır; güncel kullanılabilir stok ayrı okunur. Son sekiz sipariş ve güncel işler görünür.
- Finans yetkisi olmayanlara satış/iade tutarları sunucu yanıtında verilmez. Müşteri adı `customers.read`, ürün listesi `products.read`, kampanya verisi `campaigns.manage` ile sınırlandırılır.
- `/yonetim/raporlar` satış, ürün, müşteri, kampanya ve operasyon görünümleri ile aynı dönem tanımını kullanan korumalı CSV dışa aktarımını sunar. CSV formül başlangıçlarını güvenli metne çevirir, saat dilimi ve tarih esasını başlıkta belirtir.

## Doğrulama ve veri sınırı

- Tanım örneği: üç siparişten ikisi ödenmiş; 280 TRY net ürün, 120 TRY parasal iade ve 190 TRY ortalama test edildi.
- Gerçek PostgreSQL zincirinde ödeme, iki parçalı iade, vergi hariç net ürün ve finans yetkisi olmayan yanıt sınırı test edildi.
- Davranış hunisi müşteri arayüzü ve izinli olay kaynağı IP-27–29 ile geleceği için ölçülmüyor; raporda veri uydurulmuyor. Kampanya hakları rezervasyon açılış tarihine göre sayılır, satış atfı olarak etiketlenmez. Müşteri harcaması seçili dönemin tahsilat ve iade olaylarıdır; dönem dışı satış iadesi negatif olabilir.
