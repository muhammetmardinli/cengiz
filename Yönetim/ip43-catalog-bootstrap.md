# IP-43 — BatmanLife katalog oluşturma ve güvenli aktarım

Bu paket yalnızca onaylanan **Kadın** ve **Erkek** giyim ağacını hazırlar. Taraftar, ev ve araç kategorileri sonraki faza bırakılmıştır.

## Güvenlik ilkeleri

- Araç eklemelidir: mevcut kategoriyi güncellemez veya silmez.
- Var olan slug, üst kategori ve ad uyuşmuyorsa işlemi durdurur.
- Yeni kayıtları `draft`, `menuVisible=false`, `homeVisible=false` oluşturur.
- Ürün–kategori bağlarına dokunmaz.
- Aynı komut yeniden çalıştırılabilir; mevcut kayıtları tekrar oluşturmaz.
- Menü/anasayfa seçimi ve yayınlama IP-44 kapsamındadır.

## Çalıştırma

```powershell
npm run catalog:batmanlife -- --check
npm run catalog:batmanlife
npm run catalog:batmanlife -- --apply
```

İlk komut yalnızca gömülü manifesti doğrular ve veritabanına bağlanmaz. İkinci komut canlı değişiklik yapmadan veritabanındaki farkı raporlar. `--apply` ancak yedek alındıktan, doğru `STORE_CODE` ve `DATABASE_URL` doğrulandıktan sonra sunucuda çalıştırılmalıdır.

## Canlıya aktarım sırası

1. PostgreSQL yedeği alınır.
2. Önizleme komutunun çakışmasız olduğu doğrulanır.
3. `--apply` bir kez çalıştırılır ve audit kaydındaki `createdIds` saklanır.
4. Yönetici panelinde hiyerarşi kontrol edilir; tüm yeni kayıtlar taslak ve gizli kalmalıdır.
5. IP-44 ile seçilen kayıtlar kademeli yayımlanır.

## Geri alma

Otomatik silme özellikle eklenmemiştir. Geri alma gerekiyorsa audit kaydındaki `createdIds` kullanılır; önce bu kategorilere ürün bağı kurulmadığı doğrulanır, ardından yalnızca bu çalıştırmada yaratılan yol ve kategori kayıtları bir veritabanı yöneticisi tarafından transaction içinde kaldırılır. Mevcut kayıtlar hiçbir koşulda topluca silinmez.
