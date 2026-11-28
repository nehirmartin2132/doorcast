<?php
declare(strict_types=1);

// Sunucuya özel ayarlar (veri klasörü, Pi anahtarı) php/config.local.php dosyasında tutulur.
// Bu dosya repoya girmez (.gitignore); örnek için config.local.example.php'ye bak.
if (file_exists(__DIR__ . '/config.local.php')) {
    require __DIR__ . '/config.local.php';
}

// Veri, web'den erişilemeyen ayrı bir klasörde tutulur (public_html DIŞINDA).
// Öncelik: config.local.php'deki VERI_DIZINI > DOORCAST_VERI_DIZINI ortam değişkeni >
// geliştirme varsayılanı (repo kökündeki doorcast-data/ klasörü).
if (!defined('VERI_DIZINI')) {
    $ortamVeri = getenv('DOORCAST_VERI_DIZINI');
    define(
        'VERI_DIZINI',
        ($ortamVeri !== false && $ortamVeri !== '') ? rtrim($ortamVeri, '/\\') : dirname(__DIR__) . '/doorcast-data'
    );
}

function yapilandirma_hatasi(string $mesaj): void
{
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['hata' => $mesaj], JSON_UNESCAPED_UNICODE);
    exit;
}

// Veri klasörü web kökünün İÇİNDEYSE hesap ve mesaj dosyaları internetten okunabilir.
// Böyle bir kurulumda klasör oluşturulmaz ve hiçbir istek çalıştırılmaz.
function veri_web_kokunde_mi(string $veriYolu): bool
{
    $webKoku = isset($_SERVER['DOCUMENT_ROOT']) ? realpath((string) $_SERVER['DOCUMENT_ROOT']) : false;
    if ($webKoku === false || $veriYolu === '') {
        return false;
    }
    $webKoku = rtrim(str_replace('\\', '/', $webKoku), '/');
    $veriYolu = rtrim(str_replace('\\', '/', $veriYolu), '/');
    return $veriYolu === $webKoku || strpos($veriYolu . '/', $webKoku . '/') === 0;
}

$webKokundeHata = 'Veri klasörü web kökünün içinde; config.local.php ile public_html dışına taşıyın';
if (veri_web_kokunde_mi(VERI_DIZINI)) {
    yapilandirma_hatasi($webKokundeHata);
}

foreach ([VERI_DIZINI, VERI_DIZINI . '/mesajlar'] as $dizin) {
    if (!is_dir($dizin) && !@mkdir($dizin, 0750, true) && !is_dir($dizin)) {
        yapilandirma_hatasi('Veri klasörü oluşturulamadı');
    }
}
// Sembolik bağlantı yüzünden gerçek konum web kökündeyse de reddet
$gercekVeriYolu = realpath(VERI_DIZINI);
if ($gercekVeriYolu !== false && veri_web_kokunde_mi($gercekVeriYolu)) {
    yapilandirma_hatasi($webKokundeHata);
}

// İkinci savunma: Apache'de klasör yine de dışarıdan açılmasın.
if (!file_exists(VERI_DIZINI . '/.htaccess')) {
    @file_put_contents(
        VERI_DIZINI . '/.htaccess',
        "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n    Order deny,allow\n    Deny from all\n</IfModule>\n"
    );
}

// Pi servisinin kimlik doğrulaması için API anahtarı. Varsayılan YOKTUR:
// config.local.php'de PI_API_ANAHTARI ya da DOORCAST_PI_ANAHTARI ortam değişkeni gerekir.
// Anahtar yoksa Pi uçları kapalı kalır. Yalnızca `php -S` ile yerel geliştirmede
// sabit bir geliştirme anahtarı kullanılır.
if (!defined('PI_API_ANAHTARI')) {
    $ortamAnahtar = getenv('DOORCAST_PI_ANAHTARI');
    if ($ortamAnahtar !== false && $ortamAnahtar !== '') {
        define('PI_API_ANAHTARI', $ortamAnahtar);
    } elseif (PHP_SAPI === 'cli-server') {
        define('PI_API_ANAHTARI', 'gelistirme-anahtari');
    } else {
        define('PI_API_ANAHTARI', '');
    }
}

define('OTURUM_COOKIE_ADI', 'doorcast_oturum');

define('DURUM_TIPLERI', ['musait', 'mesgul', 'derste', 'ofiste_degil']);

define('VARSAYILAN_AYARLAR', [
    'ad' => '',
    'unvan' => '',
    'ofis' => '',
    'otomatikDurum' => true,
    'mesajAlma' => true,
    'sesliMesaj' => true,
    'saklamaGunu' => 14,
    'duyuruSuresi' => 4,
    'mesajBildirimi' => true,
]);
