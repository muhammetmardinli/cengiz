# IP-11 — Kategori, koleksiyon ve katalog sorguları

**Tarih:** 2 Kasım 2026. Uygulama `packages/catalog/src/grouping.ts`, `grouping-query.ts` ve yönetim panelindeki Kategoriler/Koleksiyonlar ekranlarındadır. Veritabanı değişikliği `0007_neat_infant_terrible` ile geliştirme ve test PostgreSQL veritabanlarına uygulandı.

## Kategoriler

Kategori adı, mağaza içinde tekil URL parçası, açıklama, SEO başlığı/açıklaması, yayın durumu, sıra, üst kategori, hazır görsel ve alt metin saklanır. Kategori değiştirme sürüm kontrolü ve audit kaydıyla yapılır. Kendi altına bağlama ve döngü reddedilir. Yayındaki kategori taslak/arşiv ata altına taşınamaz; yayındaki alt kategorisi olan üst kategori taslağa veya arşive alınamaz. Herkese açık sorgu, seçilen kategorinin bütün ata zincirini de kontrol eder. Önceki URL parçaları aynı mağazada başka kategoriye verilemez.

Ürün birden çok kategoriye bağlanabilir; bir tanesi birincil seçilir. Ürün, kategori ve görsel ilişkileri mağaza kapsamlı yabancı anahtarlarla korunur. Yönetim ürün formu kategori atamasını, ürün listesi ise kategori ve alt kategori filtresini sunar.

## Koleksiyonlar

Elle seçilen koleksiyon ürün kimliklerini ve klavye düğmeleriyle değiştirilebilen sıralarını saklar. Kurallı koleksiyon yalnız marka eşittir, etiket içerir, ürün adı içerir, en düşük fiyat en az ve en yüksek fiyat en çok koşullarını; en fazla altı koşulla AND/OR birleşimini destekler. Fiyatlar KDV dahil kuruş olarak değerlendirilir. Serbest SQL veya maliyet alanı kural girdisi değildir.

Kaydetmeden önce ilk 25 eşleşme önizlenebilir. Kayıtlı önizlemenin değerlendirme zamanı tutulur. Taslak ve arşiv koleksiyonlar yönetim panelinden görülebilir, herkese açık sorguda boş döner. Koleksiyonun önceki URL parçaları yeniden dağıtılmaz. Koleksiyon üyeliğini değiştirmek ürün, fiyat veya ilerideki sipariş/kampanya anlık kopyalarını güncellemez; sipariş/kampanya tabloları henüz IP-16/19 kapsamındadır.

## Katalog sorgusu ve sınırlar

`GET /api/catalog/visible` müşteri kataloğunun kullanacağı herkese açık veri sözleşmesidir; henüz IP-27 müşteri arayüzü değildir. Yalnız yayındaki, pozitif etkin fiyatı ve hazır kapağı olan ürünleri döndürür. Marka, etiket, arama, fiyat aralığı, kategori, koleksiyon ve sıralama desteklenir. Sayfalama sorgu kapsamına bağlanan cursor ile kararlıdır; fiyat maliyeti veya özel yönetim verisi yanıtlanmaz. `GET/POST /api/grouping` yönetici oturumu, yetki, MFA, mağaza ve yazma için Origin kontrolü ister. Yazmalar mağaza kilidi, sürüm kontrolü ve audit ile korunur.

## Ölçüm ve açık sınırlar

Gerçek test PostgreSQL'inde 500 ürün/500 varyant ve 1.000 ürün/1.000 varyant sentetik veri kullanıldı. Her 10 üründen biri taslak; sırasıyla 450 ve 900 ürün halka açık sorguda yer aldı. 50'lik sayfalarla bütün ürünler tarandı: 9 ve 18 sayfa, atlama/çoğaltma yok. Son ölçüm 500 satır için **786 ms**, 1.000 satır için **5.202 ms**; yerel test makinesi ve tek varyant/ürün düzenine özgüdür. Fiyat sırası, marka ve fiyat aralığıyla ardışık sayfalar ayrıca sınandı. Daha çok varyant/ürün, eşzamanlı trafik ve gerçek ağ/hosting kapasitesi bu ölçümle kanıtlanmaz.

Yönetim ekranlarının gerçek tarayıcı boyut/zoom matrisi henüz yapılmadı. Önceki IP-10 medya işinin ayrı worker sertleştirmesi ve IP-07 görsel matrisi açık kalır; IP-11 bu kayıtları kapatmaz.
