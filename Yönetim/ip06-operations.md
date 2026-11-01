# IP-06 — Worker ve yerel entegrasyon işletimi

1 Kasım 2026. Kapsam: PostgreSQL outbox, ayrı Node worker, yerel e-posta yakalama ve sağlayıcı/dosya sözleşmeleri. Gerçek e-posta, ödeme veya kargo sağlayıcısı bağlanmadı.

## Kurulum ve çalıştırma

```powershell
npm.cmd run worker:setup
npm.cmd run dev
```

İkinci terminalde `npm.cmd run worker` çalıştırılır. Kurulum mevcut sahip hesabına/parolasına/MFA ayarına dokunmaz. `worker:setup`, eksik entegrasyon anahtarını korunan `.env.local` içine üretir, geliştirme/test migration ve izinlerini uygular, iki veritabanında `cengiz_jobs` kuyruğunu migration rolüyle kurar. Uygulama ve worker, tablo oluşturma yetkisi bulunmayan `cengiz_app` rolüyle çalışır. Kuyruk kurulumu migration yetkisi gerektirir; web/worker başlangıcında otomatik migration yapılmaz.

`INTEGRATIONS_MODE=local` ve yerel `APP_ORIGIN` zorunludur. `INTEGRATION_ENCRYPTION_KEY` 32 baytlık ayrı bir anahtardır; yeniden üretmek bekleyen eski talepleri okunamaz yapar. Anahtar, DB ve özel posta/dosya verileri birlikte korunarak yedeklenmelidir. Git'e veya istemci paketine eklenmez. `AUTH_SECRET` değiştirilmez.

## İşlem ve tekilleştirme sınırı

`createPublisher().enqueueMail(tx, ...)`, çağıranın Drizzle transaction'ında şifreli `integration_requests`, durum/ilişki kimlikli `integration_outbox` ve pg-boss işini birlikte yazar. Ana kayıt geri alındığında üçü de geri alınır. Aynı mağaza/tür/komut anahtarı aynı içeriği yeniden kuyruğa eklemez; farklı içerikle tekrar kullanım `IDEMPOTENCY_CONFLICT` döndürür. İçerik imzası HMAC'tir; hassas bağlantı/alıcı adı AES-256-GCM ile şifrelenir ve mağaza/talep bağlamına bağlanır. Kuyruk yükü yalnız olay, mağaza, ilişki kimliği ve sürümdür.

Staff daveti ve audit kaydı bu transaction'a bağlıdır. Better Auth parola kurtarma token'ını kendi işleminde oluşturur; gönderici callback'i şifreli talep/outbox/işi ikinci bir atomik transaction'da yazar. Better Auth token işlemiyle tek bir transaction olduğu iddia edilmez. Token oluşturulup kuyruk yazımı başarısız olursa kullanıcı süre/oran sınırları içinde yeni kurtarma isteği yapar; dış sağlayıcı kesintisi ise zaten kaydedilen işi kaybettirmez.

Worker dış çağrı boyunca ticari satır kilidi tutmaz. Teslim sonrası kısa transaction, kuyruğun etkin deneme numarasını kilitleyerek doğrular; tekil `integration_effects`, outbox teslim durumu ve iş tamamlama birlikte kaydedilir. Eski deneme yeniden sahiplenilen işi tamamlayamaz. Yerel dosya sağlayıcısı olay kimliğiyle aynı tam dosyayı değişmez olarak oluşturur; aynı anahtarla farklı içerik kabul etmez. Dosya yazıldıktan sonra süreç ölse bile yeniden deneme ikinci bir ileti üretmez.

Bu güvence mevcut yerel sağlayıcı içindir. Uzak sağlayıcıdaki yan etkiyi yalnız DB tekilliği korumaz. Gelecek adaptör sağlayıcı idempotency anahtarı veya belirsiz sonucu sorgulayarak uzlaştırma kullanmalıdır. Worker henüz uzak posta adaptörünü kabul etmez. Ödeme/kargo arayüzleri tanımlıdır; yapılandırılmayan sağlayıcılar `NOT_CONFIGURED` döndürür. Sahte tahsilat, iade veya kargo başarısı yoktur.

## Yeniden deneme ve gözlem

Üretim adayı yerel varsayılan: ilk deneme + en fazla 3 tekrar, 5 saniye başlangıç beklemesi, üstel geri çekilme ve 60 saniye üst sınır; 120 saniye iş süresi, 30 saniye heartbeat eşiği, 5 saniye heartbeat yenileme. Ayrı worker tek işi aynı anda işler. pg-boss gözetimi kaybedilen denemeyi yeniden sahiplenir. Tamamlanan kuyruk kayıtları için bir günlük saklama ayarı kullanılır; kalıcı outbox sonucu kuyruk temizliğiyle silinmez.

