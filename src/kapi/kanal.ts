import { SAHTE_MOD } from '../api'

// Kapı ekranı ile Pi'deki Python servisi arasındaki YEREL kanal (CLAUDE.md §4).
// Pi servisi butona basılınca / kayıt bitince bu olayları ekrana WebSocket ile gönderir.
// Sözleşme (ayrıntı: docs/pi-sozlesmesi.md):
//   { "olay": "kayit-basladi" }               butona basıldı, kayıt başladı (en fazla 60 sn)
//   { "olay": "kayit-bitti", "mesajId": "…" } kayıt bitti, mesaj işleniyor / gönderiliyor
//   { "olay": "mesaj-iletildi" }              son HTTP POST başarılı → "Mesajınız alındı"
//   { "olay": "mesaj-hatasi" }                POST başarısız → "Mesaj gönderilemedi"
//   { "olay": "ses-algilanamadi" }            kayıtta konuşma çıkmadı, mesaj gönderilmedi
//   { "olay": "internet-yok" } / { "olay": "internet-var" }   Pi'nin internet durumu
//   { "olay": "hata" }                        kayıt alınamadı (mikrofon vb. teknik sorun)
export type KanalOlayi =
  | { olay: 'kayit-basladi' }
  | { olay: 'kayit-bitti'; mesajId?: string }
  | { olay: 'mesaj-iletildi' }
  | { olay: 'mesaj-hatasi' }
  | { olay: 'ses-algilanamadi' }
  | { olay: 'internet-yok' }
  | { olay: 'internet-var' }
  | { olay: 'hata' }

const OLAYLAR: string[] = [
  'kayit-basladi',
  'kayit-bitti',
  'mesaj-iletildi',
  'mesaj-hatasi',
  'ses-algilanamadi',
  'internet-yok',
  'internet-var',
  'hata',
]

// Pi servisinin dinlediği adres. Geliştirmede / farklı portta VITE_PI_WS ile değiştirilebilir.
const WS_ADRESI: string = (import.meta.env.VITE_PI_WS ?? '').trim() || 'ws://localhost:8765'
const YENIDEN_DENEME_MS = 3000

function olayMi(veri: unknown): veri is KanalOlayi {
  if (typeof veri !== 'object' || veri === null) return false
  const olay = (veri as { olay?: unknown }).olay
  return typeof olay === 'string' && OLAYLAR.includes(olay)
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

// Sahte kanal (Pi olmadan deneme, klavye):
//   K kayıt başladı · B kayıt bitti · M mesaj iletildi · X mesaj hatası
//   S ses algılanamadı · I internet yok/var değiştir · H hata
function sahteKanal(olayGeldi: (o: KanalOlayi) => void): () => void {
  let internetVar = true
  const tus = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase()
    if (k === 'k') olayGeldi({ olay: 'kayit-basladi' })
    if (k === 'b') olayGeldi({ olay: 'kayit-bitti', mesajId: 'sahte' })
    if (k === 'm') olayGeldi({ olay: 'mesaj-iletildi' })
    if (k === 'x') olayGeldi({ olay: 'mesaj-hatasi' })
    if (k === 's') olayGeldi({ olay: 'ses-algilanamadi' })
    if (k === 'i') {
      internetVar = !internetVar
      olayGeldi({ olay: internetVar ? 'internet-var' : 'internet-yok' })
    }
    if (k === 'h') olayGeldi({ olay: 'hata' })
  }
  window.addEventListener('keydown', tus)
  return () => window.removeEventListener('keydown', tus)
}

// Kanala bağlanır; dönen fonksiyon bağlantıyı kapatır.
export function kanaliBaglan(olayGeldi: (o: KanalOlayi) => void): () => void {
  return SAHTE_MOD ? sahteKanal(olayGeldi) : gercekKanal(olayGeldi)
}
