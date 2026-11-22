import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/DeleteOutlineOutlined'
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  List, ListItem, ListItemText, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { BosDurum, KartIskeleti } from '../components/Durumlar'
import { DurumRozeti } from '../components/DurumRozeti'
import { Kart } from '../components/Kart'
import { bugunMu, goreceZaman, kalanSure, saat, saatiIsoya } from '../format'
import { usePolling } from '../hooks'
import { DURUM_ETIKET, DURUM_RENK } from '../theme'
import type { Duyuru, Durum, DurumTip } from '../types'

const TIPLER: DurumTip[] = ['musait', 'mesgul', 'derste', 'yok']

function KapidaSimdi({ durum }: { durum: Durum }) {
  return (
    <Box sx={{ bgcolor: DURUM_RENK[durum.tip], color: '#fff', borderRadius: 3, p: 3 }}>
      <Typography sx={{ opacity: 0.85, fontSize: 14 }}>Kapıda şu an</Typography>
      <Typography variant="h3" sx={{ my: 0.5 }}>
        {DURUM_ETIKET[durum.tip]}
      </Typography>
      {durum.not && <Typography sx={{ fontSize: 18 }}>{durum.not}</Typography>}
      <Typography sx={{ mt: 1.5, opacity: 0.85, fontSize: 14 }}>
        {durum.kaynak === 'elle' ? 'Elle seçildi' : 'Takvimden belirlendi'}
        {durum.bitis ? ` · ${saat(durum.bitis)}'e kadar` : ''}
      </Typography>
    </Box>
  )
}

