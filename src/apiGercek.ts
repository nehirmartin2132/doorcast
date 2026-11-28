import { ApiHatasi, type ApiSurumu, type GirisSonucu } from './apiTipleri'
import type { Ayarlar, Durum, Duyuru, Mesaj, TakvimDurumu } from './types'

// Gerçek PHP backend (php/ klasörü). Aynı origin altında /koguz/doorcast/api/
// (geliştirmede Vite proxy ile). Sunucuda ucu henüz olmayan işlevler en altta
// işaretli: onlar için PHP'ye uç eklenince buraya bağlanacak.

const TABAN = '/koguz/doorcast/api'
const EPOSTA_ANAHTARI = 'doorcast-eposta'

async function istek<T>(yol: string, secenekler: RequestInit = {}): Promise<T> {
  const yanit = await fetch(`${TABAN}/${yol}`, {
    headers: { 'Content-Type': 'application/json' },
    ...secenekler,
  })
  const govde = await yanit.json().catch(() => null)
  if (!yanit.ok) {
    throw new ApiHatasi(govde?.hata ?? `İstek başarısız (${yanit.status})`, yanit.status)
  }
  return govde as T
}

function govdeli(method: string, govde: unknown): RequestInit {
  return { method, body: JSON.stringify(govde) }
}

function epostaKaydet(eposta: string) {
  try {
    sessionStorage.setItem(EPOSTA_ANAHTARI, eposta)
  } catch {
    /* yok say */
  }
}

interface OturumDurumu {
  hesapVar: boolean
  girisYapildi: boolean
}

export const gercekApi: ApiSurumu = {
  // ---- Hesap / kimlik doğrulama ----
  hesapVarMi: async () => (await istek<OturumDurumu>('oturum-durumu.php')).hesapVar,
  oturumAcikMi: async () => (await istek<OturumDurumu>('oturum-durumu.php')).girisYapildi,

  kurulumYap: async (eposta, sifre) => {
    await istek('kurulum.php', govdeli('POST', { eposta, sifre }))
    epostaKaydet(eposta)
  },

  girisYap: async (eposta, sifre): Promise<GirisSonucu> => {
    try {
      const sonuc = await istek<GirisSonucu>('giris.php', govdeli('POST', { eposta, sifre }))
      if (sonuc.basarili) epostaKaydet(eposta)
      return sonuc
    } catch (e) {
      if (e instanceof ApiHatasi && e.durum === 429) return { basarili: false, cokDeneme: true, hata: e.message }
      return { basarili: false, hata: e instanceof Error ? e.message : 'Giriş başarısız' }
    }
  },

  cikisYap: async () => {
    await istek('cikis.php', { method: 'POST' })
  },

  // TODO(PHP): oturum-durumu.php e-postayı da döndürsün. O zamana kadar giriş
  // yapılan sekmede tutulan değer kullanılıyor.
  hesapEpostasi: async () => {
    try {
      return sessionStorage.getItem(EPOSTA_ANAHTARI) ?? ''
    } catch {
      return ''
    }
  },

  // TODO(PHP): sifre-degistir.php ucu yok (mevcut şifreyi doğrulayıp yenisini kaydedecek).
  sifreDegistir: async (mevcutSifre, yeniSifre) => {
    await istek('sifre-degistir.php', govdeli('POST', { mevcutSifre, yeniSifre }))
  },

  // ---- Durum ----
  durumGetir: () => istek<Durum>('durum.php'),
  durumGuncelle: (durum) =>
    istek<Durum>('durum.php', govdeli('POST', { tip: durum.tip, not: durum.not, bitis: durum.bitis })),

  // ---- Duyurular ----
  duyurularGetir: () => istek<Duyuru[]>('duyurular.php'),
  duyuruEkle: (metin, bitis) => istek<Duyuru>('duyurular.php', govdeli('POST', { metin, bitis })),
  // TODO(PHP): düzenleme ucu yok; şimdilik eskisini silip yenisini ekliyoruz (id değişir).
  duyuruGuncelle: async (id, metin, bitis) => {
    await istek(`duyurular.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
    return istek<Duyuru>('duyurular.php', govdeli('POST', { metin, bitis }))
  },
  duyuruSil: async (id) => {
    await istek(`duyurular.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
  },

  // ---- Mesajlar ----
  mesajlarGetir: () => istek<Mesaj[]>('mesajlar.php'),
  mesajOkunduIsaretle: async (id) => {
    await istek(`mesajlar.php?id=${encodeURIComponent(id)}`, { method: 'PATCH' })
  },
  mesajSil: async (id) => {
    await istek(`mesajlar.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
  },
  mesajGonder: async (gonderenAdi, metin) => {
    await istek('mesajlar.php', govdeli('POST', { gonderenAdi, metin }))
  },

  // ---- Ayarlar ----
  ayarlarGetir: () => istek<Ayarlar>('ayarlar.php'),
  ayarlarGuncelle: (ayarlar) => istek<Ayarlar>('ayarlar.php', govdeli('POST', ayarlar)),

  // ---- Takvim ----
  takvimGetir: () => istek<TakvimDurumu>('takvim.php'),
  takvimLinkKaydet: (icalLink) => istek<TakvimDurumu>('takvim.php', govdeli('POST', { icalLink })),
}
