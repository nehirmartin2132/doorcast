<?php
declare(strict_types=1);
require __DIR__ . '/../config.php';
require __DIR__ . '/../lib/dosya.php';
require __DIR__ . '/../lib/yanit.php';
require __DIR__ . '/../lib/oturum.php';

// Pi servisi takvimi çekebilmek için hocanın iCal adresini buradan okur (CLAUDE.md §5, §8).
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    hata_gonder('Desteklenmeyen yöntem', 405);
}
pi_anahtarini_dogrula();

$takvim = json_oku(VERI_DIZINI . '/takvim.json', []);
$ayarlar = json_oku(VERI_DIZINI . '/ayarlar.json', VARSAYILAN_AYARLAR);
json_gonder([
    'icalLink' => is_array($takvim) ? (string) ($takvim['icalLink'] ?? '') : '',
    'otomatikDurum' => !empty($ayarlar['otomatikDurum']),
]);
