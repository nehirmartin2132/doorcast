import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined'
import BlockIcon from '@mui/icons-material/BlockOutlined'
import { Alert, Box, Button, Paper, TextField, Typography } from '@mui/material'
import { type ReactNode, useEffect, useState } from 'react'
import { ApiHatasi, ayarlarGetir, mesajGonder } from '../api'
import { Yukleniyor } from '../components/Durumlar'
import type { Ayarlar } from '../types'

const AD_MIN = 2
const AD_MAX = 80
const MESAJ_MIN = 1
const MESAJ_MAX = 1000

type Ekran = 'yukleniyor' | 'form' | 'gonderildi' | 'kapali'

function Sayfa({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'center', px: { xs: 2, sm: 3 }, py: { xs: 3, sm: 4 }, bgcolor: 'background.default' }}>
      <Paper elevation={0} sx={{ p: { xs: 3, sm: 4 }, maxWidth: 420, width: '100%', border: 1, borderColor: 'divider' }}>
        {children}
      </Paper>
    </Box>
  )
}

export function MesajFormu() {
  const [ekran, setEkran] = useState<Ekran>('yukleniyor')
  const [ayarlar, setAyarlar] = useState<Ayarlar | null>(null)
  const [ad, setAd] = useState('')
  const [metin, setMetin] = useState('')
  const [dokunulan, setDokunulan] = useState({ ad: false, metin: false })
  const [sunucuHatasi, setSunucuHatasi] = useState<string | null>(null)
  const [gonderiliyor, setGonderiliyor] = useState(false)

  useEffect(() => {
    let iptal = false
    ayarlarGetir()
      .then((a) => {
        if (iptal) return
        setAyarlar(a)
        setEkran(a.mesajAlma ? 'form' : 'kapali')
      })
      .catch(() => {
        // Ayarlar alınamazsa formu yine de göster; sunucu gerekirse reddeder.
        if (!iptal) setEkran('form')
      })
    return () => {
      iptal = true
    }
  }, [])

  const adKirpik = ad.trim()
  const metinKirpik = metin.trim()
  const adHatasi =
    adKirpik.length === 0
      ? 'Adınızı yazın'
      : adKirpik.length < AD_MIN
        ? `Ad en az ${AD_MIN} karakter olmalı`
        : null
  const metinHatasi = metinKirpik.length < MESAJ_MIN ? 'Mesajınızı yazın' : null
  const gecerli = !adHatasi && !metinHatasi

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    setDokunulan({ ad: true, metin: true })
    setSunucuHatasi(null)
    if (!gecerli) return
    setGonderiliyor(true)
    try {
      await mesajGonder(adKirpik, metinKirpik)
      setEkran('gonderildi')
    } catch (err) {
      if (err instanceof ApiHatasi && err.durum === 403) setEkran('kapali')
      else setSunucuHatasi(err instanceof Error ? err.message : 'Mesaj gönderilemedi, lütfen tekrar deneyin')
    } finally {
      setGonderiliyor(false)
    }
  }

  if (ekran === 'yukleniyor') {
    return (
      <Sayfa>
        <Yukleniyor />
      </Sayfa>
    )
  }

  if (ekran === 'kapali') {
    return (
      <Sayfa>
        <Box sx={{ textAlign: 'center' }}>
          <BlockIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
          <Typography variant="h6" sx={{ mt: 1, mb: 1 }}>
            Şu an mesaj kabul edilmiyor
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Lütfen daha sonra tekrar deneyin.
          </Typography>
        </Box>
      </Sayfa>
    )
  }

  if (ekran === 'gonderildi') {
    return (
      <Sayfa>
        <Box sx={{ textAlign: 'center' }}>
          <CheckCircleOutlineIcon sx={{ fontSize: 48, color: 'primary.main' }} />
          <Typography variant="h6" sx={{ mt: 1, mb: 1 }}>
            Mesajınız iletildi.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Gerekirse hocanız sizinle iletişime geçecek.
          </Typography>
        </Box>
      </Sayfa>
    )
  }

  const saklama = ayarlar?.saklamaGunu
  const baslik = ayarlar?.ad ? `${ayarlar.ad} için mesaj bırak` : 'Hocaya mesaj bırak'

  return (
    <Sayfa>
      <Typography variant="h6" sx={{ mb: 2.5 }}>
        {baslik}
      </Typography>
      <Box component="form" onSubmit={gonder} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {sunucuHatasi && <Alert severity="error">{sunucuHatasi}</Alert>}
        <TextField
          label="Adınız"
          autoComplete="name"
          value={ad}
          onChange={(e) => setAd(e.target.value)}
          onBlur={() => setDokunulan((d) => ({ ...d, ad: true }))}
          error={dokunulan.ad && !!adHatasi}
          helperText={
            <Box component="span" sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <span>{dokunulan.ad && adHatasi ? adHatasi : ' '}</span>
              <span>
                {ad.length}/{AD_MAX}
              </span>
            </Box>
          }
          slotProps={{ htmlInput: { maxLength: AD_MAX } }}
          fullWidth
        />
        <TextField
          label="Mesajınız"
          value={metin}
          onChange={(e) => setMetin(e.target.value)}
          onBlur={() => setDokunulan((d) => ({ ...d, metin: true }))}
          error={dokunulan.metin && !!metinHatasi}
          helperText={
            <Box component="span" sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <span>{dokunulan.metin && metinHatasi ? metinHatasi : ' '}</span>
              <span>
                {metin.length}/{MESAJ_MAX}
              </span>
            </Box>
          }
          slotProps={{ htmlInput: { maxLength: MESAJ_MAX } }}
          multiline
          minRows={5}
          fullWidth
        />
        <Typography variant="caption" color="text.secondary">
          {saklama
            ? `Mesajınız ${saklama} gün sonra silinir.`
            : 'Mesajınız belirli bir süre sonra silinir.'}
        </Typography>
        <Button type="submit" variant="contained" size="large" disabled={gonderiliyor} sx={{ mt: 1, py: 1.5 }}>
          {gonderiliyor ? 'Gönderiliyor…' : 'Gönder'}
        </Button>
      </Box>
    </Sayfa>
  )
}
