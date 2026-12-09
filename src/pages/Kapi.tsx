import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined'
import MicNoneIcon from '@mui/icons-material/MicNone'
import WifiOffIcon from '@mui/icons-material/WifiOff'
import { Box, CircularProgress, Typography } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { ayarlarGetir, duyurularGetir, durumGetir } from '../api'
import { saatFormatla } from '../format'
import { useSimdi, usePolling } from '../hooks'
import { kanaliBaglan, type KanalOlayi } from '../kapi/kanal'
import { KapiQr } from '../kapi/KapiQr'
import { DURUM_METIN, DURUM_RENK, type Ayarlar, type Durum, type DurumTipi } from '../types'

// Kapı ekranı: Raspberry Pi'deki Chromium kiosk burayı tam ekran açar (CLAUDE.md §4).
// Dikey ekran. Hiçbir şey kaydedilmez, ekran sadece gösterir.
// Veri: PHP'den düzenli aralıkla sorulur (polling, bkz. src/yoklama.ts). Kayıt durumu: Pi servisinden yerel kanalla gelir.
// Ders programı ve etkinlik adları burada ASLA gösterilmez.

const KOPUK_ESIK = 2 // üst üste bu kadar sorgu başarısız olursa "bağlantı koptu" bandı
const KAYIT_SURESI_SN = 60 // en fazla 1 dk kayıt
const ALINDI_GOSTERIM_MS = 5000
const HATA_GOSTERIM_MS = 5000
const GONDERIM_HATASI_GOSTERIM_MS = 6000
const SES_YOK_GOSTERIM_MS = 5000
const KAYIT_EMNIYET_MS = (KAYIT_SURESI_SN + 15) * 1000 // Pi "bitti" demezse normale dön
const ISLENIYOR_EMNIYET_MS = 90_000 // Pi "iletildi/hata" demezse normale dön (işlem süresi Pi'de ölçülünce ayarlanır)

type KayitHali =
  | { hal: 'yok' }
  | { hal: 'kaydediliyor'; baslangic: number }
  | { hal: 'isleniyor' } // kayıt bitti, çeviri ve gönderim sürüyor
  | { hal: 'alindi' } // son POST başarılı
  | { hal: 'gonderimHatasi' } // POST başarısız
  | { hal: 'sesYok' } // kayıtta konuşma çıkmadı
  | { hal: 'hata' } // kayıt alınamadı

function durumTipiMi(s: string | undefined): s is DurumTipi {
  return !!s && s in DURUM_METIN
}

// Elle seçilen durumun süresi dolduysa (PHP henüz geri almadıysa) takvimin durumuna,
// o da yoksa "Müsait"e döner. Derste takvimden gelince saat yazılmaz.
function gorunenDurum(d: Durum, simdi: number): { tip: DurumTipi; not?: string; bitis?: string } {
  const elleBitti = d.kaynak === 'elle' && !!d.bitis && new Date(d.bitis).getTime() <= simdi
  if (elleBitti) return { tip: durumTipiMi(d.takvimDurumu) ? d.takvimDurumu : 'musait' }
  return {
    tip: d.tip,
    not: d.not,
    bitis: d.kaynak === 'elle' ? d.bitis : undefined,
  }
}

function sayac(saniye: number): string {
  const sn = Math.min(saniye, KAYIT_SURESI_SN)
  return `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`
}

function Ust({ ayarlar, simdi }: { ayarlar: Ayarlar | null; simdi: number }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', px: '5vmin', pt: '4vmin', pb: '2.5vmin', gap: '3vmin' }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: 'clamp(1.6rem, 5vmin, 4rem)', lineHeight: 1.1 }}>
          {ayarlar?.ad || ' '}
        </Typography>
        <Typography color="text.secondary" sx={{ fontSize: 'clamp(1rem, 2.8vmin, 2.2rem)', mt: '0.6vmin' }}>
          {[ayarlar?.unvan, ayarlar?.ofis && `Ofis ${ayarlar.ofis}`].filter(Boolean).join(' · ') || ' '}
        </Typography>
      </Box>
      <Typography sx={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: 'clamp(2rem, 7vmin, 5.5rem)', lineHeight: 1, flexShrink: 0 }}>
        {saatFormatla(new Date(simdi).toISOString())}
      </Typography>
    </Box>
  )
}