`pending → processing → delivered` normal akıştır. Geçici hata limit sonunda `failed`, güvenli otomatik tekrar yapılamayan hata `review` olur. Worker final lease hatalarını en geç sonraki durum eşitlemesinde (5 saniyelik aralık) outbox'a yansıtır. Günlükler yalnız izinli olay/durum/hata kodları ve UUID ilişki kimliklerini içerir; mail içeriği, token, alıcı, parola, ham hata ve SQL yazılmaz.

```powershell
npm.cmd run worker:status
npm.cmd run mailbox
npm.cmd run worker:probe
npm.cmd run worker:retry -- OLAY_UUID
```

`worker:probe`, `example.invalid` alıcılı sentetik yerel iletiyi sabit komut anahtarıyla bir kez üretir. `worker:status` son 25 olayın durumunu; `mailbox` maskeli alıcı ve yerel klasörü gösterir. İleti HTML/JSON dosyaları `local-data/mailbox` altında korunan ve Git dışında kalan dosyalardır. Bağlantıyı açmak için ilgili HTML dosyası Dosya Gezgini'nden açılır. Gerçek alıcıya ağ üzerinden gönderim yapılmaz. Eski IP-05 `local-data/auth-mail` kayıtları geçiş öncesi yakalamalardır; yeni mesajlar yeni posta kutusundadır.

`worker:retry` yalnız yapılandırılmış mağazanın `failed` outbox ve halen `failed` kuyruk kaydı için izinlidir. Kuyruk/durum değişimi ve audit aynı transaction'dadır. `review` otomatik tekrar edilmez; neden düzeltilip güvenli uzlaştırma kararı verilmelidir. Başarısız işin kuyruk kaydı temizlendiyse bu komut sessiz başarı dönmez. Üretim alarm/retention ekranları ve operasyon erişim akışları sonraki paketlerin konusudur; bu CLI yalnız yerel geliştirme içindir.

## Dosya sözleşmesi

`localFileStorage` HTTP uç noktası değildir. Genel ve özel dosyalar ayrı dizinlerdedir; anahtar `visibility/storeUUID/objectUUID/vN.bin` biçimindedir. Kullanıcı dosya adı veya serbest yol kabul edilmez. Sürüm değişmezdir, içerik boyu ve SHA-256 doğrulanır. Mağaza eşleşmesi ve özel dosya yetkisi okumada zorunludur. Dizin bileşenlerinde ve dosyada symlink reddedilir. Kalıcı kök, uygulamanın korunan `local-data/storage` dizinidir.

Üst sınır 10.000.000 bayt; JPEG/PNG/WebP ve yalnız özel alanda PDF kabul edilir. MIME ve başlangıç imzası kontrol edilir; SVG, HTML, genel PDF ve yol kaçışı kabul edilmez. Bu, tam görsel çözümleme/zararlı içerik taraması değildir. Ürün yükleme uçları, görsel yeniden kodlama, EXIF temizliği, kota ve thumbnail hattı IP-10'dadır. Özel dosya public web dizinine veya Next build dizinine yazılmaz.

## Doğrulama

`npm.cmd run worker:test`, gerçek `cengiz_test` üzerinde rastgele ve sonunda silinen `ip06_*` kuyruk şeması kullanır. Sentetik mağaza/davetler temizlenir; gerçek sahip hesabına dokunulmaz. Ayrı child worker, dosya yazımı sonrasında DB teslim kaydı öncesinde bekletilir; heartbeat yenilemesi gözlenip yalnız testin oluşturduğu süreç zorla kapatılır. Yeniden başlayan worker aynı işi alır, tek dosya çifti ve tek teslim etkisi korunur. Ayrıca transaction geri alma, 20 eşzamanlı komut, içerik çakışması, davet sırasında posta kesintisi, sınırlı tekrar, son hata ve kontrollü kurtarma sınanır.

`npm.cmd run test -w @cengiz/integrations`, şifreleme/bağlam bozma, log maskeleme, eşzamanlı değişmez yazma, dosya yetki/boyut/tür/sürüm ve yapılandırılmayan sağlayıcıları sınar. Test sonuçları [test/final.md](../test/final.md) içinde kaydedilir. Hostingde süreç kurtarma veya gerçek uzak sağlayıcı teslimi bu testlerin sonucu değildir.

Uygulanan pg-boss sürümü 12.38.0'dır. API dayanakları: [worker sözleşmesi](https://github.com/timgit/pg-boss/blob/master/docs/api/workers.md), [iş/deneme API'si](https://github.com/timgit/pg-boss/blob/master/docs/api/jobs.md) ve depodaki kilitli sürümün kaynak kodu.
