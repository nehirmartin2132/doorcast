import { Box, Typography } from '@mui/material'
import { DURUM_METIN, DURUM_RENK, type DurumTipi } from '../types'

export function DurumRozeti({ tip, buyuk = false }: { tip: DurumTipi; buyuk?: boolean }) {
  const renk = DURUM_RENK[tip]
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1,
        px: buyuk ? 2.5 : 1.5,
        py: buyuk ? 1.25 : 0.5,
        borderRadius: 999,
        bgcolor: `${renk}1A`,
      }}
    >
      <Box sx={{ width: buyuk ? 12 : 8, height: buyuk ? 12 : 8, borderRadius: '50%', bgcolor: renk }} />
      <Typography sx={{ color: renk, fontWeight: 600 }} variant={buyuk ? 'h5' : 'body2'}>
        {DURUM_METIN[tip]}
      </Typography>
    </Box>
  )
}
