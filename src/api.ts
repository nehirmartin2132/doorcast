import { gercekApi } from './apiGercek'
import { sahteApi } from './apiSahte'
import type { ApiSurumu } from './apiTipleri'

export { ApiHatasi } from './apiTipleri'
export type { GirisSonucu } from './apiTipleri'

// Backend ile konuşan TEK katman. Tüm ekranlar sadece bu dosyadaki
// fonksiyonları çağırır, hiçbir ekran doğrudan fetch yazmaz.
//
// Varsayılan olarak SAHTE veri kullanılır (PHP çalıştırmadan geliştirme için).
// Gerçek PHP backend'e bağlanmak için VITE_SAHTE_API=0 verilir. En güvenlisi proje klasöründe
// .env.local dosyası oluşturup içine  VITE_SAHTE_API=0  yazmaktır (repoya girmez).
// Üretim derlemesi (.env.production) gerçek backend'i kullanır.
export const SAHTE_MOD = __SAHTE_API__ // vite.config.ts'te kırpılıp sabit olarak verilir

const api: ApiSurumu = SAHTE_MOD ? sahteApi : gercekApi

export const hesapVarMi = api.hesapVarMi
export const oturumAcikMi = api.oturumAcikMi
export const kurulumYap = api.kurulumYap
export const girisYap = api.girisYap
export const cikisYap = api.cikisYap
export const hesapEpostasi = api.hesapEpostasi
export const sifreDegistir = api.sifreDegistir

export const durumGetir = api.durumGetir
export const durumGuncelle = api.durumGuncelle

export const duyurularGetir = api.duyurularGetir
export const duyuruEkle = api.duyuruEkle
export const duyuruGuncelle = api.duyuruGuncelle
export const duyuruSil = api.duyuruSil

export const mesajlarGetir = api.mesajlarGetir
export const mesajOkunduIsaretle = api.mesajOkunduIsaretle
export const mesajSil = api.mesajSil
export const mesajGonder = api.mesajGonder

export const ayarlarGetir = api.ayarlarGetir
export const ayarlarGuncelle = api.ayarlarGuncelle

export const takvimGetir = api.takvimGetir
export const takvimLinkEkle = api.takvimLinkEkle
export const takvimLinkGuncelle = api.takvimLinkGuncelle
export const takvimLinkSil = api.takvimLinkSil
