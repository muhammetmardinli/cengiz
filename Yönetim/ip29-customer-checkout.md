# IP-29 — Müşteri sepeti, checkout ve sonuç ekranları

9 Kasım 2026. **Yerel uygulama doğrulandı; gerçek PayTR sandbox kabulü açık.**

## Kullanım

- `/sepet`: gerçek satırlar, adet değiştirme/silme, kupon, güncel fiyat ve stok uyarıları, KDV dahil tutarlar. Girişte misafir ve üye sepetleri bir kez birleştirilir; stok nedeniyle azaltılan adetler açıklanır.
- `/odeme`: misafir veya üye, e-posta, teslimat telefonu, kayıtlı/yeni adres, sunucuda uygun kargo hesabı, aynı/farklı fatura adresi ve kurumsal fatura alanları. Telefon doğrulaması ve zorunlu üyelik yoktur.
- Son kontrolde ön bilgilendirme ve mesafeli satış sözleşmesi ayrı teyit edilir. KVKK aydınlatması gösterim kaydıdır. Pazarlama izni ayrı ve başlangıçta kapalıdır; ölçüm mevcut izin sözleşmesini kullanır.
- Adres/fatura ve teklif sunucuda tutulur. Sayfa yenilendiğinde sahip olunan sepetin taslağı geri yüklenir; onay kutuları tekrar teyit ister. İstek sırasında bağlantı kesilirse yalnız teklif UUID'si oturum depolamasına yazılır; kişisel bilgiler URL veya tarayıcı depolamasına konmaz. Aynı teklifin durumunu sorgulamak ikinci sipariş oluşturmaz.
- `/odeme/sonuc?siparis=...`: bekliyor, doğrulanmış ödeme, kesin başarısızlık, inceleme veya tamamlanmış iade. İptal edilmiş sipariş ayrıca açıklanır; geçmiş iade tekrar bekleyen ödemeye dönüşmez. URL'deki durum yazısı ödeme kanıtı değildir. Kart formu mağazada bulunmaz; yalnız doğrulanmış PayTR alan adı iframe/yeni sekme bağlantısı açılır.
- Başarısız işlem güncel stok/fiyatlarla sepete geri alınabilir. Belirsiz/incelemedeki işlem için tekrar tahsilat açılmaz. Misafir takip yetkisi kısa süreli HttpOnly oturumla verilir; sonradan güvenli e-posta bağlantısıyla erişilebilir.
- Siparişte iletişim, fatura, fiyat/kargo ve gösterilen metinlerin kopyaları korunur. Yönetim sipariş ekranında fatura/iletişim bilgileri görünür. Müşteri siparişi, yönetim, paket/gönderi ve iade servisleri aynı sipariş/satır kimliklerini kullanır.

## İşlem ve erişim sınırları

Üye kimliği doğrulanmış müşteri oturumundan, misafir sahipliği HttpOnly rastgele sepet belirtecinden alınır. İstemciden müşteri kimliği, fiyat, indirim, kargo tutarı, toplam veya Ödendi kararı kabul edilmez. Sonuç/ödeme oturumu ayrıca siparişe bağlı imzalı yetki ya da doğrulanmış üyelik ister; yalnız UUID bilmek erişim vermez. Üye siparişi misafir imzalı bağlantısına dönüşmez.

Sepet değişiklikleri sürüm ve mağaza/kayıt kilidiyle kontrol edilir. Başlamış checkout sırasında sepet değişmez; iki teklif aynı sepet için iki aktif ödeme niyeti oluşturamaz. Rezervasyonlar teklifin dondurulmuş satırlarından alınır. Aynı teklif sabit idempotency anahtarıyla aynı siparişe, aynı sipariş aynı ödeme oturumuna gider. Siparişe dönmüş veya süresi dolmuş sepetten sonra aynı tarayıcı yeni bir aktif sepet açabilir.

Fiyat, ürün durumu, stok, kargo ayar sürümü ve yürürlükteki metinler tekrar kontrol edilir. Kampanya rezervasyonu, gösterilen teklifin tüm parasal alanlarıyla kilit altında karşılaştırılır; indirim değiştiğinde eski tutarla sipariş oluşmaz, stok bırakılır. İlk sipariş kampanyası uygunluğu istemci beyanından alınmaz. Para hesabı ve gösterimi küçük birim dizeleri/tam sayı üzerinden yapılır.

Başarılı/başarısız sağlayıcı dönüşleri aynı sonuç adresine gelir. Ödendi yalnız doğrulanan sunucu ödeme kaydından gösterilir. Yanlış callback hash'i reddedilir; stok süresi bittikten sonra gelen tahsilat incelemeye alınır. Kesin ödeme alanı oluşturma reddinde rezervasyon bırakılır; sonucu belirsiz kesintide yeniden tahsilat açılmaz. Canlı ödeme bu yerel sürümde açılmadı; bağlantı yalnız `paytr/test` olduğunda kullanılır.

