import { Box, Paper, Typography } from '@mui/material'
import type { ReactNode } from 'react'

// Giriş ve kurulum ekranlarının ortak tasarımı
export function KimlikKabugu({ baslik, aciklama, children }: { baslik: string; aciklama?: string; children: ReactNode }) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2, py: 4 }}>
      <Paper elevation={0} sx={{ p: { xs: 3, sm: 4 }, maxWidth: 400, width: '100%', border: 1, borderColor: 'divider' }}>
        <Typography variant="h6" sx={{ color: 'primary.main', mb: 2 }}>
          doorCast
        </Typography>
        <Typography variant="h5" sx={{ mb: 0.5 }}>
          {baslik}
        </Typography>
        {aciklama && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {aciklama}
          </Typography>
        )}
        {!aciklama && <Box sx={{ mb: 3 }} />}
        {children}
      </Paper>
    </Box>
  )
}
