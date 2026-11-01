# work-packages.md — Yerel geliştirme iş paketleri

| Alan | Değer |
| --- | --- |
| Sürüm / tarih | 1.6 — 1 Kasım 2026 |
| Geliştirme biçimi | Kullanıcının bilgisayarı, VS Code ve ChatGPT ajanı; sırayla verilen sınırları belirli görevler |
| Kapsam | İlk mağazanın yönetimi, ticari çekirdeği, müşteri mağazası, testleri, yayını ve bakımı |
| Paketler | IP-00–IP-35; 36 iş paketi |
| Şu anki iş | IP-00–IP-03, IP-05/06 ve IP-08 doğrulandı; IP-04 H01 erişimi bekliyor; IP-07 görsel boyut matrisi incelemede; sonraki IP-09 |
| Uygulama durumu | Yerel web/DB, para çekirdeği, kimlik/izin, worker/outbox, yönetim çerçevesi ve işletme/ekip ayarları uygulandı; gerçek ticaret ve rapor modülleri henüz uygulanmadı |
| Tasarım durumu | Yönetici şartnamesi hazır; müşteri tasarımı IP-26'da ayrıca tamamlanacak |
| Dayanak | `intent.md`, `arch.md`, `design.md`, `roadmap.md` |
| Yürütme kaydı | Bu dosyanın paket durum tablosu ve proje kökündeki [test/final.md](../test/final.md) |

## 1. Nasıl çalışacağız?

Bir iş paketi; sonucu gösterilebilen, sınırı belli ve doğrulanabilir bir geliştirme işidir. “Bütün backend'i yaz” veya “dashboard'u bitir” gibi çok geniş talimatlar yerine, aşağıdaki paketlerden biri ajana verilir. Büyük paketin numaralı alt görevleri gerektiğinde ayrı oturumlara ayrılır; paket ancak bütün zorunlu alt görevler doğrulanınca kapanır.

Normal sıra IP-00'dan başlayıp numara sırasıyla ilerlemektir. Harici hesap veya müşteri girdisi bekleyen bir işte, o iş **Engelli** yazılır; bağımlı olmayan sonraki yerel paket yürütülebilir. Bu, atlanan paketin tamamlandığı anlamına gelmez. Özellikle IP-04 hosting denemesi beklerken IP-05 ve sonraki bağımsız yerel çalışmalar yapılabilir. Üretim kapıları açık harici işleri devralmaz.

Her görevde kullanıcı/proje sahibi hedefi ve gerçek işletme kararlarını sağlar. Ajan mevcut dosyaları okuyup kodu değiştirir, uygun kontrolleri çalıştırır ve sonucu raporlar. Sıradan dosya düzenleme, düzeltme ve yerel test için her adımda yeni onay istemek gerekmez. Ücretli satın alma, canlı dağıtım, gerçek para hareketi ve gerçek kişilere ileti gönderimi bu başlangıç görevinin kapsamına dahil değildir; ilgili gelecekteki işin somut talimatıyla yürütülür.

### 1.1 Her paketin çalışma döngüsü

1. Varsa `AGENTS.md`, bu paketin kartı ve ilgili kapsam/tasarım/mimari bölümlerini oku.
2. Deponun gerçek durumunu, kullanıcı değişikliklerini ve bağımlılıkları kontrol et.
3. Kısa uygulama planı çıkar; paketin alt görevleriyle çalış.
4. İlgili kodu, veri geçişini ve gerekli dokümantasyonu birlikte değiştir.
5. Değişiklikle ilgili anlamlı testleri çalıştır; gereken olumlu/olumsuz durumları doğrula.
6. `test/final.md`ye ortam, sürüm, komut, gerçek sonuç ve kanıt ekle.
7. Paket durumunu kanıta göre güncelle; kullanıcıya kısa Türkçe rapor ver.

Rapor biçimi: **Değişen davranış → değişen dosyalar → çalıştırılan kontroller → açık konu → sıradaki paket**. Paket bittiğinde bir sonraki paket için hazır durum raporlanır; kullanıcı o paketi istediğinde yeni kapsam başlar. Tek bir görevde bütün projeye yayılma yapılmaz.

### 1.2 Durumlar ve tamamlanma

| Durum | Anlam |
| --- | --- |
| Planlandı | İş tanımlı, henüz uygulanmadı |
| Hazır | Gerekli önkoşullar var, başlanabilir |
| Yapılıyor | Aktif geliştirme var |
| Engelli | Eksik girdi veya başarısız önkoşul var; neden/sorumlu/etki yazılır |
| İncelemede | Uygulandı, zorunlu doğrulama veya kullanıcı görev kontrolü bekliyor |
| Doğrulandı | Paket kapsamı ve gerekli kanıtlar tamam |
| Teslim edildi | İlgili sürüm müşteriye teslim edilmiş; her yerel paket için gerekli bir durum değil |

Bir dosyanın yazılmış olması, bir ekranın açılması veya bir testin listelenmesi tek başına **Doğrulandı** değildir. Çalıştırılmayan test **Çalıştırılmadı**, erişilemeyen sağlayıcı **Engelli** yazılır. Taklit sağlayıcıyla yerel test, gerçek sandbox testiyle ayrı kaydedilir.

### 1.3 Her paketin ortak bitiş ölçütleri

- Kapsamındaki işlev gerçekten uygulanmıştır; V1 maddesi sessizce düşürülmemiştir.
- Yeni veriler gerekiyorsa sürümlü migration ve güvenli örnek veri vardır.
- İlgili para, stok, yetki, sahiplik ve tekrar güvenliği kuralları korunmuştur.
- Kullanıcıya görünen ekranın yükleniyor, boş, hata, başarı ve yetki durumları vardır.
- İlgili lint/typecheck/build ve anlamlı testler geçmiştir; çalışmayan kontrolün nedeni açıktır.
- Gerçek gizli bilgiler, müşteri verisi veya ödeme kartı kaynak koduna/günlüklere eklenmemiştir.
- Yeni komut/ayar varsa `README.md`; işletim etkisi varsa zamanı geldiğinde `ops.md` güncellenmiştir.
- Durum ve kanıt kaydı gerçeği yansıtır. Bu maddeler her görsel ayrıntıya test yazma zorunluluğu değildir.

## 2. Paketlerin tamamı ve bağımlılıkları

Bağımlılık sütunu zorunlu teknik önkoşullardır. Harici girdiler ayrıca 4. bölümde izlenir. Bu tablo iş listesidir; kod veya testlerin hazır olduğu iddiası değildir.

| Paket | İş | Teknik bağımlılık | Yol haritası | Durum |
| --- | --- | --- | --- | --- |
| IP-00 | Yerel bilgisayar ve araçlar | — | F03 | Doğrulandı |
| IP-01 | Git, uygulama iskeleti ve kalite komutları | IP-00 | F04 | Doğrulandı |
| IP-02 | Yerel PostgreSQL, migration ve veri temeli | IP-01 | F03/F04 | Doğrulandı |
| IP-03 | Kritik teknik denemeler ve ticari hesap sözleşmeleri | IP-02 | F03 | Doğrulandı |
| IP-04 | Hosting adayında erken uyumluluk denemesi | IP-03 | F03 | Engelli — H01 deneme erişimi bekleniyor |
| IP-05 | Yönetici kimliği, MFA, yetki ve denetim temeli | IP-02, IP-03 | F04 | Doğrulandı |
| IP-06 | Worker, outbox, sağlayıcı sınırları ve yerel e-posta | IP-02, IP-03 | F04 | Doğrulandı |
| IP-07 | Yönetici çerçevesi ve ortak UI bileşenleri | IP-01, IP-05 | F02/F04 | İncelemede |
| IP-08 | İşletme/bağlantı ayarları ve ekip ekranları | IP-05, IP-06, IP-07 | F04 | Doğrulandı |
| IP-09 | Ürünler, fiyatlar ve varyantlar | IP-03, IP-07, IP-08 | F05 | Hazır — teknik temel tamam; IP-07 görsel matrisi ayrıca açık |
| IP-10 | Kalıcı medya ve ürün görsel yönetimi | IP-06, IP-09 | F05 | Planlandı |
| IP-11 | Kategori, koleksiyon ve katalog sorguları | IP-09, IP-10 | F05 | Planlandı |
| IP-12 | Stok hareketleri ve rezervasyonlar | IP-03, IP-09 | F05 | Planlandı |
| IP-13 | CSV aktarımı ve korumalı dışa aktarma | IP-06, IP-10, IP-11, IP-12 | F05 | Planlandı |
| IP-14 | İçerik, sözleşme sürümleri ve izin temeli | IP-06, IP-07, IP-08 | F05/F09 | Planlandı |
| IP-15 | Müşteri/üye kimliği, doğrulama, CRM ve Google bağlantısı | IP-05, IP-06, IP-07 | F08 | Planlandı |
| IP-16 | Kampanya, kupon ve kullanım hakkı | IP-03, IP-11, IP-12, IP-15 | F06 | Planlandı |
| IP-17 | Kargo uygunluğu ve ücret hesabı | IP-03, IP-08, IP-09 | F06 | Planlandı |
| IP-18 | Sepet, fiyat teklifi ve checkout servisleri | IP-12, IP-14, IP-15, IP-16, IP-17 | F06 | Planlandı |
| IP-19 | Sipariş kayıtları, anlık kopyalar ve yönetim ekranları | IP-07, IP-18 | F06/F07 | Planlandı |
| IP-20 | PayTR test entegrasyonu ve ödeme kesinleştirme | IP-06, IP-19 | F06 | Planlandı |
| IP-21 | Hazırlama, paket, gönderi ve takip | IP-17, IP-19, IP-20 | F07 | Planlandı |
| IP-22 | İptal, ürün/para iadesi ve mutabakat | IP-12, IP-19, IP-20, IP-21 | F07 | Planlandı |
| IP-23 | Fatura ve muhasebe süreci | IP-14, IP-19, IP-20, IP-22 | F07 | Planlandı |
| IP-24 | Gerçek dashboard, analitik ve raporlar | IP-11, IP-15, IP-16, IP-19, IP-20, IP-22 | F09 | Planlandı |
| IP-25 | İşlemsel bildirimler ve destek yönetimi | IP-06, IP-15, IP-19, IP-21, IP-22 | F07/F08 | Planlandı |
| IP-26 | Müşteri mağazası tasarımının tamamlanması | IP-07, IP-14; kullanıcı tasarım girdisi | F02 | Planlandı |
| IP-27 | Müşteri kataloğu, içerik teması ve teknik SEO | IP-10, IP-11, IP-14, IP-17, IP-26 | F05/F09 | Planlandı |
| IP-28 | Müşteri hesabı, kuponlar ve destek arayüzü | IP-15, IP-25, IP-26, IP-27 | F08 | Planlandı |
| IP-29 | Müşteri sepeti, checkout ve ödeme sonuç arayüzü | IP-18, IP-19, IP-20, IP-23, IP-27, IP-28 | F06/F08 | Planlandı |
| IP-30 | Bütünsel güvenlik, erişilebilirlik ve kapasite doğrulaması | IP-13, IP-24, IP-25, IP-27, IP-28, IP-29 | F10 | Planlandı |
| IP-31 | Seçilen hostingde deneme yayını ve dağıtım | IP-04, IP-23, IP-30 | F10/F11 | Planlandı |
| IP-32 | Yedekten dönüş, sürüm geçişi ve ikinci işletme provası | IP-31 | F10 | Planlandı |
| IP-33 | Gerçek katalog, son kabul ve geçiş hazırlığı | IP-32 | F10/F11 | Planlandı |
| IP-34 | Kontrollü canlı satış, eğitim ve devir | IP-33; işletme/sağlayıcı hazırlığı | F11 | Planlandı |
| IP-35 | Bakım, güncelleme ve sonraki müşteri döngüsü | IP-34 | F12 | Planlandı |

