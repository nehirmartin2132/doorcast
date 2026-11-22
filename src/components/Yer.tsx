import { Container, Typography } from '@mui/material'

// Henüz yazılmamış ekranlar için geçici sayfa
export function Yer({ baslik, not }: { baslik: string; not?: string }) {
  return (
    <Container sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        {baslik}
      </Typography>
      <Typography color="text.secondary">{not ?? 'Bu ekran henüz yapılmadı.'}</Typography>
    </Container>
  )
}
