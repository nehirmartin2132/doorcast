import type { Ayarlar, Durum, Duyuru, KayitDurumu, Mesaj } from './types'

// Backend'le konuşan TEK katman. Tüm ekranlar sadece bu dosyadaki
// fonksiyonları çağırır, hiçbir ekran doğrudan fetch yazmaz.
// Gerçek PHP backend'e bağlanıyor (bkz. php/), aynı origin altında
// /koguz/doorcast/api/ altında serve ediliyor (Vite dev proxy ile).

const TABAN = '/koguz/doorcast/api'

class ApiHatasi extends Error {}

async function istek<T>(yol: string, secenekler: RequestInit = {}): Promise<T> {
  const yanit = await fetch(`${TABAN}/${yol}`, {
    headers: { 'Content-Type': 'application/json' },
    ...secenekler,
  })
  const govde = await yanit.json().catch(() => null)
  if (!yanit.ok) {
    throw new ApiHatasi(govde?.hata ?? `İstek başarısız (${yanit.status})`)
  }
  return govde as T
}

function govdeli(method: string, govde: unknown): RequestInit {
  return { method, body: JSON.stringify(govde) }
}

// ---- Hesap / kimlik doğrulama ----

interface OturumDurumu {
  hesapVar: boolean
  girisYapildi: boolean
}

export async function hesapVarMi(): Promise<boolean> {
  return (await istek<OturumDurumu>('oturum-durumu.php')).hesapVar
}

export async function oturumAcikMi(): Promise<boolean> {
  return (await istek<OturumDurumu>('oturum-durumu.php')).girisYapildi
}

export async function kurulumYap(eposta: string, sifre: string): Promise<void> {
  await istek('kurulum.php', govdeli('POST', { eposta, sifre }))
}

export async function girisYap(
  eposta: string,
  sifre: string,
): Promise<{ basarili: boolean; alan?: 'eposta' | 'sifre'; hata?: string }> {
  try {
    return await istek('giris.php', govdeli('POST', { eposta, sifre }))
  } catch (e) {
    return { basarili: false, hata: e instanceof Error ? e.message : 'Giriş başarısız' }
  }
}

export async function cikisYap(): Promise<void> {
  await istek('cikis.php', { method: 'POST' })
}

// ---- Durum ----

export async function durumGetir(): Promise<Durum> {
  return istek('durum.php')
}

export async function durumGuncelle(durum: Durum): Promise<Durum> {
  return istek('durum.php', govdeli('POST', { tip: durum.tip, not: durum.not, bitis: durum.bitis }))
}

// ---- Duyurular ----

export async function duyurularGetir(): Promise<Duyuru[]> {
  return istek('duyurular.php')
}

export async function duyuruEkle(metin: string, bitis: string): Promise<Duyuru> {
  return istek('duyurular.php', govdeli('POST', { metin, bitis }))
}

export async function duyuruSil(duyuruId: string): Promise<void> {
  await istek(`duyurular.php?id=${encodeURIComponent(duyuruId)}`, { method: 'DELETE' })
}

// ---- Mesajlar ----

export async function mesajlarGetir(): Promise<Mesaj[]> {
  return istek('mesajlar.php')
}

export async function mesajOkunduIsaretle(mesajId: string): Promise<void> {
  await istek(`mesajlar.php?id=${encodeURIComponent(mesajId)}`, { method: 'PATCH' })
}

export async function mesajSil(mesajId: string): Promise<void> {
  await istek(`mesajlar.php?id=${encodeURIComponent(mesajId)}`, { method: 'DELETE' })
}

export async function mesajGonder(gonderenAdi: string, metin: string): Promise<void> {
  await istek('mesajlar.php', govdeli('POST', { gonderenAdi, metin }))
}

// ---- Ayarlar ----

export async function ayarlarGetir(): Promise<Ayarlar> {
  return istek('ayarlar.php')
}

export async function ayarlarGuncelle(ayarlar: Ayarlar): Promise<Ayarlar> {
  return istek('ayarlar.php', govdeli('POST', ayarlar))
}

// ---- Pi servisi (yerel, aynı cihaz) ----
// Kapı ekranı sesli mesaj kayıt durumunu homes'taki PHP'den değil, Pi'nin
// kendi yerel servisinden okur — ikisi farklı origin'de olduğu için TABAN
// (/koguz/doorcast/api) üzerinden gitmez. Pi servisi yoksa (gelişimde,
// normal bir bilgisayarda) sessizce "bos" döner.
const PI_YEREL_TABAN = 'http://localhost:8787'

export async function kayitDurumuGetir(): Promise<KayitDurumu> {
  try {
    const yanit = await fetch(`${PI_YEREL_TABAN}/kayit-durumu`)
    if (!yanit.ok) return { durum: 'bos' }
    return await yanit.json()
  } catch {
    return { durum: 'bos' }
  }
}
