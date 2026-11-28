import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { ayarlarGetir, ayarlarGuncelle, takvimGetir, takvimLinkKaydet } from '../api'
import { DurumRozeti } from '../components/DurumRozeti'
import { BosDurum, Yukleniyor } from '../components/Durumlar'
import { saatFormatla, tarihSaatFormatla } from '../format'
import { usePolling } from '../hooks'
import { ESLESME_KURALLARI, etkinlikDurumu } from '../takvimKurallari'
import type { EsitlemeDurumu, TakvimDurumu, TakvimEtkinlik } from '../types'

const BAGLANTI_ETIKETI: Record<EsitlemeDurumu, { metin: string; renk: 'default' | 'info' | 'success' | 'error' }> = {
  baglanmadi: { metin: 'Bağlı değil', renk: 'default' },
  baglaniyor: { metin: 'Bağlanıyor…', renk: 'info' },
  bagli: { metin: 'Bağlı', renk: 'success' },
  esitlenemedi: { metin: 'Eşitlenemedi', renk: 'error' },
}

function haftaBaslangici(tarih: Date): Date {
  const d = new Date(tarih)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)) // pazartesi
  return d
}

function ayniGun(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString()
}

function haftaBasligi(bas: Date): string {
  const son = new Date(bas)
  son.setDate(bas.getDate() + 6)
  const gunAy = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
  return `${gunAy(bas)} – ${gunAy(son)}`
}

function linkGecerli(link: string): boolean {
  try {
    return new URL(link.trim()).protocol === 'https:'
  } catch {
    return false
  }
}

// Gizli adres kartta tam görünmesin: başı ve sonu
function linkiKisalt(link: string): string {
  return link.length <= 48 ? link : `${link.slice(0, 32)}…${link.slice(-10)}`
}

