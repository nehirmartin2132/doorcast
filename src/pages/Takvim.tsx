import { Box, Button, Card, CardContent, Chip, TextField, Typography } from '@mui/material'
import { BosDurum } from '../components/Durumlar'

// Google Takvim eşitlemesi henüz bağlanmadı (Pi servisi + PHP ucu gerekiyor,
// bkz. CLAUDE.md §5). Şimdilik sadece iCal linkini girme arayüzü var.
export function Takvim() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Card variant="outlined">
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="overline" color="text.secondary">
              Google Takvim
            </Typography>
            <Chip label="Bağlı değil" size="small" />
          </Box>
          <TextField label="iCal (gizli adres) linki" placeholder="https://calendar.google.com/calendar/ical/..." fullWidth />
          <Button variant="contained" sx={{ alignSelf: 'flex-start' }} disabled>
            Bağla
          </Button>
          <Typography variant="body2" color="text.secondary">
            Takvim eşitlemesi Pi servisi hazır olunca aktif olacak.
          </Typography>
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent>
          <Typography variant="overline" color="text.secondary">
            Bu haftanın etkinlikleri
          </Typography>
          <BosDurum baslik="Takvim henüz bağlı değil" />
        </CardContent>
      </Card>
    </Box>
  )
}
