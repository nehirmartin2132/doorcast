import { Box, Button, Card, CardContent, Divider, Switch, TextField, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { ayarlarGetir, ayarlarGuncelle } from '../api'
import { Yukleniyor } from '../components/Durumlar'
import type { Ayarlar as AyarlarTipi } from '../types'

export function Ayarlar() {
  const [ayarlar, setAyarlar] = useState<AyarlarTipi | null>(null)
  const [kaydedildi, setKaydedildi] = useState(false)

  useEffect(() => {
    ayarlarGetir().then(setAyarlar)
  }, [])

  if (!ayarlar) return <Yukleniyor />

  function guncelle<K extends keyof AyarlarTipi>(alan: K, deger: AyarlarTipi[K]) {
    setAyarlar((onceki) => (onceki ? { ...onceki, [alan]: deger } : onceki))
    setKaydedildi(false)
  }

  async function kaydet() {
    if (!ayarlar) return
    await ayarlarGuncelle(ayarlar)
    setKaydedildi(true)
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Card variant="outlined">
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="overline" color="text.secondary">
            Hesap
          </Typography>
          <TextField label="Ad" value={ayarlar.ad} onChange={(e) => guncelle('ad', e.target.value)} />
          <TextField label="Unvan" value={ayarlar.unvan} onChange={(e) => guncelle('unvan', e.target.value)} />
          <TextField label="Ofis numarası" value={ayarlar.ofis} onChange={(e) => guncelle('ofis', e.target.value)} />
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="overline" color="text.secondary">
            Durum ve takvim
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography>Google Takvim'den otomatik durum</Typography>
            <Switch checked={ayarlar.otomatikDurum} onChange={(e) => guncelle('otomatikDurum', e.target.checked)} />
          </Box>
          <TextField
            label="Varsayılan duyuru süresi (saat)"
            type="number"
            value={ayarlar.duyuruSuresi}
            onChange={(e) => guncelle('duyuruSuresi', Number(e.target.value))}
          />
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="overline" color="text.secondary">
            Mesajlar
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography>Mesaj almayı kapat</Typography>
            <Switch checked={!ayarlar.mesajAlma} onChange={(e) => guncelle('mesajAlma', !e.target.checked)} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography>Sesli mesaj</Typography>
            <Switch checked={ayarlar.sesliMesaj} onChange={(e) => guncelle('sesliMesaj', e.target.checked)} />
          </Box>
          <TextField
            label="Mesaj saklama süresi (gün)"
            type="number"
            value={ayarlar.saklamaGunu}
            onChange={(e) => guncelle('saklamaGunu', Number(e.target.value))}
          />
        </CardContent>
      </Card>

      <Divider />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Button variant="contained" onClick={kaydet}>
          Kaydet
        </Button>
        {kaydedildi && (
          <Typography variant="body2" color="success.main">
            Kaydedildi
          </Typography>
        )}
      </Box>
    </Box>
  )
}
