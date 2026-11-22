import { Box, Paper, Typography } from '@mui/material'
import type { ReactNode } from 'react'

export function Kart({ baslik, children, aksiyon }: { baslik?: string; children: ReactNode; aksiyon?: ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, borderColor: 'divider' }}>
      {(baslik || aksiyon) && (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
          {baslik && <Typography variant="h6">{baslik}</Typography>}
          {aksiyon}
        </Box>
      )}
      {children}
    </Paper>
  )
}
