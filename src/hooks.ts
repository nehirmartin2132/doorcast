import { useEffect, useRef, useState } from 'react'

// PHP backend'de gerçek zamanlı dinleme yok, bu yüzden periyodik olarak sorup
// (polling) state'i güncel tutuyoruz.
export function usePolling<T>(sorgula: () => Promise<T>, aralikMs = 4000) {
  const [veri, setVeri] = useState<T | null>(null)
  const [yukleniyor, setYukleniyor] = useState(true)
  const sorgulaRef = useRef(sorgula)
  sorgulaRef.current = sorgula

  useEffect(() => {
    let iptal = false

    async function calistir() {
      try {
        const sonuc = await sorgulaRef.current()
        if (!iptal) {
          setVeri(sonuc)
          setYukleniyor(false)
        }
      } catch {
        if (!iptal) setYukleniyor(false)
      }
    }

    calistir()
    const zamanlayici = setInterval(calistir, aralikMs)
    return () => {
      iptal = true
      clearInterval(zamanlayici)
    }
  }, [aralikMs])

  return { veri, yukleniyor, yenile: () => sorgulaRef.current().then(setVeri) }
}
