import { type ReactNode, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { hesapVarMi, oturumAcikMi } from '../api'
import { Yukleniyor } from './Durumlar'

export function GirisKorumasi({ children }: { children: ReactNode }) {
  const [durum, setDurum] = useState<'yukleniyor' | 'kurulum-gerekli' | 'giris-gerekli' | 'acik'>('yukleniyor')

  useEffect(() => {
    async function kontrolEt() {
      if (!(await hesapVarMi())) {
        setDurum('kurulum-gerekli')
        return
      }
      setDurum((await oturumAcikMi()) ? 'acik' : 'giris-gerekli')
    }
    kontrolEt()
  }, [])

  if (durum === 'yukleniyor') return <Yukleniyor />
  if (durum === 'kurulum-gerekli') return <Navigate to="/kurulum" replace />
  if (durum === 'giris-gerekli') return <Navigate to="/giris" replace />
  return <>{children}</>
}
