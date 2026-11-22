import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import DeleteIcon from '@mui/icons-material/DeleteOutlineOutlined'
import MicIcon from '@mui/icons-material/MicNone'
import EditIcon from '@mui/icons-material/EditOutlined'
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, List, ListItemButton,
  ListItemText, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery, useTheme,
} from '@mui/material'
import { useState } from 'react'
import { api } from '../api'
import { BosDurum, Yukleniyor } from '../components/Durumlar'
import { Kart } from '../components/Kart'
import { goreceZaman, tarihKisa, saat } from '../format'
import { usePolling } from '../hooks'
import type { Mesaj } from '../types'

type Filtre = 'tumu' | 'okunmamis' | 'ses' | 'form'

const ad = (m: Mesaj) => m.gonderenAdi || 'Sesli mesaj'
const KAYNAK = (m: Mesaj) => (m.kaynak === 'ses' ? <MicIcon fontSize="small" /> : <EditIcon fontSize="small" />)

function Ozet({ liste }: { liste: Mesaj[] }) {
  const [simdi] = useState(() => Date.now())
  const hafta = liste.filter((m) => simdi - new Date(m.tarih).getTime() < 7 * 864e5)
  const ogeler = [
    ['Bu hafta', hafta.length],
    ['Okunmamış', liste.filter((m) => !m.okundu).length],
    ['Sesli', hafta.filter((m) => m.kaynak === 'ses').length],
    ['Yazılı', hafta.filter((m) => m.kaynak === 'form').length],
  ] as const
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1.5 }}>
      {ogeler.map(([e, n]) => (
        <Kart key={e}>
          <Typography variant="h5">{n}</Typography>
          <Typography color="text.secondary" sx={{ fontSize: 13 }}>{e}</Typography>
        </Kart>
      ))}
    </Box>
  )
}

function Detay({ m, geri, okunduDegistir, sil }: { m: Mesaj; geri?: () => void; okunduDegistir: () => void; sil: () => void }) {
  return (
    <Kart>
      <Stack spacing={2}>
        {geri && <Button startIcon={<ArrowBackIcon />} onClick={geri} sx={{ alignSelf: 'flex-start' }}>Mesajlar</Button>}
        <Box>
          <Typography variant="h5">{ad(m)}</Typography>
          <Typography color="text.secondary" sx={{ fontSize: 14 }}>
            {m.kaynak === 'ses' ? 'Sesli mesaj' : 'Yazılı mesaj'} · {tarihKisa(m.tarih)} {saat(m.tarih)}
          </Typography>
        </Box>
        {m.ceviriDurumu === 'bekliyor' && <Alert severity="info">Ses yazıya çevriliyor.</Alert>}
        {m.ceviriDurumu === 'hata' && <Alert severity="error">Ses yazıya çevrilemedi, yeniden denenecek.</Alert>}
        <Typography sx={{ whiteSpace: 'pre-wrap' }}>{m.metin || '—'}</Typography>
        <Stack direction="row" spacing={1}>
          <Button onClick={okunduDegistir}>{m.okundu ? 'Okunmadı yap' : 'Okundu yap'}</Button>
          <Button color="error" startIcon={<DeleteIcon />} onClick={sil}>Sil</Button>
        </Stack>
        <Typography color="text.secondary" sx={{ fontSize: 13 }}>
          Yanıt sistemden verilmez; gerekirse öğrenciyle kendiniz iletişime geçin.
        </Typography>
      </Stack>
    </Kart>
  )
}

