// doorCast hoca paneli için service worker.
// Amaç: panel ana ekrana eklenebilsin ve uygulama kabuğu çevrimdışı açılabilsin.
// Öğrenci formu (/mesaj) ve kapı ekranı (/kapi) ile API (api/) isteklerine
// KARIŞMAZ: bunlar doğrudan ağdan gider, hiçbir zaman önbelleğe alınmaz.

const SURUM = 'doorcast-v1'
const TABAN = new URL(self.registration.scope) // örn. https://.../koguz/doorcast/
const DISLANAN_YOLLAR = ['mesaj', 'kapi', 'api']

function goreliYol(url) {
  return url.pathname.slice(TABAN.pathname.length).replace(/\/+$/, '')
}

function dislanirMi(url) {
  const ilk = goreliYol(url).split('/')[0]
  return DISLANAN_YOLLAR.includes(ilk)
}

self.addEventListener('install', (olay) => {
  olay.waitUntil(
    caches
      .open(SURUM)
      .then((onbellek) => onbellek.addAll([TABAN.pathname, 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (olay) => {
  olay.waitUntil(
    caches
      .keys()
      .then((adlar) => Promise.all(adlar.filter((ad) => ad !== SURUM).map((ad) => caches.delete(ad))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (olay) => {
  const istek = olay.request
  if (istek.method !== 'GET') return
  const url = new URL(istek.url)
  if (url.origin !== self.location.origin) return
  if (!url.pathname.startsWith(TABAN.pathname)) return
  if (dislanirMi(url)) return // tarayıcının normal davranışı

  // Sayfa gezintisi: önce ağ, çevrimdışıysa önbellekteki uygulama kabuğu
  if (istek.mode === 'navigate') {
    olay.respondWith(
      fetch(istek)
        .then((yanit) => {
          const kopya = yanit.clone()
          if (yanit.ok) caches.open(SURUM).then((o) => o.put(TABAN.pathname, kopya))
          return yanit
        })
        .catch(() => caches.match(TABAN.pathname)),
    )
    return
  }

  // Derleme çıktıları (assets/…, hash'li adlar) ve ikonlar: önbellek öncelikli
  olay.respondWith(
    caches.match(istek).then(
      (kayit) =>
        kayit ||
        fetch(istek).then((yanit) => {
          if (yanit.ok) {
            const kopya = yanit.clone()
            caches.open(SURUM).then((o) => o.put(istek, kopya))
          }
          return yanit
        }),
    ),
  )
})