Ölçüm izni yoksa görüntüleme/ekleme olayı yazılmaz; izin tekliften sonra geri çekilmişse sipariş ölçümü de kapatılır. Katalog/ürün/sepet görüntüleme ve sepete ekleme istemcide, teklif ve ödeme başlangıcı sunucuda kaydedilir. Doğrulanmış satın alma hunisi, sipariş isteğinde izinli olan ve sunucuda ödenmiş bulunan siparişlerden sayılır. Yönetim → Raporlar → Operasyon hunisi olay adetlerini gösterir; tekil ziyaretçi ya da dönüşüm oranı iddiası taşımaz. Finansal satış/iade raporu ayrı kalır ve tüm doğrulanmış işlemleri kullanır.

## Şema ve doğrulama

`0025_typical_groot.sql` geliştirme/test veritabanına uygulandı: sepet kuponu, bildirim, başarısız siparişten geri alma kimliği ve satırın görülen fiyatı; misafir belirteci benzersizliği yalnız aktif sepete uygulanır. Mevcut kayıtlar silinmedi. `npm.cmd run db:verify` geçti.

| Kontrol | Sonuç |
| --- | --- |
| `storefront-db.test.ts` | 11/11; ana test ve 10 gerçek PostgreSQL senaryosu |
| Eski checkout/kargo/iade/mali belge ve promosyon DB regresyonları | 2/2; önceki birleşik koşu 12/12, son iade durumu senaryosu ayrıca doğrulandı |
| Web etkileşim testleri | 22/22; son ilgili mağaza grubu ayrıca 6/6 |
| Web/checkout/promosyon tip kontrolü; DB tip kontrolü | Geçti |
| Web/checkout/promosyon/DB/içerik lint; son hesap düzenlemesi | Geçti |
| Üretim build | `npm.cmd run build -w @cengiz/web -- --webpack` geçti |
| Gerçek mağaza HTTP | 22 sayfa; sepet/checkout/sonuç, özel erişim, Origin reddi, yanıltıcı başarı URL'si, robots/sitemap geçti |
| Tasarım önizleme HTTP | 37 ekran, 24 yerel görsel, 2 CSS geçti |
| Üretim sağlık kontrolü | Ana sayfa ve `/api/health` geçti |

Son iade/iptal durumu düzenlemesinden sonra üretim derlemesi, üç satın alma arayüz testi ve 11 IP-29 DB kontrolü tekrar geçti. Son üretim sunucusu üzerinden 22 gerçek mağaza sayfası, sağlık kontrolü ve 37 ekran/24 görsellik önizleme yeniden doğrulandı; site `127.0.0.1:3000` üzerinde açık bırakıldı.

DB senaryoları: iki sekme/eski sürüm, değişen fiyat, kesin kupon hesabı ve sonradan değişen kampanya, taslak geri yükleme ve sahiplik, ayrı metin/izin kayıtları, misafir ve üye satın alma, tek sipariş/tek ödeme oturumu, yanlış/tekrarlı/geç callback, eski rezervasyon, başarısız siparişi bir kez geri alma, aynı kayıtta admin/kargo/müşteri iadesi, yetkili huni ve finansal veri ayrımı, kesin sağlayıcı reddi, ölçüm izninin geri çekilmesi ve tamamlanmış iadenin bekleme durumuna dönmemesi. İzole `ip29-<UUID>` test mağazaları temizlendi; gerçek mağazaya örnek ürün/sipariş eklenmedi.

## Açık dış kanıtlar

Yerel mağazada `paymentReady=false` ve yayımlanmış ürün sayısı 0. Bu nedenle gerçek PayTR hesabıyla kart/3D Secure sandbox işlemi yapılmadı. DB testlerinde gerçek PayTR adaptörü kontrollü HTTP yanıtları ve test anahtarıyla imzalı bildirimler kullandı; bu gerçek sağlayıcı kabulü sayılmaz. H02/H06 ve IP-31 kapsamında test hesabı, erişilebilir callback ve gerçek sağlayıcı sonuç kanıtı gerekir. Üretim proxy'sinde güvenilir istemci IP'si ayrıca yapılandırılmalıdır; rastgele istemci başlıkları kabul edilmez.

Tarayıcı bağlantısı kullanılabilir tarayıcı döndürmediğinden ekran görüntüsü/mobil/gerçek sağlayıcı iframe incelemesi yapılmadı. Kullanıcı görsel kabulü ve IP-30 bütünsel matris açıktır. Örnek ürünlerle tasarımı incelemek için `/magaza-tasarim/odeme` korunmuştur.
