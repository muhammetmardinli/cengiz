# BatmanLife yayın hazırlığı

20 Kasım 2026. Marka: **BatmanLife**. Ana adres: **https://batmanlife.com**.
Alan adı Hosting.com.tr'de, seçilen hizmet AktifSunucum Node.js Titan; aktivasyon bekleniyor.

## Tamamlanan yerel yapılandırma

- Mağaza adı, iletişim telefonu (BATMANLIFE_PHONE), ana sayfa SEO başlığı/açıklaması.
- WhatsApp target is supplied through the protected BATMANLIFE_WHATSAPP server environment variable.
- Mevcut metin logo kullanımı ve espresso/ekru BL sekme simgesi. Yüklenmiş logo varsa korunur.
- Ayarlar ve yayın yeni sürüm olarak kaydedilir; eski sürümler ve denetim kaydı korunur.
- Yayımlanmamış tasarım değişiklikleri otomatik yayımlanmaz; marka alanları taslak ve mevcut yayında ayrı güncellenir.

Yeniden uygulama (Node 24, proje kökü):

```sh
node --import tsx scripts/configure-batmanlife.mts
node --import tsx scripts/configure-batmanlife.mts --apply
```

İlk komut önizleme, ikincisi kayıt yapar. STORE_CODE ile seçilen mevcut mağazayı günceller; aynı verilerde yeni sürüm oluşturmaz. Ortam `CENGIZ_ENV_FILE` veya `.env.local` üzerinden okunur. Sunucuya aktarırken mevcut mağaza kodunu koruyun; bu kod müşteriye görünen marka değildir.

## Hizmet aktif olunca

1. Node 24, PostgreSQL sürümü/pg_trgm, SSH ve kesintisiz bağımsız worker desteğini doğrulayın. Web ve worker aynı kalıcı medya dizinine erişmeli.
2. Sunucuda ayrı uygulama/migration veritabanı yetkilerini kurun. Yerel `.env.local` ve geliştirme parolalarını sunucuya taşımayın. Gizli anahtarları yeni ortamda oluşturun; şifreli mevcut bağlantılar taşınacaksa ilgili şifreleme anahtarının güvenli aktarımı gerekir.
3. Katalog, mağaza yapılandırmaları ve medya birlikte aktarılmalı. Test hesaplarını/siparişlerini canlı mağazaya otomatik aktarmayın. Veri aktarımından önce yedek alın.
4. Web ve worker süreçlerini otomatik yeniden başlayacak şekilde kurun; PostgreSQL ve medyanın yedek/geri yükleme denemesini yapın.
5. HTTPS kurulduktan sonra APP_ORIGIN=https://batmanlife.com ve yönetimde izinli kök adresini birlikte ayarlayın. www.batmanlife.com ana adrese yönlendirilmeli. DNS adresleri sağlayıcıdan gelmeden uydurulmaz; mevcut posta kayıtları korunur.
6. Alan adı üzerinde giriş, doğrulama, ürün görselleri, sepet, sipariş, ödeme bildirimi ve e-posta teslimi doğrulanmalı. STOREFRONT_INDEXING yalnız yayın onayı ve kontrollerden sonra enabled yapılmalı.

## Açık yazılım işleri ve işletme girdileri

**Hizmetin aktif olması tek başına satışa hazır olmak anlamına gelmiyor.**

- Next.js/eslint-config-next 16.4.6 sürümüne güncellendi. Kurulum denetiminde diğer bağımlılıklarda 9 orta seviye bulgu kaldı.
- `packages/integrations/src/runtime.ts` yalnız `INTEGRATIONS_MODE=local` ve localhost origin kabul ediyor. Gerçek domain için üretim adaptörleri ve depolama yapılandırması uygulanıp test edilmeli; kontrolü kaldırıp yerel adaptörleri canlıymış gibi kullanmak yeterli değildir.
- Gerçek doğrulama/sipariş e-postası teslimi henüz bağlı değil; gönderen adres ve alan adı doğrulaması gerekiyor. Henüz var olmayan bir e-posta adresi mağaza iletişimine eklenmedi.
- PayTR canlı ödeme, bildirim, iade ve mutabakat doğrulaması gerekli. Anahtarlar sohbet veya Git içine yazılmamalı.
- Ticari unvan, vergi bilgileri, işletme adresi, destek e-postası, kargo/iade koşulları ve onaylanmış sözleşme içerikleri işletmeden gelmeli. Marka adı ticari unvan yerine otomatik yazılmaz.
- Sosyal hesap adresleri verilmedi; rastgele BatmanLife hesaplarına bağlantı eklenmedi.
- Tasarım: design.md ve design müşeri.md paleti/yerleşimi korundu.

Bu belge sunucuya dağıtım veya canlı ödeme onayı değildir; uzak kurulum henüz yapılmadı.
