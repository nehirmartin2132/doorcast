import { Alert, Box, Button, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { girisYap } from '../../api'
import { KimlikKabugu } from '../../components/KimlikKabugu'
import { SifreAlani } from '../../components/SifreAlani'

type AlanHatasi = { alan: 'eposta' | 'sifre'; mesaj: string }

export function Giris() {
  const yonlendir = useNavigate()
  const [eposta, setEposta] = useState('')
  const [sifre, setSifre] = useState('')
  const [alanHatasi, setAlanHatasi] = useState<AlanHatasi | null>(null)
  const [cokDeneme, setCokDeneme] = useState(false)
  const [gonderiliyor, setGonderiliyor] = useState(false)

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    setAlanHatasi(null)
    setCokDeneme(false)
    setGonderiliyor(true)
    try {
      const sonuc = await girisYap(eposta.trim(), sifre)
      if (sonuc.basarili) {
        yonlendir('/')
      } else if (sonuc.cokDeneme) {
        setCokDeneme(true)
      } else {
        setAlanHatasi({ alan: sonuc.alan ?? 'sifre', mesaj: sonuc.hata ?? 'Giriş başarısız' })
      }
    } finally {
      setGonderiliyor(false)
    }
  }

  return (
    <KimlikKabugu baslik="Giriş yap">
      <Box component="form" onSubmit={gonder} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {cokDeneme && (
          <Alert severity="warning" sx={{ mb: 1 }}>
            Çok fazla deneme, lütfen biraz bekleyin.
          </Alert>
        )}
        <TextField
          label="E-posta"
          type="email"
          autoComplete="username"
          value={eposta}
          onChange={(e) => {
            setEposta(e.target.value)
            if (alanHatasi?.alan === 'eposta') setAlanHatasi(null)
          }}
          error={alanHatasi?.alan === 'eposta'}
          helperText={alanHatasi?.alan === 'eposta' ? alanHatasi.mesaj : ' '}
          fullWidth
        />
        <SifreAlani
          label="Şifre"
          autoComplete="current-password"
          value={sifre}
          onChange={(e) => {
            setSifre(e.target.value)
            if (alanHatasi?.alan === 'sifre') setAlanHatasi(null)
          }}
          error={alanHatasi?.alan === 'sifre'}
          helperText={alanHatasi?.alan === 'sifre' ? alanHatasi.mesaj : ' '}
        />
        <Button type="submit" variant="contained" size="large" disabled={gonderiliyor || !eposta.trim() || !sifre}>
          {gonderiliyor ? 'Giriş yapılıyor…' : 'Giriş yap'}
        </Button>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mt: 1 }}>
          Şifrenizi unuttuysanız yöneticiye başvurun.
        </Typography>
      </Box>
    </KimlikKabugu>
  )
}
