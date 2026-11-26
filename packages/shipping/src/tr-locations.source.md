# Türkiye il–ilçe verisi

- Kaynak: [TurkiyeAPI](https://api.turkiyeapi.dev/v1/provinces), [veri alanları](https://docs.turkiyeapi.dev/tr/v1/guide/provinces).
- Alındığı tarih: 9 Kasım 2026. Sürüm: `tr-2026-11-09`.
- Kapsam: 81 il, 973 ilçe. Yalnız kimlik, ad ve il–ilçe bağı tutulur. Nüfus, koordinat ve kişisel veri alınmaz.
- Kaynağın [MIT lisansı](https://github.com/ubeydeozdmr/turkiye-api/blob/main/LICENSE), `tr-locations.LICENSE` dosyasında korunur.

Liste checkout sırasında dışarıdan çağrılmaz. İstemci seçenekleri ve sunucu doğrulaması aynı sürümlü JSON'u kullanır; bir ilçe yalnız kendi ilinde kabul edilir. Türkçe büyük/küçük harf ve ASCII yazımı desteklenir. Geçersiz eski kayıtlar sessizce başka ilçeye taşınmaz; müşteri yeniden seçer.

Kaynak kamuya açık üçüncü taraf verisidir; kişinin adreste oturduğunu, açık adresi veya bina numarasını doğrulamaz. Resmî adres/kargo teslimat doğrulaması iddiası yoktur.

Güncelleme: kaynağı yeniden indirip yalnız `id/name/districts` alanlarını ayırın; yinelenen kimlik, eksik il ve boş ilçe listesini reddedin. `tr-locations.json`, `locations.ts` sürümü ve bu kayıt birlikte gözden geçirilip değiştirilmeli; `locations.test.ts` güncel sayılarla çalıştırılmalıdır. İdari değişiklik varsa eski siparişlerin adres anlık kopyalarını değiştirmeyin. Böylece çalışma anında dış servis değişimi veya kesintisi satın almayı etkilemez.