function BaglantiKarti({ takvim, yukleniyor, yenile }: { takvim: TakvimDurumu | null; yukleniyor: boolean; yenile: () => Promise<void> }) {
  const [duzenleme, setDuzenleme] = useState(false)
  const [link, setLink] = useState('')
  const [kaldirOnayi, setKaldirOnayi] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  const [kaydediliyor, setKaydediliyor] = useState(false)

  if (yukleniyor || !takvim) {
    return (
      <Card variant="outlined">
        <CardContent>
          <Yukleniyor />
        </CardContent>
      </Card>
    )
  }

  const durum = takvim.esitlemeDurumu
  const etiket = BAGLANTI_ETIKETI[durum]
  const girisGoster = duzenleme || durum === 'baglanmadi'
  const linkHatasi = link.length > 0 && !linkGecerli(link) ? 'https:// ile başlayan geçerli bir adres girin' : null

  async function kaydet(yeniLink: string) {
    setKaydediliyor(true)
    setHata(null)
    try {
      await takvimLinkKaydet(yeniLink)
      await yenile()
      setDuzenleme(false)
      setLink('')
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Takvim bağlantısı kaydedilemedi')
    } finally {
      setKaydediliyor(false)
    }
  }

  return (
    <Card variant="outlined">
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="overline" color="text.secondary">
            Google Takvim
          </Typography>
          <Chip label={etiket.metin} color={etiket.renk} size="small" />
        </Box>

        {hata && <Alert severity="error">{hata}</Alert>}

        {durum === 'baglaniyor' && (
          <Box>
            <LinearProgress />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Takvime bağlanılıyor, etkinlikler birazdan gelecek.
            </Typography>
          </Box>
        )}

        {durum === 'esitlenemedi' && (
          <Alert severity="error">
            Takvim eşitlenemedi. Gizli adresi kontrol edin; sorun sürerse bağlantıyı değiştirin.
          </Alert>
        )}

        {durum === 'bagli' && takvim.sonEsitleme && (
          <Typography variant="body2" color="text.secondary">
            Son eşitleme: {tarihSaatFormatla(takvim.sonEsitleme)}
          </Typography>
        )}

        {girisGoster ? (
          <>
            <TextField
              label="iCal biçiminde gizli adres"
              placeholder="https://calendar.google.com/calendar/ical/..."
              value={link}
              onChange={(e) => setLink(e.target.value)}
              error={!!linkHatasi}
              helperText={
                linkHatasi ?? 'Google Takvim → Ayarlar → Takvimi entegre et → “iCal biçiminde gizli adres”. Bu adresi kimseyle paylaşmayın.'
              }
              fullWidth
            />
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button variant="contained" onClick={() => kaydet(link)} disabled={!linkGecerli(link) || kaydediliyor}>
                {durum === 'baglanmadi' ? 'Bağla' : 'Kaydet'}
              </Button>
              {durum !== 'baglanmadi' && (
                <Button
                  onClick={() => {
                    setDuzenleme(false)
                    setLink('')
                  }}
                >
                  Vazgeç
                </Button>
              )}
            </Box>
          </>
        ) : (
          <>
            <Typography variant="body2" sx={{ wordBreak: 'break-all' }}>
              {linkiKisalt(takvim.icalLink)}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button variant="outlined" onClick={() => setDuzenleme(true)}>
                Bağlantıyı değiştir
              </Button>
              {durum === 'esitlenemedi' && (
                <Button onClick={() => kaydet(takvim.icalLink)} disabled={kaydediliyor}>
                  Tekrar dene
                </Button>
              )}
              <Button color="error" onClick={() => setKaldirOnayi(true)}>
                Bağlantıyı kaldır
              </Button>
            </Box>
          </>
        )}
      </CardContent>

      <Dialog open={kaldirOnayi} onClose={() => setKaldirOnayi(false)}>
        <DialogTitle>Takvim bağlantısı kaldırılsın mı?</DialogTitle>
        <DialogContent>
          <Typography>Kaldırırsanız kapıdaki durum takvimden otomatik belirlenmez, yalnızca sizin seçtiğiniz durum görünür.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setKaldirOnayi(false)}>Vazgeç</Button>
          <Button
            color="error"
            onClick={async () => {
              setKaldirOnayi(false)
              await kaydet('')
            }}
          >
            Kaldır
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

function OtomatikDurumKarti() {
  const { veri: ayarlar, yenile } = usePolling(ayarlarGetir, 10_000)
  const [kaydediliyor, setKaydediliyor] = useState(false)

  async function degistir(acik: boolean) {
    if (!ayarlar) return
    setKaydediliyor(true)
    try {
      await ayarlarGuncelle({ ...ayarlar, otomatikDurum: acik })
      await yenile()
    } finally {
      setKaydediliyor(false)
    }
  }

  return (
    <Card variant="outlined">
      <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Typography sx={{ fontWeight: 600 }}>Takvimden otomatik durum</Typography>
          <Typography variant="body2" color="text.secondary">
            Açıkken kapıdaki durum takvimdeki etkinliğe göre değişir. Elle seçtiğiniz durum, bitiş saatine kadar takvimin önüne geçer.
          </Typography>
        </Box>
        <Switch
          checked={ayarlar?.otomatikDurum ?? false}
          disabled={!ayarlar || kaydediliyor}
          onChange={(e) => degistir(e.target.checked)}
          slotProps={{ input: { 'aria-label': 'Takvimden otomatik durum' } }}
        />
      </CardContent>
    </Card>
  )
}

function HaftalikListe({ etkinlikler, bugun }: { etkinlikler: TakvimEtkinlik[]; bugun: Date }) {
  const [hafta, setHafta] = useState(() => haftaBaslangici(bugun))
  const buHafta = ayniGun(hafta, haftaBaslangici(bugun))

  const gunler = Array.from({ length: 7 }, (_, i) => {
    const gun = new Date(hafta)
    gun.setDate(hafta.getDate() + i)
    const liste = etkinlikler
      .filter((e) => ayniGun(new Date(e.baslangic), gun))
      .sort((a, b) => a.baslangic.localeCompare(b.baslangic))
    return { gun, liste }
  })
  const toplam = gunler.reduce((s, g) => s + g.liste.length, 0)

  function kaydir(adim: number) {
    const yeni = new Date(hafta)
    yeni.setDate(hafta.getDate() + adim * 7)
    setHafta(yeni)
  }

  return (
    <Card variant="outlined">
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
          <Typography variant="overline" color="text.secondary">
            {buHafta ? 'Bu haftanın etkinlikleri' : 'Haftanın etkinlikleri'}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <IconButton aria-label="Önceki hafta" onClick={() => kaydir(-1)}>
              <ChevronLeftIcon />
            </IconButton>
            <Typography variant="body2" sx={{ minWidth: 150, textAlign: 'center', fontWeight: 600 }}>
              {haftaBasligi(hafta)}
            </Typography>
            <IconButton aria-label="Sonraki hafta" onClick={() => kaydir(1)}>
              <ChevronRightIcon />
            </IconButton>
            {!buHafta && (
              <Button size="small" onClick={() => setHafta(haftaBaslangici(bugun))}>
                Bu hafta
              </Button>
            )}
          </Box>
        </Box>

        {toplam === 0 ? (
          <BosDurum baslik="Bu hafta etkinlik yok" />
        ) : (
          <Box sx={{ mt: 1 }}>
            {gunler
              .filter((g) => g.liste.length > 0)
              .map(({ gun, liste }) => (
                <Box key={gun.toISOString()} sx={{ py: 1.5, borderTop: 1, borderColor: 'divider' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                    <Typography variant="subtitle2" sx={{ textTransform: 'capitalize' }}>
                      {gun.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}
                    </Typography>
                    {ayniGun(gun, bugun) && <Chip label="Bugün" size="small" color="primary" />}
                  </Box>
                  {liste.map((e) => {
                    const kapidaki = etkinlikDurumu(e)
                    return (
                      <Box
                        key={e.id}
                        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, py: 0.5, flexWrap: 'wrap' }}
                      >
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {e.baslik}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {e.tumGun ? 'Tüm gün' : `${saatFormatla(e.baslangic)} – ${saatFormatla(e.bitis)}`}
                          </Typography>
                        </Box>
                        {kapidaki ? (
                          <DurumRozeti tip={kapidaki} />
                        ) : (
                          <Chip label="Yok sayılır" size="small" variant="outlined" />
                        )}
                      </Box>
                    )
                  })}
                </Box>
              ))}
          </Box>
        )}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          Etkinlik adlarını yalnızca siz görürsünüz; kapıda yalnızca durum görünür.
        </Typography>
      </CardContent>
    </Card>
  )
}

function Etkinlikler({ takvim, yukleniyor }: { takvim: TakvimDurumu | null; yukleniyor: boolean }) {
  const [bugun] = useState(() => new Date())

  if (yukleniyor || !takvim) return null
  if (takvim.esitlemeDurumu === 'bagli') return <HaftalikListe etkinlikler={takvim.etkinlikler} bugun={bugun} />

  const bos =
    takvim.esitlemeDurumu === 'baglaniyor'
      ? { baslik: 'Takvime bağlanılıyor', aciklama: 'Bağlantı kurulunca bu haftanın etkinlikleri burada görünür.' }
      : takvim.esitlemeDurumu === 'esitlenemedi'
        ? { baslik: 'Etkinlikler alınamadı', aciklama: 'Takvim eşitlenemediği için etkinlik listesi gösterilemiyor.' }
        : { baslik: 'Takvim henüz bağlı değil', aciklama: 'Gizli adresi girip bağlayınca etkinlikler ve kapıdaki karşılıkları burada görünür.' }
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="overline" color="text.secondary">
          Bu haftanın etkinlikleri
        </Typography>
        <BosDurum {...bos} />
      </CardContent>
    </Card>
  )
}

function KurallarKarti() {
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="overline" color="text.secondary">
          Eşleşme kuralları
        </Typography>
        <Box sx={{ mt: 1 }}>
          {ESLESME_KURALLARI.map((k) => (
            <Box
              key={k.ornek}
              sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, py: 1, borderTop: 1, borderColor: 'divider', flexWrap: 'wrap' }}
            >
              <Typography variant="body2">{k.ornek}</Typography>
              {k.sonuc ? <DurumRozeti tip={k.sonuc} /> : <Chip label="Yok sayılır" size="small" variant="outlined" />}
            </Box>
          ))}
        </Box>
      </CardContent>
    </Card>
  )
}

export function Takvim() {
  // Tek yoklama: bağlantı hali ve etkinlikler 2 sn'de bir tazelenir.
  const { veri, yukleniyor, yenile } = usePolling(takvimGetir, 2000)
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <BaglantiKarti takvim={veri} yukleniyor={yukleniyor} yenile={yenile} />
      <OtomatikDurumKarti />
      <Etkinlikler takvim={veri} yukleniyor={yukleniyor} />
      <KurallarKarti />
    </Box>
  )
}
