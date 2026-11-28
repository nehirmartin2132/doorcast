<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';

$dosya = VERI_DIZINI . '/duyurular.json';

function suresi_dolmamis_duyurular(array $liste): array
{
    $simdi = time();
    return array_values(array_filter($liste, function ($d) use ($simdi) {
        return strtotime($d['bitis']) > $simdi;
    }));
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $liste = suresi_dolmamis_duyurular(json_oku($dosya, []));
    json_yaz($dosya, $liste);
    json_gonder($liste);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    hoca_girisini_dogrula();
    $govde = istek_govdesi();
    $metin = trim((string) ($govde['metin'] ?? ''));
    $bitis = (string) ($govde['bitis'] ?? '');
    if ($metin === '' || $bitis === '') {
        hata_gonder('Metin ve bitiş zorunlu', 422);
    }
    $yeni = ['id' => id_uret(), 'metin' => $metin, 'bitis' => $bitis];
    $liste = suresi_dolmamis_duyurular(json_oku($dosya, []));
    array_unshift($liste, $yeni);
    json_yaz($dosya, $liste);
    json_gonder($yeni, 201);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    hoca_girisini_dogrula();
    $id = $_GET['id'] ?? '';
    $liste = array_values(array_filter(
        json_oku($dosya, []),
        fn($d) => $d['id'] !== $id
    ));
    json_yaz($dosya, $liste);
    json_gonder(['basarili' => true]);
}

hata_gonder('Desteklenmeyen yöntem', 405);