### 2.1 Ara hedefler

| Hedef | Ne görülecek? | Önkoşul |
| --- | --- | --- |
| M0 | Yerel çalışan web, PostgreSQL ve temel kontroller | IP-00–IP-03 |
| M1 | Güvenli yönetici girişi ve referans tasarımlı panel iskeleti | IP-05–IP-08 |
| M2 | Gerçek ürün, görsel, varyant, stok ve CSV yönetimi | IP-09–IP-13 |
| M3 | Servis/API seviyesinde güvenilir test satın alma | IP-14–IP-20; gerçek sandbox erişimi |
| M4 | Kargo, iade, fatura, dashboard ve destekli yönetim | IP-21–IP-25 |
| M5 | Tasarımı belirlenmiş, uçtan uca müşteri mağazası | IP-26–IP-29 |
| M6 | Kanıtlanmış yayın adayı | IP-30–IP-33; açık harici önkoşul yok |
| M7 | İlk mağazanın kontrollü canlı teslimi | IP-34 |

Bu hedefler gün/hafta tahmini değildir. İlk üç paketin gerçek süreleri görüldükten sonra efor tahmini güncellenir. PayTR hesabı bekleme süresi ile kodlama süresi ayrı kaydedilir. Önceki G0–G5 kabul kapıları `roadmap.md`de korunur; M hedefi tek başına o kapıyı geçmiş saydırmaz.

## 3. Ayrıntılı iş paketleri

### IP-00 — Yerel bilgisayar ve araçlar

**Amaç:** Kullanıcının kendi bilgisayarında sonraki paketlerin kurulabileceğini doğrulamak. **Girdi:** Başlangıç klasörü ve VS Code. **Çıktı:** Ortam envanteri, eksiklerin giderilmesi ve yerel çalışma kararı.

1. İşletim sistemi, terminal, proje kökü, mevcut dosyalar, CPU/bellek ve kullanılabilir disk alanını oku. Kullanıcı değişikliklerini koru.
2. Git, Node.js, npm, Docker Engine/Desktop ve Compose kullanılabilirliğini sürüm komutlarıyla kontrol et. `code` komutunun PATH'te olmaması VS Code'un kurulmadığı şeklinde yorumlanmaz.
3. `arch.md`deki Node/PostgreSQL başlangıç sürümlerini hedef al; geliştirme anındaki destek/uyumluluğu resmî kaynakla doğrula. Kurulu uyumlu aracı gereksiz yeniden kurma.
4. Birincil yerel DB yolu olarak Docker Compose kullanabilmeyi kontrol et. Docker uygun değilse doğrudan PostgreSQL kurulumunu belgeli alternatif yap; iki farklı DB'yi aynı anda yönetme.
5. Uygulama ve DB için boş portları kontrol et. Önerilen başlangıç 3000 ve 5432'dir; dolu porttaki süreci öldürme, projeye ayrı port seç.
6. Eksik araç varsa gereken standart kurulumu yürüt veya işletim sistemi etkileşimi gerektiren somut adımı belirt. Kurulumu tamamlanmadan başarılı yazma.

**Doğrulama:** Araçların gerçek sürüm çıktıları; Docker tercihinde daemon ve Compose erişimi; seçilen yerel yöntemin kullanılabilirliği. **Bitiş:** IP-01 için engel yok veya giderilmesi gereken tekil engel açık. **Kapsam dışı:** Ticaret kodu, ürün tabloları, ücretli hosting ve canlı hesap kurulumu. **Kayıt:** `test/final.md` yerel ortam bölümü.

### IP-01 — Git, uygulama iskeleti ve kalite komutları

**Amaç:** Tekrarlanabilir, çalıştırılabilir bir kaynak deposu. **Bağımlılık:** IP-00. **Hedef alanlar:** Kök proje, `apps/web`, ortak paket temelleri, README ve CI yapılandırması.

1. Mevcut depo varsa kullan; yoksa yerel Git deposu başlat. Kullanıcının yaptığı değişiklikleri geri alma. Uzak özel depo bağlantısını kullanıcı hesabı hazır olduğunda bağla; bu iş herkese açık yayınlama içermez.
2. Mevcut mimariye uygun TypeScript/Next.js iskeletini oluştur. Paket yöneticisini mevcut lockfile'a göre seç; boş depoda npm workspaces başlangıç tercihidir. Tek lockfile kullan.
3. `apps/web`, `apps/worker`, `packages/commerce`, `packages/db`, `packages/contracts`, `packages/integrations`, `packages/config`, `packages/ui` sınırlarını kur. Boş paketi varmış gibi çalıştıran sahte başarı scriptleri yazma.
4. Lint, typecheck, build ve anlamlı testleri çalıştırmak için kök scriptlerini oluştur. Daha eklenmemiş özellik için başarı dönen test taklidi kullanma.
5. `.env.example`, `.gitignore` ve ortam doğrulama başlangıcını ekle. Gerçek `.env`, medya, DB yedeği ve kişisel çıktı Git'e girmez.
6. Yerel çalışan başlangıç sayfasını doğrula; README'ye gerçekten çalışan komutları yaz. Uzak depo varsa aynı kontrolleri çalıştıran CI ekle; yoksa yapılandırmayı yerelde doğrula ve uzakta çalışmadığını belirt.

**Doğrulama:** Temiz bağımlılık kurulumu, typecheck/lint/build; web başlatma ve basit sağlık kontrolü. **Bitiş:** Kod değişikliği tek ortak komut setiyle kontrol edilebiliyor. **Dışı:** Ürün/sipariş modülleri ve gerçek dashboard verisi. **Gereksinimler:** REP-03, OPS-01/02, SEC-01.

### IP-02 — Yerel PostgreSQL, migration ve veri temeli

**Amaç:** Kalıcı ve testten ayrılmış gerçek PostgreSQL geliştirme ortamı. **Bağımlılık:** IP-01. **Hedef alanlar:** `packages/db`, `packages/config`, IP-00'da seçilen yerel doğrudan PostgreSQL kurulumu.

1. PostgreSQL servisini yalnız ihtiyaç duyulan yerel erişimle kur; kullanıcı/parola yerel ortam dosyasından gelir. Sağlık kontrolü ve kalıcı volume tanımla.
2. Drizzle/node-postgres bağlantısı, bağlantı havuzu, migration üretme/uygulama ve bağlantı kapatma davranışını ekle. Sunucu gizli bilgisi tarayıcı paketine girmez.
3. Store, yapılandırma sürümü ve temel denetim kaydı gibi ilk ihtiyaçları modelle. Bütün ticaret tablolarını tek seferde tahminle doldurma; sonraki modüller migration ile genişler.
4. Geliştirme/test DB'lerini ayır; sentetik seed ve güvenli tekrar çalıştırma davranışı ekle. Seed var olan gerçek katalogyu silmez.
5. Migration'ı boş DB'ye ve mevcut temel şemaya uygula; bağlantı, transaction rollback ve kısıt hatasını doğrula.

**Doğrulama:** DB yeniden başlatılınca veri kalır; test verisi geliştirme DB'sini etkilemez; migration tekrarında veri çoğalmaz. **Bitiş:** ORM, bağlantı ve geçiş akışı gerçek PG üzerinde çalışır. **Dışı:** Canlı veritabanı satın alma; müşterinin bilgisayarını sunucuya dönüştürme. **Gereksinimler:** DAT-01/02, REP-01/02, OPS-01.

