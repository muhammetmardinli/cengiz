# IP-13 — CSV aktarımı ve korumalı dışa aktarma

## Kullanım

`/yonetim/aktarimlar` sayfasından sürüm 1 UTF-8 şablonu indirilir. Ayraç `;`, TL fiyat ve KDV oranı virgüllü ondalıktır. Her satır bir SKU'dur; aynı `product_key` altındaki satırlar tek ürüne bağlanır. Yeni üründe `product_id` boş bırakılır; mevcut ürünü güncellemek için dışa aktarımdaki kimlik kullanılır. Ürüne ait ad, URL, açıklama, marka, KDV, kategori ve medya alanları aynı gruptaki tüm satırlarda aynı olmalıdır. `options_json` ve `values_json`, seçenekli varyantlar için JSON dizisidir. Eksik birleşim ve yinelenen SKU ön doğrulamada reddedilir.

Önce **Ön doğrula ve önizle**, sonra **Aktarımı uygula** kullanılır. Bozuk UTF-8, eksik/fazla sütun, geçersiz fiyat, stok, UUID, ürün grubu ve seçenek birleşimleri satır/alan bazında gösterilir. Bir dosya en fazla 5 MB ve 1000 veri satırıdır. Harici medya URL'si kabul edilmez; `media_asset_id` yalnızca mağazanın önceden yüklenmiş, hazır görselinin UUID'sidir. Bu nedenle aktarım iç ağ adreslerine istek yapmaz.

Uygulama aynı dosyanın SHA-256 özetine bağlı kalıcı iş kaydı oluşturur. Ürün grupları 25'lik bölümlerde, her grup ürün, varyant, fiyat, kategori, görsel bağlantısı, fiziksel stok sayımı ve audit kaydını tek veritabanı işleminde yazar. Tamamlanan grup yeniden uygulanmaz. İşlem kesilirse aynı dosyayla devam edilir; satır hatası diğer grupları silmez. Stok miktarı değiştiğinde gerekçeli `count` hareketi oluşur. Mevcut sipariş rezervasyonunun veya satılamaz miktarın altına düşen sayım reddedilir. Mevcut yayındaki ürünün açıklaması, pozitif fiyatı ve hazır kapağı korunmalıdır.

İçe aktarma hem `products.write` hem `stock.adjust` gerektirir. Dışa aktarma ayrı `products.export` izni ister; tüm ürünler veya taslak/yayında/arşiv filtresi seçilebilir. CSV formül olarak çalışabilecek metinler apostrofla güvenli hale getirilir; maliyet ve müşteri verisi ürün çıktısında yer almaz. Çıktı özel depoda tutulur; oturum/izin yeniden denetlenen indirme bağlantısı 10 dakika geçerlidir. Dosya sınırı 10 MB, satır sınırı 10.000 varyanttır; sınırı aşan çıktı sessizce kırpılmaz.

## Doğrulama

`packages/catalog/tests/transfer-csv.test.ts` sürümlü biçim, alıntılı satır sonu, ondalık, yinelenen SKU, harici medya adresi ve CSV formül korumasını kapsar. `packages/catalog/tests/transfer.test.ts` gerçek PostgreSQL üzerinde iki ürünlü kısmi aktarım, referans hatası sonrası devam, aynı dosyanın tekrarında stok hareketinin çoğalmaması, yetkisiz/yanlış/süresi dolmuş indirme ve özel dosya sınırını denetler. Genel lint, tip, üretim derleme ve test sonuçları `test/final.md` içinde izlenir.
