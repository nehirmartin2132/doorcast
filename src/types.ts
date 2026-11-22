// Veri modeli: CLAUDE.md bölüm 7 (dosya / JSON)

export type DurumTip = 'musait' | 'mesgul' | 'derste' | 'yok'

export interface Durum {
  tip: DurumTip
  not: string
  bitis: string | null // ISO tarih; null = süresiz
  kaynak: 'elle' | 'takvim'
  takvimDurumu: DurumTip | null
}

export interface Ayarlar {
  ad: string
  unvan: string
  ofis: string
  otomatikDurum: boolean
  mesajAlma: boolean
  sesliMesaj: boolean
  saklamaGunu: number
  duyuruSuresi: number // gün
}

export interface Duyuru {
  id: string
  metin: string
  bitis: string // ISO tarih
}

export interface TakvimEtkinlik {
  baslik: string
  baslangic: string
  bitis: string
  kapidaki: DurumTip | null // null = yok sayılır
}

export interface Takvim {
  icalLink: string
  sonEsitleme: string | null
  esitlemeDurumu: 'bagli-degil' | 'baglaniyor' | 'bagli' | 'esitlenemedi'
  etkinlikler: TakvimEtkinlik[]
}

export interface Mesaj {
  id: string
  kaynak: 'form' | 'ses'
  gonderenAdi: string // seste boş
  metin: string
  ceviriDurumu?: 'bekliyor' | 'tamam' | 'hata' // sadece ses
  tarih: string
  okundu: boolean
}

// Kapı ekranının ihtiyacı olan herkese açık bilgi
export interface KapiBilgisi {
  ad: string
  unvan: string
  ofis: string
  durum: Durum
  duyurular: Duyuru[]
  mesajAlma: boolean
  sesliMesaj: boolean
  saklamaGunu: number
}
