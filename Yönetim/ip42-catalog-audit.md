# IP-42 — Canlı veri ve kategori denetimi

**Tarih:** 25 Kasım 2026  
**Durum:** Kaynak kodu denetimi tamamlandı; canlı veri ve geri yükleme kanıtı bekliyor.

## Sonuç

Mevcut katalog modeli, `Kadın/Erkek → ürün grubu → ürün kategorisi` hiyerarşisini destekliyor. Kategoriler aynı mağaza içinde sınırsız derinlikte üst kategoriye bağlanabiliyor; mağaza ve slug benzersizliği veritabanında korunuyor. Bu nedenle kadın ve erkek giyim ağacı için yeni bir şema göçü gerekmiyor.

## Doğrulanan kurallar

- Kategoriler `parent_id` ile ağaç yapısında tutuluyor; farklı mağazalar arasında bağ kurulması engelleniyor.
- Yayın durumu `draft`, `published` ve `archived` olarak yönetiliyor.
- Menü görünürlüğü (`menu_visible`) ve ana sayfa görünürlüğü (`home_visible`) birbirinden bağımsız.
- Yayındaki bir kategorinin bütün üst kategorilerinin de yayında olması gerekiyor.
- Yayında alt kategorisi bulunan bir üst kategori taslağa alınamıyor.
- Ana sayfada yayımlanan kategori için hazır kapak görseli ve alternatif metin zorunlu.
- Eski sluglar `category_paths` içinde korunuyor; eski bağlantılar yönlendirilebiliyor.
- Yönetici ekranında ad, slug, üst kategori, yayın durumu, menü/ana sayfa görünürlüğü, kapak, sayfa modu ve SEO alanları bulunuyor.
- Ürün–kategori ilişkisi çoktan çoğa kurulmuş; bir ürün için en fazla bir ana kategori veritabanında güvence altında.
- Mağaza tarafında yalnızca yayımlanmış, geçerli üst kategori zincirine sahip kategoriler ve satışa uygun ürünler gösteriliyor.

## IP-43 öncesi kapatılacak veri riskleri

1. Veritabanı bir ürünün mutlaka ana kategoriye sahip olmasını zorunlu kılmıyor. Canlı denetimde kategorisiz veya ana kategorisiz ürünler bulunmalı.
2. Ürünün yalnızca yaprak kategoriye bağlanması veritabanı seviyesinde zorunlu değil. Bu kural aktarım sırasında uygulama doğrulamasıyla korunmalı.
3. Bölüm sözleşmesi şu an yalnızca `kadin` ve `erkek` değerlerini kabul ediyor. Ev, araba, taraftar ve çocuk/bebek gibi gelecekteki alanlar IP-43'te bölüm modeline ilişkin karar verilmeden yayına alınmamalı.
4. Yönetim ekranındaki ürün sayısı doğrudan kategori bağlarını sayıyor; alt kategori toplamı ve yalnızca yayımlanmış ürün toplamı olarak yorumlanmamalı.

## Canlıda çalıştırılacak salt okunur denetim

Bu sorgular canlı veriyi değiştirmez:

```sql
BEGIN TRANSACTION READ ONLY;

SELECT store_id, status, menu_visible, home_visible, count(*)
FROM categories
GROUP BY store_id, status, menu_visible, home_visible
ORDER BY store_id, status, menu_visible, home_visible;

SELECT store_id, slug, count(*)
FROM categories
GROUP BY store_id, slug
HAVING count(*) > 1;

SELECT c.store_id, c.id, c.slug, c.parent_id
FROM categories c
LEFT JOIN categories p
  ON p.store_id = c.store_id AND p.id = c.parent_id
WHERE c.parent_id IS NOT NULL AND p.id IS NULL;

SELECT p.store_id, p.id, p.slug,
       count(pc.category_id) AS category_count,
       count(*) FILTER (WHERE pc.is_primary) AS primary_count
FROM products p
LEFT JOIN product_categories pc
  ON pc.store_id = p.store_id AND pc.product_id = p.id
GROUP BY p.store_id, p.id, p.slug
HAVING count(pc.category_id) = 0
    OR count(*) FILTER (WHERE pc.is_primary) <> 1;

SELECT c.store_id, c.id, c.slug, cp.category_id AS conflicting_owner
FROM categories c
JOIN category_paths cp
  ON cp.store_id = c.store_id AND cp.slug = c.slug
WHERE cp.category_id <> c.id;

ROLLBACK;
```

Beklenen sonuç: son dört kontrol sorgusu boş dönmelidir. İlk sorgu ise aktarım öncesi kategori görünürlük envanteridir.

## Yedek ve geri yükleme kabul ölçütü

Repo belgelerinde PostgreSQL, medya ve mağaza ayarlarının birlikte yedeklenmesi öngörülüyor; ancak güncel bir canlı yedeğin ayrı veritabanına başarıyla geri yüklendiğini gösteren kayıt bulunmuyor. IP-42'nin canlı kapısı için şunlar saklanmalı:

- zaman damgalı PostgreSQL yedek/snapshot kimliği,
- aynı ana ait medya ve mağaza ayarı yedeği,
- yedeğin izole bir test veritabanına geri yüklenmesi,
- kategori ve ürün adetlerinin kaynakla karşılaştırılması,
- örnek ürün görsellerinin açılması,
- geri yükleme süresi ve sonucu.

## Karar

- Kadın ve erkek katalog ağacı mevcut şemayla kurulacak.
- Ana sayfa ve menü seçimi mevcut görünürlük alanlarıyla yönetilecek.
- Ev/araba gibi gelecekteki bölümler şimdilik yayımlanmayacak.
- Canlı sorgu çıktıları ve geri yükleme kanıtı alınmadan IP-43 canlı aktarımı başlatılmayacak.