### IP-03 — Kritik teknik denemeler ve ticari sözleşmeler

**Amaç:** Büyük modülleri yazmadan önce seçilen yığının kritik risklerini sınamak. **Bağımlılık:** IP-02. **Hedef:** `arch.md` karar kanıtları ve yeniden kullanılabilir küçük çekirdekler.

1. Better Auth/Drizzle/PG bağlantısı, TOTP yeteneği, pg-boss ve transaction adaptörünün seçilen sürümlerde uyumunu küçük gerçek denemelerle doğrula. Deneme kodu tutuluyorsa üretim koduna kontrollü taşınır; iki ayrı ticaret motoru oluşmaz.
2. Kesin para temsili, vergi dahil/hariç ayrımı, indirim sırası, en büyük kalan dağılımı, kısmi iade ve tarih/saat sözleşmelerini yazılı örnekle kesinleştir.
3. PG üzerinde stok 1 için en az 20 eşzamanlı tahsis denemesi; kupon hakkı 1 için yarış denemesi yap. Bunlar final stok/kupon modüllerinin yerine geçmez; seçilen kilit/transaction yöntemini kanıtlar.
4. Tekrarlı olayın tek iş etkisi ve worker transaction geri alma denemesini yap. Dış sağlayıcının para hareketi bu testle doğrulanmış sayılmaz.
5. İlk gerçek 10–20 ürün görseli sağlandıysa byte/piksel ve dönüştürme kaynak ölçümü yap; yoksa sentetik denemeyi ayrı etiketle ve gerçek görsel girdisini açık bırak.
6. Başarısız mimari varsayımı gerekçeyle düzelt; test sonucu, sürümler ve kararın sınırını kaydet.

**Doğrulama:** Elle hesaplanan örnekler, gerçek PG yarış sonuçları, transaction/worker uyumu ve açık sağlayıcı listesi. **Bitiş:** Sonraki yerel modüllerin temel teknik yöntemi kanıtlı; ticari politika eksikleri sahibiyle kayıtlı. **Dışı:** Bütün ödeme/stok/kupon ürününü bu pakette bitirmek. **Bağlar:** BR-01–BR-12, DAT-03; ARCH-G02/04; AT-02/08/09 için erken kanıt.

### IP-04 — Hosting adayında erken uyumluluk denemesi

**Amaç:** Uygulama büyüdükten sonra seçilen paketin çalışmadığını öğrenmemek. **Bağımlılık:** IP-03; sağlayıcı deneme erişimi gerektiğinde harici girdi H01.

1. Aday hizmette destekli Node/PG, web + sürekli worker, pg-boss yetkileri, DB bağlantı sınırı ve kalıcı medya alanını teyit et.
2. Küçük web/worker/PG örneğini deneme ortamında çalıştır; yeniden başlatmada iş ve medya kalıcılığını ölç. Sadece ürün sayfasındaki özellik listesi çalışma kanıtı değildir.
3. TLS, dış callback erişimi, build/deploy sınırı, cron ile sürekli worker farkı, kaynak/timeout/disk/inode kotalarını kaydet.
4. Bağımsız DB+medya yedeği ve geri dönüş yolunu incele. Gecelik yedeği 15 dakikalık RPO hedefiyle eşit kabul etme.
5. Güncel KDV/yenileme dahil toplamı, eklentileri ve uzun dönem teklifini doğrula. Yıllık kampanyayı beşle çarparak beş yıllık kesin fiyat üretme.

**Doğrulama:** Gerçek test dağıtımı ve kapsam sınırları; mümkün olmayan testler Engelli. **Bitiş:** Uygun aday veya gerekçeli alternatif/engel kaydı var; üretim tercihi kanıta dayanıyor. **Dışı:** Deneme geçmeden uzun süreli peşin satın alma. Bu paket beklerken IP-05/06/07 gibi bağımsız yerel işler ilerler; IP-31 canlı adayında bu açık kalamaz. **Bağlar:** AT-34, ARCH-G01/05/08.

### IP-05 — Yönetici kimliği, MFA, yetki ve denetim

**Amaç:** Sonraki bütün admin işlemlerinin güvenli erişim temeli. **Bağımlılık:** IP-02/03. **Hedef:** Kimlik servisleri, staff izinleri, oturum ve audit katmanı.

1. İlk sahip hesabını kontrollü yerel bootstrap ile oluştur; herkese açık sahip kayıt formu açma. Test parolası kaynak koduna sabitlenmez.
2. E-posta/parola, davet/etkinleştirme, TOTP MFA, kurtarma kodu, çıkış ve oturum iptalini uygula.
3. Sahip/admin/müdür/eleman başlangıç izinlerini `design.md` 22'ye göre sunucuda tanımla; maliyet, dışa aktarma, stok düzeltme ve para iadesi ayrı izin olsun.
4. Kaynak sahipliği, tek işletme bağlamı, kritik işlemde yeniden doğrulama ve son sahibin korunmasını ekle.
5. Kritik eylemler için maskelenmiş denetim kaydı ve istek/komut ilişki kimliği üret.

Davet/kurtarma mesajları bu aşamada gönderici arayüzü ve güvenli test yakalayıcısıyla denenebilir; kalıcı outbox ve geliştirme posta kutusu IP-06'da bağlanır. Bu nedenle IP-05 kimlik/token kurallarını test eder; henüz yapılmamış üretim e-posta teslimini doğrulanmış saymaz.

**Doğrulama:** Yetkisiz API reddi, rol yükseltme denemesi, MFA/kurtarma tekrarı, iptal oturumu ve müşteri kimliğinin staff yerine kullanılamaması. **Bitiş:** Sonraki route/action aynı ortak izin kontrolünü kullanabiliyor. **Dışı:** Bütün ekip ekranlarının görsel tamamlanması; bunlar IP-08. **Bağlar:** IAM-01, SEC-01, REP-02, OPS-02; AT-15/16/17.

### IP-06 — Worker, outbox ve yerel entegrasyon temeli

**Amaç:** Siparişe bağlı dış işlerin dayanıklı yürütülmesi. **Bağımlılık:** IP-02/03. **Hedef:** `apps/worker`, `packages/integrations`, outbox/iş kayıtları.

1. Web'den ayrı çalışabilen worker ve aynı transaction'da güvenilir olay/iş kaydı oluşturmayı uygula.
2. Tek iş etkisi, kontrollü retry/backoff, lease/heartbeat, süreç ölümü ve başarısız iş kaydını tamamla.
3. E-posta, ödeme, kargo ve dosya adaptör sınırlarını tanımla. Yerel test adaptörü gerçek sağlayıcıdan açıkça ayrı olsun.
4. Yerel e-postaları güvenli geliştirme posta kutusunda yakala; gerçek alıcıya gönderme. Üretim e-posta sağlayıcısı seçimi bağımsızdır.
5. Genel/özel dosya ayrımı, depolama anahtarı, sürüm ve yükleme sınırı sözleşmesini kur.
6. Maskelenmiş uygulama günlükleri ve iş ilişki kimlikleri ekle; hassas verileri olay yüküne doldurma.

**Doğrulama:** Worker işlem sırasında kapanır; iş tekrar alınır, yan etki çoğalmaz. E-posta kesintisi ana kaydı silmez. **Bitiş:** Sonraki modüllerin kullanacağı kalıcı iş/sağlayıcı temeli gerçek PG üzerinde çalışır. **Dışı:** Redis veya ek kuyruk sistemi kurmak; telefon/SMS eklemek. **Bağlar:** MSG-01, OPS-01/02, BR-09/10, AT-28.

**Tamamlanma kaydı:** Gerçek PG worker testleri 7/7 ve entegrasyon sözleşmeleri 4/4 geçti; zorla süreç kapatma, heartbeat, tek teslim, davet/outbox/iş geri alma, posta kesintisi, kontrollü tekrar ve inceleme durumu doğrulandı. [İşletim/sınırlar](ip06-operations.md), [test kanıtı](../test/final.md). Gerçek uzak sağlayıcı teslimi bu paketin yerel doğrulaması değildir.

### IP-07 — Yönetici çerçevesi ve ortak bileşenler

**Amaç:** Referansa bağlı, tutarlı admin ekran temeli. **Bağımlılık:** IP-01/05. **Hedef:** `packages/ui` ve yönetici route çerçevesi.

1. `design.md`deki renk/yazı/boşluk tokenlarını, 272 px menüyü, üst çubuğu, başlık ve responsive geçişleri uygula.
2. Düğme, tablo, filtre, form alanı, durum etiketi, panel, modal/drawer, toast ve ortak veri durumlarını oluştur.
3. Ürün ekle, arama, bildirim, dil bilgisi, kullanıcı menüsü ve hızlı araçların görsel/erişilebilir iskeletini kur.
4. Ana ekranın dört kartını ve iki ana panelini geliştirme verisiyle yerleştir; bu veriyi açıkça sentetik/dev olarak ayır. Gerçek dashboard IP-24'tedir.
5. İzinli menü/eylem görünürlüğü, klavye ve mobil menüyü gerçek kimlik katmanıyla bağla.

**Doğrulama:** 1.400/1.440 px referans oranları; 390/768/1.024 px taşma, modal odağı, klavye. **Bitiş:** Sonraki admin sayfaları yeni bir görsel sistem üretmeden aynı çerçeveye eklenebilir. **Dışı:** Müşteri mağazası; sahte çalışan finans düğmeleri. **Bağlar:** ADM-01, UX-01, A11Y-01; UI01/02/03/20/21.

