<?php
declare(strict_types=1);
require __DIR__ . '/../config.php';
require __DIR__ . '/../lib/dosya.php';
require __DIR__ . '/../lib/yanit.php';
require __DIR__ . '/../lib/oturum.php';
require __DIR__ . '/../lib/dogrulama.php';
require __DIR__ . '/../lib/takvim.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    hata_gonder('Desteklenmeyen yöntem', 405);
}
pi_anahtarini_dogrula();

$dosya = VERI_DIZINI . '/takvim.json';
$govde = istek_govdesi();

// Pi takvimi çekemediyse { "hata": true } gönderir; hocaya "eşitlenemedi" görünür.
$hataVar = !empty($govde['hata']);

$etkinlikler = [];
if (!$hataVar) {
    $gelen = $govde['etkinlikler'] ?? [];
    if (!is_array($gelen) || count($gelen) > 500) {
        hata_gonder('etkinlikler en fazla 500 kayıt içeren bir liste olmalı', 422);
    }
    foreach ($gelen as $i => $e) {
        $baslangic = is_array($e) ? zaman_coz($e['baslangic'] ?? null) : null;
        $bitis = is_array($e) ? zaman_coz($e['bitis'] ?? null) : null;
        $baslik = is_array($e) ? kisa_metin($e['baslik'] ?? null, 200) : null;
        if ($baslangic === null || $bitis === null || $baslik === null) {
            hata_gonder('Geçersiz etkinlik (' . $i . ')', 422);
        }
        $etkinlik = [
            'id' => is_string($e['id'] ?? null) && strlen($e['id']) <= 100 ? $e['id'] : 'e-' . $i,
            'baslik' => $baslik,
            'baslangic' => zaman_iso($baslangic),
            'bitis' => zaman_iso($bitis),
            'tumGun' => !empty($e['tumGun']),
        ];
        // Hangi takvimden geldiği (Takvim sayfasında gösterilir); Pi henüz göndermiyorsa boş kalır.
        if (id_gecerli_mi($e['kaynakId'] ?? null)) {
            $etkinlik['kaynakId'] = $e['kaynakId'];
        }
        $etkinlikler[] = $etkinlik;
    }
}

$kilit = kilit_al('takvim');
try {
    $veri = takvim_bicimine_getir(json_oku($dosya, null) ?? []);
    // Pi henüz çoklu takvimi birleştirmiyor, bu yüzden raporu ilk linke yazar (Pi servisi görevi: docs/pi-sozlesmesi.md).
    if (isset($veri['icalLinkler'][0])) {
        $veri['icalLinkler'][0]['durum'] = $hataVar ? 'esitlenemedi' : 'bagli';
        if (!$hataVar) {
            $veri['icalLinkler'][0]['sonEsitleme'] = gmdate('c');
        }
    }
    if (!$hataVar) {
        $veri['etkinlikler'] = $etkinlikler;
    }
    json_yaz($dosya, $veri);
} finally {
    kilit_birak($kilit);
}

json_gonder(['basarili' => true]);
