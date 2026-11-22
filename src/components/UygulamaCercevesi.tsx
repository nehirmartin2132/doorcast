import DashboardIcon from '@mui/icons-material/DashboardOutlined'
import CalendarIcon from '@mui/icons-material/CalendarMonthOutlined'
import MessageIcon from '@mui/icons-material/ChatBubbleOutlineOutlined'
import SettingsIcon from '@mui/icons-material/SettingsOutlined'
import { AppBar, BottomNavigation, BottomNavigationAction, Box, Button, Container, Paper, Toolbar, Typography, useMediaQuery, useTheme } from '@mui/material'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'

const MENU = [
  { yol: '/', etiket: 'Panel', ikon: <DashboardIcon /> },
  { yol: '/takvim', etiket: 'Takvim', ikon: <CalendarIcon /> },
  { yol: '/mesajlar', etiket: 'Mesajlar', ikon: <MessageIcon /> },
  { yol: '/ayarlar', etiket: 'Ayarlar', ikon: <SettingsIcon /> },
]

// Masaüstünde üst menü, telefonda alt menü
export function UygulamaCercevesi() {
  const tema = useTheme()
  const mobil = useMediaQuery(tema.breakpoints.down('md'))
  const { pathname } = useLocation()
  const nav = useNavigate()
  const aktif = MENU.findIndex((m) => m.yol === pathname)

  const cikis = async () => {
    await api.cikis()
    nav('/giris')
  }

  return (
    <Box sx={{ minHeight: '100vh', pb: mobil ? 9 : 0 }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar sx={{ gap: 2 }}>
          <Typography variant="h6" sx={{ color: 'primary.main', mr: 2 }}>
            doorCast
          </Typography>
          {!mobil &&
            MENU.map((m) => (
              <Button key={m.yol} component={Link} to={m.yol} color={m.yol === pathname ? 'primary' : 'inherit'} startIcon={m.ikon}>
                {m.etiket}
              </Button>
            ))}
          <Box sx={{ flex: 1 }} />
          <Button color="inherit" onClick={cikis}>
            Çıkış
          </Button>
        </Toolbar>
      </AppBar>
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Outlet />
      </Container>
      {mobil && (
        <Paper sx={{ position: 'fixed', bottom: 0, left: 0, right: 0 }} elevation={3}>
          <BottomNavigation showLabels value={aktif === -1 ? false : aktif}>
            {MENU.map((m) => (
              <BottomNavigationAction key={m.yol} component={Link} to={m.yol} label={m.etiket} icon={m.ikon} />
            ))}
          </BottomNavigation>
        </Paper>
      )}
    </Box>
  )
}