**Uygulama kaydı:** Çerçeve ve ortak UI, sunucuda alan/menü izinleri, örnek veriler, gerçek oturum/MFA korumalı sayfalar uygulandı. Kullanıcı masaüstü ve pencereyi daraltma kontrolünde görünümü düzgün buldu. Otomatik Browser bağlantısı bulunmadığından belirtilen tam genişlik/zoom matrisinde görsel taşma testi açık; bu nedenle paket **İncelemede**, tamamı Doğrulandı değildir. DOM odak/hydration ve gerçek PG/üretim HTTP kanıtları [IP-07 kaydı](ip07-ui.md) ve [test kaydındadır](../test/final.md).

### IP-08 — İşletme ayarları, bağlantı ve ekip ekranları

**Amaç:** İşletmeye özel bilgilerin koddan ayrılması. **Bağımlılık:** IP-05/06/07.

1. Mağaza adı/logo, firma/iletişim, TRY/Türkçe/Türkiye saati, etkin modül ve izinli domain yapılandırmasını doğrulanmış şemayla yönet.
2. Ekip daveti/rol özeti/MFA/oturum iptal ekranlarını IP-05 servislerine bağla.
3. Bağlantı kartlarında kurulmadı/test/canlı/yetenek/son kontrol ayrımını göster. Gizli anahtar tam haliyle geri gösterilmez.
4. Kurulum kontrol listesini ve gerçek yayın önkoşullarını oluştur. Eksik sağlayıcıyı yeşil Bağlı gösterme.
5. Kritik ayar değişimini yeniden doğrulama ve audit'e bağla. İşletim ölçümü yokken sistem durumunu sağlıklı varsayma.

**Doğrulama:** Marka/config değişimi ticaret kodu değiştirmiyor; rol sınırları ve gizli bilgi sızıntısı kontrol ediliyor. **Bitiş:** Admin temel ayarları gerçek DB'de saklanıyor ve yetkili okunuyor. **Dışı:** Müşteri ana sayfa tema yerleşimi. **Bağlar:** REP-01/03, IAM-01, SEC-01; UI16/17/18.

**Uygulama kaydı:** Sürümlü genel/özel config, normalize logo, şifreli bağlantı kaydı, ekip davet/rol/MFA/oturum ekranları, gerçek sistem gözlemleri ve son işlem geçmişi tamamlandı. Parola + yeni TOTP, eski sürüm reddi, mağaza/izin sınırları ve sır sızıntısı testleri geçti. Kullanıcı yeni sayfaların sorunsuz açıldığını bildirdi. Sağlayıcı bilgisi kaydetmek uzak hizmeti etkinleştirmez; yayın eksikleri açık gösterilir. [IP-08 kaydı](ip08-settings.md) ve [test sonuçları](../test/final.md) kapsam/sınırları içerir. IP-07 tam görsel matrisi ve IP-04 H01 engeli korunur; bağımsız katalog geliştirmesinin teknik temeli hazırdır.

### IP-09 — Ürünler, fiyatlar ve varyantlar

**Amaç:** Gerçek katalog CRUD ve yönetici ekranları. **Bağımlılık:** IP-03/07/08.

1. Product/Variant/Price/TaxClass şeması ve migration; benzersiz SKU ve tutarlı varyantsız satılabilir birim.
2. 25/50 kayıtlı ürün listesi; sunucu arama/filtre/sıralama; fiyat aralığı, durum ve kategori/medya bağlantı alanları.
3. Ürün formu, seçenek/birleşim önizlemesi, varyant fiyatı/barkod/fiziksel alanları; maliyet ayrı izinle.
4. Taslak/yayın/arşiv, kontrollü çoğaltma ve eski sürüm yazma denetimi. Kullanılmış ürün silinerek sipariş geçmişi bozulmaz.
5. Medya ve stok bölümlerini sonraki servisleri bağlanacak sözleşmeyle hazırla; henüz yapılmamış yükleme/stok işini başarılı gösterme.

**Doğrulama:** Aynı SKU reddi, varyant fiyatı, maliyet alanı yetkisi, yanlış/eksi tutar ve eşzamanlı düzenleme. **Bitiş:** Gerçek ürün/varyant yönetilebiliyor; CAT-01'in görsel/stok alt kapsamının IP-10/12'de tamamlanacağı kayıtlı. **Dışı:** Sepet/ödeme. **Bağlar:** CAT-01, DAT-01/02; UI09/19.

### IP-10 — Kalıcı medya ve görsel yönetimi

**Amaç:** 2.500 → 5.000 kaynak görseli taşıyabilecek dosya hattı. **Bağımlılık:** IP-06/09.

1. Kalıcı yerel geliştirme deposu ve depolama adaptörünü bağla; build klasörünü medya deposu yapma.
2. Gerçek tür/byte/piksel sınırları, güvenli dosya anahtarı, kaynak orijinal ve sınırlı türev üretimini uygula. Ölçülen sınırlar UI'de görünür olsun.
3. Yükleniyor/işleniyor/hata/hazır; kapak, sıra, alt metin ve varyant ilişkisini tamamla.
4. Kaldırma/silme/kullanım bağımlılığını ayır; kaynak dosyayı onaysız kaybetme. Korumalı belgeler ürün görselleri gibi genel açılmaz.
5. Worker'ın ağır görsel eşzamanlılığını başlangıçta 1 tut; boyut/kalite/kaynak ve kesinti sonrası devam ölçümü yap.

**Doğrulama:** 0/1/5/8 görsel, hatalı dosya ve kısmi hata, kalıcı yeniden başlatma, sıralamanın klavye alternatifi. **Bitiş:** Ürün galerisi gerçek dosya hattına bağlı; kaynak/türev/meta veri ve kullanım korunuyor. **Dışı:** Otomatik görsel üretme veya sabit beş görsel tavanı. **Bağlar:** CAT-01, PERF-01, SEC-01; AT-22/29, UI10/11.

### IP-11 — Kategori, koleksiyon ve katalog sorguları

**Amaç:** Ürünleri elle ve kuralla yönetilebilir gruplamak. **Bağımlılık:** IP-09/10.

1. Kategori hiyerarşisi, yayın durumu, URL/meta ve ürün ilişkilerini kur; döngülü hiyerarşiyi engelle.
2. Manuel koleksiyon ürün/sıra seçimi; kurallı koleksiyonda desteklenen alan/operatör ve AND/OR davranışını uygula.
3. Sonuç önizlemesi, değerlendirme zamanı ve taslak/yayın/arşiv görünürlüğünü ekle.
4. Katalog sorgularını 500 ve 1.000 ürün setinde filtre/sıralama/kararlı sayfalama ile ölç; varyant hacmini ayrıca kaydet.

**Doğrulama:** Gizli ürün sızmaz; koleksiyon değişimi eski sipariş/kampanya kopyasını bozmaz; sayfalarda ürün atlama/çoğaltma yok. **Bitiş:** Kampanya ve müşteri kataloğunun kullanacağı sorgular hazır. **Bağlar:** CAT-02, DAT-02, SEO-01; AT-22, UI09/11.

### IP-12 — Stok hareketleri ve rezervasyonlar

**Amaç:** Satılabilir miktarın yarış altında tutarlı olması. **Bağımlılık:** IP-03/09.

1. Fiziksel/satılamaz/rezerve/kullanılabilir ayrımı; gerekçeli hareket, kritik eşik ve rezervasyon kayıtlarını modelle.
2. Ekle/Azalt/Sayım sonucu admin işlemleri, önce/sonra ve kaynak referanslı geçmişi uygula.
3. Atomik tahsis, süre dolumu/çözme ve uygun siparişe kesinleştirme servislerini oluştur; worker'a süre işleri ekle.
4. Çok varyantta kararlı kilit sırası ve sınırlı yeniden denenebilir DB hata davranışını ekle.
5. Geç ödeme için yeniden tahsis veya açık karşılanamayan tahsilat/çözüm sözleşmesini hazırla; para iadesi ürün stoğunu otomatik artırmaz.

**Doğrulama:** Stok 1/20 yarış, süreç kesintisi, süre dolumu, çift çözme ve rezervasyon altına düzeltme. **Bitiş:** Sonraki checkout sunucusu bu servislerle stok tutabiliyor. **Bağlar:** INV-01, BR-07/08/10; AT-02/06, UI12.

### IP-13 — CSV aktarımı ve korumalı dışa aktarma

**Amaç:** Kataloğu toplu yönetmek ve veriyi güvenli dışarı alabilmek. **Bağımlılık:** IP-06/10/11/12.

1. Sürümlü UTF-8 şablon/alan sözleşmesi; ürün-varyant anahtarı, ayraç/ondalık, medya referansı ve mükerrer politikasını tanımla.
2. Dosya seç/ön doğrula/önizle/uygula/sonuç akışını kur; hata satırı ve alan bazında düzeltme raporu üret.
3. Ürün grubu tutarlılığı ve kesinti sonrası güvenli devam; yeni/güncellenen/atlanan/hatalı sayıları uygula.
4. Stok güncellemesini gerekçeli harekete bağla; aynı aktarımın tekrarında ürün ve stok çoğalmasın.
5. Dışa aktarma yetkisi, filtre kapsamı, CSV formül koruması, özel dosya ve süreli indirme temelini ekle. Müşteri/sipariş çıktıları ilgili şemalar geldiğinde bu hattı kullanır.

**Doğrulama:** Bozuk dosya, aynı dosya tekrarı, yarıda kesilme, haricî medya adresinin iç ağa erişme denemesi ve yetkisiz indirme. **Bitiş:** Büyük işlemin sonucu izlenebilir; dosya ve kayıt sayıları uyuşur. **Bağlar:** CAT-03, SEC-01, OPS-02; AT-14/29/30, UI23.

