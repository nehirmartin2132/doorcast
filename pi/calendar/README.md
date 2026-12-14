# DoorCast takvim modülü
Mac’te bu klasörde çalıştırın.

    python3 -m venv .venv
    source .venv/bin/activate
    python3 -m pip install -r requirements.txt
    python3 test_takvim.py

Yedi test, yedi gereksinimi ve takvim bağlantıları boşaltıldığında eski önizlemenin temizlenmesini kapsar. İlk test 1 ve 3'ü birlikte sınar. Örnekler Aralık 2026 içindir. Ağ çağrıları testlerde taklit edilir.

## Entegrasyon
takvim.esitle(api, anahtar) çağrısı Google iCal adreslerini PHP'den alır ve İstanbul saatine göre içinde bulunulan haftayı bir kez önizleme uç noktasına gönderir. API kökü yerel PHP için http://localhost:8000 olur. Aynı kayıt iki kaynaktaysa ilk kaynağın kimliği kalır. takvim.tip(baslik) tek etkinliğin kapı durumunu verir. Lab şimdilik mesgul.

DOORCAST_API ve DOORCAST_KEY ortam değişkenleri ayarlanmışken python3 takvim.py gerçek önizlemeyi günceller. Anahtarı ve gizli takvim bağlantılarını dosyalara yazmayın. WebSocket, zamanlayıcı ve kapı durumunu değiştiren çağrı içermez.
