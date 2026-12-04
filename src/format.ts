export function saatFormatla(iso: string): string {
  return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
}

export function tarihFormatla(iso: string): string {
  return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function tarihSaatFormatla(iso: string): string {
  return `${tarihFormatla(iso)} · ${saatFormatla(iso)}`
}

export function sayacFormatla(saniye: number): string {
  const dakika = Math.floor(saniye / 60)
  const kalanSaniye = saniye % 60
  return `${dakika}:${String(kalanSaniye).padStart(2, '0')}`
}

export function goreceliZaman(iso: string): string {
  const fark = Date.now() - new Date(iso).getTime()
  const dakika = Math.floor(fark / 60000)
  if (dakika < 1) return 'az önce'
  if (dakika < 60) return `${dakika} dk önce`
  const saat = Math.floor(dakika / 60)
  if (saat < 24) return `${saat} sa önce`
  const gun = Math.floor(saat / 24)
  return `${gun} gün önce`
}
