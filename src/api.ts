// Backend ile konuşan TEK katman.
// Şimdilik sahte veri (localStorage). PHP hazır olunca yalnızca bu dosya
// fetch('/koguz/doorcast/api/...') çağrılarına çevrilir; ekranlar değişmez.
import type {
  Ayarlar,
  Duyuru,
  Durum,
  KapiBilgisi,
  Mesaj,
  Takvim,
} from './types'

const ANAHTAR = 'doorcast-mock-v1'

interface Depo {
  hesap: { eposta: string; sifre: string } | null
  oturum: boolean
  durum: Durum
  ayarlar: Ayarlar
  duyurular: Duyuru[]
  takvim: Takvim
  mesajlar: Mesaj[]
}

const gunSonra = (g: number) => new Date(Date.now() + g * 864e5).toISOString()
const dkOnce = (d: number) => new Date(Date.now() - d * 6e4).toISOString()

const varsayilan = (): Depo => ({
  hesap: null,
  oturum: false,
  durum: { tip: 'musait', not: '', bitis: null, kaynak: 'elle', takvimDurumu: null },
  ayarlar: {
    ad: 'Kaya Oğuz',
    unvan: 'Öğretim Üyesi',
    ofis: 'B-214',
    otomatikDurum: true,
    mesajAlma: true,
    sesliMesaj: true,
    saklamaGunu: 14,
    duyuruSuresi: 7,
  },
  duyurular: [{ id: 'd1', metin: 'Bu hafta ofis saatleri Salı 14:00–16:00', bitis: gunSonra(5) }],
  takvim: {
    icalLink: '',
    sonEsitleme: null,
    esitlemeDurumu: 'bagli-degil',
    etkinlikler: [],
  },
  mesajlar: [
    { id: 'm1', kaynak: 'form', gonderenAdi: 'Ayşe Demir', metin: 'Hocam, bitirme projesi için randevu almak istiyorum.', tarih: dkOnce(25), okundu: false },
    { id: 'm2', kaynak: 'ses', gonderenAdi: '', metin: 'Merhaba hocam, ben Can Yılmaz, ödev teslimi hakkında görüşmek istiyorum.', ceviriDurumu: 'tamam', tarih: dkOnce(180), okundu: true },
  ],
})

function oku(): Depo {
  try {
    const ham = localStorage.getItem(ANAHTAR)
    if (ham) return JSON.parse(ham) as Depo
  } catch {
    /* yok say */
  }
  return varsayilan()
}

function yaz(d: Depo) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(d))
  } catch {
    /* yok say */
  }
}

const bekle = <T>(v: T): Promise<T> => new Promise((r) => setTimeout(() => r(v), 150))

export class ApiHata extends Error {
  alan?: 'eposta' | 'sifre'
  constructor(mesaj: string, alan?: 'eposta' | 'sifre') {
    super(mesaj)
    this.alan = alan
  }
}

// Süresi dolan duyuruları ve mesajları ele (PHP de her istekte aynısını yapacak)
function temizle(d: Depo): Depo {
  const simdi = Date.now()
  d.duyurular = d.duyurular.filter((x) => new Date(x.bitis).getTime() > simdi)
  const sinir = simdi - d.ayarlar.saklamaGunu * 864e5
  d.mesajlar = d.mesajlar.filter((m) => new Date(m.tarih).getTime() > sinir)
  if (d.durum.bitis && new Date(d.durum.bitis).getTime() <= simdi) {
    d.durum = { ...d.durum, tip: d.durum.takvimDurumu ?? 'musait', not: '', bitis: null, kaynak: d.durum.takvimDurumu ? 'takvim' : 'elle' }
  }
  return d
}

function depo(): Depo {
  const d = temizle(oku())
  yaz(d)
  return d
}

