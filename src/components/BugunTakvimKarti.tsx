import { Box, Button, Card, CardContent, Chip, Typography } from '@mui/material'
import { Link as YonlendirmeLinki } from 'react-router-dom'
import { ayarlarGetir, takvimGetir } from '../api'
import { saatFormatla } from '../format'
import { usePolling, useSimdi } from '../hooks'
import { etkinlikDurumu } from '../takvimKurallari'
import { takvimGenelDurumu, takvimKaynakEtiketleri, type TakvimEtkinlik } from '../types'
import { DurumRozeti } from './DurumRozeti'
import { BosDurum, Yukleniyor } from './Durumlar'

// Yerel saate göre bugün [00:00, yarın 00:00) aralığına değen etkinlikler, başlangıca göre sıralı
function bugununEtkinlikleri(etkinlikler: TakvimEtkinlik[], simdi: number): TakvimEtkinlik[] {
  const gunBasi = new Date(simdi)
  gunBasi.setHours(0, 0, 0, 0)
  const gunSonu = new Date(gunBasi)
  gunSonu.setDate(gunSonu.getDate() + 1)
  return etkinlikler
    .filter((e) => new Date(e.baslangic).getTime() < gunSonu.getTime() && new Date(e.bitis).getTime() > gunBasi.getTime())
    .sort((a, b) => a.baslangic.localeCompare(b.baslangic))
}

// Panel'deki "Bugün · takvimden" kartı: bugünün etkinlikleri ve kapıdaki karşılıkları.
// Etkinlik adlarını yalnızca hoca görür; kapıda yalnızca durum görünür.
export function BugunTakvimKarti() {
  const { veri: takvim, yukleniyor, ardisikHata } = usePolling(takvimGetir)
  const { veri: ayarlar } = usePolling(ayarlarGetir)
  const simdi = useSimdi(30_000)

  const takvimeGit = (
    <Button component={YonlendirmeLinki} to="/takvim" size="small">
      Takvime git
    </Button>
  )

  const genelDurum = takvim ? takvimGenelDurumu(takvim.icalLinkler) : null

  let icerik: React.ReactNode
  if (yukleniyor) {
    icerik = <Yukleniyor />
  } else if (!takvim) {
    icerik = (
      <BosDurum baslik="Takvim bilgisi alınamadı" aciklama={ardisikHata > 0 ? 'Sunucuya ulaşılamıyor, birazdan tekrar denenecek.' : undefined} />
    )
  } else if (genelDurum === 'baglanmadi') {
    icerik = (
      <Box sx={{ textAlign: 'center' }}>
        <BosDurum baslik="Takvim bağlı değil" aciklama="Google Takvim’i bağlayınca bugünün etkinlikleri ve kapıdaki karşılıkları burada görünür." />
        {takvimeGit}
      </Box>
    )
  } else if (genelDurum === 'baglaniyor') {
    icerik = <BosDurum baslik="Takvime bağlanılıyor" aciklama="Bağlantı kurulunca bugünün etkinlikleri burada görünür." />
  } else if (genelDurum === 'esitlenemedi') {
    icerik = (
      <Box sx={{ textAlign: 'center' }}>
        <BosDurum baslik="Takvim eşitlenemedi" aciklama="Etkinlikler alınamadı. Gizli adresi kontrol edin." />
        {takvimeGit}
      </Box>
    )
  } else {
    const liste = bugununEtkinlikleri(takvim.etkinlikler, simdi)
    const kaynakEtiketleri = takvimKaynakEtiketleri(takvim.icalLinkler)
    icerik =
      liste.length === 0 ? (
        <BosDurum baslik="Bugün etkinlik yok" />
      ) : (
        <Box>
          {liste.map((e) => {
            const baslangic = new Date(e.baslangic).getTime()
            const bitis = new Date(e.bitis).getTime()
            const surerken = !e.tumGun && baslangic <= simdi && simdi < bitis
            const bitti = !e.tumGun && bitis <= simdi
            const kapidaki = etkinlikDurumu(e)
            const kaynakEtiketi = e.kaynakId ? kaynakEtiketleri[e.kaynakId] : undefined
            return (
              <Box
                key={e.id}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1,
                  flexWrap: 'wrap',
                  py: 1,
                  borderTop: 1,
                  borderColor: 'divider',
                  opacity: bitti ? 0.5 : 1,
                }}
              >
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {e.baslik}
                    </Typography>
                    {surerken && <Chip label="Şimdi" size="small" color="primary" />}
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                    <Typography variant="caption" color="text.secondary">
                      {e.tumGun ? 'Tüm gün' : `${saatFormatla(e.baslangic)} – ${saatFormatla(e.bitis)}`}
                    </Typography>
                    {kaynakEtiketi && <Chip label={kaynakEtiketi} size="small" variant="outlined" sx={{ height: 18, fontSize: 11 }} />}
                  </Box>
                </Box>
                {kapidaki ? <DurumRozeti tip={kapidaki} /> : <Chip label="Yok sayılır" size="small" variant="outlined" />}
              </Box>
            )
          })}
          {ayarlar && !ayarlar.otomatikDurum && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Otomatik durum kapalı: etkinlikler kapıdaki durumu değiştirmez.
            </Typography>
          )}
        </Box>
      )
  }

  return (
    <Card variant="outlined">
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="overline" color="text.secondary">
            Bugün · takvimden
          </Typography>
          {genelDurum === 'bagli' && takvimeGit}
        </Box>
        {icerik}
      </CardContent>
    </Card>
  )
}
