import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { GirisKorumasi } from './components/GirisKorumasi'
import { KimlikYonlendirme } from './components/KimlikYonlendirme'
import { UygulamaCercevesi } from './components/UygulamaCercevesi'
import { Ayarlar } from './pages/Ayarlar'
import { Giris } from './pages/Kimlik/Giris'
import { Kurulum } from './pages/Kimlik/Kurulum'
import { Kapi } from './pages/Kapi'
import { Mesajlar } from './pages/Mesajlar'
import { MesajFormu } from './pages/MesajFormu'
import { Panel } from './pages/Panel'
import { Takvim } from './pages/Takvim'

function HocaSayfasi({ children }: { children: React.ReactNode }) {
  return (
    <GirisKorumasi>
      <UygulamaCercevesi>{children}</UygulamaCercevesi>
    </GirisKorumasi>
  )
}

export default function App() {
  return (
    <BrowserRouter basename="/koguz/doorcast">
      <Routes>
        <Route
          path="/kurulum"
          element={
            <KimlikYonlendirme ekran="kurulum">
              <Kurulum />
            </KimlikYonlendirme>
          }
        />
        <Route
          path="/giris"
          element={
            <KimlikYonlendirme ekran="giris">
              <Giris />
            </KimlikYonlendirme>
          }
        />
        <Route path="/mesaj" element={<MesajFormu />} />
        <Route path="/kapi" element={<Kapi />} />
        <Route
          path="/"
          element={
            <HocaSayfasi>
              <Panel />
            </HocaSayfasi>
          }
        />
        <Route
          path="/takvim"
          element={
            <HocaSayfasi>
              <Takvim />
            </HocaSayfasi>
          }
        />
        <Route
          path="/mesajlar"
          element={
            <HocaSayfasi>
              <Mesajlar />
            </HocaSayfasi>
          }
        />
        <Route
          path="/ayarlar"
          element={
            <HocaSayfasi>
              <Ayarlar />
            </HocaSayfasi>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
