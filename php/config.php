<?php
declare(strict_types=1);

// Veri, web'den erişilemeyen ayrı bir klasörde tutulur (public_html DIŞINDA).
// Geliştirmede bu, repo kökündeki doorcast-data/ klasörüdür.
define('VERI_DIZINI', dirname(__DIR__) . '/doorcast-data');

if (!is_dir(VERI_DIZINI)) {
    mkdir(VERI_DIZINI, 0750, true);
}
if (!is_dir(VERI_DIZINI . '/mesajlar')) {
    mkdir(VERI_DIZINI . '/mesajlar', 0750, true);
}

// Pi servisinin kimlik doğrulaması için API anahtarı.
// Üretimde ortam değişkeninden okunur; yerelde sabit bir geliştirme anahtarı kullanılır.
define('PI_API_ANAHTARI', getenv('DOORCAST_PI_ANAHTARI') ?: 'gelistirme-anahtari-degistir');

define('OTURUM_COOKIE_ADI', 'doorcast_oturum');

define('VARSAYILAN_AYARLAR', [
    'ad' => '',
    'unvan' => '',
    'ofis' => '',
    'otomatikDurum' => true,
    'mesajAlma' => true,
    'sesliMesaj' => true,
    'saklamaGunu' => 14,
    'duyuruSuresi' => 4,
]);
