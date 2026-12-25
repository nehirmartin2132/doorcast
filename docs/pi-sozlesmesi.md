# doorCast · Pi servisi sözleşmesi

_Son güncelleme: 25 Aralık 2026. Hem Pi servisi (Python) hem web tarafı bu dosyaya göre yazılır; biçim değişecekse önce bu dosya PR ile güncellenir._

Pi 4'te iki ayrı program çalışıyor ve birbirini görmüyor:

- **Chromium (kiosk):** web sitesinin `/kapi` sayfasını tam ekran gösterir (web tarafı).
- **Pi servisi (Python):** buton, ses kaydı, çeviri (Vosk), takvim, internet kontrolü (Emir ve Zehra).

```
Buton ─▶ Pi servisi ──(1) WebSocket──▶ Chromium /kapi   (kayıt, işleniyor, iletildi, hata, internet)
              │
              └────────(2) HTTPS──────▶ PHP (homes)      (durum, takvim, sesli mesaj)
```

Bu sayfa iki arayüzün **ne gönderileceğini** anlatır. Biçimler kodda da aynen böyle bekleniyor:
`src/kapi/kanal.ts` (1) ve `php/pi/` (2).

---

## 1. Pi servisi → kapı ekranı: yerel WebSocket

- Pi servisi **sunucu** olur: `ws://localhost:8765` (kapı ekranı bağlanır; adres değişecekse söyle).
- Mesajlar tek yönlüdür (Pi → ekran), her mesaj bir JSON metni, örneğin `{ "olay": "kayit-bitti", "mesajId": "a1b2c3d4e5f6" }`.

| Olay | Ne zaman gönderilir | Ekranda ne olur |
|---|---|---|
| `kayit-basladi` | Butona basılıp kayıt başlayınca | "Kayıt yapılıyor", sayaç (en fazla 1 dk), "Adınızı ve soyadınızı söyleyerek başlayın" |
| `kayit-bitti` (`mesajId` ile) | Kayıt bitince (butona ikinci basış ya da 60 sn doldu) | "Mesajınız işleniyor…" (çeviri ve gönderim sürerken) |
| `mesaj-iletildi` | **Son** HTTP POST başarılı olunca (bkz. 2-d) | "Mesajınız alındı" (5 sn), sonra normale döner |
| `mesaj-hatasi` | Bir POST başarısız olunca | "Mesaj gönderilemedi, lütfen tekrar deneyin ya da QR kodla yazın" (6 sn) |
| `ses-algilanamadi` | Kayıtta hiç konuşma çıkmadıysa (**bu durumda PHP'ye mesaj gönderilmez**) | "Ses algılanamadı. Lütfen tekrar deneyin." (5 sn) |
| `internet-yok` | Pi internet (backend) bağlantısını kaybedince | Sesli alanda "İnternet bağlantısı yok. Ses kaydı alınamaz." (internet gelene kadar kalır) |
| `internet-var` | İnternet geri gelince | Uyarı kalkar, normale döner |
| `hata` | Kayıt alınamadıysa (mikrofon vb. teknik sorun) | "Kayıt alınamadı" (5 sn) |

Kurallar:
- **Kayıt butonu bas-bitir:** bir kez basınca kayıt başlar, tekrar basınca biter. **En fazla 60 sn**: dolunca kaydı sen kesip `kayit-bitti` gönder. (Ekran güvenlik için 75 sn sonra kendiliğinden normale döner.)
- **İnternet yokken** buton yok sayılır, kayıt **başlatılmaz** (çevrimdışı kuyruk yok). Ekrana yalnızca `internet-yok` gider.
- **Ekran bağlandığında** (açılışta, gece 04:00 yenilemesinde, bağlantı koptuktan sonra) mevcut internet durumunu hemen söyle: `internet-yok` ya da `internet-var`. Ekran yenilenince eski durumu hatırlamaz.
- Her `kayit-bitti`'nin ardından `mesaj-iletildi` ya da `mesaj-hatasi` gönder. Hiçbiri gelmezse ekran 90 sn sonra "işleniyor"dan kendiliğinden çıkar (takılı kalmasın diye). İşlem süresi Pi'de ölçülünce bu süre ayarlanır.
- Bilinmeyen olaylar ve bozuk JSON ekranda yok sayılır. Bağlantı koparsa ekran 3 sn'de bir yeniden bağlanır.
- Ekran Pi'ye hiçbir şey göndermez.

Örnek akışlar:
```
Normal:        kayit-basladi → kayit-bitti → mesaj-iletildi
Konuşma yok:   kayit-basladi → ses-algilanamadi
Gönderilemedi: kayit-basladi → kayit-bitti → mesaj-hatasi
İnternet yok:  internet-yok  (buton basılsa da kayit-basladi gelmez)
```

---

## 2. Pi servisi → PHP: HTTPS uçları

- Adres: `https://homes.ieu.edu.tr/koguz/doorcast/api/` (geliştirmede `http://localhost:8000/`, `php -S localhost:8000 -t php`)
- Her istekte başlık: `X-Api-Key: <gizli anahtar>` ve `Content-Type: application/json`. Anahtarı sunucudaki `config.local.php` belirler; **depoya yazılmaz**, Pi'deki yapılandırma dosyasında tutulur. (Yerel `php -S` geliştirmede anahtar `gelistirme-anahtari`.)
- Hata kodları: `401` anahtar yanlış/yok · `503` sunucuda anahtar tanımlı değil · `422` geçersiz veri (ayrıntı `hata` alanında). Kalıcı hatada (401, 422) aynı isteği tekrarlamanın anlamı yok; ağ hatası ve 5xx'te tekrar dene.
- **İnternet kontrolü:** "internet var" = **gerçek backend'e ulaşılabiliyor**. Bunun için herhangi bir hafif uca istek yeterli (örn. `GET /api/oturum-durumu.php`, 200 dönüyorsa var). Ayrı bir sağlık ucu gerekirse eklenir.

### a) Takvim linklerini öğren — `GET pi/takvim-link.php`
```json
{
  "icalLink": "https://calendar.google.com/…/basic.ics",
  "icalLinkler": [
    { "id": "a1b2c3d4e5f6", "etiket": "Kendi takvimim", "link": "https://calendar.google.com/…/basic.ics" },
    { "id": "f6e5d4c3b2a1", "etiket": "CE Bölüm Takvimi", "link": "https://calendar.google.com/…/other.ics" }
  ],
  "otomatikDurum": true
}
```
Hoca Ayarlar'dan en fazla **5** gizli adres ekleyebilir (kendi takvimi, doorCast ders programı, CE bölüm takvimi gibi). Hepsini çekip birleştir (aynı etkinlik iki takvimde de varsa iCal `UID`'ine göre tek say). `icalLinkler` boşsa hiçbir takvim bağlı değildir. `icalLink` (tekil) alanı yalnızca geriye uyumluluk için durur ve ilk linkle aynıdır — yeni kodda `icalLinkler`'i kullan. `otomatikDurum` false ise durum bildirmen gerekmez.

