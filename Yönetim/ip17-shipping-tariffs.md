# IP-17.2 — Kargo tarife ve ücret hesabı

## Kapsam

Bu alt paket, IP-17.1'in uygun adres sonucunu kullanarak ödeme öncesi kargo
ücretinin sunucu tarafında deterministik üretilmesini sağlar:

- sabit ücret,
- ürün/sepet indirimi sonrası tutara göre ücretsiz kargo eşiği,
- ağırlık kademesi,
- desi kademesi,
- gerçek ağırlık ile desi karşılığının büyüğünü kullanan `billable` yöntemi.

Para TRY kuruşu olarak string taşınır ve hesaplamada `bigint` kullanılır.
Kargo bedeli istemciden alınmaz. `merchandiseSubtotalMinor`, IP-18'in
sunucu tarafından doğruladığı indirim sonrası ürün toplamı olmalıdır; istemci
toplamı tek başına güvenilir değildir.

## Birim ve formül

Ürün ağırlığı gram, ölçüler milimetredir. Her satırın ağırlık ve hacmi adetle
çarpılır. Toplam hacimden:

`desi = max(1, ceil(toplam hacim mm³ / 3.000.000))`

`billable` yönteminde karşılaştırılan değer:

`max(toplam gerçek gram, desi × 1.000 gram)`

Tarife kademeleri artan `upTo` sınırıyla tanımlanır ve ilk eşleşen kademe
kullanılır. Hiçbir kademe eşleşmezse hesap başarısız olur; düşük ücret
varsayılmaz. Ağırlık/desi gereken yöntemde eksik fiziksel veri de açık hata
üretir.

Ücretsiz kargo eşiği `merchandiseSubtotalMinor >= threshold` olduğunda kargo
bedeli sıfırlanır. Eşik, kargo bedeline veya vergiye değil, sunucu tarafından
hesaplanmış indirim sonrası ürün toplamına uygulanır.

## Snapshot ve sınırlar

`calculateShippingQuote` sonucu tarife sürümünü, adres kural sürümünü, ücret
temelini, ağırlık/desi metriklerini ve kargo bedelini taşır. IP-18 bu çıktıyı
teklif snapshot'ına kopyalamalı; adres, kampanya veya tarife değişince eski
teklif yeniden kullanılmamalıdır.

Bu alt paket tarife yönetim ekranı, veritabanında kalıcı tarife revizyonu,
taşıyıcı API'si, etiket, gönderi veya takip üretmez. Yönetim ve taşıyıcı
yetenek sözleşmesi IP-17.3, gönderi operasyonu IP-21 kapsamındadır.

## Doğrulama

- Sabit ücret ve eşik altı/üstü ücretsiz kargo.
- Adetle çarpılan ağırlık ve hacim.
- Desi kademesi ve billable ağırlık.
- Kuruş kaybı olmadan string/bigint para hesabı.
- Eksik fiziksel veri ve tarife kademesi açığı.
- IP-17.1 uygun olmayan adresin ücretlendirilmemesi.
