import { Box } from '@mui/material'
import QRCode from 'qrcode'
import { useEffect, useState } from 'react'

// Yazılı mesaj formuna (/mesaj) giden QR kodu; tarayıcıda çizilir, internet gerekmez.
export function KapiQr({ boyut }: { boyut: string }) {
  const [resim, setResim] = useState<string | null>(null)
  const adres = `${window.location.origin}${import.meta.env.BASE_URL}mesaj`

  useEffect(() => {
    let iptal = false
    QRCode.toDataURL(adres, { margin: 1, width: 600, color: { dark: '#14232B', light: '#FFFFFF' } })
      .then((url) => {
        if (!iptal) setResim(url)
      })
      .catch(() => {
        /* QR çizilemezse alan boş kalır */
      })
    return () => {
      iptal = true
    }
  }, [adres])

  return (
    <Box
      sx={{
        width: boyut,
        height: boyut,
        bgcolor: '#fff',
        borderRadius: '1.5vmin',
        p: '1vmin',
        boxSizing: 'border-box',
        flexShrink: 0,
      }}
    >
      {resim && <Box component="img" src={resim} alt="Yazılı mesaj için QR kod" sx={{ width: '100%', height: '100%', display: 'block' }} />}
    </Box>
  )
}