### IP-14 — İçerik, sözleşme sürümleri ve izin temeli

**Amaç:** Checkout'un kullanacağı tarihsel metin ve izin sözleşmesini önceden hazırlamak. **Bağımlılık:** IP-06/07/08.

1. Kurumsal sayfa, menü bağlantısı, güvenli editör ve taslak/yayın ayrımını admin ekranlarıyla oluştur.
2. Sözleşme türü/sürüm/yürürlük/inceleme/yayın kaydı ve siparişe sunulacak nihai kopya sözleşmesini uygula.
3. Aydınlatma, sözleşme teyidi, pazarlama izni ve analitik/çerez kararını amaç/kanal bazında ayrı modelle.
4. Gerekli onay/ret/geri çekme kanıtı; saklama ve hak talebi için veri ilişkilerini kur.
5. Müşteri yerleşimine bağlı banner/bölüm şemasını IP-26/27'ye bırak; hazır hukuk metni veya çalışan tema önizlemesi uydurma.

**Doğrulama:** Yeni metin sürümü eski kopyayı değiştirmez; script temizleme ve yanlış bağlantı; ret kaydı alışverişi engellemez. **Bitiş:** Sipariş metin/izin anlık kopyasını alabilecek; yönetici metni sürümlü yönetebilecek. **Bağlar:** CMS-01, LEG-01, SEO-01; AT-13/19, UI22.

### IP-15 — Müşteri kimliği, e-posta doğrulama ve CRM

**Amaç:** Üyeyi, misafir alıcıyı ve yönetici kayıtlarını doğru ayırmak. **Bağımlılık:** IP-05/06/07.

1. Müşteri profili/adres, üyelik etkinleşme zamanı, kimlik ilişkisi ve sahiplik servislerini oluştur.
2. E-posta kayıt/doğrulama/yeniden gönderme/değişim/kurtarma; süre, tek kullanım ve oran sınırını uygula. Yerel iletiler geliştirme kutusuna gider.
3. Google giriş/hesap bağlama adaptörünü güvenilir kimlik kanıtı, state/callback/token doğrulamasıyla kur. Gerçek OAuth testi için H04 girdisini izle.
4. Admin müşteri listesi/kartı, tanımlı harcama, sınırlı segment ve izin geçmişi alanlarını oluştur; finansal toplamları gerçek siparişler geldikçe bağla.
5. Admin ekledi diye müşteri doğrulanmış/izinli sayılmasın. Misafir siparişin hesaba bağlanması e-posta metni eşitliğine dayanmasın.

**Doğrulama:** Süresi geçmiş/tekrar doğrulama, ele geçirme/bağlama, e-posta kesintisi ve Google reddi. **Bitiş:** Üye ve misafir kimlik kuralları hazır; gerçek Google testi yapılmadıysa alt durum açıkça Engelli. E-posta yöntemi ve misafir yol ilerleyebilir; Google açılmaz. **Dışı:** Müşteri giriş ekranının görsel tasarımı, telefon OTP. **Bağlar:** CRM-01, ACC-01, SEC-01; AT-17/18.

### IP-16 — Kampanya, kupon ve kullanım hakkı

**Amaç:** Belirlenmiş kuralla aynı girdiye aynı indirim sonucu vermek. **Bağımlılık:** IP-03/11/12/15.

1. Kodlu/otomatik, yüzde/sabit/kargo indirimi; ürün-varyant/koleksiyon/genel kapsam ve hariç tutmalarını kur.
2. Tutar/adet/müşteri koşulu, yeni müşteri tanımı, tarih/saat, kullanım/bütçe limitlerini uygula.
3. Ürün/sepet/kargo birleşme matrisi, öncelik ve eşitlik kuralını kesin hesap sözleşmesine bağla.
4. Kullanım rezervasyonu/kesinleştirme/çözme; iptal/iade sonrası hak politikasını ayrı kayıtla yönet.
5. Kampanya formu, sunucu üzerinde sepet önizlemesi, kullanım geçmişi ve kişisel kupon atamasını oluştur.

**Doğrulama:** Son kullanım yarışı, sınır tarihi, uygunsuz müşteri, çakışma ve kuruş dağılımı; önizleme hak tüketmez. **Bitiş:** Checkout bu motoru kullanabiliyor; eski siparişin indirim kopyası değişmiyor. **Bağlar:** PRM-01, BR-01/02/08; AT-08/09, UI15.

### IP-17 — Kargo uygunluğu ve ücret hesabı

**Amaç:** Ödeme öncesi doğru teslimat seçeneği ve tutar üretmek. **Bağımlılık:** IP-03/08/09.

1. Türkiye adres uygunluğu ve desteklenen il/ilçe/bölge kurallarını yapılandır.
2. Sabit ücret, ücretsiz kargo eşiği ve gerekiyorsa ağırlık/desi tarifesini açık birim/formülle uygula.
3. Admin ayar/önizleme ekranı; adres/sepet değişiminde teklif yenileme ve tarife sürümü ekle.
4. Taşıyıcı yetenek sözleşmesini tanımla; API yoksa onaylı manuel gönderi yöntemiyle ücret hesabını karıştırma.

**Doğrulama:** Eşik altı/üstü, kampanyalı sepet, desteksiz adres, adres değişimi ve farklı paket ölçüsü. **Bitiş:** IP-18 toplamı gerçek kargo kuralıyla hesaplayabiliyor. **Dışı:** Gönderi/etiket üretimi; IP-21. **Bağlar:** SHP-01, CHK-01, INT-01/02 V1 kısmı; AT-32/33.

### IP-18 — Sepet, fiyat teklifi ve checkout servisleri

**Amaç:** Müşteri ekranlarından bağımsız güvenilir satın alma servisleri. **Bağımlılık:** IP-12/14/15/16/17.

1. **18.1 Sepet:** Misafir/üye sahipliği, satır/adet, süre ve girişte birleştirme; stok sınırına uygun davranış.
2. **18.2 Teklif:** Fiyat, vergi, uygun indirim, kargo, satır dağılımı, nihai toplam; sürüm ve geçerlilik. İstemci toplamına güvenme.
3. **18.3 Checkout:** Adres/fatura/iletişim ve sözleşme teyidi; stok/kupon tutma; tekrar güvenli komut anahtarı.
4. **18.4 Değişim:** Fiyat/stok/yayın/kargo değişince teklifin yenilenmesi ve müşteri kabul sözleşmesi. Sepete eklemek stok garantisi değildir.
5. **18.5 Sonuç:** IP-19 siparişine bağlanacak tutarlı teklif ve niyet; süre dolumu/bilinmeyen ödeme politikası.

**Doğrulama:** İstemci fiyatı bozma, çift tıklama/iki sekme, sepet birleşmesi, son stok/kupon, değişen adres/fiyat. **Bitiş:** API/servis testleriyle doğru teklif ve rezervasyon; henüz müşteri görsel checkout'u değil. **Bağlar:** CART-01, CHK-01, INV-01, PRM-01; AT-01/02/07/08/09.

### IP-19 — Sipariş ve yönetim ekranları

**Amaç:** Tekliften tarihsel ve izlenebilir sipariş üretmek. **Bağımlılık:** IP-07/18.

1. Sipariş/satır/adres/fiyat/indirim/vergi/sözleşme anlık kopyalarını kur; müşteri/katalog değişimi geçmişi değiştirmesin.
2. Sipariş, ödeme, hazırlama, gönderi ve iade durumlarını ayrı tut; servislerle izinli geçiş uygula.
3. Admin liste/filtre/ayrıntı, tutar dökümü, iç not, zaman çizelgesi ve kontrollü adres düzeltme ekranlarını bağla.
4. Taslak/manual siparişi aynı fiyat/stok servislerine bağla; tahsil edildi işaretiyle ödeme atlatma oluşturma.
5. Müşteri/sipariş dışa aktarma alanlarını IP-13 korumalı hattına ekle.

**Doğrulama:** Eski sipariş kopyası, yetkisiz müşteri verisi, yanlış durum geçişi, iptal/yeniden komut. **Bitiş:** PayTR denemesi bağlanabilecek kalıcı sipariş/ödeme niyeti var; ödeme gerçekleşmiş taklidi yok. **Bağlar:** ORD-01, DAT-01, BR-03/04/05; AT-07/13/15, UI13.

### IP-20 — PayTR test entegrasyonu

**Amaç:** Tahsilatı doğrulanmış sağlayıcı sonucuyla tek kez kesinleştirmek. **Bağımlılık:** IP-06/19; H02 test hesabı ve H06 erişilebilir test bildirim adresi.

1. Uygulama anındaki resmî PayTR test protokolünü doğrula; kimlik/anahtar/ortam, benzersiz deneme ve iFrame akışını adaptöre uygula.
2. Hash/imza, işletme/deneme/sipariş/tutar/para birimi denetimi; kalıcı bildirim kaydı ve doğru sağlayıcı yanıtını kur.
3. Tekrarlı/sırası değişen/geç bildirim, kesinti ve tarayıcı dönüşü için tekrar güvenli kesinleştirme uygula.
4. Başarılı ödeme stok/kupon/sipariş ve outbox olayına tutarlı yansısın. E-posta başarısı tahsilatın önkoşulu olmasın.
5. Geç ödeme/rezervasyon çözülmesi ve fazladan tahsilatı inceleme/mutabakat kaydına bağla.
6. Yerel sözleşme testlerinden sonra gerçek sandbox'ı erişilebilir HTTPS test endpoint'i üzerinden dene. Yerel test aracı kullanılıyorsa yalnız gereken test uçları açılır; müşteri verisi kullanılmaz.

