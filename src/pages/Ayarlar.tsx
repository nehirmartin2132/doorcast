import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Snackbar,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { type ReactNode, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiHatasi, ayarlarGetir, ayarlarGuncelle, hesapEpostasi, sifreDegistir, takvimGetir } from '../api'
import { Yukleniyor } from '../components/Durumlar'
import { SifreAlani } from '../components/SifreAlani'
import { usePolling } from '../hooks'
import { takvimGenelDurumu, type Ayarlar as AyarlarTipi, type EsitlemeDurumu } from '../types'

const TAKVIM_ETIKETI: Record<EsitlemeDurumu, { metin: string; renk: 'default' | 'info' | 'success' | 'error' }> = {
  baglanmadi: { metin: 'Bağlı değil', renk: 'default' },
  baglaniyor: { metin: 'Bağlanıyor…', renk: 'info' },
  bagli: { metin: 'Bağlı', renk: 'success' },
  esitlenemedi: { metin: 'Eşitlenemedi', renk: 'error' },
}

const tamSayi = (n: number, en: number, cok: number) => Number.isInteger(n) && n >= en && n <= cok

function AyarSatiri({ baslik, aciklama, children }: { baslik: string; aciklama?: string; children: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
      <Box>
        <Typography sx={{ fontWeight: 600 }}>{baslik}</Typography>
        {aciklama && (
          <Typography variant="body2" color="text.secondary">
            {aciklama}
          </Typography>
        )}
      </Box>
      {children}
    </Box>
  )
}

