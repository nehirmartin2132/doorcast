export type DurumTipi = 'musait' | 'mesgul' | 'derste' | 'ofiste_degil'

export const DURUM_METIN: Record<DurumTipi, string> = {
  musait: 'Müsait',
  mesgul: 'Meşgul',
  derste: 'Derste',
  ofiste_degil: 'Ofiste değil',
}

export const DURUM_RENK: Record<DurumTipi, string> = {
  musait: '#1F6B4A',
  mesgul: '#9A5B0F',
  derste: '#1F3557',
  ofiste_degil: '#4A5763',
}

export interface Durum {
  tip: DurumTipi
  not?: string
  bitis?: string // ISO tarih
  kaynak: 'elle' | 'takvim'
  takvimDurumu?: string
}

export interface Ayarlar {
  ad: string
  unvan: string
  ofis: string
  otomatikDurum: boolean
  mesajAlma: boolean
  sesliMesaj: boolean
  saklamaGunu: number
  duyuruSuresi: number // saat
}

export interface Duyuru {
  id: string
  metin: string
  bitis: string // ISO tarih
}

export interface TakvimEtkinlik {
  id: string
  baslik: string
  baslangic: string
  bitis: string
}

export interface TakvimDurumu {
  icalLink: string
  sonEsitleme?: string
  esitlemeDurumu: 'baglanmadi' | 'baglaniyor' | 'bagli' | 'esitlenemedi'
  etkinlikler: TakvimEtkinlik[]
}

export type MesajKaynagi = 'form' | 'ses'
export type CeviriDurumu = 'bekliyor' | 'tamam' | 'hata'

export interface Mesaj {
  id: string
  kaynak: MesajKaynagi
  gonderenAdi: string
  metin: string
  ceviriDurumu?: CeviriDurumu
  tarih: string // ISO tarih
  okundu: boolean
}

export interface Hesap {
  eposta: string
}