**Doğrulama:** Yanlış imza/tutar; 100 tekrar; süreç kesintisi; geç ödeme; iki sekme. **Bitiş:** Gerçek test hesabıyla en az misafir ve doğrulanmış test üyesi siparişi tek kez kesinleşiyor; G2'nin servis kısmına kanıt var. Sandbox yoksa paket Engelli, mock sonucu gerçek test yerine geçmez. **Dışı:** Gerçek para tahsilatı. **Bağlar:** PAY-01, BR-03/04/09/10; AT-03/04/05/06/07.

### IP-21 — Hazırlama, paket, gönderi ve takip

**Amaç:** Doğru ödenmiş satırları izlenebilir paketlere dönüştürmek. **Bağımlılık:** IP-17/19/20; H03 taşıyıcı yöntemi.

1. Hazırlamaya başla/hazır, paket satır/adet ilişkisi ve kalan adetleri uygula; ödenmemiş sipariş gönderime hazır olmaz.
2. Seçilen API'de gönderi/etiket/takip/iptal yeteneklerini gerçek test et; desteklenmeyen işlevi gizle veya açıklamalı dış sürece bağla.
3. Manuel takip girişini ayrı isim/durumla sun; özel etiket belgesi ve doğrulanmış takip bağlantısı üret.
4. Kısmi gönderi, teslimat sorunu, tekrar/yanlış sıra bildirimi, belirsiz sonuç ve çift etiket engelini uygula.

**Doğrulama:** Bir sipariş iki paket, tekrar komutu, API kesintisi ve gerçek taşıyıcı yeteneği. **Bitiş:** Kargo yöntemi otomatik veya açıkça onaylı manuel süreç olarak uygulanmış, adetler tutarlı. **Bağlar:** SHP-01, ORD-01; AT-11/12/28, UI16.

### IP-22 — İptal, ürün/para iadesi ve mutabakat

**Amaç:** Satış sonrası para ve fiziksel ürün sonuçlarının ayrı ama tutarlı olması. **Bağımlılık:** IP-12/19/20/21.

1. **22.1 İptal:** Ödenmemiş/ödenmiş/gönderilmiş farkları; rezervasyon/kupon/gönderi etkileri.
2. **22.2 Ürün iadesi:** Talep, inceleme, ürün bekleme/teslim, kabul/ret ve ayrı stok kararı.
3. **22.3 Para iadesi:** Satır/adet, orijinal dağılım, önceki/bekleyen iadeler, kalan tutar ve yeniden doğrulama.
4. **22.4 Sağlayıcı:** Yeteneği varsa gerçek test iade API'si; yoksa referanslı onaylı dış süreç. Zaman aşımında kör tekrar yok.
5. **22.5 Mutabakat:** Tahsilat/iade/komisyon/hakediş/banka aktarımı ayrımı; alınmayan alan Veri yok; fark/gerekçe/çözüm kaydı.

**Doğrulama:** İki kısmi iade toplamı tahsilatı aşmaz; tekrarda ikinci para çıkışı yok; talep açmak stok artırmaz; belirsiz sonuç tamamlandı gösterilmez. **Bitiş:** Satış sonrası bütün V1 para/ürün yolları ve yetkileri çalışır. **Bağlar:** ORD-02, PAY-01, INV-01, BR-06/08; AT-10/11, UI14.

### IP-23 — Fatura ve muhasebe süreci

**Amaç:** Satış ve iadenin işletmenin gerçek belge süreciyle izlenmesi. **Bağımlılık:** IP-14/19/20/22; H05 işletme/mali müşavir yöntemi.

1. Fatura alanları, belge türü/durum/no/tarih/referans ve özel belge erişimini ekle.
2. Gerekliyse seçilmiş sağlayıcı API'siyle test et; yoksa kabul edilmiş dış sistem süreci ve sorumlu takibini uygula.
3. Muhasebe aktarımını korumalı ve tanımı açık çıktı olarak hazırla.
4. Örnek satış ve kısmi iadenin tutar/vergi/belge bağlantısını işletme uzmanına kontrol ettir; açık konuyu kaydet.

**Doğrulama:** Belge referansı siparişle doğru bağlı; sipariş özeti fatura adıyla sunulmuyor; gereksiz kimlik numarası zorunluluğu yok. **Bitiş:** Otomatik veya onaylı dış belge süreci çalışır. **Bağlar:** FIN-01, LEG-01; AT-10/13/30, UI16.

### IP-24 — Gerçek dashboard, analitik ve raporlar

**Amaç:** Referans panelini gerçek, tanımı sabit veriye bağlamak. **Bağımlılık:** IP-11/15/16/19/20/22.

1. Sipariş/satış/iade/yeni üye metriklerini `design.md` 8 ve 29'daki tanımlara bağla; sentetik geliştirme değerleri üretimden kalksın.
2. Ortak tarih/kesim zamanı, önceki eşit süre, timezone, negatif/eksik veri ve rol bazlı kartları uygula.
3. Satış özeti seçimi, çok satanlar, son siparişler, güncel bekleyen işler ve genel arama/bildirim kaynaklarını bağla.
4. Satış/ürün/müşteri/kampanya/operasyon raporları; korumalı dışa aktarma ve uygun özet sorguları.
5. İzinli davranış olayı ile ticari gerçeği ayır; istemci/sunucu çift satış saymasın. Huni müşteri UI'si IP-27–29'da geldiğinde tamamlanır; mevcut olmayan huni verisi uydurulmaz.

**Doğrulama:** Elle veri kümesinde 3 sipariş, 2 ödenen, 280 TRY net ürün satışı, 120 TRY iade ve 190 TRY ortalama; test verisi tanımıyla. Tarih sınırları ve yetkisiz finans alanı kontrolü. **Bitiş:** Yönetici gerçek kayıtlarla bütün önemli işlerini görüyor; ölçülmeyen alan açık. **Bağlar:** ADM-01, ANA-01/02; AT-20/21, UI04–08.

### IP-25 — İşlemsel bildirimler ve destek yönetimi

**Amaç:** Müşteri iletişimi ve yönetici iş takibinin güvenilir tamamlanması. **Bağımlılık:** IP-06/15/19/21/22.

1. Sipariş/ödeme/kargo/iade/doğrulama/kurtarma şablonlarını işletme bilgilerine bağla; test ve gerçek alıcıları ayır.
2. Gönderim sonucu, hata, güvenli yeniden deneme ve e-posta kotası/istismar kontrolünü uygula.
3. Admin destek listesi/talep/yanıt/iç not/durum; gönderilmeyen yanıtı yanıtlandı yapma.
4. Bildirim zili ve güncel işler panelini gerçek iş kayıtlarıyla tamamla; okundu ile çözüldüyü ayır.
5. Hak talepleri, izin geri çekme ve sınırlı veri çıktısı/silme/anonimleştirme operasyonlarını ilgili kayıtlara bağla.

**Doğrulama:** E-posta kesintisinde sipariş korunur; toparlanmada kontrolsüz tekrar yok; destek/özel belge sahipliği doğru. **Bitiş:** İşlemsel ileti ve admin destek akışı gerçek yerel testle çalışıyor; üretim gönderen alan adı H04/IP-31'de doğrulanacak. **Bağlar:** MSG-01, SUP-01, CRM-01, OPS-02; AT-28/30.

### IP-26 — Müşteri mağazası tasarımı

**Amaç:** Boş bırakılan müşteri bölümünü kullanıcı girdisiyle belirlemek. **Bağımlılık:** IP-07/14; müşteri tasarım referansı veya açık yönlendirme.

1. Kullanıcının marka/örnek mağaza tercihini al; mevcut V1 işlevlerini koruyarak ana sayfa, katalog, ürün, hesap, sepet, checkout, sonuç ve destek düzenini tasarla.
2. Mobil/masaüstü, menü/drawer, fiyat-stok değişimi, misafir/üye ve ödeme bekleme durumlarını `design.md`nin müşteri bölümüne ekle.
3. Güvenli tema alanları, banner boyutları, içerik şeması, önizleme ve yayın davranışını kesinleştir.
4. Kritik müşteri görevlerini gösterilebilir tasarım akışıyla incele; uygulanacak kararları kaydet.

**Doğrulama:** Müşteri ekran kapsamı eksiksiz; sırf referans yok diye AI'ın seçtiği rastgele tema kullanılmıyor. **Bitiş:** IP-27–29 için somut tasarım ve akış sözleşmesi var. **Şu an:** Bu paket planlıdır; müşteri bölümü hâlâ boştur. **Bağlar:** UX-01, A11Y-01, WEB-01/02/03, CART-01, CHK-01, ACC-01/02, CMS-01.

### IP-27 — Müşteri kataloğu, içerik teması ve SEO

**Amaç:** Tasarlanmış müşteri mağazasını gerçek katalog/icerikle çalıştırmak. **Bağımlılık:** IP-10/11/14/17/26.

1. Ana sayfa ve ortak header/footer/menü/arama; yönetilebilir güvenli bölüm şeması, marka ve önizleme/yayın.
2. Tüm ürünler/koleksiyon/arama; sunucu filtre/sıralama/sayfalama, paylaşılabilir hassas olmayan URL durumu.
3. Ürün galeri/varyant/fiyat/stok/adet; doğru sepete ekleme geri bildirimi; müşteri sepet UI'si IP-29'a bağlanır.
4. SSR/indekslenebilir ürün içeriği; meta/canonical/sitemap/robots/301 ve ürün/teklif işaretleme. Admin/test/özel sayfalar korunur.
5. İzinli ölçüm ve WhatsApp/iletişim erişimi; içerik üstünü kapatmayan mobil davranış.

