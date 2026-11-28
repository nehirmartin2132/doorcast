import { SAHTE_MOD } from '../api'

// Kapı ekranı ile Pi'deki Python servisi arasındaki YEREL kanal (CLAUDE.md §4).
// Pi servisi butona basılınca / kayıt bitince bu olayları ekrana WebSocket ile gönderir.
// Sözleşme (Zehra ile netleşecek):
//   { "olay": "kayit-basladi" }
//   { "olay": "kayit-bitti", "mesajId": "…" }
//   { "olay": "hata" }
export type KanalOlayi =
  | { olay: 'kayit-basladi' }
  | { olay: 'kayit-bitti'; mesajId?: string }
  | { olay: 'hata' }

// Pi servisinin dinlediği adres. Geliştirmede / farklı portta VITE_PI_WS ile değiştirilebilir.
const WS_ADRESI: string = import.meta.env.VITE_PI_WS ?? 'ws://localhost:8765'
const YENIDEN_DENEME_MS = 3000

function olayMi(veri: unknown): veri is KanalOlayi {
  if (typeof veri !== 'object' || veri === null) return false
  const olay = (veri as { olay?: unknown }).olay
  return olay === 'kayit-basladi' || olay === 'kayit-bitti' || olay === 'hata'
}

// Gerçek kanal: Pi'ye WebSocket ile bağlanır, koparsa kendiliğinden yeniden dener.
// Pi yoksa (örneğin dizüstünde denerken) sessizce bekler, sayfa çalışmaya devam eder.
function gercekKanal(olayGeldi: (o: KanalOlayi) => void): () => void {
  let soket: WebSocket | null = null
  let zamanlayici: ReturnType<typeof setTimeout> | undefined
  let kapandi = false

  function baglan() {
    if (kapandi) return
    try {
      soket = new WebSocket(WS_ADRESI)
    } catch {
      zamanlayici = setTimeout(baglan, YENIDEN_DENEME_MS)
      return
    }
    soket.onmessage = (e) => {
      try {
        const veri: unknown = JSON.parse(String(e.data))
        if (olayMi(veri)) olayGeldi(veri)
      } catch {
        /* geçersiz mesajı yok say */
      }
    }
    soket.onclose = () => {
      if (!kapandi) zamanlayici = setTimeout(baglan, YENIDEN_DENEME_MS)
    }
    soket.onerror = () => soket?.close()
  }

  baglan()
  return () => {
    kapandi = true
    clearTimeout(zamanlayici)
    soket?.close()
  }
}

// Sahte kanal (Pi olmadan deneme): K = kayıt başladı, B = kayıt bitti, H = hata
function sahteKanal(olayGeldi: (o: KanalOlayi) => void): () => void {
  const tus = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase()
    if (k === 'k') olayGeldi({ olay: 'kayit-basladi' })
    if (k === 'b') olayGeldi({ olay: 'kayit-bitti', mesajId: 'sahte' })
    if (k === 'h') olayGeldi({ olay: 'hata' })
  }
  window.addEventListener('keydown', tus)
  return () => window.removeEventListener('keydown', tus)
}

// Kanala bağlanır; dönen fonksiyon bağlantıyı kapatır.
export function kanaliBaglan(olayGeldi: (o: KanalOlayi) => void): () => void {
  return SAHTE_MOD ? sahteKanal(olayGeldi) : gercekKanal(olayGeldi)
}
