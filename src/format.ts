export function saatFormatla(iso: string): string {
  return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
}

export function tarihFormatla(iso: string): string {
  return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function tarihSaatFormatla(iso: string): string {
  return `${tarihFormatla(iso)} · ${saatFormatla(iso)}`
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

// "2 gün kaldı", "3 sa kaldı", "25 dk kaldı"
export function kalanSure(iso: string): string {
  const fark = new Date(iso).getTime() - Date.now()
  if (fark <= 0) return 'Süresi doldu'
  const dakika = Math.ceil(fark / 60000)
  if (dakika < 60) return `${dakika} dk kaldı`
  const saat = Math.ceil(dakika / 60)
  if (saat < 24) return `${saat} sa kaldı`
  return `${Math.ceil(saat / 24)} gün kaldı`
}

// <input type="datetime-local"> için yerel saat biçimi (YYYY-MM-DDTHH:MM)
export function yerelInputDegeri(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  const iki = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}T${iki(d.getHours())}:${iki(d.getMinutes())}`
}
