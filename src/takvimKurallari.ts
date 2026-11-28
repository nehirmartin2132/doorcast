import type { DurumTipi, TakvimEtkinlik } from './types'

// Google Takvim etkinliğinin kapıdaki karşılığı (CLAUDE.md §5).
// Pi servisi aynı kuralları uygular; burada yalnızca hocaya göstermek için.
export interface EslesmeKurali {
  ornek: string
  sonuc: DurumTipi | null // null = yok sayılır
}

export const ESLESME_KURALLARI: EslesmeKurali[] = [
  { ornek: 'Başlığında “Ders” geçen etkinlik', sonuc: 'derste' },
  { ornek: 'Başlığında “Ofis saati” geçen etkinlik', sonuc: 'musait' },
  { ornek: 'Diğer tüm etkinlikler', sonuc: 'mesgul' },
  { ornek: 'Tüm gün süren etkinlikler', sonuc: null },
]

const kucuk = (s: string) => s.toLocaleLowerCase('tr')

export function etkinlikDurumu(e: TakvimEtkinlik): DurumTipi | null {
  if (e.tumGun) return null
  const baslik = kucuk(e.baslik)
  if (baslik.includes('ofis saati')) return 'musait'
  if (baslik.includes('ders')) return 'derste'
  return 'mesgul'
}
