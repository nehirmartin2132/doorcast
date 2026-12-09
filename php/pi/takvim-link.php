<?php
declare(strict_types=1);
require __DIR__ . '/../config.php';
require __DIR__ . '/../lib/dosya.php';
require __DIR__ . '/../lib/yanit.php';
require __DIR__ . '/../lib/oturum.php';
require __DIR__ . '/../lib/takvim.php';

// Pi servisi takvimleri çekebilmek için hocanın iCal adreslerini buradan okur (CLAUDE.md §5, §8).
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    hata_gonder('Desteklenmeyen yöntem', 405);
}
pi_anahtarini_dogrula();

$takvim = takvim_oku_ve_tasi(VERI_DIZINI . '/takvim.json');
$ayarlar = json_oku(VERI_DIZINI . '/ayarlar.json', VARSAYILAN_AYARLAR);
json_gonder([
    // icalLink: eski Pi servisiyle geriye uyumluluk için ilk linki taşır (Pi henüz çoklu takvimi birleştirmiyor).
    'icalLink' => $takvim['icalLinkler'][0]['link'] ?? '',
    'icalLinkler' => array_map(
        function (array $l): array {
            return ['id' => $l['id'], 'etiket' => $l['etiket'], 'link' => $l['link']];
        },
        $takvim['icalLinkler']
    ),
    'otomatikDurum' => !empty($ayarlar['otomatikDurum']),
]);
