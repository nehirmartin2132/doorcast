<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';
require __DIR__ . '/lib/dogrulama.php';

$dosya = VERI_DIZINI . '/ayarlar.json';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $kayitli = json_oku($dosya, []);
    json_gonder(array_merge(VARSAYILAN_AYARLAR, array_intersect_key(is_array($kayitli) ? $kayitli : [], VARSAYILAN_AYARLAR)));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    hoca_girisini_dogrula();
    $kilit = kilit_al('ayarlar');
    try {
        $mevcut = json_oku($dosya, []);
        list($ayarlar, $hata) = ayarlari_dogrula(istek_govdesi(), is_array($mevcut) ? $mevcut : []);
        if ($hata !== null) {
            hata_gonder($hata, 422);
        }
        json_yaz($dosya, $ayarlar);
    } finally {
        kilit_birak($kilit);
    }
    json_gonder($ayarlar);
}

hata_gonder('Desteklenmeyen yöntem', 405);
