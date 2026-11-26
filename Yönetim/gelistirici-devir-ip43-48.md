# Geliştirici devir paketi — IP-43–IP-48

**Paket tarihi:** 25 Kasım 2026  
**Amaç:** Projeyi geliştirme için devretmek ve tamamlanan değişiklikleri geri alıp yeni sürüm olarak yükseltmek.

## Bu paketin kapsamı

Bu arşiv, proje kaynak kodunu, yapılandırma örneklerini ve Markdown belgelerini içerir. `node_modules`, yerel veritabanı/medya verileri, günlükler, `.env.local` ve diğer gizli ortam dosyaları pakete dahil edilmez. Gerçek anahtarlar, kullanıcı verileri ve canlı veritabanı bu arşive eklenmemelidir.

İş paketlerinin yetkili kapsamı ve kabul ölçütleri [`work-packages.md`](work-packages.md) içindedir:

- **IP-43 — Katalog oluşturma ve güvenli canlıya aktarım:** Yerel hazırlık tamamlandı. Betik, güvenlik ilkeleri ve canlıya aktarım/geri alma prosedürü [`ip43-catalog-bootstrap.md`](ip43-catalog-bootstrap.md) içindedir. Canlı `--apply` çalıştırılmamıştır; geliştirici bunu canlı ortamda çalıştırmamalıdır.
- **IP-44 — Menü, ana sayfa ve koleksiyon sunumu:** IP-42/IP-43 veri hazırlığına bağlıdır. Öncelikli uygulama paketidir.
- **IP-45 — Müşteri giriş, kayıt ve doğrulama deneyimi.**
- **IP-46 — Sepete ekleme akışı.**
- **IP-47 — Yönetici arayüzü iyileştirmesi.**
- **IP-48 — DHL anlaşması ve entegrasyon hazırlığı:** Dış belgeler, test kimlikleri ve sabit çıkış IP'si onayı olmadan canlı entegrasyon veya gerçek gönderim yapılmamalıdır.

İş paketleri bağımlılıklarına göre sırayla uygulanmalı; IP-45/46/47 bağımsız geliştirilebilir. Tasarım ve mimari için `Yönetim` altındaki ilgili Markdown belgelerini, özellikle `design.md`, `arch.md`, `roadmap.md` ve `work-packages.md` dosyalarını okuyun. Belgeler kapsamın parçasıdır; kod değişiklikleriyle uyumlu olacak şekilde güncellenmelidir.

## Geliştirici için talimat

1. Önce `README.md`, varsa `AGENTS.md`, bu devir belgesi ve ilgili iş paketi/tasarım belgelerini okuyun.
2. Depodaki mevcut kodu ve testleri inceleyin; projeyi sıfırdan oluşturmayın. Devir paketindeki başlangıç değişikliklerini koruyun, ilgisiz dosyaları yeniden biçimlendirmeyin veya silmeyin.
3. Kabul ölçütlerini ve mevcut arayüz davranışını koruyarak yalnızca üzerinde çalışılan IP kapsamını uygulayın. IP-42/IP-43 veri güvenliği kararlarını ve yayın varsayılanlarını gevşetmeyin.
4. Veritabanı değişikliği gerekiyorsa migration, test ve geri alma yolunu ekleyin. Test verisini canlı mağazaya taşımayın.
5. İlgili lint, typecheck, test ve üretim build komutlarını çalıştırın. Sonuçları, çalıştırılamayan kontrollerin nedenleriyle birlikte raporlayın.
6. Ekran değişikliklerinde masaüstü ve mobil görünümü, klavye erişimini, boş/yükleniyor/hata durumlarını ve ilgili iş paketindeki kabul ölçütlerini doğrulayın.
7. Canlı ortam, ödeme, e-posta, DHL veya üretim veritabanında işlem yapmayın. Gerçek sırları kaynak koda, Markdown'a, loglara ya da arşive yazmayın.

## Geri teslim biçimi

Geliştirici aşağıdakileri tek bir güncel proje klasörü veya ZIP olarak geri teslim etmelidir:

- Çalışan kaynak kodun tamamı ve güncellenmiş Markdown belgeleri.
- Tamamlanan IP numaraları ile dosya/değişiklik özeti.
- Çalıştırılan komutlar ve test/build sonuçları.
- Migration ve yapılandırma notları; gerekiyorsa güvenli yükseltme/geri alma adımları.
- Tamamlanmayan kabul ölçütleri, engeller ve gereken işletme/sağlayıcı girdileri.

Yalnızca kod parçaları veya ekran görüntüsü teslimi yeterli değildir. `.env.local`, gizli anahtarlar, canlı veritabanı dökümü ve kullanıcı/ödeme verileri geri teslim arşivine konmamalıdır. Teslim alınan değişiklikler gözden geçirilip doğrulandıktan sonra ayrı bir yükseltme/yayın işlemi yapılır; bu devir paketi tek başına canlıya çıkış izni değildir.

## Devir öncesi doğrulama durumu

- `npm run catalog:batmanlife -- --check` geçti: 2 kök, 11 grup ve toplam 149 katalog girdisi doğrulandı. Bu kontrol veritabanına bağlanmaz.
- `node scripts/release-check.mjs` tam yayın onayı vermedi: çalışma ortamında Node 26 var, proje Node 24 bekliyor; canlı ödeme hâlâ engelli. DNS, TLS, yedek geri yükleme, e-posta ve ödeme kabulü sunucuda ayrıca doğrulanmalıdır.
