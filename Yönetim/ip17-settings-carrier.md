# IP-17.3 — Yönetim ayarları ve taşıyıcı yetenek sözleşmesi

## Kapsam

Bu alt paket, IP-17.1 adres uygunluğu ve IP-17.2 tarife çekirdeğinin mağaza
ayarlarına bağlanmasını sağlar. Uygunluk kuralları ve tarife, mağaza
`store_config_versions` kaydının sürümlü özel ayarlarında tutulur.

## Güvenlik ve geriye uyumluluk

- Ayarlar mağaza kimliğiyle sınırlıdır ve mevcut yetki/yeniden doğrulama
  sınırları korunur.
- Komut sürümü güncel değilse kayıt reddedilir.
- Eski ayarlarda `shipping` yoksa IP-17 varsayılanı uygulanır.
- Geçersiz tarife veya uygunluk JSON'u şema doğrulamasında reddedilir.

## Taşıyıcı sözleşmesi

Manuel yöntem `manual` adaptörü olarak gösterilir ve yalnız yerel gönderi
kaydı yeteneğine sahiptir. Etiket, takip ve gerçek taşıyıcı API çağrıları
desteklenmez; bunlar IP-21'in sorumluluğundadır.
