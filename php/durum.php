<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';

$dosya = VERI_DIZINI . '/durum.json';
$gecerliTipler = ['musait', 'mesgul', 'derste', 'ofiste_degil'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    json_gonder(json_oku($dosya, ['tip' => 'musait', 'kaynak' => 'elle']));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    hoca_girisini_dogrula();
    $govde = istek_govdesi();
    if (!in_array($govde['tip'] ?? '', $gecerliTipler, true)) {
        hata_gonder('Geçersiz durum tipi', 422);
    }
    $durum = [
        'tip' => $govde['tip'],
        'not' => $govde['not'] ?? null,
        'bitis' => $govde['bitis'] ?? null,
        'kaynak' => 'elle',
    ];
    json_yaz($dosya, $durum);
    json_gonder($durum);
}

hata_gonder('Desteklenmeyen yöntem', 405);
