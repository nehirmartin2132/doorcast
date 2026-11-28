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
    $yeniLink = is_string($govde['icalLink'] ?? null) ? trim($govde['icalLink']) : null;
    if ($yeniLink === null || strlen($yeniLink) > 600) {
        hata_gonder('Geçersiz takvim adresi', 422);
    }
    if ($yeniLink !== '' && !preg_match('#^https://[^\s]+$#i', $yeniLink)) {
        hata_gonder('Adres https:// ile başlamalı', 422);
    }

    $kilit = kilit_al('takvim');
    try {
        $veri = json_oku($dosya, $varsayilan);
        if (($veri['icalLink'] ?? '') !== $yeniLink) {
            // Link değişti: eski etkinlikler geçersiz, Pi yenisini çekince doldurur
            $veri['etkinlikler'] = [];
            unset($veri['sonEsitleme']);
        }
        $veri['icalLink'] = $yeniLink;
        $veri['esitlemeDurumu'] = $yeniLink !== '' ? 'baglaniyor' : 'baglanmadi';
        json_yaz($dosya, $veri);
    } finally {
        kilit_birak($kilit);
    }
    json_gonder($veri);
}

hata_gonder('Desteklenmeyen yöntem', 405);
