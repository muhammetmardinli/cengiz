# IP-03 — Teknik deneme ve para sözleşmesi

**Tarih:** 1 Kasım 2026. **Kapsam:** Yerel PostgreSQL 17.6 üzerinde küçük uygulanabilirlik denemeleri; üretim kimlik, stok, kupon, ödeme ve worker modülleri henüz kurulmadı. Kod ve komutlar `scripts/spikes`, para çekirdeği `packages/commerce` altındadır. Bu belge `arch.md` kararlarının IP-03 kanıt ekidir.

**Sonraki sürüm notu:** IP-05'te Better Auth 1.6.33 güvenlik taraması sonrası 1.7.14'e yükseltildi; opsiyonel Svelte peer çakışması giderildi. Aşağıdaki 1.6.33 sonuçları IP-03 tarihsel kaydıdır. Güncel paket ailesi ve karar [IP-05 güvenlik kaydındadır](ip05-security.md); IP-03 denemeleri yeni sürümde de tekrar geçti.

## Kararlar ve değişme koşulları

| Konu | IP-03 kararı ve gerekçesi | Maliyet, sınır ve yeniden açma koşulu |
| --- | --- | --- |
| Kimlik | Better Auth **1.6.33**, resmî Drizzle adaptörü, node-postgres ve TOTP ile yerel signup → TOTP etkinleştirme → doğrulama geçti. | Son `1.7.14` npm kurulumu, opsiyonel `@sveltejs/kit@3` → TypeScript 6 eş bağımlılığı ile projenin TS 5.9.3 sürümünde `ERESOLVE` verdi. `1.6.33` temiz çözüldü. IP-05'te güvenlik/güncelleme ve e-posta doğrulamalı gerçek akış yeniden incelenecek; deneme hesabı üretim hesabı değildir. |
| Kalıcı işler | pg-boss **12.38.0** `fromDrizzle(tx, sql)` ile Drizzle transaction'ına iş ekledi. Rollback'te hem satır hem iş yok; commit'te ikisi var. `transactional: true` worker ilk hatada yazıyı geri aldı, tekrarında bir etki yazdı. | İşlevsel worker IP-06'da. Harici e-posta/ödeme çağrısı bu transaction'a sokulmaz; sağlayıcının kendi tekrar güvenliği ve mutabakatı ayrıca gerekir. Yönetilen hostingin kalıcı worker/PG yetkisi IP-04'te test edilir. |
| Son stok ve kupon | PG `UPDATE ... WHERE remaining > 0 RETURNING` koşullu atomik güncelleme yöntemi seçildi. Stok 1 / 20 istekten 1'i, kupon 1 / 20 istekten 1'i kazandı. Başarısız ödeme için hak geri açılıp 20 istek tekrarlandığında yine 1 kazanan çıktı. | Bunlar son ürün şeması ve rezervasyon süre aşımı motoru değildir. IP-12/16/18'de rezervasyon kaydı, süre, ödeme sonucu ve birden çok satırda sabit kilit sırası eklenecek. |
| Tekrarlı olay | Benzersiz olay anahtarı ve `ON CONFLICT DO NOTHING` ile 20 aynı olaya 1 DB etkisi. | Aynı anahtarın farklı içerikle gelmesi ayrıca istek özetiyle reddedilecek. Sağlayıcı imzası, sıra değişimi ve geç callback IP-20'de gerçek protokolle sınanacak. |
| Para | `bigint` küçük birim + `TRY`; API sınırında ondalık string. `Number`/ikili float ile para hesabı yapılmaz. Vergi oranı baz puan; çarpma/bölme tam sayıda yarım yukarı yuvarlanır. | V1 TRY/Türkiye kararı değişirse kur ve para birimi sözleşmesi yeniden açılır. Vergi sınıfı ve resmî fatura yaklaşımı işletme/uzman onayı gerektirir. |
| Fiyat gösterimi | Kullanıcı ilk mağazada müşteriye **KDV dahil** fiyatı ve ürün indirimi ile sepet kuponunun **birleşmemesini** seçti. Hesap çekirdeği tek `discount` türü kabul ederek bu sınırı uygular. | Ürün kategorisi bazındaki gerçek KDV oranı, kargo vergisi, kupon koşulu, ücretsiz kargo eşiği ve iade edilen kargo bedeli işletme/uzmanla IP-17/18/22 öncesi kesinleşir. KDV hariç yol yalnız teknik sözleşme olarak test edildi. |
| Görsel | 10 sentetik rastgele pikselli 2400×1600 JPEG, WebP 320/640/1200 dönüştürmesi; kaynak başına 10 MB ve 12 MP deneme sınırı. | Gerçek 10–20 ürün fotoğrafı verilmedi. Sentetik gürültü sıkıştırma/kalite dağılımını temsil etmez; gerçek kalite, EXIF, renk, alfa ve çok büyük dosyalar IP-10 öncesi ayrıca ölçülür. |

## Kesin para ve zaman örnekleri

