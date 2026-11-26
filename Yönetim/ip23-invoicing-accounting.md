# IP-23 — Fatura ve muhasebe süreci

## Tamamlanan uygulama altyapısı (4 Kasım 2026)

- `invoice_documents` satış faturası, iade belgesi ve iptal belgesini; süreç, durum, belge numarası/tarihi, dış referans, tutar, vergi ve sipariş/iade bağlantısıyla saklar.
- Yeni kayıt `manual_external_unverified / external_process` açılır ve açıkça e-belge üretmez. Belge ancak operatör “onaylı dış süreçte gerçekten düzenlendi” beyanı, belge numarası, tarih ve dış referans verdiğinde `issued / manual_external_approved` olur.
- Satış belgesi tutar/vergi bilgisini değişmez sipariş satır ve kargo vergisi görüntüsünden; iade belgesi yalnız başarılı parasal iadeden ve onun adet bazlı vergi dağılımından alır.
- Düzenlenmiş belgenin PDF'si mağazaya bağlı özel depoya yüklenir. Yükleme `finance.manage`, indirme `finance.read` ister; yanıt özel/no-store ve ek dosya olarak verilir. Dosya referansı API liste yanıtında açıklanmaz.
- Muhasebe CSV'si `finance.read` ile korunur. Alanları `record_type, record_id, order_id, occurred_at, kind, status, direction, currency, amount_minor, tax_minor, source, external_reference, document_number` olarak sabittir; formül enjeksiyonu korunur. Tahsilat/iade hareketi ile mali belge ayrı satır türleridir.
- Yönetim ekranı sipariş özetine “fatura” demez; dış süreç sınırını gösterir. Gereksiz T.C. kimlik/vergi numarası alanı zorunlu tutulmaz.
- `finance.manage` ayrı yetki olarak eklendi; owner varsayılan, admin için isteğe bağlıdır.

## Doğrulama

- Gerçek PostgreSQL testinde satış belgesi siparişe bağlandı, düzenlenmeden önce `external_process` kaldı, onaylı dış referansla `issued` oldu.
- 12.000 kuruşluk başarılı kısmi iadeden 12.000 kuruş tutarlı iade belgesi oluşturuldu; vergi orijinal sipariş dağılımından geldi.
- Korunan muhasebe CSV başlıkları ve finans/mali belge ayrımı test edildi.
- Özel PDF depolama; var olan içerik türü, imza, bütünlük ve mağaza erişimi denetimli `FileStorage` sözleşmesini kullanır.

## Açık işletme kararı (H05)

İşletmenin e-fatura/e-arşiv sağlayıcısı, belge düzenleme sorumlusu, iptal/iade belgesi yöntemi ve mali müşavir onayı henüz verilmedi. Bu nedenle sistem gerçek e-belge üretildiğini iddia etmez; sağlayıcı API testi ve örnek satış + kısmi iade belgesinin uzman kontrolü tamamlanana kadar IP-23'ün işletme kabulü **H05 nedeniyle engellidir**. Karar geldiğinde mevcut `provider` süreç alanına adaptör bağlanacak veya onaylı manuel süreç sahibi dokümana eklenecektir.
