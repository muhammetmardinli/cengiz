# IP-09 — Ürün, fiyat ve varyant yönetimi

**Tarih:** 1 Kasım 2026. Ortak sözleşmeler ve sunucu `packages/catalog`, ekranlar `apps/web/src/components/catalog` altındadır. `0005_nappy_husk` ürün, varyant, fiyat, vergi sınıfı ve geçmiş URL tablolarını ekler. Geliştirme/test DB'lerine uygulandı; mevcut hesap ve mağaza ayarları değişmedi.

## Kullanım

`/yonetim/urunler` gerçek veritabanından 25/50 kayıt yükler. Ürün adı/marka/SKU/barkod araması, durum, KDV dahil fiyat aralığı ve ad/güncelleme/fiyat sıralaması sunucudadır. Eşit sıralamada ürün kimliği kararlı ikinci anahtardır. Filtre ve sayfa URL'de taşınır; düzenlemeden listeye dönüş bu bağlamı korur. Sayfadaki tüm katalog istemciye indirilmez. Fiyat filtresi ürünün etkin varyant fiyat aralığıyla kesişimi arar; pasif ve kaldırılmış satırlar aralığa dahil değildir.

Ürün ekle/düzenle: ad, URL parçası, açıklama, marka, etiketler, SEO alanları, KDV oranı, SKU/barkod, satış/karşılaştırma fiyatı ve gram/milimetre fiziksel alanları kaydedilir. Yeni üründe KDV oranı boş gelir; işletmenin belirlemesi gerekir. Bir oran tavsiye edilmez. Para girişi `1234,56` veya `1.234,56`; API kesin kuruş string'i, DB bigint kullanır. Üst sınır 999.999.999.999 kuruştur. Karşılaştırma fiyatı varsa satış fiyatından büyüktür. Boş maliyet bilinmiyor anlamında null'dır.

Seçenek ad/değerleri dinamiktir: en fazla 3 seçenek, seçenek başına 20 değer ve 100 birleşim. Oluşturmadan önce sayı gösterilir. Aynı birleşimin mevcut satırı korunur; kaldırılacak satırlar için onay istenir. Seçeneksiz üründe backend yine tek satılabilir birim tutar. Seçenek taslağı değişip birleşimler oluşturulmadıysa kaydetme açıklayıcı hata verir.

Açıklamada paragraf, `**kalın**` ve `- liste` desteklenir; HTML/JS yorumlanmaz. İçerik önizlemesi müşteri vitrini değildir. Kaydetme hatasında form değerleri kalır, alan hataları ve odaklanabilir özet gösterilir. Taslak kalıcı tarayıcı deposuna yazılmaz. Bağlantıyla ayrılma/pencere kapanması uyarısı vardır; tarayıcı Geri hareketinde tam taslak koruması bu paketin kanıtı değildir.

## Durum, çoğaltma ve geçmiş

Yeni kayıt ve çoğaltma taslaktır. Çoğaltmada yeni URL/SKU gerekir; yeni ürün ve varyant kimlikleri oluşturulur, stok/medya/satış geçmişi kopyalanmaz. Kaynak sürümü değişmişse kopyalama reddedilir. Oluşturma formunun sabit UUID'si, sonucu belirsiz bir isteği tekrar gönderince ikinci ürün oluşmasını engeller; çakışmada liste kontrol edilmelidir.

Güncelleme ve durum değişimi beklenen ürün sürümünü ister; iki eşzamanlı eski sürüm yazmasından biri 409 alır. Mağaza kilidi ekip yetkisi değişimiyle de ortaktır. Arşivleme ve taslağa alma silme yapmaz. Kaldırılan varyant pasifleştirilir; kimliği, SKU'su ve son fiyat kaydı tutulur. Aynı mağazada SKU büyük harfe normalize edilir ve kaldırılmış satır dahil benzersizdir. Eski URL'ler ürüne ayrılmış kalır; başka üründe yeniden kullanılamaz. Müşteri URL yönlendirmesi vitrin paketinde bağlanır.

Uygulama rolünün katalog tablolarında DELETE izni yoktur. Sipariş modeli bu pakette yoktur; ileride sipariş satırları tarihsel kopya tutacak, ürünün güncel fiyatından yeniden hesaplanmayacaktır. Bu tablolar fiyat geçmişi defteri değildir; kaldırılmış varyantın son fiyatı korunur.

## Yayın ve sonraki paket sınırı

Yayın geçişi sunucuda açıklama, pozitif fiyatlı en az bir etkin satır ve hazır kapak ister. Görsel hizmetinin `CatalogMediaGateway.hasReadyCover` sözleşmesi, aynı transaction içinde mağaza/ürün sahipliği ve işlenmiş kapak kontrolü içindir. **IP-10 henüz bağlanmadığı için gerçek yerel uygulamada yayın engellidir.** Form bu nedeni gösterir; taslak kaydı müşteriye yayın gibi sunulmaz. Hazır-kapak koşulunun olumlu dalı yalnız sentetik test adaptörüyle sınanır; gerçek görsel işleme kanıtı değildir. Yayındaki ürünü geçersiz hale getiren düzenleme de reddedilir.

Görsel/kapak ve galeri IP-10; kategori/koleksiyon IP-11; gerçek stok ve hareketler IP-12; CSV IP-13; müşteri vitrini IP-26/27 kapsamındadır. Liste/form bu alanları bağlanmadı gösterir, sahte stok sıfırı veya çalışan yükleme düğmesi sunmaz. Liste toplu işlem ve dışa aktarma henüz eklenmedi.

## Yetki, veri sınırı ve test

Okuma `products.read`, yazma `products.write`, maliyet okuma/yazma ayrıca `cost.read` ister. Maliyet yetkisiz DTO, HTML/RSC ve API'den çıkarılır. Yetkisiz maliyet yazımı reddedilir; maliyet gönderilmeyen normal düzenleme mevcut değeri korur. Audit ürün kimliği, eylem, sürüm ve satır sayısı gibi özet tutar; maliyet içermez. POST aynı Origin'i, tam MFA oturumunu ve mağaza bağlamını ister; gövde 200.000 byte ile sınırlıdır.

Mağaza + ürün/varyant/vergi sınıfı bileşik foreign key'leri yanlış mağazaya bağlamayı engeller. Fiyat, vergi ve fiziksel alan sınırları DB'de de bulunur. Liste ve ayrıntı tek repeatable-read snapshot'tan gelir. Özel bilgiler loga yazılmaz; beklenmedik hata güvenli kodla döner.

`npm.cmd run check` ortak kontrolleri ve DB gerektirmeyen katalog/React testlerini içerir. `npm.cmd run catalog:test` gerçek yerel test PostgreSQL'inde geçici kayıtlarla çalışır; sonunda kendi mağaza/kullanıcı/ürün kayıtlarını temizler. `npm.cmd run admin:test` son üretim build'i üzerinde gerçek HTTP/oturum ve maliyet sızıntısı kontrolüdür. Sonuçlar [test kaydındadır](../test/final.md).

Uygulama içi Browser listesi boş olduğundan otomatik gerçek tarayıcı görsel/klavye matrisi çalıştırılamadı. DOM ve üretim HTTP kontrolleri bunun yerine geçirilmez; IP-07'nin açık matrisi korunur.
