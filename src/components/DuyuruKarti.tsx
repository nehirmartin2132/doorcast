import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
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
  IconButton,
  List,
  ListItem,
  ListItemText,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { ayarlarGetir, duyuruEkle, duyuruGuncelle, duyuruSil, duyurularGetir } from '../api'
import { kalanSure, tarihSaatFormatla, yerelInputDegeri } from '../format'
import { usePolling } from '../hooks'
import type { Duyuru } from '../types'
import { BosDurum, Yukleniyor } from './Durumlar'

const METIN_SINIRI = 200

// Duyurular kartı: liste + kalan süre etiketi, ekleme/düzenleme penceresi, silme onayı.
// Panel'de kullanılır; veriyi kendisi alır.
export function DuyuruKarti() {
  const { veri: duyurular, yukleniyor, yenile } = usePolling(duyurularGetir)
  const { veri: ayarlar } = usePolling(ayarlarGetir, 60_000)

  const [pencereAcik, setPencereAcik] = useState(false)
  const [duzenlenen, setDuzenlenen] = useState<Duyuru | null>(null)
  const [metin, setMetin] = useState('')
  const [bitis, setBitis] = useState('')
  const [hata, setHata] = useState<string | null>(null)
  const [kaydediliyor, setKaydediliyor] = useState(false)
  const [silinecek, setSilinecek] = useState<Duyuru | null>(null)

  // Süresi dolan duyuru sunucuda silinir; yoklama arasında da listede görünmesin.
  const aktif = (duyurular ?? []).filter((d) => new Date(d.bitis).getTime() > Date.now())

  function pencereyiAc(duyuru: Duyuru | null) {
    setDuzenlenen(duyuru)
    setMetin(duyuru?.metin ?? '')
    // Varsayılan süre Ayarlar'dan gelir (saat)
    const varsayilanSaat = ayarlar?.duyuruSuresi ?? 4
    setBitis(yerelInputDegeri(duyuru?.bitis ?? new Date(Date.now() + varsayilanSaat * 3_600_000)))
    setHata(null)
    setPencereAcik(true)
  }

  const metinHatasi = metin.length > METIN_SINIRI ? `En fazla ${METIN_SINIRI} karakter` : null
  const bitisGecmis = bitis !== '' && new Date(bitis).getTime() <= Date.now()
  const kaydedilebilir = metin.trim() !== '' && !metinHatasi && bitis !== '' && !bitisGecmis

  async function kaydet() {
    setKaydediliyor(true)
    setHata(null)
    try {
      const bitisIso = new Date(bitis).toISOString()
      if (duzenlenen) await duyuruGuncelle(duzenlenen.id, metin.trim(), bitisIso)
      else await duyuruEkle(metin.trim(), bitisIso)
      await yenile()
      setPencereAcik(false)
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Duyuru kaydedilemedi')
    } finally {
      setKaydediliyor(false)
    }
  }

  async function sil() {
    if (!silinecek) return
    await duyuruSil(silinecek.id)
    setSilinecek(null)
    await yenile()
  }

  return (
    <Card variant="outlined">
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="overline" color="text.secondary">
            Duyurular
          </Typography>
          <Button size="small" onClick={() => pencereyiAc(null)}>
            Duyuru ekle
          </Button>
        </Box>

        {yukleniyor ? (
          <Yukleniyor />
        ) : aktif.length === 0 ? (
          <BosDurum baslik="Aktif duyuru yok" aciklama="Eklediğiniz duyurular kapı ekranında görünür." />
        ) : (
          <List dense>
            {aktif.map((d) => (
              <ListItem
                key={d.id}
                disableGutters
                secondaryAction={
                  <>
                    <IconButton aria-label="Düzenle" onClick={() => pencereyiAc(d)}>
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton edge="end" aria-label="Sil" onClick={() => setSilinecek(d)}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </>
                }
                sx={{ pr: 12 }}
              >
                <ListItemText
                  primary={d.metin}
                  secondary={
                    <Chip
                      component="span"
                      label={kalanSure(d.bitis)}
                      size="small"
                      sx={{ mt: 0.5 }}
                      title={tarihSaatFormatla(d.bitis)}
                    />
                  }
                  slotProps={{ secondary: { component: 'div' } }}
                />
              </ListItem>
            ))}
          </List>
        )}
      </CardContent>

      <Dialog open={pencereAcik} onClose={() => setPencereAcik(false)} fullWidth maxWidth="xs">
        <DialogTitle>{duzenlenen ? 'Duyuruyu düzenle' : 'Duyuru ekle'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          {hata && <Alert severity="error">{hata}</Alert>}
          <TextField
            label="Duyuru metni"
            value={metin}
            onChange={(e) => setMetin(e.target.value)}
            multiline
            minRows={2}
            autoFocus
            error={!!metinHatasi}
            helperText={metinHatasi ?? `${metin.length}/${METIN_SINIRI}`}
            sx={{ mt: 1 }}
          />
          <TextField
            label="Bitiş tarihi ve saati"
            type="datetime-local"
            value={bitis}
            onChange={(e) => setBitis(e.target.value)}
            error={bitisGecmis}
            helperText={bitisGecmis ? 'Bitiş zamanı geçmişte olamaz' : 'Bu zamandan sonra duyuru kapıdan kalkar'}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPencereAcik(false)}>Vazgeç</Button>
          <Button variant="contained" onClick={kaydet} disabled={!kaydedilebilir || kaydediliyor}>
            {duzenlenen ? 'Kaydet' : 'Ekle'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!silinecek} onClose={() => setSilinecek(null)}>
        <DialogTitle>Duyuru silinsin mi?</DialogTitle>
        <DialogContent>
          <Typography>{silinecek?.metin}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Duyuru kapı ekranından da kalkar. Bu işlem geri alınamaz.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSilinecek(null)}>Vazgeç</Button>
          <Button color="error" onClick={sil}>
            Sil
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}
