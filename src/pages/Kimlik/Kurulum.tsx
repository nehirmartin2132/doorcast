import { Alert, Box, Button, TextField } from '@mui/material'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiHatasi, kurulumYap } from '../../api'
import { KimlikKabugu } from '../../components/KimlikKabugu'
import { SifreAlani } from '../../components/SifreAlani'

export function Kurulum() {
  const yonlendir = useNavigate()
  const [eposta, setEposta] = useState('')
  const [sifre, setSifre] = useState('')
  const [sifreTekrar, setSifreTekrar] = useState('')
  const [hata, setHata] = useState<string | null>(null)
  const [gonderiliyor, setGonderiliyor] = useState(false)

  const epostaGecerli = /^\S+@\S+\.\S+$/.test(eposta.trim())
  const sifreHatasi = sifre.length > 0 && sifre.length < 6 ? 'Şifre en az 6 karakter olmalı' : null
  const tekrarHatasi = sifreTekrar.length > 0 && sifre !== sifreTekrar ? 'Şifreler eşleşmiyor' : null

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    setHata(null)
    setGonderiliyor(true)
    try {
      await kurulumYap(eposta.trim(), sifre)
      yonlendir('/') // kurulumdan sonra oturum açık; kurulum ekranı bir daha açılmaz
    } catch (err) {
      if (err instanceof ApiHatasi && err.durum === 409) {
        yonlendir('/giris') // hesap zaten var
        return
      }
      setHata(err instanceof Error ? err.message : 'Kurulum sırasında bir sorun oluştu')
    } finally {
      setGonderiliyor(false)
    }
  }

  return (
    <KimlikKabugu baslik="doorCast kurulumu" aciklama="Henüz bir hesap yok. İlk kurulumu yapmak için bilgilerinizi girin.">
      <Box component="form" onSubmit={gonder} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {hata && (
          <Alert severity="error" sx={{ mb: 1 }}>
            {hata}
          </Alert>
        )}
        <TextField
          label="E-posta"
          type="email"
          autoComplete="username"
          value={eposta}
          onChange={(e) => setEposta(e.target.value)}
          error={eposta.length > 0 && !epostaGecerli}
          helperText={eposta.length > 0 && !epostaGecerli ? 'Geçerli bir e-posta girin' : ' '}
          fullWidth
        />
        <SifreAlani
          label="Şifre"
          autoComplete="new-password"
          value={sifre}
          onChange={(e) => setSifre(e.target.value)}
          error={!!sifreHatasi}
          helperText={sifreHatasi ?? ' '}
        />
        <SifreAlani
          label="Şifre (tekrar)"
          autoComplete="new-password"
          value={sifreTekrar}
          onChange={(e) => setSifreTekrar(e.target.value)}
          error={!!tekrarHatasi}
          helperText={tekrarHatasi ?? ' '}
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={gonderiliyor || !epostaGecerli || sifre.length < 6 || sifre !== sifreTekrar}
        >
          {gonderiliyor ? 'Kuruluyor…' : 'Hesabı oluştur'}
        </Button>
      </Box>
    </KimlikKabugu>
  )
}
