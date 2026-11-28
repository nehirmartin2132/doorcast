import { Box, CircularProgress, Typography } from '@mui/material'

export function Yukleniyor() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
      <CircularProgress size={28} />
    </Box>
  )
}

export function BosDurum({ baslik, aciklama }: { baslik: string; aciklama?: string }) {
  return (
    <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
        {baslik}
      </Typography>
      {aciklama && (
        <Typography variant="body2" sx={{ mt: 0.5 }}>
          {aciklama}
        </Typography>
      )}
    </Box>
  )
}
