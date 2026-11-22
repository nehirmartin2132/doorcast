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
  Container,
  Paper,
  Toolbar,
  Typography,
} from '@mui/material'
import { type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { cikisYap } from '../api'

const SEKMELER = [
  { yol: '/', etiket: 'Panel', ikon: <AnnouncementOutlinedIcon /> },
  { yol: '/takvim', etiket: 'Takvim', ikon: <CalendarMonthOutlinedIcon /> },
  { yol: '/mesajlar', etiket: 'Mesajlar', ikon: <MailOutlineIcon /> },
  { yol: '/ayarlar', etiket: 'Ayarlar', ikon: <SettingsOutlinedIcon /> },
]

export function UygulamaCercevesi({ children }: { children: ReactNode }) {
  const konum = useLocation()
  const yonlendir = useNavigate()
  const aktifYol = SEKMELER.find((s) => s.yol === konum.pathname)?.yol ?? false

  async function cikis() {
    await cikisYap()
    yonlendir('/giris')
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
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