function DurumBlogu({ durum, simdi }: { durum: Durum | null; simdi: number }) {
  if (!durum) return <Box sx={{ flex: 1, mx: '4vmin', borderRadius: '4vmin', bgcolor: 'divider' }} />
  const g = gorunenDurum(durum, simdi)
  const altMetin = g.tip === 'musait' && !g.not ? 'Kapıyı çalabilirsiniz' : g.not
  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        mx: '4vmin',
        borderRadius: '4vmin',
        bgcolor: DURUM_RENK[g.tip],
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        px: '4vmin',
        gap: '2vmin',
        transition: 'background-color 600ms',
      }}
    >
      <Typography sx={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: 'clamp(3rem, 13vmin, 10rem)', lineHeight: 1.05 }}>
        {DURUM_METIN[g.tip]}
      </Typography>
      {altMetin && (
        <Typography sx={{ fontSize: 'clamp(1.4rem, 4.2vmin, 3.4rem)', lineHeight: 1.25, maxWidth: '90%', overflowWrap: 'anywhere' }}>
          {altMetin}
        </Typography>
      )}
      {g.tip === 'musait' && g.not && (
        <Typography sx={{ fontSize: 'clamp(1.1rem, 3vmin, 2.4rem)', opacity: 0.9 }}>Kapıyı çalabilirsiniz</Typography>
      )}
      {g.bitis && (
        <Typography sx={{ fontSize: 'clamp(1.1rem, 3vmin, 2.4rem)', opacity: 0.9 }}>{saatFormatla(g.bitis)}’e kadar</Typography>
      )}
    </Box>
  )
}

function Duyurular({ duyurular }: { duyurular: { id: string; metin: string }[] }) {
  if (duyurular.length === 0) return null
  return (
    <Box sx={{ px: '5vmin', pt: '3vmin', display: 'flex', flexDirection: 'column', gap: '1.2vmin' }}>
      {duyurular.slice(0, 3).map((d) => (
        <Typography
          key={d.id}
          sx={{
            fontSize: 'clamp(1.1rem, 3vmin, 2.4rem)',
            lineHeight: 1.3,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {d.metin}
        </Typography>
      ))}
    </Box>
  )
}

function MesajAlani({ ayarlar, piInternet }: { ayarlar: Ayarlar | null; piInternet: boolean }) {
  if (ayarlar && !ayarlar.mesajAlma) {
    return (
      <Box sx={{ px: '5vmin', py: '4vmin', textAlign: 'center' }}>
        <Typography sx={{ fontSize: 'clamp(1.3rem, 3.6vmin, 3rem)', fontWeight: 600 }}>Şu an mesaj kabul edilmiyor</Typography>
      </Box>
    )
  }
  const sesli = ayarlar?.sesliMesaj ?? true
  const saklama = ayarlar?.saklamaGunu
  return (
    <Box sx={{ px: '5vmin', pt: '3vmin', pb: '3.5vmin' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: sesli ? 'space-between' : 'center', gap: '4vmin' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '2.5vmin', flex: 1, minWidth: 0 }}>
          <KapiQr boyut="clamp(110px, 20vmin, 260px)" />
          <Typography sx={{ fontSize: 'clamp(1rem, 2.7vmin, 2.2rem)', lineHeight: 1.3, fontWeight: 600 }}>
            Yazılı mesaj için
            <br />
            QR kodu okutun
          </Typography>
        </Box>
        {sesli && piInternet && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '2vmin', flex: 1, minWidth: 0, justifyContent: 'flex-end', textAlign: 'right' }}>
            <Typography sx={{ fontSize: 'clamp(1rem, 2.7vmin, 2.2rem)', lineHeight: 1.3, fontWeight: 600 }}>
              Sesli mesaj için
              <br />
              butona basın
            </Typography>
            <MicNoneIcon sx={{ fontSize: 'clamp(3rem, 9vmin, 7rem)', color: 'primary.main', flexShrink: 0 }} />
          </Box>
        )}
        {sesli && !piInternet && (
          <Box
            role="status"
            sx={{ display: 'flex', alignItems: 'center', gap: '2vmin', flex: 1, minWidth: 0, justifyContent: 'flex-end', textAlign: 'right', color: DURUM_RENK.mesgul }}
          >
            <Typography sx={{ fontSize: 'clamp(1rem, 2.7vmin, 2.2rem)', lineHeight: 1.3, fontWeight: 600 }}>
              İnternet bağlantısı yok.
              <br />
              Ses kaydı alınamaz.
            </Typography>
            <WifiOffIcon sx={{ fontSize: 'clamp(3rem, 9vmin, 7rem)', flexShrink: 0 }} />
          </Box>
        )}
      </Box>
      <Typography color="text.secondary" sx={{ fontSize: 'clamp(0.8rem, 1.8vmin, 1.4rem)', mt: '2.5vmin', textAlign: 'center' }}>
        {sesli ? 'Sesiniz yazıya çevrildikten sonra silinir. ' : ''}
        {saklama ? `Mesajınız ${saklama} gün sonra silinir.` : 'Mesajınız belirli bir süre sonra silinir.'}
      </Typography>
    </Box>
  )
}

