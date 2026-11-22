import { Box, CircularProgress, Skeleton, Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'

export function BosDurum({ baslik, aciklama, eylem }: { baslik: string; aciklama?: string; eylem?: ReactNode }) {
  return (
    <Stack spacing={1} sx={{ py: 6, textAlign: "center", alignItems: "center" }}>
      <Typography variant="h6">{baslik}</Typography>
      {aciklama && <Typography color="text.secondary">{aciklama}</Typography>}
      {eylem}
    </Stack>
  )
}

export function Yukleniyor() {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
      <CircularProgress size={28} />
    </Box>
  )
}

export function KartIskeleti() {
  return <Skeleton variant="rounded" height={120} />
}
