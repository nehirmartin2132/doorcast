import { useEffect, useState } from 'react'
import { Box, Typography } from '@mui/material'
import QRCode from 'qrcode'
import { ayarlarGetir, duyurularGetir, durumGetir, kayitDurumuGetir } from '../api'
import { DurumRozeti } from '../components/DurumRozeti'
import { goreceliZaman, saatFormatla, sayacFormatla } from '../format'
import { usePolling } from '../hooks'

const MESAJ_ADRESI = `${window.location.origin}${import.meta.env.BASE_URL}mesaj`

// Kapı ekranı: Raspberry Pi'deki Chromium kiosk burayı tam ekran açar.
// Dikey yerleşim varsayıldı (CLAUDE.md §4). Ders programı burada ASLA gösterilmez.
// Kayıt durumu, Pi servisinin kendi yerel sunucusundan (PHP'den bağımsız,
// bkz. api.ts kayitDurumuGetir) 1 sn'de bir sorularak öğrenilir.
export function Kapi() {
  const { veri: durum, hata: durumHata, sonBasariliZaman } = usePolling(durumGetir, 4000)
  const { veri: duyurular } = usePolling(duyurularGetir, 4000)
  const { veri: ayarlar } = usePolling(ayarlarGetir, 10000)
  const { veri: kayit } = usePolling(kayitDurumuGetir, 1000)
  const [qrGorsel, setQrGorsel] = useState('')
  const [saat, setSaat] = useState(() => new Date())

  useEffect(() => {
    const zamanlayici = setInterval(() => setSaat(new Date()), 1000)
    return () => clearInterval(zamanlayici)
  }, [])

  useEffect(() => {
    QRCode.toDataURL(MESAJ_ADRESI, { width: 180, margin: 1 }).then(setQrGorsel)
  }, [])

  const mesajKapali = ayarlar?.mesajAlma === false
  const sesliMesajAcik = ayarlar?.sesliMesaj !== false
  const gecenSaniye = kayit?.durum === 'kayitta' && kayit.baslangic
    ? Math.max(0, Math.floor((saat.getTime() - new Date(kayit.baslangic).getTime()) / 1000))
    : 0

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        bgcolor: 'background.default',
      }}
    >
      {durumHata && sonBasariliZaman && (
        <Box sx={{ width: '100%', bgcolor: '#9A5B0F', color: '#fff', py: 1, textAlign: 'center' }}>
          <Typography variant="body2">
            Bilgiler güncel olmayabilir · Son güncelleme {goreceliZaman(new Date(sonBasariliZaman).toISOString())}
          </Typography>
        </Box>
      )}

      <Box
        sx={{
          flex: 1,
          width: '100%',
          maxWidth: 480,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 3,
          p: 4,
          textAlign: 'center',
        }}
      >
        <Box>
          <Typography variant="h5">{ayarlar?.ad || 'Hoca'}</Typography>
          <Typography variant="body2" color="text.secondary">
            {ayarlar?.unvan ? `${ayarlar.unvan} · ` : ''}
            {ayarlar?.ofis ? `Oda ${ayarlar.ofis} · ` : ''}
            {saat.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
          </Typography>
        </Box>

        {durum && (
          <Box>
            <DurumRozeti tip={durum.tip} buyuk />
            {durum.not && (
              <Typography variant="h6" sx={{ mt: 2 }}>
                {durum.not}
              </Typography>
            )}
            {durum.bitis && (
              <Typography variant="body2" color="text.secondary">
                {saatFormatla(durum.bitis)}'e kadar
              </Typography>
            )}
          </Box>
        )}

        {duyurular && duyurular.length > 0 && (
          <Box sx={{ maxWidth: 420 }}>
            {duyurular.map((d) => (
              <Typography key={d.id} variant="body1" sx={{ mb: 1 }}>
                {d.metin}
              </Typography>
            ))}
          </Box>
        )}

        <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, pt: 2 }}>
          {kayit?.durum === 'kayitta' ? (
            <>
              <Typography variant="h6">Kayıt yapılıyor</Typography>
              <Typography variant="h4" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {sayacFormatla(gecenSaniye)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Adınızı ve soyadınızı söyleyerek başlayın
              </Typography>
            </>
          ) : kayit?.durum === 'tamamlandi' ? (
            <Typography variant="h6">Mesajınız alındı</Typography>
          ) : mesajKapali ? (
            <Typography variant="body1" color="text.secondary">
              Şu an mesaj kabul edilmiyor
            </Typography>
          ) : (
            <>
              {qrGorsel && (
                <Box component="img" src={qrGorsel} alt="Mesaj göndermek için QR kod" sx={{ width: 160, height: 160 }} />
              )}
              <Typography variant="caption" color="text.secondary">
                Yazılı mesaj için QR'ı okutun
                {sesliMesajAcik ? ' · Sesli mesaj için kayıt butonuna basın' : ''}
              </Typography>
            </>
          )}
        </Box>
      </Box>
    </Box>
  )
}
