# doorCast · Pi servisi sözleşmesi

_Son güncelleme: 28 Kasım 2026. Hem Pi servisi (Python) hem web tarafı bu dosyaya göre yazılır; biçim değişecekse önce bu dosya PR ile güncellenir._

Pi 4'te iki ayrı program çalışıyor ve birbirini görmüyor:

- **Chromium (kiosk):** web sitesinin `/kapi` sayfasını tam ekran gösterir (bizim yazdığımız).
- **Pi servisi (Python):** buton, ses kaydı, çeviri, takvim (Zehra yazıyor).

```
Buton ─▶ Pi servisi ──(1) WebSocket──▶ Chromium /kapi   (kayıt başladı / bitti / hata)
              │
              └────────(2) HTTPS──────▶ PHP (homes)      (durum, takvim, sesli mesaj)
```

Bu sayfa iki arayüzün **ne gönderileceğini** anlatır. Biçimler kodda da aynen böyle bekleniyor:
`src/kapi/kanal.ts` (1) ve `php/pi/` (2).

---

## 1. Pi servisi → kapı ekranı: yerel WebSocket

- Pi servisi **sunucu** olur: `ws://localhost:8765` (kapı ekranı bağlanır; adres değişecekse söyle).
- Mesajlar tek yönlüdür (Pi → ekran), her mesaj bir JSON metni:

```json
{ "olay": "kayit-basladi" }
{ "olay": "kayit-bitti", "mesajId": "a1b2c3d4e5f6" }
{ "olay": "hata" }
```

