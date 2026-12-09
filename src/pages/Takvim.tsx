import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import DeleteIcon from '@mui/icons-material/Delete'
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
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { ayarlarGetir, ayarlarGuncelle, takvimGetir, takvimLinkEkle, takvimLinkGuncelle, takvimLinkSil } from '../api'
import { DurumRozeti } from '../components/DurumRozeti'
import { BosDurum, Yukleniyor } from '../components/Durumlar'
import { saatFormatla, tarihSaatFormatla } from '../format'
import { usePolling } from '../hooks'
import { ESLESME_KURALLARI, etkinlikDurumu } from '../takvimKurallari'
import {
  takvimGenelDurumu,
  takvimKaynakEtiketleri,
  type EsitlemeDurumu,
  type TakvimDurumu,
  type TakvimEtkinlik,
  type TakvimLink,
} from '../types'

const TAKVIM_LINK_SINIRI = 5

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

// Bir takvim linki eklerken/düzenlerken kullanılan ortak form (etiket + gizli adres).
function TakvimLinkFormu({
  baslangicEtiket = '',
  baslangicLink = '',
  gonderMetni,
  gonder,
  vazgec,
  kaydediliyor,
}: {
  baslangicEtiket?: string
  baslangicLink?: string
  gonderMetni: string
  gonder: (etiket: string, link: string) => Promise<void>
  vazgec: () => void
  kaydediliyor: boolean
}) {
  const [etiket, setEtiket] = useState(baslangicEtiket)
  const [adres, setAdres] = useState(baslangicLink)
  const [hata, setHata] = useState<string | null>(null)
  const linkHatasi = adres.length > 0 && !linkGecerli(adres) ? 'https:// ile başlayan geçerli bir adres girin' : null

  return (
    <Box sx={{ py: 1.5, borderTop: 1, borderColor: 'divider', display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {hata && <Alert severity="error">{hata}</Alert>}
      <TextField
        label="Etiket"
        placeholder="Örn. CE Bölüm Takvimi"
        value={etiket}
        onChange={(e) => setEtiket(e.target.value)}
        fullWidth
        slotProps={{ htmlInput: { maxLength: 80 } }}
      />
      <TextField
        label="iCal biçiminde gizli adres"
        placeholder="https://calendar.google.com/calendar/ical/..."
        value={adres}
        onChange={(e) => setAdres(e.target.value)}
        error={!!linkHatasi}
        helperText={
          linkHatasi ?? 'Google Takvim → Ayarlar → Takvimi entegre et → “iCal biçiminde gizli adres”. Bu adresi kimseyle paylaşmayın.'
        }
        fullWidth
      />
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button
          variant="contained"
          disabled={!linkGecerli(adres) || kaydediliyor}
          onClick={async () => {
            setHata(null)
            try {
              await gonder(etiket, adres)
            } catch (e) {
              setHata(e instanceof Error ? e.message : 'Kaydedilemedi')
            }
          }}
        >
          {gonderMetni}
        </Button>
        <Button onClick={vazgec}>Vazgeç</Button>
      </Box>
    </Box>
  )
}

function TakvimLinkSatiri({
  link,
  duzenleniyor,
  baslaDuzenle,
  vazgec,
  kaydet,
  silmeyeBaslat,
  kaydediliyor,
}: {
  link: TakvimLink
  duzenleniyor: boolean
  baslaDuzenle: () => void
  vazgec: () => void
  kaydet: (etiket: string, link: string) => Promise<void>
  silmeyeBaslat: () => void
  kaydediliyor: boolean
}) {
  if (duzenleniyor) {
    return (
      <TakvimLinkFormu
        baslangicEtiket={link.etiket}
        baslangicLink={link.link}
        gonderMetni="Kaydet"
        gonder={kaydet}
        vazgec={vazgec}
        kaydediliyor={kaydediliyor}
      />
    )
  }

  const etiket = BAGLANTI_ETIKETI[link.durum]
  return (
    <Box
      onClick={baslaDuzenle}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1,
        py: 1.25,
        borderTop: 1,
        borderColor: 'divider',
        cursor: 'pointer',
        flexWrap: 'wrap',
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600, wordBreak: 'break-word' }}>{link.etiket || linkiKisalt(link.link)}</Typography>
        {link.durum === 'bagli' && link.sonEsitleme && (
          <Typography variant="caption" color="text.secondary">
            Son eşitleme: {tarihSaatFormatla(link.sonEsitleme)}
          </Typography>
        )}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Chip label={etiket.metin} color={etiket.renk} size="small" />
        <IconButton
          aria-label="Takvim linkini sil"
          size="small"
          onClick={(e) => {
            e.stopPropagation()
            silmeyeBaslat()
          }}
        >
          <DeleteIcon fontSize="small" />
        </IconButton>
      </Box>
    </Box>
  )
}

