import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import MicOutlinedIcon from '@mui/icons-material/MicOutlined'
import {
  Avatar,
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Paper,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { useMemo, useState } from 'react'
import { mesajOkunduIsaretle, mesajSil, mesajlarGetir } from '../api'
import { BosDurum, Yukleniyor } from '../components/Durumlar'
import { goreceliZaman } from '../format'
import { usePolling } from '../hooks'
import type { Mesaj } from '../types'

type Filtre = 'hepsi' | 'okunmamis'

export function Mesajlar() {
  const { veri: mesajlar, yukleniyor, yenile } = usePolling(mesajlarGetir)
  const [arama, setArama] = useState('')
  const [filtre, setFiltre] = useState<Filtre>('hepsi')
  const [seciliMesaj, setSeciliMesaj] = useState<Mesaj | null>(null)

  const haftalikOzet = useMemo(() => {
    if (!mesajlar) return { toplam: 0, okunmamis: 0 }
    const birHaftaOnce = Date.now() - 7 * 24 * 3600_000
    const buHafta = mesajlar.filter((m) => new Date(m.tarih).getTime() > birHaftaOnce)
    return { toplam: buHafta.length, okunmamis: buHafta.filter((m) => !m.okundu).length }
  }, [mesajlar])

  const filtrelenmis = useMemo(() => {
    if (!mesajlar) return []
    return mesajlar
      .filter((m) => (filtre === 'okunmamis' ? !m.okundu : true))
      .filter((m) => `${m.gonderenAdi} ${m.metin}`.toLowerCase().includes(arama.toLowerCase()))
  }, [mesajlar, filtre, arama])

  async function ac(m: Mesaj) {
    setSeciliMesaj(m)
    if (!m.okundu) {
      await mesajOkunduIsaretle(m.id)
      await yenile()
    }
  }

  async function okunmadiYap(id: string) {
    await mesajOkunduIsaretle(id, false)
    setSeciliMesaj(null)
    await yenile()
  }

  async function sil(id: string) {
    await mesajSil(id)
    if (seciliMesaj?.id === id) setSeciliMesaj(null)
    await yenile()
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Paper variant="outlined" sx={{ p: 2, display: 'flex', gap: 3 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">
            Bu hafta
          </Typography>
          <Typography variant="h5">{haftalikOzet.toplam}</Typography>
        </Box>
        <Box>
          <Typography variant="overline" color="text.secondary">
            Okunmamış
          </Typography>
          <Typography variant="h5">{haftalikOzet.okunmamis}</Typography>
        </Box>
      </Paper>

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          placeholder="Ara…"
          value={arama}
          onChange={(e) => setArama(e.target.value)}
          size="small"
          sx={{ flexGrow: 1, minWidth: 200 }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
        />
        <ToggleButtonGroup value={filtre} exclusive onChange={(_, v) => v && setFiltre(v)} size="small">
          <ToggleButton value="hepsi">Hepsi</ToggleButton>
          <ToggleButton value="okunmamis">Okunmamış</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {yukleniyor ? (
        <Yukleniyor />
      ) : filtrelenmis.length === 0 ? (
        <BosDurum baslik="Mesaj bulunamadı" />
      ) : seciliMesaj ? (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Button onClick={() => setSeciliMesaj(null)}>&larr; Listeye dön</Button>
          <Typography variant="h6" sx={{ mt: 2 }}>
            {seciliMesaj.gonderenAdi || 'Sesli mesaj'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {goreceliZaman(seciliMesaj.tarih)}
          </Typography>
          <Typography variant="body1">{seciliMesaj.metin}</Typography>
          <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button onClick={() => okunmadiYap(seciliMesaj.id)}>Okunmadı yap</Button>
            <IconButton aria-label="Sil" onClick={() => sil(seciliMesaj.id)}>
              <DeleteOutlineIcon />
            </IconButton>
          </Box>
        </Paper>
      ) : (
        <List sx={{ bgcolor: 'background.paper', borderRadius: 2, border: 1, borderColor: 'divider' }}>
          {filtrelenmis.map((m) => (
            <ListItemButton key={m.id} onClick={() => ac(m)} sx={{ alignItems: 'flex-start' }}>
              <ListItemAvatar>
                <Avatar sx={{ bgcolor: m.kaynak === 'ses' ? 'primary.main' : 'grey.400' }}>
                  {m.kaynak === 'ses' ? <MicOutlinedIcon fontSize="small" /> : (m.gonderenAdi[0] ?? '?')}
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography sx={{ fontWeight: m.okundu ? 400 : 700 }}>{m.gonderenAdi || 'Sesli mesaj'}</Typography>
                    {!m.okundu && <Chip label="Yeni" size="small" color="primary" />}
                  </Box>
                }
                secondary={`${m.metin.slice(0, 100)} · ${goreceliZaman(m.tarih)}`}
              />
            </ListItemButton>
          ))}
        </List>
      )}
    </Box>
  )
}
