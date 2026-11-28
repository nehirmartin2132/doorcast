import AnnouncementOutlinedIcon from '@mui/icons-material/AnnouncementOutlined'
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined'
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined'
import MailOutlineIcon from '@mui/icons-material/MailOutlineOutlined'
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined'
import {
  AppBar,
  Avatar,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  Chip,
  Container,
  IconButton,
  Paper,
  Toolbar,
  Typography,
} from '@mui/material'
import { type ReactNode, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { cikisYap, SAHTE_MOD } from '../api'
import { pwaEtkinlestir } from '../pwa'
import { MesajBildirimi } from './MesajBildirimi'

const SEKMELER = [
  { yol: '/', etiket: 'Panel', ikon: <AnnouncementOutlinedIcon /> },
  { yol: '/takvim', etiket: 'Takvim', ikon: <CalendarMonthOutlinedIcon /> },
  { yol: '/mesajlar', etiket: 'Mesajlar', ikon: <MailOutlineIcon /> },
  { yol: '/ayarlar', etiket: 'Ayarlar', ikon: <SettingsOutlinedIcon /> },
]

export function UygulamaCercevesi({ children }: { children: ReactNode }) {
  const konum = useLocation()
  const yonlendir = useNavigate()
  useEffect(() => pwaEtkinlestir(), [])

  const aktifYol = SEKMELER.find((s) => s.yol === konum.pathname)?.yol ?? false

  async function cikis() {
    await cikisYap()
    yonlendir('/giris')
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <MesajBildirimi />
      {/* Telefon: alt menü var, üstte ince çubuk logo ve çıkış düğmesi içindir */}
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{ display: { xs: 'block', sm: 'none' }, borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
      >
        <Toolbar variant="dense" sx={{ gap: 1.5, minHeight: 48 }}>
          <Avatar sx={{ bgcolor: 'primary.main', width: 28, height: 28, fontWeight: 700, fontSize: 14 }}>d</Avatar>
          <Typography variant="subtitle1" sx={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, flexGrow: 1 }}>
            doorCast
          </Typography>
          {SAHTE_MOD && <Chip label="Sahte veri" size="small" variant="outlined" />}
          <IconButton aria-label="Çıkış yap" edge="end" onClick={cikis}>
            <LogoutOutlinedIcon />
          </IconButton>
        </Toolbar>
      </AppBar>
      <AppBar
        position="static"
        color="transparent"
        elevation={0}
        sx={{ display: { xs: 'none', sm: 'block' }, borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
      >
        <Toolbar sx={{ gap: 3 }}>
          <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32, fontWeight: 700 }}>d</Avatar>
          <Typography variant="h6" sx={{ mr: 2 }}>
            doorCast
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexGrow: 1 }}>
            {SEKMELER.map((s) => (
              <Button
                key={s.yol}
                onClick={() => yonlendir(s.yol)}
                color={aktifYol === s.yol ? 'primary' : 'inherit'}
                sx={{ fontWeight: aktifYol === s.yol ? 700 : 500 }}
              >
                {s.etiket}
              </Button>
            ))}
          </Box>
          {SAHTE_MOD && <Chip label="Sahte veri" size="small" variant="outlined" title="PHP'ye bağlı değil, veri tarayıcıda tutuluyor" />}
          <Button onClick={cikis} startIcon={<LogoutOutlinedIcon />} color="inherit">
            Çıkış yap
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ flexGrow: 1, py: { xs: 2, sm: 4 }, pb: { xs: 9, sm: 4 } }}>
        {children}
      </Container>

      <Paper
        elevation={3}
        sx={{ display: { xs: 'block', sm: 'none' }, position: 'fixed', bottom: 0, left: 0, right: 0 }}
      >
        <BottomNavigation
          value={aktifYol}
          onChange={(_, yeniYol) => yonlendir(yeniYol)}
          showLabels
        >
          {SEKMELER.map((s) => (
            <BottomNavigationAction key={s.yol} label={s.etiket} value={s.yol} icon={s.ikon} />
          ))}
        </BottomNavigation>
      </Paper>
    </Box>
  )
}
