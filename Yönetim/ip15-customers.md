# IP-15 — Müşteri kimliği, e-posta ve CRM

## Kimlik ve üyelik

Müşteri kimliği Better Auth 1.7.14 üzerinde `/api/customer-auth` yolundadır. Yönetici ile aynı `auth_user` temel şemasını kullanır; `cengiz-customer` çerezi yönetici çerezinden ayrıdır. Yönetici API'si ayrıca aktif staff üyeliği ve TOTP güvencesi ister; müşteri oturumu yönetici erişimi vermez. Müşteri API'si e-posta doğrulanmadan profil açmaz. `membership_activated_at` ilk doğrulanmış müşteri oturumunda yazılır; `auth_user.created_at` üyelik tarihi diye kullanılmaz. Telefon yalnız adres/teslimat alanıdır, OTP yoktur.

E-posta/parola kayıt, giriş, çıkış, yeniden doğrulama gönderimi, parola sıfırlama ve iki adımlı e-posta değiştirme Better Auth uçlarıyla çalışır. Doğrulama e-postası uygulamanın IP-06 outbox/yerel posta kuyruğuna gider. 15 dakikalık imzalı Better Auth doğrulama belirtecine ek olarak rastgele 192 bit kanıtın hash'i `customer_email_tokens` tablosunda tutulur. İlk açılış bu kanıtı atomik tüketir; eski, tekrar kullanılan veya süresi dolan bağlantı reddedilir. Parola sıfırlama bağlantısı URL parçasıyla `/hesap/parola-yenile` yardımcı ekranına gelir; token sunucu URL sorgusuna gönderilmez. Kurtarma belirteci Better Auth tarafından tek kullanımlık tutulur ve başarılı sıfırlama oturumları iptal eder. Kayıt, yeniden gönderim ve kurtarma yanıtları hesap varlığını açıkça bildirmez; e-posta başına oran sınırı vardır.

Google adaptörü `GOOGLE_CLIENT_ID` ile `GOOGLE_CLIENT_SECRET` birlikte sağlanırsa açılır. Better Auth OAuth state/callback denetimini ve Google kimlik doğrulamasını yapar; doğrulanmamış Google e-postası müşteri oturumu alamaz. Aynı e-posta üzerinden örtük hesap birleştirme kapalıdır; mevcut hesap için oturum içinden açık bağlama gerekir. Kimlik bilgileri sağlanmadığından yerel gerçek Google oturumu denenmedi. H04 erişimi sağlanana kadar Google kullanıcı akışı **Engelli** olarak kalır; sahte state/callback reddi sentetik testte doğrulandı. Google yöntemi yönetici MFA'sını değiştirmez.

## Profil, misafir ve CRM

`customer_profiles` üye/misafir ayrımını, `customer_addresses` mağaza kapsamlı adres defterini tutar. Adminin eklediği misafir kaydı doğrulanmış e-posta, üyelik veya pazarlama izni üretmez. Misafir geçmişinin üyeye bağlanması yalnızca güvenilen checkout sürecinin ürettiği 256 bit tek kullanımlık `guest_ownership_claims` kanıtıyla yapılır; aynı e-posta/telefon eşitliği kullanılmaz. Bu işlem misafir profilini üye profiline sessizce dönüştürmez; ilerideki sipariş ilişkileri kanıt kaydını esas alır.

`/yonetim/musteriler` ad/e-posta ve tür filtresiyle sayfalı liste sunar. Yetkili `customers.write` ile misafir kaydı ekleyebilir. Kartta doğrulama, üyelik tarihi, adresler ve amaç/kanal/tarih bazında IP-14 izin geçmişi vardır. Sipariş, iade ve tahsilat verisi henüz yoktur; bunlar `0` gibi gösterilmez. Finans tanımı IP-19/20/22 kayıtları geldikçe doğrulanmış tahsilat eksi doğrulanmış iade olarak uygulanacak. Müşteri giriş ve hesap ekranlarının görsel tasarımı IP-26/28 kapsamındadır.

## Sınırlar ve doğrulama

`0011_absent_echo.sql` ve `0012_woozy_falcon.sql` geliştirme/test PostgreSQL'e uygulandı. `packages/customers/tests/customer.test.ts` gerçek DB'de doğrulama süresi/tekrarı, oturum ayrımı, e-posta değişimi, parola sıfırlama, oran sınırı, posta kesintisi, adres, misafir sahiplik kanıtı, admin kaynaklı kaydın izinsiz oluşu ve sahte Google callback'i sınar. Üretim HTTP testi panel ve API yetkisini denetler. Gerçek Google akışı, müşteri ekran görseli ve sipariş temelli segment/harcama hesapları açık kalır.

Kimlik akışı için kurulu Better Auth sürümünün kodu ve [e-posta](https://better-auth.com/docs/concepts/email), [hesap bağlama](https://better-auth.com/docs/concepts/users-accounts), [Google](https://better-auth.com/docs/authentication/google) belgeleri kontrol edildi.
