import { type ReactNode, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { hesapVarMi, oturumAcikMi } from '../api'
import { Yukleniyor } from './Durumlar'

// /giris ve /kurulum için doğru ekranı seçer:
//   hesap yok            → kurulum ekranı (giriş açılmaz)
//   hesap var            → giriş ekranı (kurulum bir daha açılmaz)
//   zaten giriş yapılmış → panel
export function KimlikYonlendirme({ ekran, children }: { ekran: 'giris' | 'kurulum'; children: ReactNode }) {
  const [hedef, setHedef] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    let iptal = false
    async function kontrolEt() {
      const hesapVar = await hesapVarMi()
      let yeni: string | null = null
      if (ekran === 'giris' && !hesapVar) yeni = '/kurulum'
      else if (ekran === 'kurulum' && hesapVar) yeni = '/giris'
      else if (ekran === 'giris' && (await oturumAcikMi())) yeni = '/'
      if (!iptal) setHedef(yeni)
    }
    kontrolEt()
    return () => {
      iptal = true
    }
  }, [ekran])

  if (hedef === undefined) return <Yukleniyor />
  if (hedef) return <Navigate to={hedef} replace />
  return <>{children}</>
}