function TakvimLinkleriKarti({
  takvim,
  yukleniyor,
  yenile,
}: {
  takvim: TakvimDurumu | null
  yukleniyor: boolean
  yenile: () => Promise<void>
}) {
  const [duzenlenenId, setDuzenlenenId] = useState<string | null>(null)
  const [ekleniyor, setEkleniyor] = useState(false)
  const [silinecekId, setSilinecekId] = useState<string | null>(null)
  const [kaydediliyor, setKaydediliyor] = useState(false)
  const [siliniyor, setSiliniyor] = useState(false)

  if (yukleniyor || !takvim) {
    return (
      <Card variant="outlined">
        <CardContent>
          <Yukleniyor />
        </CardContent>
      </Card>
    )
  }

  const linkSayisi = takvim.icalLinkler.length
  const eklenebilir = linkSayisi < TAKVIM_LINK_SINIRI

  async function satirKaydet(id: string, etiket: string, link: string) {
    setKaydediliyor(true)
    try {
      await takvimLinkGuncelle(id, etiket, link)
      await yenile()
      setDuzenlenenId(null)
    } finally {
      setKaydediliyor(false)
    }
  }

  async function yeniKaydet(etiket: string, link: string) {
    setKaydediliyor(true)
    try {
      await takvimLinkEkle(etiket, link)
      await yenile()
      setEkleniyor(false)
    } finally {
      setKaydediliyor(false)
    }
  }

  async function sil() {
    if (!silinecekId) return
    setSiliniyor(true)
    try {
      await takvimLinkSil(silinecekId)
      await yenile()
      setSilinecekId(null)
    } finally {
      setSiliniyor(false)
    }
  }

  return (
    <Card variant="outlined">
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="overline" color="text.secondary">
            Google Takvim
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {linkSayisi}/{TAKVIM_LINK_SINIRI}
          </Typography>
        </Box>

        {linkSayisi === 0 && !ekleniyor && (
          <BosDurum baslik="Henüz takvim bağlı değil" aciklama="Gizli adresi ekleyince kapıdaki durum otomatik belirlenir." />
        )}

        {takvim.icalLinkler.map((l) => (
          <TakvimLinkSatiri
            key={l.id}
            link={l}
            duzenleniyor={duzenlenenId === l.id}
            baslaDuzenle={() => setDuzenlenenId(l.id)}
            vazgec={() => setDuzenlenenId(null)}
            kaydet={(etiket, link) => satirKaydet(l.id, etiket, link)}
            silmeyeBaslat={() => setSilinecekId(l.id)}
            kaydediliyor={kaydediliyor}
          />
        ))}

        {ekleniyor ? (
          <TakvimLinkFormu gonderMetni="Ekle" gonder={yeniKaydet} vazgec={() => setEkleniyor(false)} kaydediliyor={kaydediliyor} />
        ) : (
          eklenebilir && (
            <Button sx={{ alignSelf: 'flex-start', mt: 1 }} onClick={() => setEkleniyor(true)}>
              + Takvim ekle
            </Button>
          )
        )}
      </CardContent>

      <Dialog open={!!silinecekId} onClose={() => setSilinecekId(null)}>
        <DialogTitle>Takvim bağlantısı kaldırılsın mı?</DialogTitle>
        <DialogContent>
          <Typography>Kaldırırsanız bu takvimdeki etkinlikler kapıdaki durumu artık etkilemez.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSilinecekId(null)}>Vazgeç</Button>
          <Button color="error" onClick={sil} disabled={siliniyor}>
            Kaldır
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

function OtomatikDurumKarti() {
  const { veri: ayarlar, yenile } = usePolling(ayarlarGetir)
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

function HaftalikListe({
  etkinlikler,
  bugun,
  kaynakEtiketleri,
}: {
  etkinlikler: TakvimEtkinlik[]
  bugun: Date
  kaynakEtiketleri: Record<string, string>
}) {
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
                    const kaynakEtiketi = e.kaynakId ? kaynakEtiketleri[e.kaynakId] : undefined
                    return (
                      <Box
                        key={e.id}
                        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, py: 0.5, flexWrap: 'wrap' }}
                      >
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {e.baslik}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                            <Typography variant="caption" color="text.secondary">
                              {e.tumGun ? 'Tüm gün' : `${saatFormatla(e.baslangic)} – ${saatFormatla(e.bitis)}`}
                            </Typography>
                            {kaynakEtiketi && <Chip label={kaynakEtiketi} size="small" variant="outlined" sx={{ height: 18, fontSize: 11 }} />}
                          </Box>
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
  const genelDurum = takvimGenelDurumu(takvim.icalLinkler)
  if (genelDurum === 'bagli') {
    return (
      <HaftalikListe etkinlikler={takvim.etkinlikler} bugun={bugun} kaynakEtiketleri={takvimKaynakEtiketleri(takvim.icalLinkler)} />
    )
  }

  const bos =
    genelDurum === 'baglaniyor'
      ? { baslik: 'Takvime bağlanılıyor', aciklama: 'Bağlantı kurulunca bu haftanın etkinlikleri burada görünür.' }
      : genelDurum === 'esitlenemedi'
        ? { baslik: 'Etkinlikler alınamadı', aciklama: 'Takvim eşitlenemediği için etkinlik listesi gösterilemiyor.' }
        : { baslik: 'Takvim henüz bağlı değil', aciklama: 'Gizli adresi ekleyip bağlayınca etkinlikler ve kapıdaki karşılıkları burada görünür.' }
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
  const { veri, yukleniyor, yenile } = usePolling(takvimGetir)
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <TakvimLinkleriKarti takvim={veri} yukleniyor={yukleniyor} yenile={yenile} />
      <OtomatikDurumKarti />
      <Etkinlikler takvim={veri} yukleniyor={yukleniyor} />
      <KurallarKarti />
    </Box>
  )
}
