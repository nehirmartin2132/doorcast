import { createTheme } from '@mui/material/styles'
import type { DurumTip } from './types'

export const DURUM_RENK: Record<DurumTip, string> = {
  musait: '#1F6B4A',
  mesgul: '#9A5B0F',
  derste: '#1F3557',
  yok: '#4A5763',
}

export const DURUM_ETIKET: Record<DurumTip, string> = {
  musait: 'Müsait',
  mesgul: 'Meşgul',
  derste: 'Derste',
  yok: 'Ofiste değil',
}

const baslikFont = '"Sora", "Plus Jakarta Sans", sans-serif'
const metinFont = '"Plus Jakarta Sans", system-ui, sans-serif'

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#14B8A6', contrastText: '#06302B' },
    background: { default: '#F2F5F6', paper: '#FFFFFF' },
    text: { primary: '#14232B', secondary: '#4A5763' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: metinFont,
    h1: { fontFamily: baslikFont, fontWeight: 700 },
    h2: { fontFamily: baslikFont, fontWeight: 700 },
    h3: { fontFamily: baslikFont, fontWeight: 700 },
    h4: { fontFamily: baslikFont, fontWeight: 700 },
    h5: { fontFamily: baslikFont, fontWeight: 600 },
    h6: { fontFamily: baslikFont, fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiButton: { defaultProps: { disableElevation: true } },
  },
})
