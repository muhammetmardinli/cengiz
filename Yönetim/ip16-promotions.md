# IP-16 — Kampanya, kupon ve kullanım hakkı

## Kural ve hesap

`packages/promotions` kodlu kupon ve otomatik kampanyayı aynı sunucu motorunda hesaplar. Yüzde, sabit ürün/sepet ve ücretsiz veya tutar indirimli kargo; ürün, varyant, yayımlanmış elle/kurallı koleksiyon ve genel kapsam ile hariç tutmalar desteklenir. Uygun ürünlerin indirim öncesi KDV dahil tutarı ve adedi alt sınır için kullanılır. Doğrulanmış üye, ilk siparişe uygun üye ve kişiye atanmış kupon ayrı koşullardır. Yeni müşteri kararı yazılan e-postadan türetilmez; ileride checkout/sipariş servisi doğrulanmış ilk sipariş kararını güvenilir adaptöre aktarır. Pazarlama izni indirim koşulu değildir.

Zaman aralığı başlangıçta dahil, bitişte hariçtir. Yönetim formu Türkiye saati gösterir ve +03:00 olarak kaydeder. Yüzde hesapları tam sayı baz puanla, TRY tutarları kuruşla yapılır. Sabit indirim uygun satırlara `packages/commerce` içindeki en büyük kalan yöntemiyle dağıtılır; eşitlikte satır kimliği kullanılır. KDV indirimden sonra hesaplanır. Ürün ile sepet indirimi kullanıcının kararı gereği birleşmez. Kargo indirimi yalnız her iki kural izin verdiğinde birleşir. Öncelik, indirim tutarı ve sabit kampanya kimliği sırayı belirler; aynı kategoriden yalnız biri seçilir. Çakışma ve uygunsuzluk gerekçesi önizleme sonucunda görünür.

## Hak yaşam döngüsü

`promotion_reservations` bekleyen, kesinleşen, bırakılan ve süresi dolan hakkı ayrı durumlarda saklar. Mağaza kilidi altında toplam/müşteri kullanım ve bütçe sınırı denetlenir; checkout kaynak anahtarı tekrarında aynı sepet kopyası döner, farklı sepet reddedilir. Worker süresi dolanları tarar; yeniden deneme ikinci olay üretmez. Başarısız ödeme veya tahsilat öncesi iptal hakkı bırakır. Doğrulanmış tahsilat hakkı kesinleştirir. İade ayrı olayı yazar ve kullanım hakkını otomatik yenilemez; kısmi iade eski indirim satır kopyasını değiştirmez. Kural sürümü, dağıtılmış tutarlar ve kaynak hash'i rezervasyonda saklanır; yönetici değişikliği eski sipariş kopyasını yenilemez.

`quoteForCheckout`, `reserveForCheckout`, `settle` sunucu içi adaptörlerdir. IP-18 checkout bu adaptörleri gerçek sepet ve stok tutmayla tek akışa bağlayacak. İstemciye rezervasyon veya tahsilat API'si açılmadı. Yönetim `/yonetim/indirimler` ekranında kural oluşturma/düzenleme, sunucu önizlemesi, kişisel atama ve kullanım geçmişi var. Önizleme hak tüketmez. İlk sipariş simülasyonu yalnız yönetim önizlemesidir; gerçek sipariş kanıtı değildir.

## Uygulama ve açık girdiler

`0013_luxuriant_wind_dancer.sql` geliştirme/test PostgreSQL'e uygulandı. Gerçek ödeme, sipariş ve kargo ücreti henüz mevcut olmadığı için uçtan uca checkout/kısmi iade bağları IP-17–22'de doğrulanacak. İşletmenin gerçek kampanya bütçesi, iade sonrası hak politikası ve kampanya örnekleri H05 karar girdisidir; V1 varsayılanı iade sonrası hak yenilenmemesidir. Üretim kuponları kendiliğinden açılmaz.
