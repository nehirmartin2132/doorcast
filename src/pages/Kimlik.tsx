import { Alert, Box, Button, Container, Paper, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiHata } from '../api'

// Kurulum (hesap yokken) ve giriş aynı iskeleti kullanır
export function Kurulum({ bitti }: { bitti: () => void }) {
  const [eposta, setEposta] = useState('')
  const [sifre, setSifre] = useState('')
  const [tekrar, setTekrar] = useState('')
  const [hata, setHata] = useState<string | null>(null)

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (sifre.length < 8) return setHata('Şifre en az 8 karakter olmalı.')
    if (sifre !== tekrar) return setHata('Şifreler aynı değil.')
    try {
      await api.kurulum(eposta, sifre)
      bitti()
    } catch (err) {
      setHata(err instanceof ApiHata ? err.message : 'Bir hata oluştu.')
    }
  }

  return (
    <Kabuk baslik="doorCast kurulumu" alt="Hoca hesabını bir kez oluşturun.">
      <form onSubmit={gonder}>
        <Stack spacing={2}>
          {hata && <Alert severity="error">{hata}</Alert>}
          <TextField label="E-posta" type="email" value={eposta} onChange={(e) => setEposta(e.target.value)} required />
          <TextField label="Şifre" type="password" value={sifre} onChange={(e) => setSifre(e.target.value)} required />
          <TextField label="Şifre tekrar" type="password" value={tekrar} onChange={(e) => setTekrar(e.target.value)} required />
          <Button type="submit" variant="contained" size="large">
            Hesabı oluştur
          </Button>
        </Stack>
      </form>
    </Kabuk>
  )
}

export function Giris() {
  const nav = useNavigate()
  const [eposta, setEposta] = useState('')
  const [sifre, setSifre] = useState('')
  const [epostaHata, setEpostaHata] = useState<string | null>(null)
  const [sifreHata, setSifreHata] = useState<string | null>(null)

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault()
    setEpostaHata(null)
    setSifreHata(null)
    try {
      await api.giris(eposta, sifre)
      nav('/')
    } catch (err) {
      if (err instanceof ApiHata && err.alan === 'eposta') setEpostaHata(err.message)
      else setSifreHata(err instanceof ApiHata ? err.message : 'Bir hata oluştu.')
    }
  }

  return (
    <Kabuk baslik="Giriş" alt="Şifrenizi unuttuysanız yöneticiye başvurun.">
      <form onSubmit={gonder}>
        <Stack spacing={2}>
          <TextField label="E-posta" type="email" value={eposta} onChange={(e) => setEposta(e.target.value)} error={!!epostaHata} helperText={epostaHata} required />
          <TextField label="Şifre" type="password" value={sifre} onChange={(e) => setSifre(e.target.value)} error={!!sifreHata} helperText={sifreHata} required />
          <Button type="submit" variant="contained" size="large">
            Giriş yap
          </Button>
        </Stack>
      </form>
    </Kabuk>
  )
}

function Kabuk({ baslik, alt, children }: { baslik: string; alt: string; children: React.ReactNode }) {
  return (
    <Container maxWidth="xs" sx={{ minHeight: '100vh', display: 'grid', alignContent: 'center' }}>
      <Paper variant="outlined" sx={{ p: 4 }}>
        <Typography variant="h5" sx={{ color: 'primary.main' }}>
          doorCast
        </Typography>
        <Typography variant="h4" sx={{ mt: 1, mb: 0.5 }}>
          {baslik}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {alt}
        </Typography>
        <Box>{children}</Box>
      </Paper>
    </Container>
  )
}
