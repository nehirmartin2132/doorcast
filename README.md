# doorCast

Tek bir öğretim üyesinin (Kaya Oğuz, İEÜ) ofis kapısına takılan akıllı ekran sistemi.
FENG 497 bitirme projesi (2026–2027 Güz). Rapor: 8 Ocak 2027 · Sunum: 15 Ocak 2027.

Hoca durumunu ve duyurularını web panelinden yönetir; durum Google Takvim'den de otomatik belirlenir.
Öğrenci kapıda sesli mesaj bırakır ya da QR okutup yazılı mesaj gönderir.
Sistemde yanıt yok: hoca mesajı okur, gerekirse öğrenciyle kendisi iletişime geçer.

Proje kararlarının tamamı [`CLAUDE.md`](CLAUDE.md) dosyasında. Bir şeyden emin değilsen önce orayı oku.

## Mimari (Firebase YOK)

KVKK nedeniyle kişisel veri yurt dışında tutulamaz. Bu yüzden:

| Katman | Teknoloji |
|---|---|
| Barındırma | Kaya Hoca'nın homes alanı: `homes.ieu.edu.tr/koguz/doorcast` |
| Ön yüz | React + TypeScript + Vite + MUI |
| Backend | PHP (7.4 uyumlu yaz) |
| Veri | JSON dosyaları, veritabanı yok |
| Kapı ekranı | Raspberry Pi 4, Chromium kiosk |
| Pi servisi | Python (ses kaydı, whisper.cpp çeviri, takvim, çevrimdışı kuyruk) |