| Olay | Ne zaman gönderilir | Ekranda ne olur |
|---|---|---|
| `kayit-basladi` | Butona basılıp kayıt başlayınca | "Kayıt yapılıyor", sayaç (en fazla 1 dk), "Adınızı ve soyadınızı söyleyerek başlayın" |
| `kayit-bitti` | Kayıt bitince (`mesajId` = PHP'ye göndereceğin id) | "Mesajınız alındı" (5 sn), sonra normale döner |
| `hata` | Kayıt alınamadıysa | "Kayıt alınamadı" (5 sn) |

- Kayıt **en fazla 60 sn**: 60. saniyede kaydı sen kesip `kayit-bitti` gönder. (Ekran güvenlik için 75 sn sonra kendiliğinden normale döner.)
- Bilinmeyen olaylar ve bozuk JSON ekranda yok sayılır. Bağlantı koparsa ekran 3 sn'de bir yeniden bağlanır.
- Ekran Pi'ye hiçbir şey göndermez.

---

## 2. Pi servisi → PHP: HTTPS uçları

- Adres: `https://homes.ieu.edu.tr/koguz/doorcast/api/` (geliştirmede `http://localhost:8000/`, `php -S localhost:8000 -t php`)
- Her istekte başlık: `X-Api-Key: <gizli anahtar>` ve `Content-Type: application/json`. Anahtarı sunucudaki `config.local.php` belirler; **depoya yazılmaz**, Pi'deki yapılandırma dosyasında tutulur. (Yerel `php -S` geliştirmede anahtar `gelistirme-anahtari`.)
- Hata kodları: `401` anahtar yanlış/yok · `503` sunucuda anahtar tanımlı değil · `422` geçersiz veri (ayrıntı `hata` alanında). Kalıcı hatada (401, 422) aynı isteği tekrarlamanın anlamı yok; ağ hatası ve 5xx'te tekrar dene.

### a) Takvim linkini öğren — `GET pi/takvim-link.php`
```json
{ "icalLink": "https://calendar.google.com/…/basic.ics", "otomatikDurum": true }
```
Hoca linki panele yapıştırır. `icalLink` boşsa takvim bağlı değildir; `otomatikDurum` false ise durum bildirmen gerekmez.

### b) Etkinlikleri yaz — `POST pi/takvim-onizleme.php`
```json
{ "etkinlikler": [
  { "id": "abc", "baslik": "FENG 497 Dersi", "baslangic": "2026-11-25T09:00:00+03:00",
    "bitis": "2026-11-25T10:30:00+03:00", "tumGun": false }
] }
```
- En fazla 500 etkinlik, `baslik` en fazla 200 karakter, zamanlar ISO 8601. Bu hocanın panelindeki haftalık listeyi doldurur.
- iCal'i çekemediysen: `{ "hata": true }` gönder (panelde "Eşitlenemedi" görünür).

### c) Şu anki durumu bildir — `POST pi/durum-bildir.php`
```json
{ "tip": "derste" }
```
`tip`: `musait` · `mesgul` · `derste` · `ofiste_degil`. Cevap: `{ "uygulandi": true }` ya da `{ "uygulandi": false, "sebep": "…" }`.

Eşleşme kuralı: başlığında **"Ders"** geçen → `derste` · **"Ofis saati"** geçen → `musait` · diğer etkinlikler → `mesgul` · **tüm gün** etkinlikleri yok sayılır. **Şu an yok sayılmayan hiçbir etkinlik yoksa `musait` bildir** (karar verildi).

`uygulandi: false` hata değildir: hoca durumu elle seçtiyse (bitiş saatine kadar, bitiş yoksa kendisi değiştirene kadar) PHP onu korur ve seninkini uygulamaz. Yine de bildirmeye devam et; elle durum bitince PHP son bildirdiğin durumu kullanır. Birkaç dakikada bir bildirmek yeterli.

### d) Sesli mesaj — `POST pi/mesaj-ses.php`
```json
{ "id": "a1b2c3d4e5f6", "gonderenAdi": "", "metin": "Merhaba hocam…", "ceviriDurumu": "tamam" }
```
- `id`: **sen üretirsin**, 8–32 küçük hex karakter (örn. `uuid4().hex[:12]`). Aynı id ile tekrar göndermek kopya oluşturmaz, kaydı **günceller** (yeni kayıt `201`, güncelleme `200`).
- `gonderenAdi`: seste boş bırak (`""`), ad zaten konuşmanın içinde. `metin` en fazla 5000 karakter.
- `ceviriDurumu`: `bekliyor` · `tamam` · `hata`.

Önerilen akış:
1. Kayıt bitince hemen `{ id, gonderenAdi: "", metin: "", ceviriDurumu: "bekliyor" }` gönder (ve ekrana `kayit-bitti` ile aynı `mesajId`'yi ver).
2. whisper.cpp bitince **aynı id** ile `{ …, metin: "çeviri", ceviriDurumu: "tamam" }` gönder; başarılıysa ses dosyasını sil.
3. Çeviri başarısızsa `ceviriDurumu: "hata"` gönder, ses dosyasını sakla ve yeniden dene.
4. İnternet yoksa mesajları sırayla kuyruğa al, gelince **aynı id ile** gönder.

---

## Hızlı deneme (cmd'den değil bash'ten; Windows'ta `curl.exe` kullan)
```
curl -H "X-Api-Key: gelistirme-anahtari" -H "Content-Type: application/json" ^
  -d "{\"tip\":\"derste\"}" http://localhost:8000/pi/durum-bildir.php
```

## Birlikte netleştirilecekler
1. WebSocket adresi/portu (`ws://localhost:8765` uygun mu?).
2. ~~Şu an hiçbir etkinlik yokken ne bildirilecek?~~ **Karar: `musait`.**
3. Kayıt butonu nasıl çalışacak? Ekranı etkilemez, `kayit-basladi` / `kayit-bitti` olayları aynı kalır. Öneri: **bir kez bas → kayıt başlar, tekrar bas → biter**; 60. saniyede Pi kendisi keser. (Basılı tutmak bir dakikaya kadar yorucu olur.) Donanım ekibiyle birlikte karar verilecek; sayaç ekranda 0'dan başlar.
4. whisper.cpp nerede çalışacak (Pi'de mi, okul sunucusunda mı)? Hocadan cevap bekleniyor.
5. Yeni Chromium sürümleri, https sayfanın `ws://localhost`'a bağlanmasında "yerel ağ erişimi" izni isteyebilir. Pi'de gerçek denemede bakılmalı (kiosk açılırken izin verilebilir).
