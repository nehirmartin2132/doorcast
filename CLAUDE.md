# doorCast — PROJE BAĞLAMI
Son güncelleme: 25 Aralık 2026

Bu dosya, doorCast projesinin şu ana kadar verilmiş tüm kararlarını özetler.

## 0. ÇALIŞMA KURALLARI
- İletişim Türkçe.
- Kısa ve doğrudan cevap; gereksiz öneri yığını yok.
- Kod değişikliklerinde parça diff yerine tam dosya tercih edilir.
- Commit / push yalnızca açıkça istendiğinde yapılır.
- Hocaya yazılan mailler doğal, Nehir'in ağzından, "Merhaba hocam" ile başlar. Fikirler Nehir'e aittir; başkalarını fikir sahibi gibi yazma.

## 1. PROJE ÖZETİ
doorCast, TEK bir öğretim üyesinin (Kaya Oğuz, İEÜ) ofis kapısına takılan akıllı ekran sistemidir. Çok hocalı genel bir sistem DEĞİLDİR.

- Hoca, durumunu ve duyurularını web panelinden yönetir.
- Durum ayrıca hocanın Google Takvimi'nden otomatik belirlenir.
- Öğrenci kapıda sesli mesaj bırakır ya da QR okutup yazılı mesaj gönderir.
- SİSTEMDE YANIT YOK: Hoca mesajı okur, gerekirse öğrenciyle kendisi iletişime geçer. Takip linki / takip sayfası KALDIRILDI (22 Kasım 2026).

