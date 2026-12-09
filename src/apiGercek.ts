import { ApiHatasi, type ApiSurumu, type GirisSonucu } from './apiTipleri'
import type { Ayarlar, Durum, Duyuru, Mesaj, TakvimDurumu, TakvimLink } from './types'

// Gerçek PHP backend (php/ klasörü). Aynı origin altında /koguz/doorcast/api/
// (geliştirmede Vite proxy ile).

const TABAN = '/koguz/doorcast/api'

async function istek<T>(yol: string, secenekler: RequestInit = {}): Promise<T> {
  const yanit = await fetch(`${TABAN}/${yol}`, {
    headers: { 'Content-Type': 'application/json' },
    ...secenekler,
  })
  const govde = await yanit.json().catch(() => null)
  if (!yanit.ok) {
    throw new ApiHatasi(govde?.hata ?? `İstek başarısız (${yanit.status})`, yanit.status, govde?.alan)
  }
  return govde as T
}

function govdeli(method: string, govde: unknown): RequestInit {
  return { method, body: JSON.stringify(govde) }
}

interface OturumDurumu {
  hesapVar: boolean
  girisYapildi: boolean
  eposta?: string // yalnızca giriş yapmış hocaya döner
}

export const gercekApi: ApiSurumu = {
  // ---- Hesap / kimlik doğrulama ----
  hesapVarMi: async () => (await istek<OturumDurumu>('oturum-durumu.php')).hesapVar,
  oturumAcikMi: async () => (await istek<OturumDurumu>('oturum-durumu.php')).girisYapildi,

  kurulumYap: async (eposta, sifre) => {
    await istek('kurulum.php', govdeli('POST', { eposta, sifre }))
  },

  girisYap: async (eposta, sifre): Promise<GirisSonucu> => {
    try {
      return await istek<GirisSonucu>('giris.php', govdeli('POST', { eposta, sifre }))
    } catch (e) {
      if (e instanceof ApiHatasi && e.durum === 429) return { basarili: false, cokDeneme: true, hata: e.message }
      return { basarili: false, hata: e instanceof Error ? e.message : 'Giriş başarısız' }
    }
  },

  cikisYap: async () => {
    await istek('cikis.php', { method: 'POST' })
  },

  hesapEpostasi: async () => (await istek<OturumDurumu>('oturum-durumu.php')).eposta ?? '',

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
  duyuruGuncelle: (id, metin, bitis) =>
    istek<Duyuru>(`duyurular.php?id=${encodeURIComponent(id)}`, govdeli('PUT', { metin, bitis })),
  duyuruSil: async (id) => {
    await istek(`duyurular.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
  },

  // ---- Mesajlar ----
  mesajlarGetir: () => istek<Mesaj[]>('mesajlar.php'),
  mesajOkunduIsaretle: async (id, okundu = true) => {
    await istek(`mesajlar.php?id=${encodeURIComponent(id)}`, govdeli('PATCH', { okundu }))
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
  takvimLinkEkle: (etiket, link) => istek<TakvimLink>('takvim.php', govdeli('POST', { etiket, link })),
  takvimLinkGuncelle: (id, etiket, link) =>
    istek<TakvimLink>(`takvim.php?id=${encodeURIComponent(id)}`, govdeli('PUT', { etiket, link })),
  takvimLinkSil: async (id) => {
    await istek(`takvim.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
  },
}
