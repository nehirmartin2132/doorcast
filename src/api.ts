import type { Ayarlar, Durum, Duyuru, Hesap, Mesaj } from './types'

// Backend'le konuşan TEK katman. Şimdilik PHP yok, tüm veri tarayıcının
// localStorage'ında sahte olarak tutulur. Ekranlar sadece bu dosyadaki
// fonksiyonları çağırır; PHP hazır olunca burası fetch('/koguz/doorcast/api/...')
// ile değiştirilecek, dışarıdan hiçbir ekranın değişmesi gerekmeyecek.

const ANAHTAR = {
  hesap: 'doorcast_hesap',
  oturum: 'doorcast_oturum',
  durum: 'doorcast_durum',
  duyurular: 'doorcast_duyurular',
  mesajlar: 'doorcast_mesajlar',
  ayarlar: 'doorcast_ayarlar',
  sifre: 'doorcast_sifre',
} as const

function gecikme<T>(deger: T, ms = 300): Promise<T> {
  return new Promise((cozul) => setTimeout(() => cozul(deger), ms))
}

function oku<T>(anahtar: string): T | null {
  const ham = localStorage.getItem(anahtar)
  if (!ham) return null
  try {
    return JSON.parse(ham) as T
  } catch {
    return null
  }
}

function yaz<T>(anahtar: string, deger: T): void {
  localStorage.setItem(anahtar, JSON.stringify(deger))
}

function id(): string {
  return Math.random().toString(36).slice(2, 10)
}

// ---- Hesap / kimlik doğrulama ----

export async function hesapVarMi(): Promise<boolean> {
  return gecikme(oku<Hesap>(ANAHTAR.hesap) !== null)
}

export async function kurulumYap(eposta: string, sifre: string): Promise<void> {
  if (oku<Hesap>(ANAHTAR.hesap)) {
    throw new Error('Hesap zaten var')
  }
  yaz<Hesap>(ANAHTAR.hesap, { eposta })
  // Gerçek backend'de şifre hash'lenip (password_hash) saklanır; burada
  // sahte olduğu için düz metin olarak tutuluyor.
  localStorage.setItem(ANAHTAR.sifre, sifre)
  localStorage.setItem(ANAHTAR.oturum, '1')
  tohumVeriYukle()
  return gecikme(undefined)
}

export async function girisYap(
  eposta: string,
  sifre: string,
): Promise<{ basarili: boolean; alan?: 'eposta' | 'sifre'; hata?: string }> {
  const hesap = oku<Hesap>(ANAHTAR.hesap)
  if (!hesap || hesap.eposta !== eposta) {
    return gecikme({ basarili: false, alan: 'eposta' as const, hata: 'Bu e-posta ile kayıtlı hesap yok' })
  }
  const kayitliSifre = localStorage.getItem(ANAHTAR.sifre)
  if (kayitliSifre !== sifre) {
    return gecikme({ basarili: false, alan: 'sifre' as const, hata: 'Şifre yanlış' })
  }
  localStorage.setItem(ANAHTAR.oturum, '1')
  return gecikme({ basarili: true })
}

export async function cikisYap(): Promise<void> {
  localStorage.removeItem(ANAHTAR.oturum)
  return gecikme(undefined)
}

export async function oturumAcikMi(): Promise<boolean> {
  return gecikme(localStorage.getItem(ANAHTAR.oturum) !== null)
}

// ---- Durum ----

export async function durumGetir(): Promise<Durum> {
  const varsayilan: Durum = { tip: 'musait', kaynak: 'elle' }
  return gecikme(oku<Durum>(ANAHTAR.durum) ?? varsayilan)
}

export async function durumGuncelle(durum: Durum): Promise<Durum> {
  yaz(ANAHTAR.durum, durum)
  return gecikme(durum)
}

// ---- Duyurular ----

export async function duyurularGetir(): Promise<Duyuru[]> {
  const liste = oku<Duyuru[]>(ANAHTAR.duyurular) ?? []
  const simdi = Date.now()
  const gecerli = liste.filter((d) => new Date(d.bitis).getTime() > simdi)
  if (gecerli.length !== liste.length) yaz(ANAHTAR.duyurular, gecerli)
  return gecikme(gecerli)
}