Ders: FENG 497 bitirme projesi (2026–2027 Güz)
Takvim: Rapor teslimi 8 Ocak 2027 · Sunum 15 Ocak 2027 (Proposal 13 Kasım 2026'da teslim edildi.)

Repo: github.com/nehirmartin2132/doorcast (private)
Ekip (yazılım):
- Nehir: web sitesi, altyapıyı ilk o kurar (lider)
- Birsu Hacıkadiroğlu: web sitesi (Nehir'den sonra)
- Zehra Gün: Raspberry Pi ile web sitesi arasındaki köprü (Pi Python servisi)
Donanım (ekran, mikrofon, buton, kutu) ayrı ekipte.

## 2. MİMARİ (GÜNCEL — FIREBASE ÇIKTI)
KVKK nedeniyle hiçbir kişisel veri yurt dışı sunucuda tutulamaz; standart sözleşme yolu da kabul edilmiyor. Bu yüzden Firebase tamamen çıkarıldı.

- Barındırma : Kaya Hoca'nın homes alanı → homes.ieu.edu.tr/koguz/doorcast (dışarıdan erişilebilir — teyit edildi)
- Ön yüz     : React + TypeScript + Vite + MUI
- Backend    : PHP
- Veri       : Dosyalar (JSON), veritabanı yok
- Kapı ekranı: Raspberry Pi 4, Chromium kiosk modu
- Pi servisi : Python (ses kaydı, çeviri, takvim, çevrimdışı kuyruk). Pi ile web arasındaki arayüz sözleşmesi: docs/pi-sozlesmesi.md
- Ses çevirisi: whisper.cpp (whisper-server). Okul sunucusunda mı Pi'de mi çalışacağı hocayla netleşecek. Bulut API (OpenAI API vb.) YOK.

Sunucu tarafı entegrasyonu (homes'a yükleme, izinler, Whisper sunucusu) hoca tarafından halledilecek. Hoca "normal web sitesini yapmaya başlayın, entegrasyon sonra" dedi.

Firebase → yeni karşılıklar:
- Firestore → JSON dosyaları
- Firebase Auth → PHP oturumu + hash'li şifre (password_hash/verify)
- Güvenlik kuralları → PHP'de erişim kontrolü
- Firebase Hosting → homes
- Gerçek zamanlı dinleme → polling (kapı ekranı/panel 3–5 sn'de bir sorar)
- App Check → IP başına istek sınırı (rate limit)
- Service account (Pi) → Pi'de gizli API anahtarı

Sunucudaki hedef klasör yapısı:
```
/home/koguz/
├── public_html/doorcast/      ← React build + api/ (PHP) + .htaccess
└── doorcast-data/             ← VERİ, public_html DIŞINDA (web'den erişilemez)
    ├── durum.json
    ├── duyurular.json
    ├── ayarlar.json
    ├── takvim.json            ← iCal linki, son eşitleme, önizleme
    ├── hesap.json             ← hoca e-posta + şifre hash
    └── mesajlar/{id}.json     ← her mesaj ayrı dosya
```

Dosya kuralları:
- Yazma: önce geçici dosyaya yaz, sonra rename (atomik).
- Ortak dosyalarda (durum.json vb.) flock ile kilit.
- Süresi dolan mesajlar ve duyurular her istekte PHP tarafından silinir.
- Vite "base" ayarı: /koguz/doorcast/
- PHP'yi eski sürümlerle uyumlu yaz (PHP 7.4 hedefle; sürüm henüz bilinmiyor).

Geliştirme ortamı:
- Herkes kendi bilgisayarında: `php -S localhost:8000` + `npm run dev`
- Lokal bir klasör doorcast-data gibi kullanılır.
- Whisper için sahte (mock) servis; gerçek Whisper sonra bağlanır.
- React tarafında backend'le konuşan TEK bir katman (ör. src/api.ts). Başta sahte veriyle çalışabilir, böylece ekranlar PHP'yi beklemez.

## 3. SAYFALAR
| Sayfa        | Adres (doorcast altında) | Kim                |
|--------------|--------------------------|--------------------|
| Kurulum      | / (hesap yoksa)          | Hoca, tek seferlik |
| Giriş        | /giris                   | Hoca               |
| Panel        | /                        | Hoca               |
| Takvim       | /takvim                  | Hoca               |
| Mesajlar     | /mesajlar                | Hoca               |
| Ayarlar      | /ayarlar                 | Hoca               |
| Mesaj formu  | /mesaj                   | Öğrenci (girişsiz) |
| Kapı ekranı  | /kapi                    | Pi'deki Chromium   |

(Takip sayfası KALDIRILDI.)

Hesap oluşturma:
- Firebase Console yerine sitenin kendi tek seferlik KURULUM ekranı.
- Hesap yoksa giriş yerine kurulum ekranı açılır (e-posta, şifre, şifre tekrar).
- Hesap oluşunca kurulum bir daha açılmaz; PHP hesap varsa isteği reddeder.
- "Şifremi unuttum" yok → "Şifrenizi unuttuysanız yöneticiye başvurun".
- Giriş hataları hatalı alanın altında ayrı gösterilir.
- Oturum çerezi: path=/koguz/doorcast, HttpOnly, SameSite=Strict (homes'taki diğer sayfalar aynı origin sayılıyor).
- Art arda yanlış şifre denemesi sınırlanır.

Panel: "Kapıda şu an" kartı, elle durum değiştirme (not + bitiş saati), bugünün takvimi, duyurular, son mesajlar.

Takvim: Google Takvim bağlantı kartı (bağlı değil / bağlanıyor / bağlı / eşitlenemedi), bu haftanın etkinlikleri ve kapıdaki karşılıkları, otomatik durum düğmesi, eşleşme kuralları. Etkinlik adlarını sadece hoca görür.

Mesajlar (SADECE OKUMA): yazılı ve sesli mesajlar tek listede, haftalık özet şeridi, arama, filtre, okundu/okunmadı, silme.
KALDIRILANLAR: yanıt yazma, hazır yanıtlar, konuşmayı kapat/yeniden aç.
Mobilde liste ve detay ayrı ekranlarda.

Ayarlar (üç grup):
- Durum ve takvim: Google Takvim bağlantı özeti, otomatik durum, varsayılan duyuru süresi
- Mesajlar: mesaj almayı geçici kapatma, sesli mesajı açma/kapama, mesaj saklama süresi (KVKK), yeni mesaj bildirimi (panel açıkken) (hazır yanıt şablonları KALDIRILDI)
- Hesap: ad, unvan, ofis numarası, giriş e-postası (değiştirilemez), şifre değiştirme

Mesaj formu: ad (2–80 karakter) + mesaj (1–1000 karakter). E-posta yok.
Gönderildi ekranı: "Mesajınız iletildi. Gerekirse hocanız sizinle iletişime geçecek." Durumları: boş, hatalı, gönderildi, mesaj alma kapalı.
(Karar, 28 Kasım 2026: formda "öğrenci no / okul e-postası" alanı OLMAYACAK.)
Form ve kapıda KVKK notu: "Sesiniz yazıya çevrildikten sonra silinir, mesajınız X gün sonra silinir."

Hoca paneli mobil uyumlu (telefonda alt menü) ve PWA (HTTPS gerekir).

## 4. KAPI EKRANI
Dikey ekran varsayıldı. En büyük alan durum bloğu. Üstte hoca adı, ofis numarası, saat; altta duyurular, yazılı mesaj QR'ı, sesli mesaj alanı. Ders programı kapıda GÖSTERİLMEZ.

| Durum        | Renk                 | Not                                  |
|--------------|----------------------|--------------------------------------|
| Müsait       | Koyu yeşil #1F6B4A   | "Kapıyı çalabilirsiniz"              |
| Meşgul       | Koyu hardal #9A5B0F  | Hocanın notu ("15:30'da dönerim")     |
| Derste       | Lacivert #1F3557     | Takvimden gelince saat yazılmaz      |
| Ofiste değil | Arduvaz gri #4A5763  | Hocanın notu                          |

Halleri:
1. Normal: durum, duyurular, QR, sesli mesaj alanı
2. Kayıt sırasında: "Kayıt yapılıyor", sayaç (en fazla 1 dk), "Adınızı ve soyadınızı söyleyerek başlayın"
3. Kayıttan sonra: "Mesajınız alındı" (takip QR'ı YOK)
4. Bağlantı koptu: üstte "Bilgiler güncel olmayabilir · Son güncelleme X dk önce" bandı; son bilgi kalır, mikrofon alanında "İnternet bağlantısı yok. Ses kaydı alınamaz." uyarısı çıkar, kayıt başlatılamaz (çevrimdışı kuyruk YOK)
5. Mesaj alma kapalı: QR ve sesli alan yerine "Şu an mesaj kabul edilmiyor"

QR'ı kapı ekranı JS kütüphanesiyle (qrcode) kendisi çizer → /mesaj. Kayıt butonu fiziksel (GPIO). Kayıt durumunu Pi servisi ekrana yerel WebSocket ile bildirir. Durum/duyuru/ayarlar için ekran, diğer tüm sayfalarla aynı tek merkezi ayarı (`src/yoklama.ts`, `YOKLAMA_MS`) kullanarak **60 sn'de bir** sunucuyu sorar (polling); build sırasında `VITE_YOKLAMA_SN` ile değiştirilebilir.

## 5. OTOMATİK DURUM (GOOGLE TAKVİM)
- Hoca, Google Takvim "iCal biçiminde gizli adres" linkini Ayarlar'a bir kez yapıştırır. Link sadece hoca ve Pi tarafından görülür.
- Pi'deki Python servisi birkaç dakikada bir takvimi çeker (tarayıcı CORS yüzünden çekemez), şu anki etkinliğe göre durumu hesaplayıp PHP'ye bildirir.
- Eşleşme (anahtar kelime başlığın **en başında** aranır, içinde geçmesi yetmez — örn. "ARIA-LAB" bir araştırma laboratuvarıdır, "Lab" ile başlamadığı için eşleşmez):
  - "Ders" veya "Lab" ile başlayan etkinlik → Derste (Lab kararı hocadan teyit edildi, 25 Aralık 2026)
  - "Ofis saati" ile başlayan → Müsait
  - Diğer tüm etkinlikler (Akademik Araştırma dahil) → Meşgul
  - Tüm gün / "müsait" işaretli → yok sayılır
- ÖNCELİK KURALI PHP'DE: Hocanın elle seçtiği durum bitiş saatine kadar takvimin önüne geçer; Pi bunu ezemez. Otomatik durum Ayarlar'dan kapatılabilir.
- Bitiş saati girilmeden seçilen elle durum, hoca değiştirene kadar süresizdir (karar, 28 Kasım 2026). Elle durumun süresi dolunca PHP, Pi'nin son bildirdiği takvim durumuna, yoksa "Müsait"e döner.
- Şu an yok sayılmayan hiçbir etkinlik yoksa Pi "Müsait" bildirir (karar, 28 Kasım 2026).
- Etkinlik başlıkları kapıda asla görünmez.

## 6. SESLİ MESAJ AKIŞI
1. Öğrenci butona basar, adını söyleyerek başlar.
2. Pi 16 kHz WAV kaydeder (en fazla 1 dk), mesaj ID'sini kendisi üretir.
3. Ses, dijital sinyal işleme + gürültü azaltma + VAD'dan sonra **Vosk** ile Türkçe metne çevrilir (Whisper DEĞİL — karar değişti, bkz. docs/pi-sozlesmesi.md). Vosk doğrudan Raspberry Pi 4 üzerinde çalışır, buluta gitmez.
4. Ses hiç diske yazılmaz/saklanmaz — tüm işlem RAM üzerinde (KVKK riskini azaltmak için, Emir'in kararı). Pi metni PHP'ye gönderir; başarılıysa (zaten diskte olmayan) ses verisi atılır.
5. Çeviri başarısızsa çeviriDurumu "hata" gönderilir (metin boş); **ses RAM'den atıldığı için yeniden deneme yoktur** — sözleşmedeki eski "sesi sakla, tekrar dene" kuralı artık geçersiz.
6. İnternet yoksa buton yok sayılır, kayıt hiç başlatılmaz (çevrimdışı kuyruk yok).
Kayıt süresi en fazla 60 sn (VAD ile test edildi, ölçülen toplam işlem süresi ~1 sn).

## 7. VERİ MODELİ (DOSYA)
- durum.json: `{ tip, not, bitis, kaynak: "elle"|"takvim", takvimDurumu }`
- ayarlar.json: `{ ad, unvan, ofis, otomatikDurum, mesajAlma, sesliMesaj, saklamaGunu, duyuruSuresi }`
- duyurular.json: `[ { id, metin, bitis } ]`
- takvim.json: `{ icalLink, sonEsitleme, esitlemeDurumu, etkinlikler[] }`
- hesap.json: `{ eposta, sifreHash }`
- mesajlar/{id}.json: `{ id, kaynak: "form"|"ses", gonderenAdi (seste boş), metin, ceviriDurumu: "bekliyor"|"tamam"|"hata" (sadece ses), tarih, okundu }`
(Yanıtlar / kapalı alanı KALDIRILDI.)

## 8. ERİŞİM KURALLARI (PHP'de uygulanacak)
| Veri                              | Öğrenci / kapı | Pi servisi                  | Hoca         |
|-----------------------------------|----------------|-----------------------------|--------------|
| Hoca bilgisi, durum, duyurular    | Okur           | Takvim durumunu bildirir    | Okur, yazar  |
| Takvim linki, önizleme            | Göremez        | Okur, önizleme yazar        | Okur, yazar  |
| Ayarlar (mesaj alma vb.)          | Okur           | Okur                        | Okur, yazar  |
| Mesaj bırakmak                    | Form ile       | Sesli mesaj                 | —            |
| Mesaj listesi / içerik            | GÖREMEZ        | —                           | Okur, siler  |
Form: IP başına rate limit + uzunluk kontrolleri.

## 9. GÖRSEL TASARIM
- Açık tema. Arka plan #F2F5F6, vurgu turkuaz #14B8A6.
- Durum renkleri yukarıdaki tabloda.
- Fontlar: başlık ve saat Sora; metin Plus Jakarta Sans.
- Siyah/kahverengi ağırlıklı paletler reddedildi.
- Ekran tasarımları (claude.ai canvas): "doorCast Ekran Tasarımları" https://claude.ai/artifact/L9KjvkLXAdDGGtkFgRXd4V
  Panolar: ModernAcik (görsel yön), KapiDurumlari, Giris, MesajlarMasaustu, MesajlarMobil, Takvim, Ayarlar, Ogrenci.
  NOT: Bu tasarımlarda takip sayfası, yanıt alanı ve hazır yanıtlar hâlâ görünüyor — bunlar artık kaldırıldı, uygularken atla.
- Tasarım dokümanı (Claude Docs, Firebase dönemine ait, güncellenmesi gerek): "doorCast Tasarım Dokümanı"

## 10. AÇIK KONULAR
- homes: PHP sürümü, veri klasörüne yazma izni, dosya yükleme yolu (SFTP), HTTPS, .htaccess/mod_rewrite desteği. Hoca halledecek.
- `internet-var` bildirimi: sözleşme Pi'nin bunu göndermesini istiyor ama Emir kendi kodunda kullanmayacağını söyledi — gönderilmezse bağlantı/mikrofon uyarısı bir kez açılınca hiç kapanmaz. Emir'le netleşmeli.
- Pi'nin "ses algılanamadı" ve "mesaj gönderilemedi" durumlarında da (ayrı olaylar yerine) tek `hata` olayı gönderip göndermediği netleşmeli — sözleşmedeki üç ayrı ekran metni (Kayıt alınamadı / Ses algılanamadı / Mesaj gönderilemedi) karışabilir.
- Pi servisi ile WebSocket adresi/portu (ws://localhost:8765, Emir yerel testlerde doğruladı) — gerçek Pi'de kiosk içinde "yerel ağ erişimi" izni hâlâ denenmeli.
- Tasarım dokümanı ve proposal Firebase'den bahsediyor; final raporda mimari değişiklik KVKK gerekçesiyle anlatılacak.
- Tasarım dokümanı (Claude Docs) ve ekran tasarımları (canvas) hâlâ Vosk değil Whisper'dan ve kaldırılmış özelliklerden (takip sayfası, yanıt alanı) bahsediyor — güncellenmesi gerekiyor.

Karar verilenler (28 Kasım 2026):
- Formda öğrenci no / okul e-postası alanı yok.
- Mesaj saklama süresi varsayılan 14 gün (hoca Ayarlar'dan 1–365 gün arasında değiştirebilir).
- Ekran yönü dikey.
- Bitişsiz elle durum süresizdir; etkinlik yokken Pi "Müsait" bildirir (bkz. §5).

Karar verilenler (9 Aralık 2026, Kaya Hoca'nın takvim ekran görüntülerinden çıkan sonuçlara göre):
- Akademik Araştırma ayrı bir kural değil, "diğer her şey" gibi Meşgul sayılır.
- Anahtar kelime eşleşmesi başlığın başında aranır (içinde geçmesi değil) — "ARIA-LAB" gibi yanlış eşleşmeleri önler.
- Ofis saati dışındaki boş saatlerde kapı Müsait kalır (ayrı bir "yalnızca ofis saatinde Müsait" kısıtlaması yok).
- Birden fazla Google Takvim linki desteklenir (en fazla 5, her biri kendi etiketi/durumu/son eşitlemesiyle); eski tek link biçimi otomatik taşınır. Bkz. docs/pi-sozlesmesi.md.

Karar verilenler (25 Aralık 2026, hocadan teyit edildi):
- **Lab saatleri Derste sayılır** (9 Aralık'taki "şimdilik Meşgul kalsın" kararı geri alındı — hoca teyit etti, kendisi lab'da bulunuyor). Eşleşme kuralı güncellendi: "Ders" veya "Lab" ile başlayan → Derste. Kod (`pi/calendar/takvim.py`) ve testler (`test_takvim.py`) buna göre güncellendi.
- MyIEU'nun iCal dışa aktarımı var — hocanın gizli iCal adresi teyit edildi.
- homes bilgileri (PHP sürümü, SFTP, HTTPS, .htaccess) hâlâ öğrenilmeyi bekliyor — bkz. §10.

## 11. BAŞLAMA SIRASI (ÖNERİLEN)
1. Proje iskeleti: Vite + React + TS + MUI, tema (renkler, fontlar), yönlendirmeler (react-router, base /koguz/doorcast/).
2. API katmanı (src/api.ts) — önce sahte veriyle.
3. Ortak bileşenler: durum rozeti, kartlar, üst bar, mobil alt menü.
4. PHP backend: dosya yardımcıları (atomik yazma, flock), kurulum + giriş, durum, duyurular, mesajlar, ayarlar, Pi uçları (API anahtarlı).
5. Ekranlar: Nehir ve Birsu arasında paylaşılır.
6. Kapı ekranı (/kapi) ve Pi servisiyle arayüz sözleşmesi (Zehra ile): docs/pi-sozlesmesi.md.

(Durum, 28 Kasım 2026: 1–4 ve kapı ekranı tamam; Pi servisi, homes'a yükleme ve uçtan uca test kaldı.)
