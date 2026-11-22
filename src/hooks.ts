import { useCallback, useEffect, useRef, useState } from 'react'

// Gerçek zamanlı dinleme yerine polling (CLAUDE.md bölüm 2): her 4 sn'de bir sorar.
export function usePolling<T>(getir: () => Promise<T>, aralikMs = 4000) {
  const [veri, setVeri] = useState<T | null>(null)
  const [hata, setHata] = useState(false)
  const getirRef = useRef(getir)
  useEffect(() => {
    getirRef.current = getir
  })

  const yenile = useCallback(async () => {
    try {
      setVeri(await getirRef.current())
      setHata(false)
    } catch {
      setHata(true)
    }
  }, [])

  useEffect(() => {
    void yenile()
    const t = setInterval(() => void yenile(), aralikMs)
    return () => clearInterval(t)
  }, [yenile, aralikMs])

  return { veri, hata, yenile }
}
