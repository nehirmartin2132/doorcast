import { Box } from '@mui/material'
import { DURUM_ETIKET, DURUM_RENK } from '../theme'
import type { DurumTip } from '../types'

export function DurumRozeti({ tip }: { tip: DurumTip }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1,
        px: 1.5,
        py: 0.5,
        borderRadius: 99,
        bgcolor: DURUM_RENK[tip],
        color: '#fff',
        fontWeight: 600,
        fontSize: 14,
      }}
    >
      <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#fff' }} />
      {DURUM_ETIKET[tip]}
    </Box>
  )
}
