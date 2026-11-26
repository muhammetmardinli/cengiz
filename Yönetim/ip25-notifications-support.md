# IP-25 — İşlemsel bildirim ve yönetici destek akışı

## Yerel uygulama (4 Kasım 2026)

- Sipariş oluşturma, ödeme onayı/hatası, gönderi, teslim, iade talebi ve kesinleşmiş para iadesi olayları worker tarafından müşteri profiline bağlı adrese kuyruklanır. Olay kimliği tekilleştirme anahtarıdır. Geçiş öncesi olaylar geçmiş müşterilere toplu posta gitmemesi için işlenmiş sayılır. Alıcısı olmayan olay `skipped` kalır.
- Kuyruk şifreli istek, teslim kaydı ve sınırlı tekrar deneme kullanır. İşlem kaydı posta arızasında geri alınmaz. Yeni bildirimler en fazla 20 olay/10 saniye kuyruklanır. Yerel e-posta şablonları mağaza adını içerir; gerçek gönderen alan adı H04/IP-31 ile kurulmalıdır.
- `/yonetim/destek` talep açma, iç not, müşteri yanıtı, teslim/hata durumu, çözme ve yeniden açma sunar. Yanıt DB ve kuyrukta aynı işlemde açılır; `answered` yalnız kuyruk teslimi doğrulayınca görünür. Teslim edilmemiş yanıt varken çözüm kapatılmaz. Talep başına günlük 10 yanıt sınırı vardır. Sipariş ilişkisi müşteri profiliyle doğrulanır.
- Hak talebi müşteri profiline bağlanır; sınırlı JSON veri çıktısı `customers.export` izniyle alınır ve denetlenir. Pazarlama izni geri çekme kararı eklenir. Siparişi veya destek geçmişi olmayan misafir profil adresleri silinip profil anonimleştirilebilir; diğer durumlar manuel incelemeye döner. İşlem denetim kaydı bırakır.
- Bildirim zili açık destek ve hak talepleri ile başarısız e-postaları gösterir. Okundu kaydı personel bazındadır; talep çözümü ayrı tutulur. Ürün/müşteri/sipariş genel araması yetkiye göre sonuç verir.
- Yönetici iade, gönderi, ödeme, para iadesi, mutabakat, fatura ve medya menüleri gerçek kayıtları listeler. İlgili siparişe geçiş bulunur. Müşteri kartları gerçek sipariş sayısı ve finans izni varsa tahsilat eksi iadeyi gösterir.

## Doğrulama ve açık bağlantılar

- Migration 0022/0023 geliştirme ve test PostgreSQL üzerinde uygulandı. Worker PostgreSQL testleri 9/9, yönetici erişim testleri 13/13, müşteri DB testi geçti. Web/worker tip ve lint kontrolleri geçti.
- Müşteri destek talebi oluşturma ekranı IP-28 müşteri arayüzüyle açılacak. PayTR gerçek ödeme olayları için H02, gerçek posta göndereni için H04 gerekir. Yerel posta yakalayıcı üretim gönderimi yapmaz.
