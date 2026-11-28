// PWA (ana ekrana ekleme) yalnızca hoca paneli içindir. Manifest ve service worker
// ancak hoca sayfaları (UygulamaCercevesi) açılınca etkinleşir; öğrenci formu ve
// kapı ekranı hiç dokunulmaz. (Service worker ayrıca /mesaj, /kapi ve api/ isteklerini
// kendisi de dışarıda bırakır, bkz. public/sw.js.)
const TABAN = import.meta.env.BASE_URL // /koguz/doorcast/

export function pwaEtkinlestir(): () => void {
  const eklenenler: HTMLLinkElement[] = []
  const ekle = (rel: string, href: string) => {
    const link = document.createElement('link')
    link.rel = rel
    link.href = href
    document.head.appendChild(link)
    eklenenler.push(link)
  }
  ekle('manifest', `${TABAN}manifest.webmanifest`)
  ekle('apple-touch-icon', `${TABAN}apple-touch-icon.png`)

  // Service worker yalnızca üretim derlemesinde ve (HTTPS ya da localhost) güvenli bağlamda çalışır
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register(`${TABAN}sw.js`, { scope: TABAN }).catch(() => {
      /* kayıt başarısızsa panel yine normal çalışır */
    })
  }
  return () => eklenenler.forEach((l) => l.remove())
}
