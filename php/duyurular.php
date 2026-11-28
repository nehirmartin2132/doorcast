<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';
require __DIR__ . '/lib/dogrulama.php';
require __DIR__ . '/lib/temizlik.php';

$dosya = VERI_DIZINI . '/duyurular.json';
const DUYURU_METIN_SINIRI = 200;

function duyuru_alanlari(array $govde): array
{
    $metin = kisa_metin($govde['metin'] ?? null, DUYURU_METIN_SINIRI);
    if ($metin === null) {
        hata_gonder('Metin en fazla ' . DUYURU_METIN_SINIRI . ' karakter olmalı', 422);
    }
    if ($metin === '') {
        hata_gonder('Metin ve bitiş zorunlu', 422);
    }
    $bitis = zaman_coz($govde['bitis'] ?? null);
    if ($bitis === null) {
        hata_gonder('Metin ve bitiş zorunlu', 422);
    }
    if ($bitis <= time()) {
        hata_gonder('Bitiş zamanı geçmişte olamaz', 422);
    }
    return [$metin, zaman_iso($bitis)];
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    temizlik_yap();
    $liste = json_oku($dosya, []);
    // Dosyaya her yoklamada yazılmaz; süresi dolanlar yalnızca listeden çıkarılır, silme temizlikte yapılır.
    json_gonder(suresi_dolmamis_duyurular(is_array($liste) ? $liste : []));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    hoca_girisini_dogrula();
    list($metin, $bitis) = duyuru_alanlari(istek_govdesi());
    $yeni = ['id' => id_uret(), 'metin' => $metin, 'bitis' => $bitis];
    $kilit = kilit_al('duyurular');
    try {
        $liste = suresi_dolmamis_duyurular(json_oku($dosya, []));
        array_unshift($liste, $yeni);
        json_yaz($dosya, $liste);
    } finally {
        kilit_birak($kilit);
    }
    json_gonder($yeni, 201);
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    hoca_girisini_dogrula();
    $id = $_GET['id'] ?? '';
    if (!id_gecerli_mi($id)) {
        hata_gonder('Duyuru bulunamadı', 404);
    }
    list($metin, $bitis) = duyuru_alanlari(istek_govdesi());
    $kilit = kilit_al('duyurular');
    try {
        $liste = suresi_dolmamis_duyurular(json_oku($dosya, []));
        $bulundu = null;
        foreach ($liste as $i => $d) {
            if ($d['id'] === $id) {
                $liste[$i] = $bulundu = ['id' => $id, 'metin' => $metin, 'bitis' => $bitis];
            }
        }
        if ($bulundu === null) {
            hata_gonder('Duyuru bulunamadı', 404);
        }
        json_yaz($dosya, $liste);
    } finally {
        kilit_birak($kilit);
    }
    json_gonder($bulundu);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    hoca_girisini_dogrula();
    $id = $_GET['id'] ?? '';
    $kilit = kilit_al('duyurular');
    try {
        $liste = array_values(array_filter(
            json_oku($dosya, []),
            function ($d) use ($id) {
                return is_array($d) && ($d['id'] ?? null) !== $id;
            }
        ));
        json_yaz($dosya, $liste);
    } finally {
        kilit_birak($kilit);
    }
    json_gonder(['basarili' => true]);
}

hata_gonder('Desteklenmeyen yöntem', 405);
