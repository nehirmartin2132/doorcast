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

type Filtre = 'hepsi' | 'okunmamis' | 'ses' | 'form'

export function Mesajlar() {
  const { veri: mesajlar, yukleniyor, yenile } = usePolling(mesajlarGetir)
  const [arama, setArama] = useState('')
  const [filtre, setFiltre] = useState<Filtre>('hepsi')
  const [seciliMesaj, setSeciliMesaj] = useState<Mesaj | null>(null)

  const haftalikOzet = useMemo(() => {
    if (!mesajlar) return { toplam: 0, okunmamis: 0, sesli: 0, yazili: 0 }
    const birHaftaOnce = Date.now() - 7 * 24 * 3600_000
    const buHafta = mesajlar.filter((m) => new Date(m.tarih).getTime() > birHaftaOnce)
    return {
      toplam: buHafta.length,
      okunmamis: buHafta.filter((m) => !m.okundu).length,
      sesli: buHafta.filter((m) => m.kaynak === 'ses').length,
      yazili: buHafta.filter((m) => m.kaynak === 'form').length,
    }
  }, [mesajlar])

  const filtrelenmis = useMemo(() => {
    if (!mesajlar) return []
    return mesajlar
      .filter((m) => (filtre === 'okunmamis' ? !m.okundu : true))
      .filter((m) => (filtre === 'ses' || filtre === 'form' ? m.kaynak === filtre : true))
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
      <Paper variant="outlined" sx={{ p: 2, display: 'flex', gap: { xs: 2, sm: 4 }, flexWrap: 'wrap' }}>
        {[
          ['Bu hafta', haftalikOzet.toplam],
          ['Okunmamış', haftalikOzet.okunmamis],
          ['Sesli', haftalikOzet.sesli],
          ['Yazılı', haftalikOzet.yazili],
        ].map(([etiket, sayi]) => (
          <Box key={etiket}>
            <Typography variant="overline" color="text.secondary">
              {etiket}
            </Typography>
            <Typography variant="h5">{sayi}</Typography>
          </Box>
        ))}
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
        <ToggleButtonGroup
          value={filtre}
          exclusive
          onChange={(_, v) => v && setFiltre(v)}
          size="small"
          sx={{ width: { xs: '100%', sm: 'auto' }, '& .MuiToggleButton-root': { flex: { xs: 1, sm: 'none' }, px: { xs: 1, sm: 2 } } }}
        >
          <ToggleButton value="hepsi">Hepsi</ToggleButton>
          <ToggleButton value="okunmamis">Okunmamış</ToggleButton>
          <ToggleButton value="ses">Sesli</ToggleButton>
          <ToggleButton value="form">Yazılı</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {yukleniyor ? (
        <Yukleniyor />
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
      ) : filtrelenmis.length === 0 ? (
        <BosDurum baslik="Mesaj bulunamadı" />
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