function SifreDegistirPenceresi({ acik, kapat, bitti }: { acik: boolean; kapat: () => void; bitti: () => void }) {
  const [mevcut, setMevcut] = useState('')
  const [yeni, setYeni] = useState('')
  const [tekrar, setTekrar] = useState('')
  const [mevcutHatasi, setMevcutHatasi] = useState<string | null>(null)
  const [genelHata, setGenelHata] = useState<string | null>(null)
  const [gonderiliyor, setGonderiliyor] = useState(false)

  const yeniHatasi = yeni.length > 0 && yeni.length < 6 ? 'Yeni şifre en az 6 karakter olmalı' : null
  const tekrarHatasi = tekrar.length > 0 && tekrar !== yeni ? 'Şifreler eşleşmiyor' : null
  const gonderilebilir = mevcut !== '' && yeni.length >= 6 && yeni === tekrar

  function kapatVeTemizle() {
    setMevcut('')
    setYeni('')
    setTekrar('')
    setMevcutHatasi(null)
    setGenelHata(null)
    kapat()
  }

  async function gonder() {
    setMevcutHatasi(null)
    setGenelHata(null)
    setGonderiliyor(true)
    try {
      await sifreDegistir(mevcut, yeni) // mevcut şifre sunucuda doğrulanır
      setMevcut('')
      setYeni('')
      setTekrar('')
      bitti()
    } catch (e) {
      if (e instanceof ApiHatasi && e.alan === 'mevcut') setMevcutHatasi(e.message)
      else setGenelHata(e instanceof Error ? e.message : 'Şifre değiştirilemedi')
    } finally {
      setGonderiliyor(false)
    }
  }

  return (
    <Dialog open={acik} onClose={kapatVeTemizle} fullWidth maxWidth="xs">
      <DialogTitle>Şifreyi değiştir</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1, pt: 1 }}>
        {genelHata && <Alert severity="error">{genelHata}</Alert>}
        <SifreAlani
          label="Mevcut şifre"
          autoComplete="current-password"
          value={mevcut}
          onChange={(e) => {
            setMevcut(e.target.value)
            setMevcutHatasi(null)
          }}
          error={!!mevcutHatasi}
          helperText={mevcutHatasi ?? ' '}
          sx={{ mt: 1 }}
        />
        <SifreAlani
          label="Yeni şifre"
          autoComplete="new-password"
          value={yeni}
          onChange={(e) => setYeni(e.target.value)}
          error={!!yeniHatasi}
          helperText={yeniHatasi ?? ' '}
        />
        <SifreAlani
          label="Yeni şifre (tekrar)"
          autoComplete="new-password"
          value={tekrar}
          onChange={(e) => setTekrar(e.target.value)}
          error={!!tekrarHatasi}
          helperText={tekrarHatasi ?? ' '}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={kapatVeTemizle}>Vazgeç</Button>
        <Button variant="contained" onClick={gonder} disabled={!gonderilebilir || gonderiliyor}>
          Şifreyi değiştir
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export function Ayarlar() {
  const yonlendir = useNavigate()
  const [kayitli, setKayitli] = useState<AyarlarTipi | null>(null)
  const [taslak, setTaslak] = useState<AyarlarTipi | null>(null)
  const [eposta, setEposta] = useState('')
  const [kaydediliyor, setKaydediliyor] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  const [bildirim, setBildirim] = useState<string | null>(null)
  const [sifrePenceresi, setSifrePenceresi] = useState(false)
  const { veri: takvim } = usePolling(takvimGetir)

  useEffect(() => {
    let iptal = false
    Promise.all([ayarlarGetir(), hesapEpostasi()]).then(([a, e]) => {
      if (iptal) return
      setKayitli(a)
      setTaslak(a)
      setEposta(e)
    })
    return () => {
      iptal = true
    }
  }, [])

  const degisti = !!kayitli && !!taslak && JSON.stringify(kayitli) !== JSON.stringify(taslak)

  // Kaydedilmemiş değişiklik varken sekmeyi kapatmaya karşı uyar
  useEffect(() => {
    if (!degisti) return
    const uyar = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', uyar)
    return () => window.removeEventListener('beforeunload', uyar)
  }, [degisti])

  if (!kayitli || !taslak) return <Yukleniyor />

  function guncelle<K extends keyof AyarlarTipi>(alan: K, deger: AyarlarTipi[K]) {
    setTaslak((onceki) => (onceki ? { ...onceki, [alan]: deger } : onceki))
  }

  const saklamaHatasi = tamSayi(taslak.saklamaGunu, 1, 365) ? null : '1 ile 365 arasında bir gün sayısı girin'
  const sureHatasi = tamSayi(taslak.duyuruSuresi, 1, 720) ? null : '1 ile 720 arasında bir saat girin'
  const kaydedilebilir = !saklamaHatasi && !sureHatasi

  async function kaydet() {
    if (!taslak) return
    setKaydediliyor(true)
    setHata(null)
    try {
      const sonuc = await ayarlarGuncelle(taslak)
      setKayitli(sonuc)
      setTaslak(sonuc)
      setBildirim('Ayarlar kaydedildi')
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Ayarlar kaydedilemedi')
    } finally {
      setKaydediliyor(false)
    }
  }

  const takvimEtiketi = takvim ? TAKVIM_ETIKETI[takvimGenelDurumu(takvim.icalLinkler)] : null

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pb: degisti ? 10 : 0 }}>
      {hata && <Alert severity="error">{hata}</Alert>}

      <Card variant="outlined">
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Typography variant="overline" color="text.secondary">
            Durum ve takvim
          </Typography>
          <AyarSatiri baslik="Google Takvim" aciklama="Bağlantıyı Takvim sayfasından yönetirsiniz.">
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {takvimEtiketi && <Chip label={takvimEtiketi.metin} color={takvimEtiketi.renk} size="small" />}
              <Button size="small" onClick={() => yonlendir('/takvim')}>
                Takvim
              </Button>
            </Box>
          </AyarSatiri>
          <AyarSatiri baslik="Takvimden otomatik durum" aciklama="Elle seçtiğiniz durum, bitiş saatine kadar önceliklidir.">
            <Switch
              checked={taslak.otomatikDurum}
              onChange={(e) => guncelle('otomatikDurum', e.target.checked)}
              slotProps={{ input: { 'aria-label': 'Takvimden otomatik durum' } }}
            />
          </AyarSatiri>
          <TextField
            label="Varsayılan duyuru süresi (saat)"
            type="number"
            value={taslak.duyuruSuresi}
            onChange={(e) => guncelle('duyuruSuresi', Number(e.target.value))}
            error={!!sureHatasi}
            helperText={sureHatasi ?? 'Yeni duyurunun bitiş zamanı bu süreye göre önerilir'}
            slotProps={{ htmlInput: { min: 1, max: 720 } }}
          />
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Typography variant="overline" color="text.secondary">
            Mesajlar
          </Typography>
          <AyarSatiri baslik="Mesaj almayı geçici kapat" aciklama="Açıkken form ve kapı “Şu an mesaj kabul edilmiyor” der.">
            <Switch
              checked={!taslak.mesajAlma}
              onChange={(e) => guncelle('mesajAlma', !e.target.checked)}
              slotProps={{ input: { 'aria-label': 'Mesaj almayı geçici kapat' } }}
            />
          </AyarSatiri>
          <AyarSatiri baslik="Sesli mesaj" aciklama="Kapıdaki kayıt butonunu açar veya kapatır.">
            <Switch
              checked={taslak.sesliMesaj}
              onChange={(e) => guncelle('sesliMesaj', e.target.checked)}
              slotProps={{ input: { 'aria-label': 'Sesli mesaj' } }}
            />
          </AyarSatiri>
          <AyarSatiri baslik="Yeni mesaj bildirimi" aciklama="Panel açıkken yeni mesaj gelince haber verir.">
            <Switch
              checked={taslak.mesajBildirimi ?? true}
              onChange={(e) => guncelle('mesajBildirimi', e.target.checked)}
              slotProps={{ input: { 'aria-label': 'Yeni mesaj bildirimi' } }}
            />
          </AyarSatiri>
          <TextField
            label="Mesaj saklama süresi (gün)"
            type="number"
            value={taslak.saklamaGunu}
            onChange={(e) => guncelle('saklamaGunu', Number(e.target.value))}
            error={!!saklamaHatasi}
            helperText={saklamaHatasi ?? 'Bu süre dolunca mesajlar silinir (KVKK). Öğrencilere de bu süre gösterilir.'}
            slotProps={{ htmlInput: { min: 1, max: 365 } }}
          />
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="overline" color="text.secondary">
            Hesap
          </Typography>
          <TextField label="Ad" value={taslak.ad} onChange={(e) => guncelle('ad', e.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }} />
          <TextField label="Unvan" value={taslak.unvan} onChange={(e) => guncelle('unvan', e.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }} />
          <TextField label="Ofis numarası" value={taslak.ofis} onChange={(e) => guncelle('ofis', e.target.value)} slotProps={{ htmlInput: { maxLength: 40 } }} />
          <TextField
            label="Giriş e-postası"
            value={eposta || '—'}
            disabled
            helperText="Giriş e-postası değiştirilemez."
          />
          <Box>
            <Button variant="outlined" onClick={() => setSifrePenceresi(true)}>
              Şifreyi değiştir
            </Button>
          </Box>
        </CardContent>
      </Card>

      {degisti && (
        <Paper
          elevation={6}
          sx={{
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: { xs: 56, sm: 0 },
            zIndex: (t) => t.zIndex.appBar + 1,
            px: 2,
            py: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            flexWrap: 'wrap',
          }}
        >
          <Typography sx={{ fontWeight: 600 }}>Kaydedilmemiş değişiklikler</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button onClick={() => setTaslak(kayitli)} disabled={kaydediliyor}>
              Vazgeç
            </Button>
            <Button variant="contained" onClick={kaydet} disabled={!kaydedilebilir || kaydediliyor}>
              {kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}
            </Button>
          </Box>
        </Paper>
      )}

      <SifreDegistirPenceresi
        acik={sifrePenceresi}
        kapat={() => setSifrePenceresi(false)}
        bitti={() => {
          setSifrePenceresi(false)
          setBildirim('Şifre değiştirildi')
        }}
      />
      <Snackbar open={!!bildirim} autoHideDuration={3000} onClose={() => setBildirim(null)} message={bildirim} />
    </Box>
  )
}
