import { Box, Button, Paper, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { mesajGonder } from '../api'

export function MesajFormu() {
  const [ad, setAd] = useState('')
  const [metin, setMetin] = useState('')
  const [hata, setHata] = useState<string | null>(null)
  const [gonderildi, setGonderildi] = useState(false)
  const [gonderiliyor, setGonderiliyor] = useState(false)

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    setHata(null)
    if (ad.trim().length < 2 || ad.trim().length > 80) {
      setHata('Ad 2-80 karakter olmalı')
      return
    }
    if (metin.trim().length < 1 || metin.trim().length > 1000) {
      setHata('Mesaj 1-1000 karakter olmalı')
      return
    }
    setGonderiliyor(true)
    try {
      await mesajGonder(ad.trim(), metin.trim())
      setGonderildi(true)
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Mesaj gönderilemedi')
    } finally {
      setGonderiliyor(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2, bgcolor: 'background.default' }}>
      <Paper elevation={0} sx={{ p: 4, maxWidth: 420, width: '100%', border: 1, borderColor: 'divider' }}>
        {gonderildi ? (
          <>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Mesajınız iletildi
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Gerekirse hocanız sizinle iletişime geçecek.
            </Typography>
          </>
        ) : (
          <>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Hocaya mesaj bırak
            </Typography>
            <Box component="form" onSubmit={gonder} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField label="Adınız" value={ad} onChange={(e) => setAd(e.target.value)} required fullWidth />
              <TextField
                label="Mesajınız"
                value={metin}
                onChange={(e) => setMetin(e.target.value)}
                required
                fullWidth
                multiline
                minRows={4}
              />
              {hata && (
                <Typography variant="body2" color="error">
                  {hata}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                Mesajınız bir süre sonra otomatik olarak silinir. Yanıt verme zorunluluğu yoktur.
              </Typography>
              <Button type="submit" variant="contained" size="large" disabled={gonderiliyor}>
                {gonderiliyor ? 'Gönderiliyor…' : 'Gönder'}
              </Button>
            </Box>
          </>
        )}
      </Paper>
    </Box>
  )
}
