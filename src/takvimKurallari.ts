import type { DurumTipi, TakvimEtkinlik } from './types'

// Google Takvim etkinliğinin kapıdaki karşılığı (CLAUDE.md §5).
// Pi servisi aynı kuralları uygular; burada yalnızca hocaya göstermek için.
export interface EslesmeKurali {
  ornek: string
  sonuc: DurumTipi | null // null = yok sayılır
}

export const ESLESME_KURALLARI: EslesmeKurali[] = [
  { ornek: 'Başlığı “Ders” ile başlayan etkinlik', sonuc: 'derste' },
  { ornek: 'Başlığı “Lab” ile başlayan etkinlik', sonuc: 'derste' },
  { ornek: 'Başlığı “Ofis saati” ile başlayan etkinlik', sonuc: 'musait' },
  { ornek: 'Diğer tüm etkinlikler', sonuc: 'mesgul' },
  { ornek: 'Tüm gün süren etkinlikler', sonuc: null },
]

const kucuk = (s: string) => s.toLocaleLowerCase('tr').trimStart()

// Anahtar kelime başlığın EN BAŞINDA aranır (içinde geçmesi yetmez), yoksa örn.
// "ARIA-LAB" gibi bir araştırma laboratuvarı adı yanlışlıkla "Lab" dersiyle eşleşir.
export function etkinlikDurumu(e: TakvimEtkinlik): DurumTipi | null {
  if (e.tumGun) return null
  const baslik = kucuk(e.baslik)
  if (baslik.startsWith('ofis saati')) return 'musait'
  if (baslik.startsWith('ders') || baslik.startsWith('lab')) return 'derste'
  return 'mesgul'
}
