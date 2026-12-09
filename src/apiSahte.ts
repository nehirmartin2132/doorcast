import { ApiHatasi, type ApiSurumu, type GirisSonucu } from './apiTipleri'
import type { Ayarlar, Durum, Duyuru, Mesaj, TakvimDurumu, TakvimEtkinlik, TakvimLink } from './types'

// Sahte (mock) backend: veri tarayıcının localStorage'ında durur, PHP gerekmez.
// Gerçek sunucuyla aynı davranışı taklit eder (alan hataları, hız sınırı,
// saklama süresi, süresi dolan kayıtların silinmesi...).
//
// Geliştirme kısayolları (adres çubuğuna ekle):
//   ?sahte=sifirla  → tüm sahte veriyi sil ("hesap yok" hali, kurulum ekranı açılır)
//   ?sahte=hesap    → hesabı hazır kur: hoca@ieu.edu.tr / sifre123 (giriş ekranı açılır)
//   ?sahte=kopuk    → sunucuya ulaşılamıyormuş gibi davran (kapı ekranı "bağlantı koptu" bandı)
//   ?sahte=bagli    → bağlantıyı geri getir

const ANAHTAR = 'doorcast-sahte-v1'
const BAGLANMA_MS = 3000 // iCal "bağlanıyor" hali bu kadar sürer
const DENEME_LIMITI = 5
const DENEME_PENCERESI_MS = 5 * 60_000
const KOPUK_ANAHTARI = 'doorcast-sahte-kopuk'
const TAKVIM_LINK_SINIRI = 5

interface SahteTakvimLinki {
  id: string
  etiket: string
  link: string
  eklenmeZamani: number // "bağlanıyor" süresinin başlangıcı; link değişince sıfırlanır
}

interface Depo {
  hesap: { eposta: string; sifre: string } | null
  oturum: boolean
  basarisizGirisler: number[]
  durum: Durum
  ayarlar: Ayarlar
  duyurular: Duyuru[]
  mesajlar: Mesaj[]
  takvim: { icalLinkler: SahteTakvimLinki[] }
}

const dkOnce = (dk: number) => new Date(Date.now() - dk * 60_000).toISOString()

function varsayilanDepo(): Depo {
  return {
    hesap: null,
    oturum: false,
    basarisizGirisler: [],
    durum: { tip: 'musait', kaynak: 'elle' },
    ayarlar: {
      ad: 'Kaya Oğuz',
      unvan: 'Öğretim Üyesi',
      ofis: 'B-214',
      otomatikDurum: true,
      mesajAlma: true,
      sesliMesaj: true,
      saklamaGunu: 14,
      duyuruSuresi: 4,
      mesajBildirimi: true,
    },
    duyurular: [],
    mesajlar: [
      { id: 'm1', kaynak: 'form', gonderenAdi: 'Ayşe Demir', metin: 'Hocam, bitirme projesi için randevu almak istiyorum.', tarih: dkOnce(25), okundu: false },
      { id: 'm2', kaynak: 'ses', gonderenAdi: '', metin: 'Merhaba hocam, ben Can Yılmaz, ödev teslimi hakkında görüşmek istiyorum.', ceviriDurumu: 'tamam', tarih: dkOnce(180), okundu: true },
    ],
    takvim: { icalLinkler: [] },
  }
}

// Modül yüklenirken değil, ilk veri erişiminde (bir kez) çalışır. Böylece üretim
// derlemesinde sahte sürüm kullanılmıyorsa bu kod pakete hiç girmez.
let kisayollarUygulandi = false
function kisayollariUygula() {
  if (kisayollarUygulandi) return
  kisayollarUygulandi = true
  try {
    const kisayol = new URLSearchParams(window.location.search).get('sahte')
    if (kisayol === 'kopuk') localStorage.setItem(KOPUK_ANAHTARI, '1')
    if (kisayol === 'bagli') localStorage.removeItem(KOPUK_ANAHTARI)
    if (kisayol === 'sifirla') localStorage.removeItem(ANAHTAR)
    if (kisayol === 'hesap') {
      const d = varsayilanDepo()
      d.hesap = { eposta: 'hoca@ieu.edu.tr', sifre: 'sifre123' }
      localStorage.setItem(ANAHTAR, JSON.stringify(d))
    }
  } catch {
    /* yok say */
  }
}

