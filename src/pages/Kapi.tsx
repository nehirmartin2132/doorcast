import { Box, Typography } from '@mui/material'
import { duyurularGetir, durumGetir } from '../api'
import { DurumRozeti } from '../components/DurumRozeti'
import { saatFormatla } from '../format'
import { usePolling } from '../hooks'

// Kapı ekranı: Raspberry Pi'deki Chromium kiosk burayı tam ekran açar.
// Dikey yerleşim varsayıldı (CLAUDE.md §4). Ders programı burada ASLA gösterilmez.
export function Kapi() {
  const { veri: durum } = usePolling(durumGetir, 4000)
  const { veri: duyurular } = usePolling(duyurularGetir, 4000)

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        p: 4,
        textAlign: 'center',
        bgcolor: 'background.default',
      }}
    >
      <Typography variant="h4">Kaya Oğuz</Typography>
      <Typography variant="body1" color="text.secondary">
        Mühendislik Binası, Oda 304 · {new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
      </Typography>

      {durum && (
        <Box>
          <DurumRozeti tip={durum.tip} buyuk />
          {durum.not && (
            <Typography variant="h6" sx={{ mt: 2 }}>
              {durum.not}
            </Typography>
          )}
          {durum.bitis && (
            <Typography variant="body2" color="text.secondary">
              {saatFormatla(durum.bitis)}'e kadar
            </Typography>
          )}
        </Box>
      )}

      {duyurular && duyurular.length > 0 && (
        <Box sx={{ maxWidth: 480 }}>
          {duyurular.map((d) => (
            <Typography key={d.id} variant="body1" sx={{ mb: 1 }}>
              {d.metin}
            </Typography>
          ))}
        </Box>
      )}

      <Typography variant="caption" color="text.secondary">
        Yazılı mesaj için /mesaj adresindeki QR'ı okutun · Sesli mesaj için kayıt butonuna basın
      </Typography>
    </Box>
  )
}
