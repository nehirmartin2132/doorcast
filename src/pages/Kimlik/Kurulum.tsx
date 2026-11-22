import { Box, Button, Paper, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { kurulumYap } from '../../api'

export function Kurulum() {
  const yonlendir = useNavigate()
  const [eposta, setEposta] = useState('')
  const [sifre, setSifre] = useState('')
  const [sifreTekrar, setSifreTekrar] = useState('')
  const [hata, setHata] = useState<string | null>(null)
  const [gonderiliyor, setGonderiliyor] = useState(false)

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    setHata(null)
    if (sifre.length < 6) {
      setHata('Şifre en az 6 karakter olmalı')
      return
    }
    if (sifre !== sifreTekrar) {
      setHata('Şifreler eşleşmiyor')
      return
    }
    setGonderiliyor(true)
    try {
      await kurulumYap(eposta, sifre)
      yonlendir('/')
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Kurulum sırasında bir sorun oluştu')
    } finally {
      setGonderiliyor(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2 }}>
      <Paper elevation={0} sx={{ p: 4, maxWidth: 400, width: '100%', border: 1, borderColor: 'divider' }}>
        <Typography variant="h5" sx={{ mb: 0.5 }}>
          doorCast'e hoş geldiniz
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Henüz bir hesap yok. İlk kurulumu yapmak için bilgilerinizi girin.
        </Typography>
        <Box component="form" onSubmit={gonder} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="E-posta"
            type="email"
            value={eposta}
            onChange={(e) => setEposta(e.target.value)}
            required
            fullWidth
          />
          <TextField
            label="Şifre"
            type="password"
            value={sifre}
            onChange={(e) => setSifre(e.target.value)}
            required
            fullWidth
          />
          <TextField
            label="Şifre (tekrar)"
            type="password"
            value={sifreTekrar}
            onChange={(e) => setSifreTekrar(e.target.value)}
            required
            fullWidth
          />
          {hata && (
            <Typography variant="body2" color="error">
              {hata}
            </Typography>
          )}
          <Button type="submit" variant="contained" size="large" disabled={gonderiliyor}>
            {gonderiliyor ? 'Kuruluyor…' : 'Hesabı oluştur'}
          </Button>
        </Box>
      </Paper>
    </Box>
  )
}
