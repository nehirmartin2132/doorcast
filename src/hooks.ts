import { useEffect, useRef, useState } from 'react'

// PHP backend'de gerçek zamanlı dinleme yok, bu yüzden periyodik olarak sorup
// (polling) state'i güncel tutuyoruz.
//   veri        : son başarılı cevap
//   ardisikHata : üst üste kaç sorgu başarısız oldu (0 = bağlantı iyi)
//   sonBasari   : son başarılı cevabın zamanı (ms), henüz yoksa null
export function usePolling<T>(sorgula: () => Promise<T>, aralikMs = 4000) {
  const [veri, setVeri] = useState<T | null>(null)
  const [yukleniyor, setYukleniyor] = useState(true)
  const [ardisikHata, setArdisikHata] = useState(0)
  const [sonBasari, setSonBasari] = useState<number | null>(null)
  const sorgulaRef = useRef(sorgula)

  useEffect(() => {
    sorgulaRef.current = sorgula
  })

  useEffect(() => {
    let iptal = false

    async function calistir() {
      try {
        const sonuc = await sorgulaRef.current()
        if (!iptal) {
          setVeri(sonuc)
          setArdisikHata(0)
          setSonBasari(Date.now())
          setYukleniyor(false)
        }
      } catch {
        if (!iptal) {
          setArdisikHata((n) => n + 1)
          setYukleniyor(false)
        }
      }
    }

    calistir()
    const zamanlayici = setInterval(calistir, aralikMs)
    return () => {
      iptal = true
      clearInterval(zamanlayici)
    }
  }, [aralikMs])

  return { veri, yukleniyor, ardisikHata, sonBasari, yenile: () => sorgulaRef.current().then(setVeri) }
}

// Şimdiki zaman (ms); saat gibi canlı gösterimler için her aralıkta güncellenir.
export function useSimdi(aralikMs = 1000): number {
  const [simdi, setSimdi] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setSimdi(Date.now()), aralikMs)
    return () => clearInterval(t)
  }, [aralikMs])
  return simdi
}
