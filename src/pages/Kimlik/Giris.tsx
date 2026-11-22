import { Box, Button, Paper, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { girisYap } from '../../api'

export function Giris() {
  const yonlendir = useNavigate()
  const [eposta, setEposta] = useState('')
  const [sifre, setSifre] = useState('')
  const [alanHatasi, setAlanHatasi] = useState<{ alan: 'eposta' | 'sifre'; mesaj: string } | null>(null)
  const [gonderiliyor, setGonderiliyor] = useState(false)

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    setAlanHatasi(null)
    setGonderiliyor(true)
    try {
      const sonuc = await girisYap(eposta, sifre)
      if (sonuc.basarili) {
        yonlendir('/')
      } else {
        setAlanHatasi({ alan: sonuc.alan ?? 'sifre', mesaj: sonuc.hata ?? 'Giriş başarısız' })
      }
    } finally {
      setGonderiliyor(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2 }}>
      <Paper elevation={0} sx={{ p: 4, maxWidth: 400, width: '100%', border: 1, borderColor: 'divider' }}>
        <Typography variant="h5" sx={{ mb: 3 }}>
          Giriş yap
        </Typography>
        <Box component="form" onSubmit={gonder} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="E-posta"
            type="email"
            value={eposta}
            onChange={(e) => setEposta(e.target.value)}
            error={alanHatasi?.alan === 'eposta'}
            helperText={alanHatasi?.alan === 'eposta' ? alanHatasi.mesaj : ' '}
            required
            fullWidth
          />
          <TextField
            label="Şifre"
            type="password"
            value={sifre}
            onChange={(e) => setSifre(e.target.value)}
            error={alanHatasi?.alan === 'sifre'}
            helperText={alanHatasi?.alan === 'sifre' ? alanHatasi.mesaj : ' '}
            required
            fullWidth
          />
          <Button type="submit" variant="contained" size="large" disabled={gonderiliyor}>
            {gonderiliyor ? 'Giriş yapılıyor…' : 'Giriş yap'}
          </Button>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
            Şifrenizi unuttuysanız yöneticiye başvurun.
          </Typography>
        </Box>
      </Paper>
    </Box>
  )
}