**Doğrulama:** Taslak ürün sızmaz; varyant doğru; 24 ürünlük başlangıç sayfalaması ve küçük türevler; gerçek fiyat/stok ile SEO verisi uyuşur. **Bitiş:** Gerçek kataloğun müşteri keşfi ve tema alanları çalışır. **Bağlar:** WEB-01/02/03, CMS-01, SEO-01, SUP-01; AT-22/23/24.

### IP-28 — Müşteri hesabı, kupon ve destek arayüzü

**Amaç:** IP-15/25 servislerini onaylı müşteri tasarımıyla sunmak. **Bağımlılık:** IP-15/25/26/27.

1. Kayıt/giriş/çıkış/e-posta doğrulama/kurtarma/değişim; test edilmişse Google girişi ve bağlama.
2. Profil/adresler, kişiye ait sipariş/kargo/iade/kuponlar; misafir için güvenli takip.
3. İletişim/destek formu, talep geçmişi, izin tercihleri ve hak talebi erişimi.
4. Yanlış/süresi geçmiş bağlantı, Google reddi, gönderim kesintisi ve kişisel veri erişim hatalarını tasarıma göre tamamla.

**Doğrulama:** Başka müşterinin sipariş/kupon/dosyasına erişilemiyor; yalnız aynı e-posta yazılarak sahiplik alınamıyor; misafir alışverişe üyelik dayatılmıyor. **Bitiş:** Hesap/misafir/destek uçtan uca çalışır; açılmamış Google seçeneği görünmez. **Bağlar:** ACC-01/02, SUP-01, CRM-01; AT-17/18/30.

### IP-29 — Müşteri sepeti, checkout ve sonuç ekranları

**Amaç:** Servis düzeyinde kanıtlanan satın almayı müşteri akışına bağlamak. **Bağımlılık:** IP-18/19/20/23/27/28.

1. **29.1 Sepet:** Satır/adet/silme/kupon; boş durum, fiyat-stok değişimi ve girişte birleşme.
2. **29.2 Checkout:** E-posta/teslimat telefonu, adres, uygun kargo, fatura, tutar dökümü, ayrı izinler ve sürümlü metin teyidi. Telefon doğrulama yok.
3. **29.3 Ödeme:** Test sağlayıcıya geçiş, gerçek ödeme yükümlülüğü açıklaması, çift gönderim ve kesinti davranışı.
4. **29.4 Sonuç:** Başarılı/başarısız/bekleyen durum; yalnız sunucu doğrulamasıyla Ödendi; güvenli sipariş takip yolu.
5. Müşteri olaylarını izin sözleşmesine bağla; huni raporunu ölçülebilen kapsamıyla tamamla.

**Doğrulama:** Misafir ve test üyesi gerçek sandbox alışverişi; iki sekme, geri/yenileme, değişen fiyat/stok, yanlış callback, geç sonuç. **Bitiş:** Müşteri → ödeme → admin sipariş → kargo/iade zinciri aynı kayıtlarda çalışır. **Bağlar:** CART-01, CHK-01, PAY-01, LEG-01; AT-01/03/04/05/06/07/19/20.

### IP-30 — Bütünsel kalite ve kapasite

**Amaç:** Önceki paketlerin kanıtlarını tamamlamak ve kalan bütünleşme risklerini kapatmak. **Bağımlılık:** IP-13/24/25/27/28/29.

1. `roadmap.md` AT-01–AT-34 ve `design.md` UI01–UI24 kapsamlarını değerlendir; değişen tasarım ölçütlerinin güncel halini bağla.
2. Yetki/sahiplik, XSS/CSRF/SSRF, dosya/gizli bilgi, oran sınırı, oturum ve A/B yalıtım negatif senaryolarını çalıştır.
3. Mobil, klavye/ekran okuyucu, form/menü/modal, hata ve temel işletme görevlerini kontrol et.
4. 500 ürün/2.500 ve 1.000 ürün/5.000 kaynak görsel; gerçekçi varyant/geçmiş sipariş; eşzamanlı checkout ve arka plan görsel/CSV yükü altında ölç.
5. Sorgu planı, p95, hata oranı, DB/bellek/disk/inode ve medya kalitesini kaydet; önerilen hedefleri ölçülen sonuçtan ayır.
6. Açık kusurları önem/etki/sorumlu ile sınıflandır; yalnız gereken regresyonları tekrar çalıştır.

**Doğrulama:** Kritik finansal hatada tolerans yok; her V1 için gerçek sonuç ve kanıt; otomatik tarama yanında manuel kontrol. **Bitiş:** Yerel yayın adayı hazır; hosting/restore/üretim kontrolleri IP-31–34'te ayrıca açık. **Dışı:** “Bütün testler finalde başlasın” yaklaşımı. **Bağlar:** SEC-01, PERF-01, A11Y-01, DAT-02 ve bütün V1.

### IP-31 — Deneme yayını ve dağıtım

**Amaç:** Yereldeki sürümü seçilen hostingin gerçek koşullarında çalıştırmak. **Bağımlılık:** IP-04/23/30; H01–H06 ilgili erişimler.

1. Doğrulanmış barındırma modeli, alan adı/test alt alanı, PostgreSQL, worker ve kalıcı medya alanını kur. PG pakete dahilse gereksiz ikinci DB hizmeti alma.
2. Sürümlü build, ortam/gizli bilgi, migration, healthcheck, yeniden başlatma ve kontrollü dağıtım hattını uygula.
3. HTTPS, ödeme bildirim URL'si, e-posta gönderen doğrulaması ve Google callback'ini test ortamına doğru bağla.
4. Test ortamını erişim/indeksleme ve test alıcıları bakımından ayır. Gerçek müşteri verisini kontrolsüz kopyalama.
5. Hostingde sandbox ödeme/kargo/e-posta, kalıcı disk, worker ve kapasite kontrollerini tekrarla; yerel performans sonucunu hosting sonucu gibi yazma.
6. `ops.md`yi gerçek kurulum/dağıtım komutları, sorumlu ve hata/geri dönüş adımlarıyla oluştur.

**Bitiş:** Aynı belirli sürüm deneme ortamında gerçek bağlantılarıyla çalışıyor; G4 için hosting kanıtı var. **Dışı:** Bu paketin adı canlı satış onayı değildir. **Bağlar:** OPS-01/02, AT-26/28/34, ARCH-G01/08.

### IP-32 — Kurtarma, sürüm geçişi ve ikinci işletme

**Amaç:** Sorunda geri dönülebilen ve tekrar kurulabilen ürün. **Bağımlılık:** IP-31.

1. DB, medya, yapılandırma ve sırların yedek/bağımsız kopya yolunu seçilen hizmetin gerçek yetenekleriyle kur.
2. Temiz ortama geri yükle; gerekli anda dönüşü, örnek siparişi, stok/kupon/işleri ve sağlayıcı mutabakatını doğrula. Sağlayıcı gecelik yedeği, mimarinin RPO hedefini kendiliğinden sağlamaz.
3. RPO ≤15 dakika/RTO ≤4 saat mevcut hedeflerini ölç; sağlanmıyorsa farkı ve çözüm/maliyet kararını açıkça raporla. Hedefi sessizce gevşetme.
4. Sürüm/migration yükseltme ve güvenli geri dönüş sınırlarını prova et; eski şemaya kör uygulama dönüşü yapma.
5. B adlı sentetik işletmeyi aynı çekirdekten ayrı veri/anahtar/medya/konfigürasyonla kur; A verisine bütün yolları dene.

**Bitiş:** Kaynak hizmet kaybı varsayımında gerçek geri yükleme ve A/B kurulum kanıtı var; işletim kılavuzu güncel. **Bağlar:** REP-02/03, OPS-01/02; AT-16/25/26/27, ARCH-G05/06.

### IP-33 — Gerçek katalog, son kabul ve geçiş hazırlığı

**Amaç:** Test edilmiş yazılımı gerçek işletme girdileriyle yayın adayı yapmak. **Bağımlılık:** IP-32; H05/H07.

1. Gerçek ürün/fiyat/stok/görsel, firma iletişim ve onaylı sözleşmeleri deneme aktarımından geçir. Eski site varsa alan eşleme/URL/yönlendirme ve son fark planı yap.
2. Vergi/kargo/fatura ve kampanya politikalarının gerçek örneklerini işletmeyle kontrol et.
3. İşletme temsilcisine ürün, stok, kampanya, sipariş, kısmi iade, içerik ve destek görevlerini yaptır; yardım/hata/süre kaydını tut.
4. Açık kusur, bakım sorumlusu, erişim devri, gerçek hizmet giderleri ve canlı geri dönüş koşullarını gözden geçir.
5. `test/final.md`de G4 değerlendirmesini belirli commit/sürüm ve kanıtlarla kapat; eksik varsa yayın bekler.

**Bitiş:** Yayın adayı ve geçiş planı somut, temel görevler işletmece yapılabiliyor, kritik/yüksek kusur ve zorunlu açık yok. **Bağlar:** AT-24/30/31, LEG-01, FIN-01, OPS-02.

### IP-34 — Kontrollü canlı satış ve devir

**Amaç:** Doğrulanmış sürümün işletmeye gerçek teslimi. **Bağımlılık:** IP-33 ve o aşamadaki canlı geçiş talimatı/hesap hazırlığı.