function Katman({ renk, children }: { renk: string; children: React.ReactNode }) {
  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 20,
        bgcolor: renk,
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: '3vmin',
        px: '6vmin',
      }}
    >
      {children}
    </Box>
  )
}

function KayitKatmani({ kayit, simdi }: { kayit: KayitHali; simdi: number }) {
  if (kayit.hal === 'kaydediliyor') {
    const gecen = Math.max(0, Math.floor((simdi - kayit.baslangic) / 1000))
    return (
      <Katman renk="#0F766E">
        <Box
          sx={{
            width: 'clamp(2rem, 6vmin, 4.5rem)',
            height: 'clamp(2rem, 6vmin, 4.5rem)',
            borderRadius: '50%',
            bgcolor: '#fff',
            animation: 'nabiz 1.2s ease-in-out infinite',
            '@keyframes nabiz': { '0%,100%': { opacity: 1, transform: 'scale(1)' }, '50%': { opacity: 0.4, transform: 'scale(0.8)' } },
          }}
        />
        <Typography sx={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: 'clamp(2.4rem, 9vmin, 7rem)' }}>Kayıt yapılıyor</Typography>
        <Typography sx={{ fontFamily: 'Sora, sans-serif', fontWeight: 600, fontSize: 'clamp(2rem, 7vmin, 5.5rem)' }}>
          {sayac(gecen)} / {sayac(KAYIT_SURESI_SN)}
        </Typography>
        <Typography sx={{ fontSize: 'clamp(1.3rem, 4vmin, 3.2rem)', maxWidth: '85%' }}>Adınızı ve soyadınızı söyleyerek başlayın</Typography>
      </Katman>
    )
  }
  if (kayit.hal === 'isleniyor') {
    return (
      <Katman renk="#0F766E">
        <CircularProgress size="clamp(3rem, 12vmin, 9rem)" sx={{ color: '#fff' }} />
        <Typography sx={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: 'clamp(2.2rem, 8vmin, 6rem)' }}>Mesajınız işleniyor…</Typography>
        <Typography sx={{ fontSize: 'clamp(1.2rem, 3.6vmin, 3rem)' }}>Lütfen bekleyin.</Typography>
      </Katman>
    )
  }
  if (kayit.hal === 'alindi') {
    return (
      <Katman renk={DURUM_RENK.musait}>
        <CheckCircleOutlineIcon sx={{ fontSize: 'clamp(4rem, 16vmin, 12rem)' }} />
        <Typography sx={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: 'clamp(2.4rem, 9vmin, 7rem)' }}>Mesajınız alındı</Typography>
        <Typography sx={{ fontSize: 'clamp(1.2rem, 3.6vmin, 3rem)' }}>Gerekirse hocanız sizinle iletişime geçecek.</Typography>
      </Katman>
    )
  }
  if (kayit.hal === 'gonderimHatasi') {
    return (
      <Katman renk={DURUM_RENK.mesgul}>
        <Typography sx={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: 'clamp(2.2rem, 8vmin, 6rem)' }}>Mesaj gönderilemedi</Typography>
        <Typography sx={{ fontSize: 'clamp(1.2rem, 3.6vmin, 3rem)' }}>Lütfen tekrar deneyin ya da QR kodla yazın.</Typography>
      </Katman>
    )
  }
  if (kayit.hal === 'sesYok') {
    return (
      <Katman renk={DURUM_RENK.ofiste_degil}>
        <Typography sx={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: 'clamp(2.2rem, 8vmin, 6rem)' }}>Ses algılanamadı</Typography>
        <Typography sx={{ fontSize: 'clamp(1.2rem, 3.6vmin, 3rem)' }}>Lütfen tekrar deneyin.</Typography>
      </Katman>
    )
  }
  if (kayit.hal === 'hata') {
    return (
      <Katman renk={DURUM_RENK.ofiste_degil}>
        <Typography sx={{ fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: 'clamp(2.2rem, 8vmin, 6rem)' }}>Kayıt alınamadı</Typography>
        <Typography sx={{ fontSize: 'clamp(1.2rem, 3.6vmin, 3rem)' }}>Lütfen tekrar deneyin ya da QR kodla yazın.</Typography>
      </Katman>
    )
  }
  return null
}

