# DoorCast takvim modülü
Mac’te bu klasörde çalıştırın.

    python3 -m venv .venv
    source .venv/bin/activate
    python3 -m pip install -r requirements.txt
    python3 test_takvim.py

15 test: yedi gereksinim, takvim bağlantıları boşaltıldığında eski önizlemenin temizlenmesi, şu anki durumun (simdiki_durum) doğru hesaplanması ve otomatikDurum açık/kapalıyken esitle()'ın doğru davranması. İlk test 1 ve 3'ü birlikte sınar. Örnekler Aralık 2026 içindir. Ağ çağrıları testlerde taklit edilir.

## Entegrasyon
takvim.esitle(api, anahtar) çağrısı Google iCal adreslerini PHP'den alır, İstanbul saatine göre içinde bulunulan haftayı bir kez önizleme uç noktasına gönderir, sonra (hoca Ayarlar'dan otomatikDurum'u açıksa) şu anki durumu takvim.simdiki_durum ile hesaplayıp pi/durum-bildir.php'ye bildirir. otomatikDurum kapalıysa ya da takvim bağlı değilse (icalLinkler boş) durum "musait" bildirilir. API kökü yerel PHP için http://localhost:8000 olur. Aynı kayıt iki kaynaktaysa ilk kaynağın kimliği kalır. takvim.tip(baslik) tek etkinliğin kapı durumunu verir, takvim.simdiki_durum(etkinlikler) şu an çakışan etkinlikler arasından önceliklendirir (Derste > Meşgul > Müsait). Lab da Derste sayılır (hocadan teyit edildi, 25 Aralık 2026).

DOORCAST_API ve DOORCAST_KEY ortam değişkenleri ayarlanmışken python3 takvim.py gerçek önizlemeyi günceller ve durumu bildirir. Anahtarı ve gizli takvim bağlantılarını dosyalara yazmayın. WebSocket ve zamanlayıcı içermez — birkaç dakikada bir çalıştırmak (cron/systemd timer) çağıranın görevi; Emir'in buton/kayıt servisinden tamamen bağımsız çalışabilir, aynı process olması gerekmez.
