import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { api } from './api'
import { UygulamaCercevesi } from './components/UygulamaCercevesi'
import { Yukleniyor } from './components/Durumlar'
import { Yer } from './components/Yer'
import { Giris, Kurulum } from './pages/Kimlik'
import Mesajlar from './pages/Mesajlar'
import Panel from './pages/Panel'

type Acilis = 'yukleniyor' | 'kurulum' | 'giris' | 'hazir'

// Hesap yoksa kurulum, oturum yoksa giriş, aksi halde hoca sayfaları
function Koruma() {
  const [durum, setDurum] = useState<Acilis>('yukleniyor')

  const kontrol = async () => {
    if (!(await api.hesapVarMi())) return setDurum('kurulum')
    setDurum((await api.oturumVarMi()) ? 'hazir' : 'giris')
  }
  useEffect(() => {
    let iptal = false
    void (async () => {
      const kurulu = await api.hesapVarMi()
      const oturum = kurulu && (await api.oturumVarMi())
      if (!iptal) setDurum(!kurulu ? 'kurulum' : oturum ? 'hazir' : 'giris')
    })()
    return () => {
      iptal = true
    }
  }, [])

  if (durum === 'yukleniyor') return <Yukleniyor />
  if (durum === 'kurulum') return <Kurulum bitti={() => void kontrol()} />
  if (durum === 'giris') return <Navigate to="/giris" replace />
  return <UygulamaCercevesi />
}

export default function App() {
  return (
    <Routes>
      <Route path="/giris" element={<Giris />} />
      <Route path="/mesaj" element={<Yer baslik="Mesaj bırak" not="Öğrenci mesaj formu (girişsiz)." />} />
      <Route path="/kapi" element={<Yer baslik="Kapı ekranı" />} />
      <Route element={<Koruma />}>
        <Route index element={<Panel />} />
        <Route path="takvim" element={<Yer baslik="Takvim" />} />
        <Route path="mesajlar" element={<Mesajlar />} />
        <Route path="ayarlar" element={<Yer baslik="Ayarlar" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
