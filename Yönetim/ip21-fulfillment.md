# IP-21 — Hazırlama, paket, gönderi ve takip

## Tamamlanan kapsam (4 Kasım 2026)

- `fulfillment_packages`, `fulfillment_package_items` ve `shipments` mağaza kapsamlı migration 0019 ile eklendi; kısmi gönderi durum alanı migration 0020 ile genişletildi.
- Hazırlama yalnız PayTR/sağlayıcı tarafından doğrulanıp `paid` olmuş ve iptal edilmemiş siparişte başlayabilir. Yönetici ödeme durumunu elle `paid` yapamaz.
- Paket satır/adetleri sipariş satırlarına bağlıdır. Bütün etkin paketlerdeki toplam, sipariş adedini aşamaz; iptal paket adedi yeniden kullanılabilir ve komutlar tekrar güvenlidir.
- Taslak → hazır → gönderildi → teslim edildi/teslimat sorunu geçişleri izinli servislerle yürür. Paket, gönderi ve durum olayları sipariş zaman çizelgesine yazılır.
- Kısmi paket/gönderi siparişte `partially_shipped`; tamamı gönderildiğinde `shipped`; tamamı teslim edildiğinde `delivered`; herhangi bir sorun olduğunda `issue` üretir.
- Mevcut H03 yöntemi açıkça manuel süreçtir. Bağlantılar ekranında taşıyıcı adı olmadan gönderi kaydı açılamaz. Manuel kayıtta takip kodu ile HTTPS bağlantısı birlikte girilir ve `operator` doğrulama düzeyiyle gösterilir.
- Manuel adaptör otomatik etiket, taşıyıcı API takibi veya iptal yeteneği varmış gibi davranmaz. Yönetim ekranı bu sınırı açıkça gösterir; otomatik etiket düğmesi sunmaz.
- Sipariş ayrıntısı hazırlama başlatma, çoklu paket, kalan adet koruması, paketi hazır/iptal etme, manuel gönderi, teslimat ve sorun işlemlerini gerçek kayıtlara bağlar.

## Doğrulama

- Gerçek PostgreSQL testi ödenmiş siparişten paket oluşturma, aynı komut tekrarı, fazla adet reddi, hazır durumu, manuel takipli gönderi, teslimat sorunu ve son teslimi doğruladı.
- Aynı test ödeme callback'inden başlayan ödeme → paket → gönderi zincirinde son sipariş durumunu `fulfilled`/`delivered` olarak doğruladı.
- Checkout DB testi 1/1, entegrasyon sözleşme testleri 6/6, ilgili typecheck ve lint kontrolleri geçti.

## İşletim sınırı

Gerçek taşıyıcı API/etiket yeteneği seçilmediği için bu sürüm onaylı manuel süreçtir. Operatörün girdiği takip bağlantısı sistem tarafından taşıyıcı API'sinden doğrulanmış sayılmaz. Sonradan seçilecek taşıyıcı adaptörü aynı paket/gönderi tablolarına `provider` yöntemi ve gerçek yetenek kanıtıyla bağlanacaktır.
