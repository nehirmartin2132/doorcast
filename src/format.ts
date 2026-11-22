export const saat = (iso: string) =>
  new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })

export const tarihKisa = (iso: string) =>
  new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })

export function goreceZaman(iso: string): string {
  const fark = Math.max(0, Date.now() - new Date(iso).getTime())
  const dk = Math.floor(fark / 6e4)
  if (dk < 1) return 'az önce'
  if (dk < 60) return `${dk} dk önce`
  const sa = Math.floor(dk / 60)
  if (sa < 24) return `${sa} sa önce`
  return `${Math.floor(sa / 24)} gün önce`
}

export function kalanSure(iso: string): string {
  const fark = new Date(iso).getTime() - Date.now()
  if (fark <= 0) return 'süresi doldu'
  const gun = Math.ceil(fark / 864e5)
  if (gun > 1) return `${gun} gün kaldı`
  const sa = Math.max(1, Math.round(fark / 36e5))
  return `${sa} saat kaldı`
}

export const bugunMu = (iso: string) => new Date(iso).toDateString() === new Date().toDateString()

// "HH:MM" -> bugünün (geçtiyse yarının) ISO zamanı
export function saatiIsoya(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date()
  d.setHours(h, m, 0, 0)
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1)
  return d.toISOString()
}
