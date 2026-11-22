<?php
declare(strict_types=1);
require __DIR__ . '/../config.php';
require __DIR__ . '/../lib/dosya.php';
require __DIR__ . '/../lib/yanit.php';
require __DIR__ . '/../lib/oturum.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    hata_gonder('Desteklenmeyen yöntem', 405);
}
pi_anahtarini_dogrula();

$dosya = VERI_DIZINI . '/takvim.json';
$varsayilan = ['icalLink' => '', 'esitlemeDurumu' => 'baglanmadi', 'etkinlikler' => []];

$govde = istek_govdesi();
$veri = json_oku($dosya, $varsayilan);
$veri['etkinlikler'] = $govde['etkinlikler'] ?? [];
$veri['esitlemeDurumu'] = 'bagli';
$veri['sonEsitleme'] = gmdate('c');
json_yaz($dosya, $veri);

json_gonder(['basarili' => true]);