### b) Etkinlikleri yaz — `POST pi/takvim-onizleme.php`
```json
{ "etkinlikler": [
  { "id": "abc", "baslik": "FENG 497 Dersi", "baslangic": "2026-11-25T09:00:00+03:00",
    "bitis": "2026-11-25T10:30:00+03:00", "tumGun": false, "kaynakId": "a1b2c3d4e5f6" }
] }
```
- En fazla 500 etkinlik, `baslik` en fazla 200 karakter, zamanlar ISO 8601. Bu hocanın panelindeki haftalık listeyi doldurur.
- `kaynakId` **isteğe bağlıdır**: (a)'daki `icalLinkler[].id`'den biri. Gönderirsen hoca Takvim sayfasında etkinliğin hangi takvimden geldiğini görür; göndermezsen gösterilmez, başka bir şey bozulmaz. Birden fazla takvim bağlıyken birleştirirken hangi etkinliğin hangi linkten geldiğini biliyorsan eklemen önerilir.
- iCal'i çekemediysen: `{ "hata": true }` gönder (panelde "Eşitlenemedi" görünür).

### c) Şu anki durumu bildir — `POST pi/durum-bildir.php`
```json
{ "tip": "derste" }
```
`tip`: `musait` · `mesgul` · `derste` · `ofiste_degil`. Cevap: `{ "uygulandi": true }` ya da `{ "uygulandi": false, "sebep": "…" }`.