Gerçek zamanlı dinleme yerine polling var (panel ve kapı ekranı 3–5 sn'de bir sorar).

## Şu an ne var (22 Kasım 2026)

Çalışan kısım yalnızca ön yüz. Backend (PHP) henüz yazılmadı; ekranlar `src/api.ts` içindeki
sahte veriyle (tarayıcının localStorage'ı) çalışıyor.

Yapılanlar:

- Vite + React 19 + TS + MUI iskeleti, `base: /koguz/doorcast/`
- Tema: durum renkleri, Sora ve Plus Jakarta Sans, açık tema (`src/theme.ts`)
- Veri tipleri (`src/types.ts`), tek API katmanı (`src/api.ts`), 4 sn'lik `usePolling` kancası (`src/hooks.ts`)
- Ortak bileşenler: durum rozeti, boş durum / yükleniyor, uygulama çerçevesi (masaüstünde üst menü, telefonda alt menü), giriş koruması
- Kurulum ekranı (hesap yokken) ve giriş ekranı (alan bazlı hatalar)
- Panel: "Kapıda şu an" kartı, elle durum değiştirme (not + bitiş saati), duyurular (ekle / sil), son mesajlar
- Mesajlar (sadece okuma): haftalık özet, arama, filtre, okundu / okunmadı, silme, detay görünümü
- Ayarlar: hesap bilgileri, durum/takvim ve mesaj tercihleri (sahte veriyle kaydediliyor)
- Mesaj formu (`/mesaj`, öğrenci, girişsiz) ve kapı ekranı (`/kapi`) — ikisi de temel seviyede, QR ve ses akışı yok
- **PHP backend (`php/`)**: atomik yazma + flock (`php/lib/dosya.php`), kurulum/giriş/çıkış (oturum, IP başına hız sınırı),
  durum, duyurular (süresi dolanlar otomatik silinir), mesajlar (girişsiz gönderme + hoca listeleme/okundu/silme,
  KVKK saklama süresi), ayarlar, takvim (hoca-only), Pi uçları (`php/pi/`, `X-Api-Key` ile korunan durum-bildir /
  takvim-önizleme / sesli mesaj). Elle seçilen durum, bitiş saatine kadar takvimin önüne geçiyor. Uçtan uca curl ile test edildi.

Henüz yapılmayanlar (sıra yaklaşık böyle):

- Takvim sayfası (`/takvim`): şu an sadece "bağlı değil" iskeleti var, gerçek Google Takvim eşitlemesi yok
- Panel'de "bugünün takvimi" kartı
- `src/api.ts` içindeki sahte veriyi gerçek `fetch('/koguz/doorcast/api/...')` çağrılarıyla değiştirmek (backend hazır, bağlanmadı)
- Kapı ekranında gerçek QR kodu ve sesli mesaj akışı, Pi servisiyle arayüz sözleşmesi
- PWA (sadece hoca paneli)

Sayfalar:

| Sayfa | Adres | Kim |
|---|---|---|
| Kurulum | `/` (hesap yoksa) | Hoca, tek seferlik |
| Giriş | `/giris` | Hoca |
| Panel | `/` | Hoca |
| Takvim | `/takvim` | Hoca |
| Mesajlar | `/mesajlar` | Hoca |
| Ayarlar | `/ayarlar` | Hoca |
| Mesaj formu | `/mesaj` | Öğrenci |
| Kapı ekranı | `/kapi` | Pi'deki Chromium |

## Kurulum ve çalıştırma (Windows cmd)

Gerekenler: Node.js 22+ ve Git. PHP backend başlayınca PHP 7.4+ da gerekecek.

```
git clone https://github.com/nehirmartin2132/doorcast.git
cd doorcast
npm install
npm run dev
```

Tarayıcıda şu adresi aç (sonundaki `/koguz/doorcast/` önemli):

```
http://localhost:5173/koguz/doorcast/
```

İlk açılışta kurulum ekranı gelir. Sahte veri tarayıcıda tutulur, sıfırlamak için tarayıcı konsolunda
`localStorage.clear()` çalıştır.

Diğer komutlar:

```
npm run build
npm run lint
```

PHP backend yazılınca ayrı bir cmd penceresinde `php -S localhost:8000 -t php` çalışacak; Vite,
`/koguz/doorcast/api` isteklerini otomatik olarak oraya yönlendirir (`vite.config.ts`).

## Git akışı (cmd)

main'e doğrudan push yok, her iş kendi dalında olur.

```
git checkout main
git pull
git checkout -b dal-adi
git add .
git commit -m "Ne yaptığını kısaca yaz"
git push -u origin dal-adi
```

Sonra GitHub'dan `dal-adi` → `main` için PR aç.

## Klasör yapısı

```
src/
├── api.ts             backend ile konuşan TEK katman (şimdilik sahte veri)
├── types.ts           veri modeli
├── theme.ts            renkler, fontlar, durum renkleri
├── format.ts           saat ve tarih yardımcıları
├── hooks.ts            usePolling
├── App.tsx             yollar, giriş koruması
├── components/        ortak bileşenler
└── pages/              Kimlik (kurulum + giriş), Panel, Mesajlar
```

Sunucudaki hedef yapı (hoca halledecek):

```
/home/koguz/
├── public_html/doorcast/   React build + api/ (PHP) + .htaccess
└── doorcast-data/          JSON verisi, web'den erişilemez
```

## Yazarken dikkat

- Tüm ekranlar veriyi yalnızca `src/api.ts` üzerinden alır; ekranlarda `fetch` yazma.
- Dil Türkçe: arayüz metinleri, dosya ve değişken adları.
- Etkinlik başlıkları kapıda asla görünmez, ders programı kapıda gösterilmez.
- Takip sayfası, yanıt yazma, hazır yanıtlar ve konuşmayı kapatma kaldırıldı; eski tasarımlarda
  görünüyorlar ama uygulama.
- Bu MUI sürümünde `inputProps` / `InputLabelProps` / `primaryTypographyProps` yok, `slotProps` kullan.

## Açık konular

- Whisper nerede çalışacak (okul sunucusu mu, Pi mi)?
- homes: PHP sürümü, veri klasörüne yazma izni, SFTP yolu, HTTPS, .htaccess desteği
- Formda isteğe bağlı öğrenci no / okul e-postası alanı olacak mı?
- Mesaj saklama süresi (şimdilik 14 gün varsayıldı)
- Hocanın iCal gizli adresi ve etkinlik adlandırması
- Ekran yönü (şimdilik dikey varsayıldı)
