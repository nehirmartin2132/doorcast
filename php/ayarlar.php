<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';

$dosya = VERI_DIZINI . '/ayarlar.json';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    json_gonder(json_oku($dosya, VARSAYILAN_AYARLAR));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    hoca_girisini_dogrula();
    $govde = istek_govdesi();
    $ayarlar = array_merge(VARSAYILAN_AYARLAR, json_oku($dosya, []), $govde);
    json_yaz($dosya, $ayarlar);
    json_gonder($ayarlar);
}

hata_gonder('Desteklenmeyen yöntem', 405);