Eşleşme kuralı: anahtar kelime başlığın **en başında** aranır (içinde geçmesi yetmez — örn. "ARIA-LAB" başlığı "Ders" veya "Lab" ile başlamadığı için eşleşmez). Başlık **"Ders"** veya **"Lab"** ile başlıyorsa → `derste` · **"Ofis saati"** ile başlıyorsa → `musait` · diğer etkinlikler → `mesgul` · **tüm gün** etkinlikleri yok sayılır. (Lab'ın Derste sayılması hocadan teyit edildi, 25 Aralık 2026.) **Şu an yok sayılmayan hiçbir etkinlik yoksa `musait` bildir** (karar verildi).

`uygulandi: false` hata değildir: hoca durumu elle seçtiyse (bitiş saatine kadar, bitiş yoksa kendisi değiştirene kadar) PHP onu korur ve seninkini uygulamaz. Yine de bildirmeye devam et; elle durum bitince PHP son bildirdiğin durumu kullanır. Birkaç dakikada bir bildirmek yeterli.

### d) Sesli mesaj — `POST pi/mesaj-ses.php`
```json
{ "id": "a1b2c3d4e5f6", "gonderenAdi": "", "metin": "Merhaba hocam…", "ceviriDurumu": "tamam" }
```
- `id`: **sen üretirsin**, 8–32 küçük hex karakter (örn. `uuid4().hex[:12]`). Aynı id ile tekrar göndermek kopya oluşturmaz, kaydı **günceller** (yeni kayıt `201`, güncelleme `200`).
- `gonderenAdi`: seste boş bırak (`""`), ad zaten konuşmanın içinde. `metin` en fazla 5000 karakter.
- `ceviriDurumu`: `bekliyor` · `tamam` · `hata`.

Akış (WebSocket olaylarıyla birlikte):
1. Kayıt bitince ekrana `kayit-bitti` (aynı `mesajId`) gönder. **Kayıtta konuşma yoksa** (VAD hiç konuşma bulmadıysa) PHP'ye **hiçbir şey gönderme**, ekrana `ses-algilanamadi` gönder.
2. PHP'ye `{ id, gonderenAdi: "", metin: "", ceviriDurumu: "bekliyor" }` gönder.
3. Çeviri (Vosk) bitince **aynı id** ile `{ …, metin: "çeviri", ceviriDurumu: "tamam" }` gönder. Çeviri başarısızsa `ceviriDurumu: "hata"` gönder (metin boş); mesaj sunucuya ulaştığı için bu durumda da **iletildi** sayılır. **Güncelleme (25 Aralık 2026):** Emir KVKK riskini azaltmak için ses dosyasını hiç diske yazmıyor, tüm işlem RAM'de yapılıyor — bu yüzden çeviri başarısız olursa **yeniden deneme yoktur**, ses RAM'den atılır.
4. **Son POST başarılıysa** (`200` ya da `201`) ekrana `mesaj-iletildi` gönder, ses dosyasını sil (çeviri başarılıysa). **Herhangi bir POST başarısızsa** `mesaj-hatasi` gönder.

---

## Hızlı deneme (cmd'den değil bash'ten; Windows'ta `curl.exe` kullan)
```
curl -H "X-Api-Key: gelistirme-anahtari" -H "Content-Type: application/json" ^
  -d "{\"tip\":\"derste\"}" http://localhost:8000/pi/durum-bildir.php
```

## Netleştirilecekler
1. WebSocket adresi/portu (`ws://localhost:8765` uygun mu?).
2. ~~Şu an hiçbir etkinlik yokken ne bildirilecek?~~ **Karar: `musait`.**
3. ~~Kayıt butonu nasıl çalışacak?~~ **Karar: bas-bitir, en fazla 60 sn.** Donanım: **USB değil, GPIO** — `gpiozero` kütüphanesi, GPIO 17 + GND pinleri (Emir, 10 Aralık 2026). Testler için klavyede Enter ile tetikleme de korunuyor.
4. ~~Whisper nerede çalışacak?~~ Çeviri **Vosk** ile yapılıyor, **doğrudan Raspberry Pi 4 üzerinde** (Emir teyit etti). Ses dosyası hiç saklanmıyor, her şey RAM'de — bkz. 2-d'deki not.
5. Yeni Chromium sürümleri, https sayfanın `ws://localhost`'a bağlanmasında "yerel ağ erişimi" izni isteyebilir. Pi'de gerçek denemede bakılmalı (kiosk açılırken izin verilebilir).
6. **İşlem süresi:** VAD, gürültü azaltma ve çeviri 60 sn'lik kayıtta Pi 4'te ne kadar sürüyor? "İşleniyor" ekranının süresi ve "alındı"nın zamanlaması buna göre ayarlanır.