export default function Mesajlar() {
  const tema = useTheme()
  const mobil = useMediaQuery(tema.breakpoints.down('md'))
  const { veri, yenile } = usePolling(api.mesajlar)
  const [arama, setArama] = useState('')
  const [filtre, setFiltre] = useState<Filtre>('tumu')
  const [seciliId, setSeciliId] = useState<string | null>(null)
  const [silinecek, setSilinecek] = useState<Mesaj | null>(null)

  if (!veri) return <Yukleniyor />

  const q = arama.trim().toLocaleLowerCase('tr')
  const liste = veri.filter((m) => {
    if (filtre === 'okunmamis' && m.okundu) return false
    if (filtre === 'ses' && m.kaynak !== 'ses') return false
    if (filtre === 'form' && m.kaynak !== 'form') return false
    return !q || `${m.gonderenAdi} ${m.metin}`.toLocaleLowerCase('tr').includes(q)
  })
  const secili = veri.find((m) => m.id === seciliId) ?? null

  const ac = async (m: Mesaj) => {
    setSeciliId(m.id)
    if (!m.okundu) {
      await api.mesajOkundu(m.id, true)
      yenile()
    }
  }
  const okunduDegistir = async () => {
    if (!secili) return
    await api.mesajOkundu(secili.id, !secili.okundu)
    yenile()
  }
  const sil = async () => {
    if (silinecek) await api.mesajSil(silinecek.id)
    if (silinecek?.id === seciliId) setSeciliId(null)
    setSilinecek(null)
    yenile()
  }

  const detay = secili && (
    <Detay m={secili} geri={mobil ? () => setSeciliId(null) : undefined} okunduDegistir={okunduDegistir} sil={() => setSilinecek(secili)} />
  )

  const liste_ = (
    <Stack spacing={2}>
      <TextField size="small" placeholder="Ara (ad veya mesaj)" value={arama} onChange={(e) => setArama(e.target.value)} />
      <ToggleButtonGroup exclusive size="small" value={filtre} onChange={(_, v: Filtre | null) => v && setFiltre(v)}>
        <ToggleButton value="tumu">Tümü</ToggleButton>
        <ToggleButton value="okunmamis">Okunmamış</ToggleButton>
        <ToggleButton value="ses">Ses</ToggleButton>
        <ToggleButton value="form">Yazılı</ToggleButton>
      </ToggleButtonGroup>
      <Kart>
        {liste.length === 0 ? (
          <BosDurum baslik="Mesaj yok" aciklama={veri.length ? 'Aramaya uygun mesaj bulunamadı.' : 'Kapıdan veya formdan gelen mesajlar burada görünür.'} />
        ) : (
          <List disablePadding>
            {liste.map((m) => (
              <ListItemButton key={m.id} selected={m.id === seciliId} onClick={() => void ac(m)} sx={{ borderRadius: 2 }}>
                <Box sx={{ mr: 1.5, color: 'text.secondary', display: 'flex' }}>{KAYNAK(m)}</Box>
                <ListItemText
                  primary={ad(m)}
                  secondary={`${m.metin.slice(0, 60)}${m.metin.length > 60 ? '…' : ''}`}
                  slotProps={{ primary: { sx: { fontWeight: m.okundu ? 400 : 700 } } }}
                />
                <Stack spacing={0.5} sx={{ alignItems: "flex-end" }}>
                  <Typography color="text.secondary" sx={{ fontSize: 12 }}>{goreceZaman(m.tarih)}</Typography>
                  {!m.okundu && <Chip size="small" color="primary" label="Yeni" />}
                </Stack>
              </ListItemButton>
            ))}
          </List>
        )}
      </Kart>
    </Stack>
  )

  return (
    <Stack spacing={3}>
      <Typography variant="h4">Mesajlar</Typography>
      {!(mobil && secili) && <Ozet liste={veri} />}
      {mobil ? (
        secili ? detay : liste_
      ) : (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: '380px 1fr', alignItems: 'start' }}>
          {liste_}
          {detay ?? <Kart><BosDurum baslik="Bir mesaj seçin" /></Kart>}
        </Box>
      )}
      <Dialog open={!!silinecek} onClose={() => setSilinecek(null)}>
        <DialogTitle>Mesaj silinsin mi?</DialogTitle>
        <DialogContent>{silinecek && ad(silinecek)} · bu işlem geri alınamaz.</DialogContent>
        <DialogActions>
          <Button onClick={() => setSilinecek(null)}>Vazgeç</Button>
          <Button color="error" onClick={sil}>Sil</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
