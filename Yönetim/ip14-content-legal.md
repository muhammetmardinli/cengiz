# IP-14 — İçerik, sözleşme sürümleri ve izin temeli

## Yönetim akışı

`/yonetim/icerik` yalnızca `content.publish` yetkili, MFA güvenceli personel oturumuyla açılır. Kurumsal sayfa veya sabit türde hukuki metin oluşturulur. Başlık ve düz metin taslak olarak kaydedilir. Taslak değişiklikleri yayındaki sürümü değiştirmez. Yetkili, metni inceleyip yayınladığında tarih, yayınlayan kullanıcı, metin SHA-256 özeti ve artan sürüm numarası değişmez `content_revisions` kaydına yazılır. Gelecek yürürlük tarihi API sözleşmesinde desteklenir; müşteri ve checkout yalnızca yürürlüğe girmiş son sürümü okur. Gerçek hukuki içerik otomatik üretilmez.

Sayfa menüsü yalnızca yayınlanmış kurumsal sayfaya bağlanabilir; harici URL veya keyfi rota alınmaz. Menü bağlantısı ayrı açılır/kapatılır ve sıra numarası yönetilir. Yayındaki sayfa `/sayfa/{url-parcasi}` adresinde güvenli düz metin olarak gösterilir. Müşteri mağazasının gerçek menü ve tema yerleşimi IP-26/27'de bağlanacak.

Editör HTML çalıştırmaz. Sunucu `script`, `style`, `iframe` ve diğer HTML etiketlerini temizler; `javascript:`, `data:`, `vbscript:` ve düz `http:` bağlantılarını reddeder. React metni HTML olarak yorumlamaz. İçerikte tıklanabilir bağlantı ve zengin HTML bulunmaz; bu bilinçli düz metin sınırıdır.

## Checkout ve izin sözleşmesi

`contentRuntime().snapshotForCheckout(checkoutRef, keys)` sunucu içi adaptördür. IP-18 checkout uygulaması bu çağrıyla yürürlükteki `preliminary_information` ve `distance_contract` metinlerinin başlık, tam metin, revizyon kimliği ve özetini `checkout_text_snapshots` tablosuna kopyalayacak. Aynı checkout ve metin türü için tekrar çağrı eski kopyayı döndürür. Yeni yayın eski checkout kopyasına dokunmaz. Bu yöntem henüz açık API olarak sunulmaz; checkout kimliği ve oturum bağı IP-18'de eklenecek.

`recordConsent` ayrı amaç ve kanal kararlarını ekleme kayıtları halinde tutar: `disclosure` yalnızca gösterim, `contract` açık teyit/ret/geri çekme, `marketing`, `analytics` ve `cookies` ayrı kabul/ret/geri çekme. Kabul veya gösterim, ilgili hukuki metin revizyonu ile bağlanır; ret/geri çekme metin yayınlanmasa da kaydedilebilir. Pazarlama/analitik/çerez reddi checkout metin kopyasını engellemez. `subjectRef`, `checkoutRef` ve `evidenceRef` gelecekte kimlik, sipariş ve olay kanıtına bağlanacaktır. Bu adaptörler yalnızca güvenilen sunucu kodu için kullanılabilir; istemcinin istediği `subjectRef` ile doğrudan açık kayıt endpoint'i yoktur.

`privacy_requests` kişi referansı ve başvuru referansını tutar; saklama süresi, silme/anonimleştirme ve hak talebi operasyonu müşteri kimliği ile sipariş veri modeli kurulunca tamamlanacak. Canlı satış öncesi işletmeye özel hukuki metin, şirket bilgileri, sağlayıcı veri akışları ve saklama politikası uzman tarafından doğrulanmalıdır.

## Doğrulama

`0010_whole_jubilee.sql` geliştirme ve test veritabanlarına uygulandı. Uygulama rolü revizyon, checkout kopyası ve izin kararında güncelleme/silme yetkisi almaz. Birim testleri zararlı işaretlemeyi, yanlış bağlantıyı ve amaç ayrımını; gerçek PostgreSQL testi yeni yayın ile eski checkout kopyasının ayrışmasını, ret kaydını ve yanlış menü hedefini denetler. Üretim HTTP testi yönetim sayfası/API erişim sınırlarını ve yayınlanmamış sayfanın 404 olduğunu denetler. Kullanıcı arayüzünün elle incelemesi henüz alınmadı.

İçerik ve izin ayrımında proje kararlarının dayanakları: [Ticaret Bakanlığı mesafeli sözleşmeler bilgilendirmesi](https://tuketici.ticaret.gov.tr/yayinlar/tuketici-bilgi-rehberi/mesafeli-sozlesmeler-hakkinda-bilgilendirme), [KVKK çerez rehberi](https://www.kvkk.gov.tr/Icerik/7353/Cerez-Uygulamalari-Hakkinda-Rehber). Bu kayıtlar işletmeye özel hukuki görüş veya onaylı metin yerine geçmez.
