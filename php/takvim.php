<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';

$dosya = VERI_DIZINI . '/takvim.json';
$varsayilan = ['icalLink' => '', 'esitlemeDurumu' => 'baglanmadi', 'etkinlikler' => []];

// Takvim linki ve önizlemesi sadece hocaya görünür (CLAUDE.md §8).
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    hoca_girisini_dogrula();
    json_gonder(json_oku($dosya, $varsayilan));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    hoca_girisini_dogrula();
    $govde = istek_govdesi();
    $veri = json_oku($dosya, $varsayilan);
    $veri['icalLink'] = (string) ($govde['icalLink'] ?? $veri['icalLink']);
    $veri['esitlemeDurumu'] = $veri['icalLink'] !== '' ? 'baglaniyor' : 'baglanmadi';
    json_yaz($dosya, $veri);
    json_gonder($veri);
}

hata_gonder('Desteklenmeyen yöntem', 405);