function DurumFormu({ ilk, kaydedildi }: { ilk: Durum; kaydedildi: () => void }) {
  const [tip, setTip] = useState<DurumTip>(ilk.tip)
  const [not, setNot] = useState(ilk.not)
  const [bitis, setBitis] = useState(ilk.bitis && ilk.kaynak === 'elle' ? saat(ilk.bitis) : '')
  const [kayit, setKayit] = useState(false)

  const kaydet = async () => {
    setKayit(true)
    await api.durumKaydet(tip, not.trim(), bitis ? saatiIsoya(bitis) : null)
    setKayit(false)
    kaydedildi()
  }

  return (
    <Stack spacing={2}>
      <ToggleButtonGroup exclusive fullWidth value={tip} onChange={(_, v: DurumTip | null) => v && setTip(v)}>
        {TIPLER.map((t) => (
          <ToggleButton key={t} value={t} sx={{ '&.Mui-selected': { bgcolor: DURUM_RENK[t], color: '#fff', '&:hover': { bgcolor: DURUM_RENK[t] } } }}>
            {DURUM_ETIKET[t]}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <TextField label="Not (kapıda görünür)" placeholder="15:30'da dönerim" value={not} onChange={(e) => setNot(e.target.value)} slotProps={{ htmlInput: { maxLength: 120 } }} />
      <TextField label="Bitiş saati (boşsa süresiz)" type="time" value={bitis} onChange={(e) => setBitis(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
      <Button variant="contained" onClick={kaydet} disabled={kayit}>
        Kaydet
      </Button>
    </Stack>
  )
}

function DuyuruKarti({ duyurular, varsayilanGun, yenile }: { duyurular: Duyuru[]; varsayilanGun: number; yenile: () => void }) {
  const [ekle, setEkle] = useState(false)
  const [metin, setMetin] = useState('')
  const [tarih, setTarih] = useState('')
  const [silinecek, setSilinecek] = useState<Duyuru | null>(null)

  const ac = () => {
    setMetin('')
    setTarih(new Date(Date.now() + varsayilanGun * 864e5).toISOString().slice(0, 10))
    setEkle(true)
  }
  const kaydet = async () => {
    if (!metin.trim() || !tarih) return
    await api.duyuruEkle(metin.trim(), new Date(`${tarih}T23:59:00`).toISOString())
    setEkle(false)
    yenile()
  }
  const sil = async () => {
    if (silinecek) await api.duyuruSil(silinecek.id)
    setSilinecek(null)
    yenile()
  }

  return (
    <Kart baslik="Duyurular" aksiyon={<Button startIcon={<AddIcon />} onClick={ac}>Ekle</Button>}>
      {duyurular.length === 0 ? (
        <BosDurum baslik="Duyuru yok" aciklama="Eklediğiniz duyurular kapıda görünür." />
      ) : (
        <List disablePadding>
          {duyurular.map((d) => (
            <ListItem key={d.id} disableGutters secondaryAction={<IconButton aria-label="Sil" onClick={() => setSilinecek(d)}><DeleteIcon /></IconButton>}>
              <ListItemText primary={d.metin} secondary={kalanSure(d.bitis)} />
            </ListItem>
          ))}
        </List>
      )}
      <Dialog open={ekle} onClose={() => setEkle(false)} fullWidth maxWidth="xs">
        <DialogTitle>Yeni duyuru</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Metin" value={metin} onChange={(e) => setMetin(e.target.value)} multiline minRows={2} slotProps={{ htmlInput: { maxLength: 200 } }} autoFocus />
            <TextField label="Bitiş tarihi" type="date" value={tarih} onChange={(e) => setTarih(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEkle(false)}>Vazgeç</Button>
          <Button variant="contained" onClick={kaydet}>Kaydet</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!silinecek} onClose={() => setSilinecek(null)}>
        <DialogTitle>Duyuru silinsin mi?</DialogTitle>
        <DialogContent>{silinecek?.metin}</DialogContent>
        <DialogActions>
          <Button onClick={() => setSilinecek(null)}>Vazgeç</Button>
          <Button color="error" onClick={sil}>Sil</Button>
        </DialogActions>
      </Dialog>
    </Kart>
  )
}

export default function Panel() {
  const durum = usePolling(api.durum)
  const duyurular = usePolling(api.duyurular)
  const mesajlar = usePolling(api.mesajlar)
  const takvim = usePolling(api.takvim, 30000)
  const ayarlar = usePolling(api.ayarlar, 60000)

  const bugun = (takvim.veri?.etkinlikler ?? []).filter((e) => bugunMu(e.baslangic))
  const son = (mesajlar.veri ?? []).slice(0, 3)
  const okunmamis = (mesajlar.veri ?? []).filter((m) => !m.okundu).length

  return (
    <Stack spacing={3}>
      {(durum.hata || mesajlar.hata) && <Alert severity="warning">Sunucuya ulaşılamıyor, bilgiler güncel olmayabilir.</Alert>}
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        <Stack spacing={3}>
          {durum.veri ? <KapidaSimdi durum={durum.veri} /> : <KartIskeleti />}
          <Kart baslik="Durumu değiştir">
            {durum.veri ? <DurumFormu ilk={durum.veri} kaydedildi={durum.yenile} /> : <KartIskeleti />}
          </Kart>
        </Stack>
        <Stack spacing={3}>
          <Kart baslik="Bugün · takvimden">
            {takvim.veri && takvim.veri.esitlemeDurumu !== 'bagli' ? (
              <BosDurum baslik="Takvim bağlı değil" aciklama="Google Takvim'i bağlayınca bugünün etkinlikleri burada görünür." eylem={<Button component={Link} to="/takvim">Takvime git</Button>} />
            ) : bugun.length === 0 ? (
              <BosDurum baslik="Bugün etkinlik yok" />
            ) : (
              <List disablePadding>
                {bugun.map((e) => (
                  <ListItem key={e.baslangic + e.baslik} disableGutters secondaryAction={e.kapidaki ? <DurumRozeti tip={e.kapidaki} /> : <Chip size="small" label="Yok sayılır" />}>
                    <ListItemText primary={e.baslik} secondary={`${saat(e.baslangic)}–${saat(e.bitis)}`} />
                  </ListItem>
                ))}
              </List>
            )}
          </Kart>
          <DuyuruKarti duyurular={duyurular.veri ?? []} varsayilanGun={ayarlar.veri?.duyuruSuresi ?? 7} yenile={duyurular.yenile} />
          <Kart baslik={okunmamis ? `Son mesajlar · ${okunmamis} okunmamış` : 'Son mesajlar'} aksiyon={<Button component={Link} to="/mesajlar">Tümü</Button>}>
            {son.length === 0 ? (
              <BosDurum baslik="Henüz mesaj yok" />
            ) : (
              <List disablePadding>
                {son.map((m) => (
                  <ListItem key={m.id} disableGutters>
                    <ListItemText
                      primary={m.gonderenAdi || 'Sesli mesaj'}
                      secondary={`${m.metin.slice(0, 70)}${m.metin.length > 70 ? '…' : ''} · ${goreceZaman(m.tarih)}`}
                      slotProps={{ primary: { sx: { fontWeight: m.okundu ? 400 : 700 } } }}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Kart>
        </Stack>
      </Box>
    </Stack>
  )
}
