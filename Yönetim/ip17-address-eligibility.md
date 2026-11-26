# IP-17.1 — Türkiye adres uygunluğu

## Kapsam

Bu alt paket, ödeme öncesi kargo teklifi oluşturulmadan önce adresin teknik olarak
desteklenen teslimat kapsamına girip girmediğini belirler. Türkiye dışı adresleri,
geçersiz posta kodlarını, desteklenmeyen/bloklanmış il-ilçe kurallarını ve
bloklanmış posta kodlarını reddeder.

Ücret hesabı, desi/ağırlık tarifesi, yönetim ayarlarının kalıcı saklanması ve
taşıyıcı API'si bu alt paketin dışındadır. Bunlar sırasıyla IP-17.2 ve IP-17.3'te
ele alınacaktır. Bu pakette henüz gönderi veya etiket oluşturulmaz.

## Sözleşme

`@cengiz/shipping` içindeki `normalizeAddress` adres alanlarını doğrular ve
Türkçe büyük harf/boşluk normalizasyonu yapar. `checkAddressEligibility`
normalleştirilmiş adresi, sürüm numarası bulunan kural kümesiyle değerlendirir.
Sonuç her zaman `eligible`, sabit bir `code`, normalleştirilmiş `address` ve
`rulesVersion` içerir.

İl listesi kod içinde yalnız temel ülke doğrulaması için bulunur. İlçe listesi
kendiliğinden tahmin edilmez; işletme yalnız desteklediği ilçeleri
`allowedDistricts` ile açıkça sınırlandırabilir. İlçe kuralı yoksa il geçerli
olduğu sürece ilçe metni kabul edilir; gerçek tarife ve taşıyıcı yeteneği sonraki
alt paketlerde ayrıca kontrol edilir.

Kural sürümü bir teklifin içine kopyalanmadan adres sonucu tek başına sipariş
kanıtı sayılmaz. IP-17.2, ücret teklifine bu sürümü ve kural sonucunu snapshot
olarak taşımalıdır.

## Doğrulanan durumlar

- Türkiye ve desteklenen il için olumlu sonuç.
- Türkçe adres normalizasyonu ve 5 haneli posta kodu.
- Engelli ilçe ve posta kodu.
- Desteklenmeyen ülke, il ve posta kodu aralığı.
- Ters posta kodu aralığı ve bozuk adres girdisi.

## Açık konular

- Yönetim panelinden kural düzenleme ve veritabanında sürümlü saklama: IP-17.3.
- Sabit ücret, ücretsiz kargo eşiği ve ağırlık/desi: IP-17.2.
- İlçe/posta kodu listesinin işletme tarafından kesinleştirilmesi: H05 işletme
  girdisi; kod varsayılanı geniş kapsamlı ve açık kurallı davranıştır.
- Taşıyıcı gönderi/etiket/takip işlemleri: IP-21.