Tutarların tamamı **kuruş** cinsindedir. Vergi dahil satırda tahsilatın içindeki vergi `round(gross × oran / (10000 + oran))` olarak ayrılır; tahsilata ikinci kez eklenmez. Vergi hariç satırda vergi `round(net × oran / 10000)` eklenir. Bu denemelerde %20 = 2000 baz puan, %10 = 1000 baz puan yalnız aritmetik örneğidir; ürünün yasal vergi sınıfını belirlemez. Sabit indirim, satır brütlerine oransal pay ve **en büyük kalan** ile dağıtılır; eşit kalanlarda satır kimliği artan sıradadır. İade, siparişte saklanan birim payından hesaplanır; güncel kampanyadan tekrar fiyatlandırılmaz.

| Senaryo | Elle hesap | Sonuç |
| --- | --- | --- |
| Ürün indirimi | 2 × 120,00 TL = 240,00; %10 ürün indirimi 24,00; ürün 216,00; KDV dahil kargo 30,00 | Tahsilat **246,00 TL**; ürün iç KDV 36,00; kargo iç KDV 5,00; bir ürün iade payı 108,00 TL |
| Karışık vergi + sabit indirim | A: 120,00 TL ve %20; B: 108,00 TL ve %10; toplam 228,00; 1,00 TL indirim ağırlıkla 0,53 + 0,47 | Tahsilat **227,00 TL**; A iç KDV 19,91; B iç KDV 9,78 |
| Tek kuruş / kısmi iade | 2 × 1,00 TL üründen 0,01 TL indirim; 1,99 TL payı adetlere 1,00 ve 0,99 dağıtılır | İlk adet iade payı **1,00 TL**, ikinci adet **0,99 TL**; aynı adet kimliği ikinci iade isteğinde ledger ile engellenmeli |
| Vergi hariç teknik karşı örnek | 100,00 TL ürün + %20 vergi; 10,00 TL kargo + %10 vergi | 120,00 + 11,00 = **131,00 TL** |
| Saat sınırı | DB'de `2025-12-31T22:30:00.000Z` UTC anı | `Europe/Istanbul` rapor gününde **1 Ocak 2026 01:30**; satış/kupon sınırları yerel takvimle yorumlanıp UTC ana çevrilir |

Para sözleşmesi: siparişte `currency`, satırdaki brüt, indirim, vergi, tahsil edilebilir tutar ve adet başına iade payı kalıcı anlık kopya olur. Kısmi iadelerin toplam üst sınırı, önceki iadeler ve doğrulanmış tahsilat IP-22 transaction'ında korunur. `packages/commerce` çekirdeği bu ledger'ı henüz içermez. Vergi dahil gösterim kullanıcının ürün fiyatı tercihidir; vergi/fatura mevzuatı onayı değildir.

## Ölçüm ve açık girdiler

- `npm.cmd run spike:ip03`: 6 alt deneme geçti; Better Auth/Drizzle/PG TOTP, stok yarışı, kupon yarışı ve çözümü, tekrarlı olay, transaction içinde iş ekleme/geri alma, transactional worker tekrar etkisi. Deneme tabloları rastgele adlandırılmış test şemalarında açılıp temizlenir.
- `npm.cmd run spike:media`: Temiz kurulum sonrası 10 sentetik kaynak toplam **29.767.637 byte**, üçer WebP türevi toplam **4.606.322 byte**; yaklaşık **4.017 ms** duvar, **3.703 ms** CPU, **139 MB** tepe RSS. Tek makine/tek ölçüm; kapasite taahhüdü değildir.
- `npm.cmd run test -w @cengiz/commerce`: 6 para testi geçti. Ürün indirimi ve kupon aynı hesap girdisinde birleşemez.
- **Ürün/proje sahibi ve işletme:** gerçek fotoğraf, gerçek vergi/kargo/iade/kupon politikası, ilk katalog/SKU hacmi, aylık TL bütçe ve dış sağlayıcı test hesabı. Vergi/fatura sınıfı için uzman gerekir. Bu girdiler ilgili ürün modülü ve G1/G2 kabulünde kapatılır.
- **Açık sınır:** PayTR/kargo/e-posta gerçek hesabı, imza doğrulama, callback sıra değişimi, katalog sorgu bütçesi, ikinci işletmenin tam veri/dosya/anahtar yalıtımı ve hosting maliyeti bu pakette kanıtlanmadı. `roadmap.md` G1, ARCH-G02/03/04 kapıları bütünüyle geçmiş sayılmaz.

Kaynak API belgeleri: [Better Auth 1.6 TOTP](https://better-auth.com/docs/1.6/plugins/2fa), [Better Auth 1.6 Drizzle](https://better-auth.com/docs/1.6/adapters/drizzle), [pg-boss transaction worker](https://github.com/timgit/pg-boss/blob/master/docs/api/workers.md), [pg-boss iş ve transaction adaptörü](https://github.com/timgit/pg-boss/blob/master/docs/api/jobs.md).
