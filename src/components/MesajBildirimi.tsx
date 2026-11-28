import { Button, Snackbar } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ayarlarGetir, mesajlarGetir } from '../api'
import { usePolling } from '../hooks'
import type { Mesaj } from '../types'

// Panel açıkken yeni mesaj gelince haber verir (Ayarlar → Yeni mesaj bildirimi).
export function MesajBildirimi() {
  const yonlendir = useNavigate()
  const { veri: ayarlar } = usePolling(ayarlarGetir, 30_000)
  const { veri: mesajlar } = usePolling(mesajlarGetir, 5_000)
  const gorulen = useRef<Set<string> | null>(null)
  const [yeni, setYeni] = useState<Mesaj | null>(null)

  useEffect(() => {
    if (!mesajlar) return
    if (gorulen.current === null) {
      // İlk yükleme: var olan mesajlar için bildirim gösterme
      gorulen.current = new Set(mesajlar.map((m) => m.id))
      return
    }
    const seti = gorulen.current
    const gelenler = mesajlar.filter((m) => !seti.has(m.id) && !m.okundu)
    mesajlar.forEach((m) => seti.add(m.id))
    if (gelenler.length > 0 && (ayarlar?.mesajBildirimi ?? true)) setYeni(gelenler[0])
  }, [mesajlar, ayarlar])

  return (
    <Snackbar
      open={!!yeni}
      autoHideDuration={6000}
      onClose={() => setYeni(null)}
      message={yeni ? `Yeni mesaj: ${yeni.gonderenAdi || 'Sesli mesaj'}` : ''}
      action={
        <Button
          color="inherit"
          size="small"
          onClick={() => {
            setYeni(null)
            yonlendir('/mesajlar')
          }}
        >
          Aç
        </Button>
      }
      anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
    />
  )
}
