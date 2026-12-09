import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { durumGetir, durumGuncelle, mesajlarGetir } from '../api'
import { BugunTakvimKarti } from '../components/BugunTakvimKarti'
import { DuyuruKarti } from '../components/DuyuruKarti'
import { DurumRozeti } from '../components/DurumRozeti'
import { BosDurum, Yukleniyor } from '../components/Durumlar'
import { goreceliZaman, saatFormatla } from '../format'
import { usePolling } from '../hooks'
import { DURUM_METIN, type DurumTipi } from '../types'

export function Panel() {
  const { veri: durum, yukleniyor: durumYukleniyor, yenile: durumYenile } = usePolling(durumGetir)
  const { veri: mesajlar, yukleniyor: mesajlarYukleniyor } = usePolling(mesajlarGetir)

  const [durumDialogAcik, setDurumDialogAcik] = useState(false)
  const [yeniTip, setYeniTip] = useState<DurumTipi>('musait')
  const [yeniNot, setYeniNot] = useState('')
  const [yeniBitis, setYeniBitis] = useState('')
  const [hizliKaydediliyor, setHizliKaydediliyor] = useState(false)

  // Hoca elle "Durumu değiştir" diyaloğunu açmayı unutursa diye tek tıkla ofisten çıkış/dönüş.
  async function hizliDurumDegistir(tip: DurumTipi) {
    setHizliKaydediliyor(true)
    try {
      await durumGuncelle({ tip, kaynak: 'elle' })
      await durumYenile()
    } finally {
      setHizliKaydediliyor(false)
    }
  }

  function durumDuzenlemeyiAc() {
    setYeniTip(durum?.tip ?? 'musait')
    setYeniNot(durum?.not ?? '')
    setYeniBitis('')
    setDurumDialogAcik(true)
  }

  async function durumKaydet() {
    const bitis = yeniBitis ? new Date(yeniBitis).toISOString() : undefined
    await durumGuncelle({ tip: yeniTip, not: yeniNot || undefined, bitis, kaynak: 'elle' })
    await durumYenile()
    setDurumDialogAcik(false)
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Card variant="outlined">
        <CardContent>
          <Typography variant="overline" color="text.secondary">
            Kapıda şu an
          </Typography>
          {durumYukleniyor || !durum ? (
            <Yukleniyor />
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mt: 1 }}>
              <Box>
                <DurumRozeti tip={durum.tip} buyuk />
                {durum.not && (
                  <Typography variant="body1" sx={{ mt: 1.5 }}>
                    {durum.not}
                  </Typography>
                )}
                {durum.bitis && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {saatFormatla(durum.bitis)}'e kadar
                  </Typography>
                )}
              </Box>
              <Box sx={{ display: 'flex', gap: 1 }}>
                {durum.tip === 'ofiste_degil' ? (
                  <Button variant="contained" onClick={() => hizliDurumDegistir('musait')} disabled={hizliKaydediliyor}>
                    Döndüm
                  </Button>
                ) : (
                  <Button variant="outlined" onClick={() => hizliDurumDegistir('ofiste_degil')} disabled={hizliKaydediliyor}>
                    Ofiste değilim
                  </Button>
                )}
                <Button variant="outlined" onClick={durumDuzenlemeyiAc}>
                  Durumu değiştir
                </Button>
              </Box>
            </Box>
          )}
        </CardContent>
      </Card>

      <BugunTakvimKarti />

      <DuyuruKarti />

      <Card variant="outlined">
        <CardContent>
          <Typography variant="overline" color="text.secondary">
            Son mesajlar
          </Typography>
          {mesajlarYukleniyor ? (
            <Yukleniyor />
          ) : !mesajlar || mesajlar.length === 0 ? (
            <BosDurum baslik="Henüz mesaj yok" />
          ) : (
            <List dense>
              {mesajlar.slice(0, 5).map((m) => (
                <ListItem key={m.id}>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: m.okundu ? 400 : 700 }}>
                          {m.gonderenAdi || 'Sesli mesaj'}
                        </Typography>
                        {!m.okundu && <Chip label="Yeni" size="small" color="primary" />}
                      </Box>
                    }
                    secondary={`${m.metin.slice(0, 80)} · ${goreceliZaman(m.tarih)}`}
                  />
                </ListItem>
              ))}
            </List>
          )}
        </CardContent>
      </Card>

      <Dialog open={durumDialogAcik} onClose={() => setDurumDialogAcik(false)} fullWidth maxWidth="xs">
        <DialogTitle>Durumu değiştir</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField select label="Durum" value={yeniTip} onChange={(e) => setYeniTip(e.target.value as DurumTipi)}>
            {(Object.keys(DURUM_METIN) as DurumTipi[]).map((tip) => (
              <MenuItem key={tip} value={tip}>
                {DURUM_METIN[tip]}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Not (isteğe bağlı)" value={yeniNot} onChange={(e) => setYeniNot(e.target.value)} />
          <TextField
            label="Bitiş saati (isteğe bağlı)"
            type="datetime-local"
            value={yeniBitis}
            onChange={(e) => setYeniBitis(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDurumDialogAcik(false)}>Vazgeç</Button>
          <Button variant="contained" onClick={durumKaydet}>
            Kaydet
          </Button>
        </DialogActions>
      </Dialog>

    </Box>
  )
}
