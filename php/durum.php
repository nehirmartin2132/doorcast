<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';
require __DIR__ . '/lib/dogrulama.php';
require __DIR__ . '/lib/temizlik.php';
require __DIR__ . '/lib/durum.php';

$dosya = VERI_DIZINI . '/durum.json';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    temizlik_yap();
    json_gonder(guncel_durum());
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    hoca_girisini_dogrula();
    $govde = istek_govdesi();

    $tip = $govde['tip'] ?? '';
    if (!is_string($tip) || !in_array($tip, DURUM_TIPLERI, true)) {
        hata_gonder('Geçersiz durum tipi', 422);
    }

    $not = null;
    if (isset($govde['not']) && $govde['not'] !== '') {
        $not = kisa_metin($govde['not'], 120);
        if ($not === null) {
            hata_gonder('Not en fazla 120 karakter olmalı', 422);
        }
        if ($not === '') {
            $not = null;
        }
    }

    $bitis = null;
    if (isset($govde['bitis']) && $govde['bitis'] !== '') {
        $bitisZamani = zaman_coz($govde['bitis']);
        if ($bitisZamani === null) {
            hata_gonder('Bitiş zamanı geçersiz', 422);
        }
        if ($bitisZamani <= time()) {
            hata_gonder('Bitiş zamanı geçmişte olamaz', 422);
        }
        $bitis = zaman_iso($bitisZamani);
    }

    $kilit = kilit_al('durum');
    try {
        $mevcut = json_oku($dosya, varsayilan_durum());
        $durum = ['tip' => $tip, 'not' => $not, 'bitis' => $bitis, 'kaynak' => 'elle'];
        if (isset($mevcut['takvimDurumu'])) {
            $durum['takvimDurumu'] = $mevcut['takvimDurumu']; // süre dolunca bu durum geçerli olacak
        }
        json_yaz($dosya, $durum);
    } finally {
        kilit_birak($kilit);
    }
    json_gonder($durum);
}

hata_gonder('Desteklenmeyen yöntem', 405);