export const api = {
  // --- Hesap / oturum ---
  async hesapVarMi(): Promise<boolean> {
    return bekle(depo().hesap !== null)
  },
  async kurulum(eposta: string, sifre: string): Promise<void> {
    const d = depo()
    if (d.hesap) throw new ApiHata('Kurulum zaten tamamlanmış.')
    d.hesap = { eposta, sifre }
    d.oturum = true
    yaz(d)
    await bekle(null)
  },
  async giris(eposta: string, sifre: string): Promise<void> {
    const d = depo()
    if (!d.hesap || d.hesap.eposta !== eposta) throw new ApiHata('Bu e-postayla kayıtlı bir hesap yok.', 'eposta')
    if (d.hesap.sifre !== sifre) throw new ApiHata('Şifre hatalı.', 'sifre')
    d.oturum = true
    yaz(d)
    await bekle(null)
  },
  async cikis(): Promise<void> {
    const d = depo()
    d.oturum = false
    yaz(d)
    await bekle(null)
  },
  async oturumVarMi(): Promise<boolean> {
    return bekle(depo().oturum)
  },
  async hesapEposta(): Promise<string> {
    return bekle(depo().hesap?.eposta ?? '')
  },

  // --- Herkese açık ---
  async kapiBilgisi(): Promise<KapiBilgisi> {
    const d = depo()
    return bekle({
      ad: d.ayarlar.ad,
      unvan: d.ayarlar.unvan,
      ofis: d.ayarlar.ofis,
      durum: d.durum,
      duyurular: d.duyurular,
      mesajAlma: d.ayarlar.mesajAlma,
      sesliMesaj: d.ayarlar.sesliMesaj,
      saklamaGunu: d.ayarlar.saklamaGunu,
    })
  },
  async mesajGonder(gonderenAdi: string, metin: string): Promise<void> {
    const d = depo()
    if (!d.ayarlar.mesajAlma) throw new ApiHata('Şu an mesaj kabul edilmiyor.')
    if (gonderenAdi.trim().length < 2 || gonderenAdi.length > 80) throw new ApiHata('Ad 2–80 karakter olmalı.')
    if (metin.trim().length < 1 || metin.length > 1000) throw new ApiHata('Mesaj 1–1000 karakter olmalı.')
    d.mesajlar.unshift({ id: `m${Date.now()}`, kaynak: 'form', gonderenAdi: gonderenAdi.trim(), metin: metin.trim(), tarih: new Date().toISOString(), okundu: false })
    yaz(d)
    await bekle(null)
  },

  // --- Hoca ---
  async durum(): Promise<Durum> {
    return bekle(depo().durum)
  },
  async durumKaydet(tip: Durum['tip'], not: string, bitis: string | null): Promise<Durum> {
    const d = depo()
    d.durum = { ...d.durum, tip, not, bitis, kaynak: 'elle' }
    yaz(d)
    return bekle(d.durum)
  },
  async duyurular(): Promise<Duyuru[]> {
    return bekle(depo().duyurular)
  },
  async duyuruEkle(metin: string, bitis: string): Promise<Duyuru> {
    const d = depo()
    const yeni = { id: `d${Date.now()}`, metin, bitis }
    d.duyurular.push(yeni)
    yaz(d)
    return bekle(yeni)
  },
  async duyuruSil(id: string): Promise<void> {
    const d = depo()
    d.duyurular = d.duyurular.filter((x) => x.id !== id)
    yaz(d)
    await bekle(null)
  },
  async ayarlar(): Promise<Ayarlar> {
    return bekle(depo().ayarlar)
  },
  async ayarlarKaydet(a: Ayarlar): Promise<Ayarlar> {
    const d = depo()
    d.ayarlar = a
    yaz(d)
    return bekle(a)
  },
  async takvim(): Promise<Takvim> {
    return bekle(depo().takvim)
  },
  async takvimLinkKaydet(icalLink: string): Promise<Takvim> {
    const d = depo()
    d.takvim = { ...d.takvim, icalLink, esitlemeDurumu: icalLink ? 'baglaniyor' : 'bagli-degil' }
    yaz(d)
    return bekle(d.takvim)
  },
  async mesajlar(): Promise<Mesaj[]> {
    return bekle(depo().mesajlar)
  },
  async mesajOkundu(id: string, okundu: boolean): Promise<void> {
    const d = depo()
    d.mesajlar = d.mesajlar.map((m) => (m.id === id ? { ...m, okundu } : m))
    yaz(d)
    await bekle(null)
  },
  async mesajSil(id: string): Promise<void> {
    const d = depo()
    d.mesajlar = d.mesajlar.filter((m) => m.id !== id)
    yaz(d)
    await bekle(null)
  },
}