function oku(): Depo {
  try {
    const ham = localStorage.getItem(ANAHTAR)
    if (ham) return { ...varsayilanDepo(), ...(JSON.parse(ham) as Depo) }
  } catch {
    /* yok say */
  }
  return varsayilanDepo()
}

function yaz(d: Depo) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(d))
  } catch {
    /* yok say */
  }
}

// Süresi dolan duyuru / durum ve saklama süresini aşan mesajlar her erişimde temizlenir.
function temizle(d: Depo): Depo {
  const simdi = Date.now()
  d.duyurular = d.duyurular.filter((x) => new Date(x.bitis).getTime() > simdi)
  const gun = Math.max(1, Number(d.ayarlar.saklamaGunu) || 14)
  d.mesajlar = d.mesajlar.filter((m) => new Date(m.tarih).getTime() > simdi - gun * 86_400_000)
  if (d.durum.bitis && new Date(d.durum.bitis).getTime() <= simdi) {
    d.durum = { tip: 'musait', kaynak: 'elle' }
  }
  return d
}

function depo(): Depo {
  kisayollariUygula()
  try {
    if (localStorage.getItem(KOPUK_ANAHTARI) === '1') throw new ApiHatasi('Sunucuya ulaşılamıyor', 0)
  } catch (e) {
    if (e instanceof ApiHatasi) throw e
  }
  const d = temizle(oku())
  yaz(d)
  return d
}

const bekle = <T>(v: T): Promise<T> => new Promise((r) => setTimeout(() => r(v), 200))

// ---- Sahte takvim etkinlikleri (her hafta aynı düzen) ----

function haftaBaslangici(tarih: Date): Date {
  const d = new Date(tarih)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)) // pazartesi
  return d
}

// bagliLinkIdleri: birden fazla takvim bağlıysa etkinlikler sırayla onlara dağıtılır
// (Takvim sayfasındaki "hangi takvimden geldi" etiketini denemek için).
function sahteEtkinlikler(bagliLinkIdleri: string[]): TakvimEtkinlik[] {
  const sonuc: TakvimEtkinlik[] = []
  const bu = haftaBaslangici(new Date())
  const sablon: { gun: number; bas: [number, number]; son: [number, number]; baslik: string; tumGun?: boolean }[] = [
    { gun: 0, bas: [10, 0], son: [11, 30], baslik: 'FENG 497 Dersi' },
    { gun: 0, bas: [13, 0], son: [14, 0], baslik: 'Ofis saati' },
    { gun: 1, bas: [14, 0], son: [16, 0], baslik: 'Ofis saati' },
    { gun: 2, bas: [9, 0], son: [10, 30], baslik: 'FENG 497 Dersi' },
    { gun: 2, bas: [15, 0], son: [16, 0], baslik: 'Bölüm toplantısı' },
    { gun: 3, bas: [13, 0], son: [14, 30], baslik: 'Doktora savunması' },
    { gun: 4, bas: [0, 0], son: [23, 59], baslik: 'Konferans', tumGun: true },
  ]
  for (let hafta = -2; hafta <= 4; hafta++) {
    sablon.forEach((s, i) => {
      const baslangic = new Date(bu)
      baslangic.setDate(bu.getDate() + hafta * 7 + s.gun)
      const bitis = new Date(baslangic)
      baslangic.setHours(s.bas[0], s.bas[1])
      bitis.setHours(s.son[0], s.son[1])
      sonuc.push({
        id: `e-${hafta}-${i}`,
        baslik: s.baslik,
        baslangic: baslangic.toISOString(),
        bitis: bitis.toISOString(),
        tumGun: s.tumGun,
        kaynakId: bagliLinkIdleri.length > 0 ? bagliLinkIdleri[i % bagliLinkIdleri.length] : undefined,
      })
    })
  }
  return sonuc
}

