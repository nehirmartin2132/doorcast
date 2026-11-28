// Derlenmiş siteyi ve PHP'yi homes'a yüklenecek klasör düzenine koyar.
// Kullanım:  npm run yayin
//
// Çıktı (yayin/ klasörü, .gitignore'da):
//   yayin/public_html/doorcast/        ← React derlemesi + .htaccess
//   yayin/public_html/doorcast/api/    ← php/ klasörü (config.local.php HARİÇ)
// Sunucuda /home/koguz/public_html/doorcast/ içine yüklenir.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const kok = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(kok, 'dist')
const php = join(kok, 'php')
const cikti = join(kok, 'yayin')
const hedef = join(cikti, 'public_html', 'doorcast')

function hata(mesaj) {
  console.error(`\nHATA: ${mesaj}`)
  process.exit(1)
}

function dosyalariListele(klasor) {
  return readdirSync(klasor, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? dosyalariListele(join(klasor, d.name)) : [join(klasor, d.name)],
  )
}

if (!existsSync(join(dist, 'index.html'))) hata('dist/ yok. Önce "npm run build" çalıştırın (npm run yayin bunu kendisi yapar).')

// Üretim derlemesi sahte veriyle yapılmışsa yayına çıkmamalı
const derlemeDosyalari = dosyalariListele(join(dist, 'assets')).filter((d) => d.endsWith('.js'))
if (derlemeDosyalari.some((d) => readFileSync(d, 'utf8').includes('doorcast-sahte-v1'))) {
  hata('Derlemede sahte (mock) API kodu var. VITE_SAHTE_API=0 ile derlendiğinden emin olun (.env.production).')
}
for (const gerekli of ['.htaccess', 'sw.js', 'manifest.webmanifest']) {
  if (!existsSync(join(dist, gerekli))) hata(`dist/${gerekli} yok (public/ klasöründen gelmeli).`)
}

rmSync(cikti, { recursive: true, force: true })
mkdirSync(hedef, { recursive: true })
cpSync(dist, hedef, { recursive: true })
// Sunucuya özel dosyalar yüklenmez: config.local.php sunucuda elle oluşturulur.
cpSync(php, join(hedef, 'api'), {
  recursive: true,
  filter: (kaynak) => !/config\.local\.php$/.test(kaynak) && !/veri-test|doorcast-data/.test(kaynak),
})

const dosyalar = dosyalariListele(hedef)
const boyut = dosyalar.reduce((t, d) => t + statSync(d).size, 0)
console.log(`\nYayın klasörü hazır: ${relative(kok, hedef)}  (${dosyalar.length} dosya, ${(boyut / 1024).toFixed(0)} KB)`)
console.log(`
Sunucuya yükleme (SFTP):
  1. ${relative(kok, hedef)} içindekileri  /home/koguz/public_html/doorcast/  klasörüne yükleyin.
  2. Veri klasörünü public_html DIŞINDA açın (örn. /home/koguz/doorcast-data, PHP yazabilmeli).
  3. Sunucuda  public_html/doorcast/api/config.local.php  dosyasını config.local.example.php'den
     kopyalayıp doldurun:  VERI_DIZINI  ve  PI_API_ANAHTARI (uzun, rastgele).
  4. https://homes.ieu.edu.tr/koguz/doorcast/ adresini açın; kurulum ekranı gelmeli.
  5. /koguz/doorcast/kapi ve /mesaj adreslerini doğrudan açıp deneyin (mod_rewrite çalışıyor mu).
`)
