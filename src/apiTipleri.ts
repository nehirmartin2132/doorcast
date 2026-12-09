import type { Ayarlar, Durum, Duyuru, Mesaj, TakvimDurumu, TakvimLink } from './types'

// Sunucudan (ya da sahte sürümden) gelen hata. `durum` HTTP kodudur
// (403 = mesaj alma kapalı, 429 = çok fazla deneme gibi).
export class ApiHatasi extends Error {
  durum?: number
  alan?: 'eposta' | 'sifre' | 'mevcut'
  constructor(mesaj: string, durum?: number, alan?: ApiHatasi['alan']) {
    super(mesaj)
    this.durum = durum
    this.alan = alan
  }
}

export interface GirisSonucu {
  basarili: boolean
  alan?: 'eposta' | 'sifre'
  hata?: string
  cokDeneme?: boolean
}

// Hem gerçek (PHP) hem sahte sürüm bu arayüzü uygular; ekranlar fark etmez.
export interface ApiSurumu {
  // Hesap / kimlik doğrulama
  hesapVarMi(): Promise<boolean>
  oturumAcikMi(): Promise<boolean>
  kurulumYap(eposta: string, sifre: string): Promise<void>
  girisYap(eposta: string, sifre: string): Promise<GirisSonucu>
  cikisYap(): Promise<void>
  hesapEpostasi(): Promise<string>
  sifreDegistir(mevcutSifre: string, yeniSifre: string): Promise<void>

  // Durum
  durumGetir(): Promise<Durum>
  durumGuncelle(durum: Durum): Promise<Durum>

  // Duyurular
  duyurularGetir(): Promise<Duyuru[]>
  duyuruEkle(metin: string, bitis: string): Promise<Duyuru>
  duyuruGuncelle(id: string, metin: string, bitis: string): Promise<Duyuru>
  duyuruSil(id: string): Promise<void>

  // Mesajlar
  mesajlarGetir(): Promise<Mesaj[]>
  mesajOkunduIsaretle(id: string, okundu?: boolean): Promise<void>
  mesajSil(id: string): Promise<void>
  mesajGonder(gonderenAdi: string, metin: string): Promise<void>

  // Ayarlar
  ayarlarGetir(): Promise<Ayarlar>
  ayarlarGuncelle(ayarlar: Ayarlar): Promise<Ayarlar>

  // Takvim
  takvimGetir(): Promise<TakvimDurumu>
  takvimLinkEkle(etiket: string, link: string): Promise<TakvimLink>
  takvimLinkGuncelle(id: string, etiket: string, link: string): Promise<TakvimLink>
  takvimLinkSil(id: string): Promise<void>
}
