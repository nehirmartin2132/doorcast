import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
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
  IconButton,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { duyuruEkle, duyurularGetir, durumGetir, durumGuncelle, mesajlarGetir } from '../api'
import { DurumRozeti } from '../components/DurumRozeti'
import { BosDurum, Yukleniyor } from '../components/Durumlar'
import { goreceliZaman, saatFormatla } from '../format'
import { usePolling } from '../hooks'
import { duyuruSil } from '../api'
import { DURUM_METIN, type DurumTipi } from '../types'

export function Panel() {
  const { veri: durum, yukleniyor: durumYukleniyor, yenile: durumYenile } = usePolling(durumGetir)
  const { veri: duyurular, yukleniyor: duyurularYukleniyor, yenile: duyurularYenile } = usePolling(duyurularGetir)
  const { veri: mesajlar, yukleniyor: mesajlarYukleniyor } = usePolling(mesajlarGetir)

  const [durumDialogAcik, setDurumDialogAcik] = useState(false)
  const [yeniTip, setYeniTip] = useState<DurumTipi>('musait')
  const [yeniNot, setYeniNot] = useState('')
  const [yeniBitis, setYeniBitis] = useState('')

  const [duyuruDialogAcik, setDuyuruDialogAcik] = useState(false)
  const [duyuruMetni, setDuyuruMetni] = useState('')
  const [duyuruSuresi, setDuyuruSuresi] = useState(4)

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

  async function duyuruKaydet() {
    const bitis = new Date(Date.now() + duyuruSuresi * 3600_000).toISOString()
    await duyuruEkle(duyuruMetni, bitis)
    await duyurularYenile()
    setDuyuruMetni('')
    setDuyuruDialogAcik(false)
  }

  async function duyuruyuSil(id: string) {
    await duyuruSil(id)
    await duyurularYenile()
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
              <Button variant="outlined" onClick={durumDuzenlemeyiAc}>
                Durumu değiştir
              </Button>
            </Box>
          )}
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="overline" color="text.secondary">
              Duyurular
            </Typography>
            <Button size="small" onClick={() => setDuyuruDialogAcik(true)}>
              Duyuru ekle
            </Button>
          </Box>
          {duyurularYukleniyor ? (
            <Yukleniyor />
          ) : !duyurular || duyurular.length === 0 ? (
            <BosDurum baslik="Aktif duyuru yok" />
          ) : (
            <List dense>
              {duyurular.map((d) => (
                <ListItem
                  key={d.id}
                  secondaryAction={
                    <IconButton edge="end" onClick={() => duyuruyuSil(d.id)}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  }
                >
                  <ListItemText primary={d.metin} secondary={`${saatFormatla(d.bitis)}'e kadar`} />
                </ListItem>
              ))}
            </List>
          )}
        </CardContent>
      </Card>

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

      <Dialog open={duyuruDialogAcik} onClose={() => setDuyuruDialogAcik(false)} fullWidth maxWidth="xs">
        <DialogTitle>Duyuru ekle</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField
            label="Duyuru metni"
            value={duyuruMetni}
            onChange={(e) => setDuyuruMetni(e.target.value)}
            multiline
            minRows={2}
            autoFocus
          />
          <TextField
            select
            label="Süre"
            value={duyuruSuresi}
            onChange={(e) => setDuyuruSuresi(Number(e.target.value))}
          >
            <MenuItem value={1}>1 saat</MenuItem>
            <MenuItem value={4}>4 saat</MenuItem>
            <MenuItem value={24}>1 gün</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDuyuruDialogAcik(false)}>Vazgeç</Button>
          <Button variant="contained" onClick={duyuruKaydet} disabled={!duyuruMetni.trim()}>
            Ekle
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
