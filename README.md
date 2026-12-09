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

Ön yüz ve PHP backend ikisi de var, `src/api.ts` üzerinden birbirine bağlı.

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
- `src/api.ts` artık gerçek backend'e bağlı (`fetch('/koguz/doorcast/api/...')`), sahte localStorage verisi kaldırıldı.
  Vite dev proxy üzerinden (çerez/oturum dahil) uçtan uca test edildi.

Henüz yapılmayanlar (sıra yaklaşık böyle):

- Takvim sayfası (`/takvim`): şu an sadece "bağlı değil" iskeleti var, gerçek Google Takvim eşitlemesi yok
- Panel'de "bugünün takvimi" kartı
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

Ayrı bir cmd penceresinde PHP backend'i de çalıştır (PHP 7.4+ gerekir):

```
php -S localhost:8000 -t php
```

Vite, `/koguz/doorcast/api` isteklerini otomatik olarak bu adrese yönlendirir (`vite.config.ts`).
İlk açılışta kurulum ekranı gelir. Veri `doorcast-data/` klasöründe JSON dosyaları olarak tutulur
(repo kökünde, `php/` klasörünün dışında, `.gitignore`'da); sıfırlamak için bu klasörü sil.

### Sahte veri modu (PHP olmadan)

`npm run dev` varsayılan olarak **sahte veriyle** çalışır: veri tarayıcının localStorage'ında durur,
PHP gerekmez (üst barda "Sahte veri" etiketi görünür). Gerçek PHP'ye bağlanmak için proje klasöründe
`.env.local` adlı bir dosya oluşturup içine şunu yaz (bu dosya repoya girmez), sonra `npm run dev`'i yeniden başlat:

```
VITE_SAHTE_API=0
```

(Windows cmd'de `set VITE_SAHTE_API=0 && npm run dev` yazmak da çalışır, ama cmd değerin sonuna boşluk
ekleyebildiği için `.env.local` daha güvenli. Üst barda "Sahte veri" etiketi çıkmıyorsa gerçek moddasın.)

`npm run build` (üretim) her zaman gerçek PHP'yi kullanır (`.env.production`).
Sahte mod için adres çubuğuna kısayol eklenebilir: `?sahte=sifirla` (tüm sahte veriyi sil, kurulum
ekranı açılır) ya da `?sahte=hesap` (hesabı hazır kur: `hoca@ieu.edu.tr` / `sifre123`).

Kapı ekranını (`/kapi`, dikey) sahte modda denemek için: klavyede `K` = kayıt başladı, `B` = kayıt bitti,
`H` = kayıt hatası (Pi servisinin yerel kanalı yerine geçer). `?sahte=kopuk` sunucuya ulaşılamıyormuş
gibi davranır ("bağlantı koptu" bandı), `?sahte=bagli` geri getirir. Gerçek modda ekran Pi servisine
`ws://localhost:8765` adresinden bağlanır (değiştirmek için `VITE_PI_WS`); olay sözleşmesi
`src/kapi/kanal.ts` içinde, Zehra ile netleştirilecek.

`src/api.ts` iki sürümü seçer: `apiSahte.ts` (sahte) ve `apiGercek.ts` (PHP). Ekranlar yalnızca
`api.ts`'i bilir. Her iki sürüm de aynı işlevleri sunar (şifre değiştirme, duyuru düzenleme dahil).

### Yoklama süresi

Ekranlar veriyi sunucudan düzenli sorar (polling). Hoca 1–5 dakikanın yeterli olduğunu söylediği için
varsayılan **60 sn** (`src/yoklama.ts`). Değiştirmek için `.env.production` içine `VITE_YOKLAMA_SN=300`
(5 dakika) yazılır; geliştirirken hızlı görmek için `.env.local` dosyasına `VITE_YOKLAMA_SN=4` yaz.
Kendi yaptığın değişiklik (durum, duyuru, mesaj, ayar) hemen görünür, sekmeye dönünce de hemen yenilenir;
bekleme yalnızca başkasının değişikliği içindir (örn. panelden seçilen durumun kapıda görünmesi ≤ 60 sn).
Kapı ekranının kayıt ekranları (Pi olayları) yoklamayla değil WebSocket'le geldiği için anında görünür.

### Sunucu kurulumu (homes)

PHP sunucuya yüklenirken (`php/` klasörü → `public_html/doorcast/api/`) `php/config.local.php`
dosyası `config.local.example.php`'den kopyalanıp doldurulur. Bu dosya repoya girmez:

- `VERI_DIZINI`: veri klasörü, **`public_html` dışında** olmalı (örn. `/home/koguz/doorcast-data`).
  Web kökünün içindeyse PHP hiçbir isteği çalıştırmaz ve hata verir.
- `PI_API_ANAHTARI`: Pi servisinin `X-Api-Key` başlığında göndereceği uzun, rastgele anahtar.
  Varsayılan anahtar yoktur; tanımlı değilse Pi uçları kapalı kalır (yalnızca `php -S` ile yerel
  geliştirmede `gelistirme-anahtari` geçerlidir). Anahtar ortam değişkeninden de verilebilir
  (`DOORCAST_PI_ANAHTARI`, `DOORCAST_VERI_DIZINI`).
- HTTPS'te oturum çerezi otomatik `Secure` olur.

Yayın klasörünü hazırlamak için `npm run yayin` (derler, `yayin/public_html/doorcast/` altında
sunucuya yüklenecek düzeni oluşturur ve yükleme adımlarını yazar). Pi'deki kapı ekranı için
`pi/` klasörü: `kiosk.sh` (Chromium'u kiosk modunda açar, ağ gelene kadar `baglaniyor.html` ile
bekler, her gece yeniler), `kiosk.conf.example`, `doorcast-kapi.desktop` (otomatik başlatma) ve
Pi servisi için örnek `doorcast-pi.service`. Pi'de gerçek denemesi henüz yapılmadı.

Pi uçları ve WebSocket olay biçimi için ayrıntılı sözleşme: [`docs/pi-sozlesmesi.md`](docs/pi-sozlesmesi.md).

Pi uçları (`php/pi/`): `durum-bildir.php`, `takvim-link.php` (hocanın iCal adresini okur),
`takvim-onizleme.php` (etkinlikleri yazar; çekemediyse `{"hata": true}`), `mesaj-ses.php`
(mesaj kimliğini Pi üretir; aynı kimlikle tekrar gönderim kopya oluşturmaz, kaydı günceller).

### PWA (ana ekrana ekleme)

Yalnızca hoca paneli için: manifest ve service worker hoca sayfaları açılınca etkinleşir
(`src/pwa.ts`, `public/sw.js`); `/mesaj`, `/kapi` ve `api/` istekleri service worker'dan hariçtir.
Service worker yalnızca üretim derlemesinde ve HTTPS (ya da localhost) üzerinde çalışır; denemek için
`npm run build` sonrası `npm run preview`.

Diğer komutlar:

```
npm run build
npm run lint
```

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
├── api.ts             backend ile konuşan TEK katman
├── types.ts           veri modeli
├── theme.ts           renkler, fontlar, durum renkleri
├── format.ts          saat ve tarih yardımcıları
├── hooks.ts           usePolling
├── App.tsx            yollar, giriş koruması
├── components/        ortak bileşenler
└── pages/             Kimlik (kurulum + giriş), Panel, Mesajlar, ...

php/
├── config.php         veri dizini, Pi API anahtarı, varsayılanlar
├── lib/               atomik dosya yazma, oturum, hız sınırlama, JSON yanıt yardımcıları
├── kurulum.php, giris.php, cikis.php, oturum-durumu.php
├── durum.php, duyurular.php, mesajlar.php, ayarlar.php, takvim.php
└── pi/                X-Api-Key ile korunan Pi uçları (durum-bildir, takvim-onizleme, mesaj-ses)

doorcast-data/          JSON verisi (gitignore'da, php/'nin dışında — web'den erişilemez)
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