1. Son veriyi aktar, üretim sır/alan adı/DNS/TLS/gönderen/sağlayıcı ayarlarını bağla; test verisini ayır.
2. Yayınlanan belirli sürümü ve geri dönüş planını kaydet; yeni ödeme kabulünü ve mevcut bildirim akışını kontrollü yönet.
3. İşletmenin yetkilendirdiği küçük gerçek sipariş/iade ile ödeme, stok, kargo yöntemi, bildirim ve mutabakatı doğrula.
4. Pilot izleme, hata/iş/yedek kontrolü; sorun halinde sorumlu ve müdahale adımları.
5. Sahip erişimi/MFA/kurtarma, veri çıktıları, teknik/kullanım belgeleri, eğitim ve bakım koşullarını devret; gereksiz geliştirici erişimini kaldır.

**Bitiş:** G5 üretim kabulü ve teslim kaydı var. **Sınır:** Bu planı hazırlamak, şu anda gerçek sipariş/iade başlatma veya canlıya dağıtım talimatı değildir. **Bağlar:** OPS-01/02, REP-03; AT-01/10/31 üretim doğrulaması.

### IP-35 — Bakım ve sonraki müşteri döngüsü

**Amaç:** Teslimden sonra güncel ve taşınabilir ürünü sürdürmek. **Bağımlılık:** IP-34; bakım kapsamı.

1. Güvenlik/bağımlılık güncellemesi, sağlayıcı değişikliği, hata, kapasite ve gideri izleyen bakım sürecini işlet.
2. Yedekten dönüş, alarm ve olay kılavuzlarını bakım sözleşmesinde belirlenen sıklıkla kontrol et.
3. Düzeltmeyi ortak çekirdekte test et; her mağazaya sürüm/migration/yapılandırma uyumuyla uygula.
4. Yeni müşteri için aynı kurulum akışını yeni firma verisi ve sağlayıcı hesabıyla tekrar et; A'nın kişisel/ticari verisini çoğaltma.
5. Yeni özellik talebini bakım hatasından ayır; kapsam/efor/gider etkisini kaydet.

**Bitiş:** Bu sürekli yaşam döngüsüdür; her bakım/güncelleme kendi tamamlanabilir görevi olarak açılır. İlk canlı teslim için bütün gelecekteki bakım işlerinin yapılması beklenmez. **Bağlar:** REP-03, OPS-01/02, F12.

## 4. Harici girdiler ve bekleme işleri

Bu liste yeni hizmet satın alma talimatı değildir. Gerekli girdinin ne zaman gerekeceğini gösterir. Anahtar/parola aşağıdaki tabloya veya sohbet raporuna yazılmaz.

| Kod | Girdi / sorumlu | Ne zaman? | Yoksa yapılabilecek iş |
| --- | --- | --- | --- |
| H01 | Hosting deneme erişimi ve kapsam teyidi / kullanıcı + sağlayıcı | IP-04; en geç IP-31 | Yerel geliştirme IP-05 ve sonrası bağımsız paketlerde ilerler |
| H02 | İşletmenin PayTR test hesabı/yetenekleri / işletme + sağlayıcı | IP-20'den önce | Yerel protokol/olumsuz test; gerçek sandbox açık kalır |
| H03 | Taşıyıcı anlaşması/API veya onaylı manuel yöntem / işletme | IP-17'de tarife; IP-21'de işlem | Tarife motoru ve sentetik test; gerçek kargo yöntemi doğrulanmaz |
| H04 | E-posta göndereni ve Google OAuth uygulaması / işletme + kullanıcı | IP-15; üretim alanı IP-31 | Yerel posta kutusu; gerçek Google/alan adı testi açık kalır |
| H05 | Vergi/fatura/iade/sözleşme/izin politikası / işletme + uzman | IP-03/14/16/23; son kontrol IP-33 | Veri sözleşmesi ve test örnekleri; onaylı politika yerine geçmez |
| H06 | Dışarıdan erişilebilir HTTPS test callback'i / kullanıcı | IP-20; kalıcı ortam IP-31 | Sözleşme testi; localhost gerçek callback test edilmiş sayılmaz |
| H07 | Gerçek katalog, logo, marka, metin ve eski veri / işletme | Örnekler IP-03/10; tam veri IP-33 | Sentetik veri; gerçek kalite/aktarımı bekleyen kayıt |
| H08 | Müşteri mağazası tasarım yönü / kullanıcı | IP-26 | Admin ve ticari servisler tamamlanabilir; müşteri UI'si başlamaz |

## 5. İş paketini ajana verme şablonu

Bu şablonda yalnız paket kimliğini değiştir. Gerçek projeyi VS Code'da aç; belgeler aynı kökte olsun. Büyük pakette örneğin `IP-18 / 18.1` diyerek alt görev verilebilir; üst paket bütün alt görevler bitene kadar açık kalır.

```text
Bu depoda yalnız IP-XX paketini uygula.
Önce varsa AGENTS.md ve README.md, work-packages.md içindeki paket kartı ve
ilgili intent.md / arch.md / design.md / roadmap.md bölümlerini oku.
Mevcut kodu, git durumunu ve bağımlılıkları kontrol et.
Kapsam içindeki işi uygula; kullanıcı değişikliklerini koru.
İlgili gerçek kontrolleri çalıştır ve test/final.mdye sonuçları kaydet.
Kanıt olmadan paketi doğrulandı işaretleme.
Değişen davranışı, dosyaları, testleri ve açık konuları Türkçe raporla.
Başka iş paketinin özelliklerini bu göreve ekleme.
```

### 5.1 İlk görev

**IP-00 ve IP-01 doğrulandı.** Ortam, kurulum, derleme ve HTTP kanıtları proje kökündeki `test/final.md` dosyasındadır. Sıradaki paket **IP-02**, projeye ayrılmış PostgreSQL geliştirme/test ortamını, migration ve veri temelini kurar. Yerel PostgreSQL 17 ikilileri çalışır, sistemdeki eski servis kapalı tutulmuştur.

### 5.2 Yeni oturumda devam

Yeni ajan oturumu: varsa `AGENTS.md` → `work-packages.md` aktif paket/durum → proje kökündeki `test/final.md` son kayıt → varsa `git status`/ilgili diff. Konuşma hafızası tek ilerleme kaynağı değildir. Son testin sürümüyle mevcut kod farklıysa yalnız etkilenen kanıtın geçerliliği tekrar değerlendirilir.

## 6. Gereksinim ve kabul kapsamı

| Gereksinim grubu | Ana uygulama paketleri | Son doğrulama |
| --- | --- | --- |
| REP-01, REP-02, REP-03 | IP-01/02/05/08/31/32/34/35 | A/B kurulum ve yalıtım; AT-16/27 |
| ADM-01, IAM-01 | IP-05/07/08/24 | UI01–09/17/18; AT-15 |
| CAT-01, CAT-02, CAT-03 | IP-09/10/11/13 | AT-14/22; UI09–11 |
| INV-01 | IP-12/18/20/22 | AT-02/06/10; UI12 |
| ORD-01, ORD-02 | IP-19/21/22 | AT-10–13; UI13/14 |
| PRM-01 | IP-16/18/20/22/28 | AT-08/09; UI15 |
| SHP-01, FIN-01, PAY-01 | IP-17/20/21/22/23 | AT-03–06/10–12/32/33; UI16 |
| CRM-01, ACC-01, ACC-02, SUP-01 | IP-15/25/28 | AT-17/18/30 |
| CMS-01, LEG-01, SEO-01 | IP-14/26/27/29/33 | AT-13/19/24; UI22 |
| WEB-01, WEB-02, WEB-03, CART-01, CHK-01 | IP-18/26/27/28/29 | AT-01/07/23; UI20/21 |
| ANA-01, ANA-02, MSG-01 | IP-06/24/25/27/29 | AT-20/21/28; UI04–08 |
| DAT-01, DAT-02, DAT-03 | IP-02/03/04/11/13/24/30 | Gerçek PG/işlem/sorgu ve kapasite kanıtları |
| UX-01, A11Y-01, PERF-01, SEC-01 | Her ilgili paket; bütünsel IP-30/31 | AT-15–24/29/34 |
| OPS-01, OPS-02 | IP-01/05/06/31/32/34/35 | AT-25/26/28/31/34 |
| INT-01, INT-02 | V1 Türkiye/Türkçe/TRY: IP-08/17/20/27/29 | AT-32/33; ek ülke/dil/döviz ertelenebilir |
| INT-03 | Veri akışı/saklama değerlendirmesi IP-04/14/31/33; yabancı pazar sonraki sürüm | İlgili işletme/uzman girdisi; pazar açılışında ek kanıt |
| BR-01–BR-12 | IP-03 temeli, ilgili ticari paketler | Para/stok/tekrar/yetki/tarih için gerçek olumlu ve olumsuz testler |

### 6.1 Kapsam dışı kalmaya devam edenler

Çok satıcılı pazar yeri, çok depo optimizasyonu, ERP/WMS/pazaryeri senkronu, puan/sadakat/hediye bakiye, abonelik ödeme, mobil uygulama, ürün yorum sistemi, yapay zekâ araması, reklam yönetimi ve genel amaçlı site kurucu V1'e kendiliğinden eklenmez. Yabancı pazar ve ek dil/döviz kullanıcı kararıyla sonraya kalabilir. Mevcut bir V1 gereği ise bu listeye sessizce taşınamaz.

### 6.2 İlk teslimin sınırı

Bu dosya bütün işi tanımlar; 36 paketin uygulanmış olduğu anlamına gelmez. IP-00 ortam envanteri ve geçici PostgreSQL bağlantı provasıyla, IP-01 çalışır uygulama iskeleti ve kalite kontrolleriyle doğrulandı. Sıradaki IP-02'dir. Gerçek ticaret işlevleri, sağlayıcı hesapları ve satın alınmış hosting henüz yoktur.
