import type { DurumTipi, TakvimEtkinlik } from './types'

// Google Takvim etkinliğinin kapıdaki karşılığı (CLAUDE.md §5).
// Pi servisi aynı kuralları uygular; burada yalnızca hocaya göstermek için.
export interface EslesmeKurali {
  ornek: string
  sonuc: DurumTipi | null // null = yok sayılır
}

export const ESLESME_KURALLARI: EslesmeKurali[] = [
  { ornek: 'Başlığı “Ders” ile başlayan etkinlik', sonuc: 'derste' },
  { ornek: 'Başlığı “Ofis saati” ile başlayan etkinlik', sonuc: 'musait' },
  { ornek: 'Diğer tüm etkinlikler (Lab dahil — bkz. CLAUDE.md §10)', sonuc: 'mesgul' },
  { ornek: 'Tüm gün süren etkinlikler', sonuc: null },
]

const kucuk = (s: string) => s.toLocaleLowerCase('tr').trimStart()

// Anahtar kelime başlığın EN BAŞINDA aranır (içinde geçmesi yetmez), yoksa örn.
// "ARIA-LAB" gibi bir araştırma laboratuvarı adı yanlışlıkla "Ders" ile eşleşir.
// Lab henüz Derste sayılmıyor: laba hoca değil asistanlar girebilir, hocaya sorulacak (CLAUDE.md §10).
export function etkinlikDurumu(e: TakvimEtkinlik): DurumTipi | null {
  if (e.tumGun) return null
  const baslik = kucuk(e.baslik)
  if (baslik.startsWith('ofis saati')) return 'musait'
  if (baslik.startsWith('ders')) return 'derste'
  return 'mesgul'
}