function linkDurumuHesapla(l: SahteTakvimLinki): TakvimLink {
  const gecen = Date.now() - l.eklenmeZamani
  // Test için: linkte "hata" geçiyorsa eşitleme başarısız olur.
  const durum = gecen < BAGLANMA_MS ? 'baglaniyor' : l.link.toLowerCase().includes('hata') ? 'esitlenemedi' : 'bagli'
  return {
    id: l.id,
    etiket: l.etiket,
    link: l.link,
    durum,
    sonEsitleme: durum === 'bagli' ? new Date(l.eklenmeZamani + BAGLANMA_MS).toISOString() : null,
  }
}

function takvimDurumu(d: Depo): TakvimDurumu {
  const icalLinkler = d.takvim.icalLinkler.map(linkDurumuHesapla)
  const bagliIdler = icalLinkler.filter((l) => l.durum === 'bagli').map((l) => l.id)
  const etkinlikler = bagliIdler.length > 0 ? sahteEtkinlikler(bagliIdler) : []
  return { icalLinkler, etkinlikler }
}

export const sahteApi: ApiSurumu = {
  // ---- Hesap / kimlik doğrulama ----
  hesapVarMi: async () => bekle(depo().hesap !== null),
  oturumAcikMi: async () => bekle(depo().oturum),

  kurulumYap: async (eposta, sifre) => {
    const d = depo()
    if (d.hesap) throw new ApiHatasi('Hesap zaten var', 409)
    if (!/^\S+@\S+\.\S+$/.test(eposta)) throw new ApiHatasi('Geçerli bir e-posta girin', 422)
    if (sifre.length < 6) throw new ApiHatasi('Şifre en az 6 karakter olmalı', 422)
    d.hesap = { eposta, sifre }
    d.oturum = true // gerçek sunucu da kurulumdan sonra oturumu açar
    yaz(d)
    await bekle(null)
  },

  girisYap: async (eposta, sifre): Promise<GirisSonucu> => {
    const d = depo()
    const simdi = Date.now()
    d.basarisizGirisler = d.basarisizGirisler.filter((t) => t > simdi - DENEME_PENCERESI_MS)
    if (d.basarisizGirisler.length >= DENEME_LIMITI) {
      yaz(d)
      return bekle({ basarili: false, cokDeneme: true, hata: 'Çok fazla deneme yapıldı' })
    }
    if (!d.hesap || d.hesap.eposta !== eposta) {
      d.basarisizGirisler.push(simdi)
      yaz(d)
      return bekle({ basarili: false, alan: 'eposta', hata: 'Bu e-postayla kayıtlı bir hesap yok' })
    }
    if (d.hesap.sifre !== sifre) {
      d.basarisizGirisler.push(simdi)
      yaz(d)
      return bekle({ basarili: false, alan: 'sifre', hata: 'Şifre hatalı' })
    }
    d.basarisizGirisler = []
    d.oturum = true
    yaz(d)
    return bekle({ basarili: true })
  },

  cikisYap: async () => {
    const d = depo()
    d.oturum = false
    yaz(d)
    await bekle(null)
  },

  hesapEpostasi: async () => bekle(depo().hesap?.eposta ?? ''),

  sifreDegistir: async (mevcutSifre, yeniSifre) => {
    const d = depo()
    if (!d.hesap || d.hesap.sifre !== mevcutSifre) throw new ApiHatasi('Mevcut şifre hatalı', 400, 'mevcut')
    if (yeniSifre.length < 6) throw new ApiHatasi('Yeni şifre en az 6 karakter olmalı', 422)
    d.hesap.sifre = yeniSifre
    yaz(d)
    await bekle(null)
  },

  // ---- Durum ----
  durumGetir: async () => bekle(depo().durum),
  durumGuncelle: async (durum) => {
    const d = depo()
    d.durum = { ...durum, kaynak: 'elle' }
    yaz(d)
    return bekle(d.durum)
  },

  // ---- Duyurular ----
  duyurularGetir: async () => bekle(depo().duyurular),
  duyuruEkle: async (metin, bitis) => {
    const d = depo()
    const yeni: Duyuru = { id: `d${Date.now()}`, metin, bitis }
    d.duyurular.unshift(yeni)
    yaz(d)
    return bekle(yeni)
  },
  duyuruGuncelle: async (id, metin, bitis) => {
    const d = depo()
    const hedef = d.duyurular.find((x) => x.id === id)
    if (!hedef) throw new ApiHatasi('Duyuru bulunamadı', 404)
    hedef.metin = metin
    hedef.bitis = bitis
    yaz(d)
    return bekle(hedef)
  },
  duyuruSil: async (id) => {
    const d = depo()
    d.duyurular = d.duyurular.filter((x) => x.id !== id)
    yaz(d)
    await bekle(null)
  },

  // ---- Mesajlar ----
  mesajlarGetir: async () => bekle([...depo().mesajlar].sort((a, b) => b.tarih.localeCompare(a.tarih))),
  mesajOkunduIsaretle: async (id, okundu = true) => {
    const d = depo()
    d.mesajlar = d.mesajlar.map((m) => (m.id === id ? { ...m, okundu } : m))
    yaz(d)
    await bekle(null)
  },
  mesajSil: async (id) => {
    const d = depo()
    d.mesajlar = d.mesajlar.filter((m) => m.id !== id)
    yaz(d)
    await bekle(null)
  },
  mesajGonder: async (gonderenAdi, metin) => {
    const d = depo()
    if (!d.ayarlar.mesajAlma) throw new ApiHatasi('Şu an mesaj kabul edilmiyor', 403)
    const ad = gonderenAdi.trim()
    const mesaj = metin.trim()
    if (ad.length < 2 || ad.length > 80) throw new ApiHatasi('Ad 2-80 karakter olmalı', 422)
    if (mesaj.length < 1 || mesaj.length > 1000) throw new ApiHatasi('Mesaj 1-1000 karakter olmalı', 422)
    d.mesajlar.unshift({ id: `m${Date.now()}`, kaynak: 'form', gonderenAdi: ad, metin: mesaj, tarih: new Date().toISOString(), okundu: false })
    yaz(d)
    await bekle(null)
  },

  // ---- Ayarlar ----
  ayarlarGetir: async () => bekle(depo().ayarlar),
  ayarlarGuncelle: async (ayarlar) => {
    const d = depo()
    d.ayarlar = { ...d.ayarlar, ...ayarlar }
    yaz(d)
    return bekle(d.ayarlar)
  },

  // ---- Takvim ----
  takvimGetir: async () => bekle(takvimDurumu(depo())),
  takvimLinkEkle: async (etiket, link) => {
    const d = depo()
    const temizLink = link.trim()
    if (!temizLink) throw new ApiHatasi('Geçerli bir takvim adresi girilmeli', 422)
    if (d.takvim.icalLinkler.length >= TAKVIM_LINK_SINIRI) {
      throw new ApiHatasi(`En fazla ${TAKVIM_LINK_SINIRI} takvim linki eklenebilir`, 422)
    }
    const yeni: SahteTakvimLinki = { id: `tl${Date.now()}`, etiket: etiket.trim(), link: temizLink, eklenmeZamani: Date.now() }
    d.takvim.icalLinkler.push(yeni)
    yaz(d)
    return bekle(linkDurumuHesapla(yeni))
  },
  takvimLinkGuncelle: async (id, etiket, link) => {
    const d = depo()
    const hedef = d.takvim.icalLinkler.find((l) => l.id === id)
    if (!hedef) throw new ApiHatasi('Takvim linki bulunamadı', 404)
    const temizLink = link.trim()
    if (!temizLink) throw new ApiHatasi('Geçerli bir takvim adresi girilmeli', 422)
    hedef.etiket = etiket.trim()
    if (hedef.link !== temizLink) {
      hedef.link = temizLink
      hedef.eklenmeZamani = Date.now()
    }
    yaz(d)
    return bekle(linkDurumuHesapla(hedef))
  },
  takvimLinkSil: async (id) => {
    const d = depo()
    d.takvim.icalLinkler = d.takvim.icalLinkler.filter((l) => l.id !== id)
    yaz(d)
    await bekle(null)
  },
}