function BaglantiBandi({ sonBasari, simdi }: { sonBasari: number | null; simdi: number }) {
  const dk = sonBasari ? Math.max(0, Math.floor((simdi - sonBasari) / 60000)) : null
  return (
    <Box
      role="status"
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 30,
        bgcolor: '#FFF4E5',
        color: '#6B3E00',
        borderBottom: '2px solid #F5B461',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1.5vmin',
        py: '1.4vmin',
        px: '3vmin',
        fontSize: 'clamp(0.95rem, 2.3vmin, 1.8rem)',
        fontWeight: 600,
      }}
    >
      <WifiOffIcon sx={{ fontSize: 'inherit' }} />
      Bilgiler güncel olmayabilir{dk !== null ? ` · Son güncelleme ${dk < 1 ? 'az önce' : `${dk} dk önce`}` : ''}
    </Box>
  )
}

export function Kapi() {
  const durum = usePolling(durumGetir)
  const duyurular = usePolling(duyurularGetir)
  const ayarlar = usePolling(ayarlarGetir)
  const simdi = useSimdi()
  const [kayit, setKayit] = useState<KayitHali>({ hal: 'yok' })
  const [piInternet, setPiInternet] = useState(true) // Pi'nin internet durumu (bilinmiyorsa var sayılır)
  const zamanlayici = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // Kiosk: kaydırma, imleç ve metin seçimi kapalı
  useEffect(() => {
    const onceki = { overflow: document.body.style.overflow, cursor: document.body.style.cursor, secim: document.body.style.userSelect }
    document.body.style.overflow = 'hidden'
    document.body.style.cursor = 'none'
    document.body.style.userSelect = 'none'
    return () => {
      document.body.style.overflow = onceki.overflow
      document.body.style.cursor = onceki.cursor
      document.body.style.userSelect = onceki.secim
    }
  }, [])

  // Pi'den gelen kayıt olayları
  useEffect(() => {
    function ayarla(yeni: KayitHali, sonraMs?: number) {
      clearTimeout(zamanlayici.current)
      setKayit(yeni)
      if (sonraMs) zamanlayici.current = setTimeout(() => setKayit({ hal: 'yok' }), sonraMs)
    }
    const kapat = kanaliBaglan((o: KanalOlayi) => {
      switch (o.olay) {
        case 'kayit-basladi':
          ayarla({ hal: 'kaydediliyor', baslangic: Date.now() }, KAYIT_EMNIYET_MS)
          break
        case 'kayit-bitti':
          ayarla({ hal: 'isleniyor' }, ISLENIYOR_EMNIYET_MS)
          break
        case 'mesaj-iletildi':
          ayarla({ hal: 'alindi' }, ALINDI_GOSTERIM_MS)
          break
        case 'mesaj-hatasi':
          ayarla({ hal: 'gonderimHatasi' }, GONDERIM_HATASI_GOSTERIM_MS)
          break
        case 'ses-algilanamadi':
          ayarla({ hal: 'sesYok' }, SES_YOK_GOSTERIM_MS)
          break
        case 'internet-yok':
          setPiInternet(false)
          break
        case 'internet-var':
          setPiInternet(true)
          break
        case 'hata':
          ayarla({ hal: 'hata' }, HATA_GOSTERIM_MS)
          break
      }
    })
    return () => {
      kapat()
      clearTimeout(zamanlayici.current)
    }
  }, [])

  // Sorgular üst üste başarısızsa ya da Pi internet yok dediyse "güncel olmayabilir" bandı çıkar
  const koptu = Math.max(durum.ardisikHata, duyurular.ardisikHata, ayarlar.ardisikHata) >= KOPUK_ESIK || !piInternet
  const sonBasari = Math.max(durum.sonBasari ?? 0, duyurular.sonBasari ?? 0, ayarlar.sonBasari ?? 0) || null

  return (
    <Box
      sx={{
        height: '100vh',
        width: '100vw',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        bgcolor: 'background.default',
        color: 'text.primary',
        position: 'relative',
        pt: koptu ? '6vmin' : 0,
      }}
    >
      {koptu && <BaglantiBandi sonBasari={sonBasari} simdi={simdi} />}
      <Ust ayarlar={ayarlar.veri} simdi={simdi} />
      <DurumBlogu durum={durum.veri} simdi={simdi} />
      <Duyurular duyurular={duyurular.veri ?? []} />
      <MesajAlani ayarlar={ayarlar.veri} piInternet={piInternet} />
      <KayitKatmani kayit={kayit} simdi={simdi} />
    </Box>
  )
}