export async function duyuruEkle(metin: string, bitis: string): Promise<Duyuru> {
  const yeni: Duyuru = { id: id(), metin, bitis }
  const liste = oku<Duyuru[]>(ANAHTAR.duyurular) ?? []
  yaz(ANAHTAR.duyurular, [yeni, ...liste])
  return gecikme(yeni)
}

export async function duyuruSil(duyuruId: string): Promise<void> {
  const liste = oku<Duyuru[]>(ANAHTAR.duyurular) ?? []
  yaz(ANAHTAR.duyurular, liste.filter((d) => d.id !== duyuruId))
  return gecikme(undefined)
}

// ---- Mesajlar ----

export async function mesajlarGetir(): Promise<Mesaj[]> {
  const liste = oku<Mesaj[]>(ANAHTAR.mesajlar) ?? []
  return gecikme([...liste].sort((a, b) => b.tarih.localeCompare(a.tarih)))
}

export async function mesajOkunduIsaretle(mesajId: string): Promise<void> {
  const liste = oku<Mesaj[]>(ANAHTAR.mesajlar) ?? []
  yaz(
    ANAHTAR.mesajlar,
    liste.map((m) => (m.id === mesajId ? { ...m, okundu: true } : m)),
  )
  return gecikme(undefined)
}

export async function mesajSil(mesajId: string): Promise<void> {
  const liste = oku<Mesaj[]>(ANAHTAR.mesajlar) ?? []
  yaz(ANAHTAR.mesajlar, liste.filter((m) => m.id !== mesajId))
  return gecikme(undefined)
}

export async function mesajGonder(gonderenAdi: string, metin: string): Promise<Mesaj> {
  const yeni: Mesaj = {
    id: id(),
    kaynak: 'form',
    gonderenAdi,
    metin,
    tarih: new Date().toISOString(),
    okundu: false,
  }
  const liste = oku<Mesaj[]>(ANAHTAR.mesajlar) ?? []
  yaz(ANAHTAR.mesajlar, [yeni, ...liste])
  return gecikme(yeni)
}

// ---- Ayarlar ----

const VARSAYILAN_AYARLAR: Ayarlar = {
  ad: 'Kaya Oğuz',
  unvan: 'Dr. Öğr. Üyesi',
  ofis: 'Mühendislik Binası, Oda 304',
  otomatikDurum: true,
  mesajAlma: true,
  sesliMesaj: true,
  saklamaGunu: 14,
  duyuruSuresi: 4,
}

export async function ayarlarGetir(): Promise<Ayarlar> {
  return gecikme(oku<Ayarlar>(ANAHTAR.ayarlar) ?? VARSAYILAN_AYARLAR)
}

export async function ayarlarGuncelle(ayarlar: Ayarlar): Promise<Ayarlar> {
  yaz(ANAHTAR.ayarlar, ayarlar)
  return gecikme(ayarlar)
}

// ---- Geliştirme için tohum veri ----

function tohumVeriYukle(): void {
  if (!oku(ANAHTAR.ayarlar)) yaz(ANAHTAR.ayarlar, VARSAYILAN_AYARLAR)
  if (!oku(ANAHTAR.durum)) yaz<Durum>(ANAHTAR.durum, { tip: 'musait', kaynak: 'elle' })
  if (!oku(ANAHTAR.duyurular)) {
    yaz<Duyuru[]>(ANAHTAR.duyurular, [
      { id: id(), metin: 'Bugün ofis saatleri 14:00-16:00 arasıdır.', bitis: new Date(Date.now() + 4 * 3600_000).toISOString() },
    ])
  }
  if (!oku(ANAHTAR.mesajlar)) {
    const simdi = Date.now()
    yaz<Mesaj[]>(ANAHTAR.mesajlar, [
      {
        id: id(),
        kaynak: 'form',
        gonderenAdi: 'Ayşe Yılmaz',
        metin: 'Hocam, FENG 497 raporu için randevu alabilir miyim?',
        tarih: new Date(simdi - 20 * 60_000).toISOString(),
        okundu: false,
      },
      {
        id: id(),
        kaynak: 'ses',
        gonderenAdi: '',
        metin: 'Hocam ödev teslim tarihini sormak istedim, müsait olduğunuzda beni arayabilir misiniz?',
        ceviriDurumu: 'tamam',
        tarih: new Date(simdi - 3 * 3600_000).toISOString(),
        okundu: true,
      },
    ])
  }
}
