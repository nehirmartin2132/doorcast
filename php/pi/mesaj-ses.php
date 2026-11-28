<?php
declare(strict_types=1);
require __DIR__ . '/../config.php';
require __DIR__ . '/../lib/dosya.php';
require __DIR__ . '/../lib/yanit.php';
require __DIR__ . '/../lib/oturum.php';
require __DIR__ . '/../lib/dogrulama.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    hata_gonder('Desteklenmeyen yöntem', 405);
}
pi_anahtarini_dogrula();

$govde = istek_govdesi();

// Mesaj kimliğini Pi üretir (CLAUDE.md §6): internet kesikken kuyruğa alınan mesaj
// tekrar gönderilirse aynı kimlikle gelir ve kopya oluşmaz, var olan kayıt güncellenir.
$id = $govde['id'] ?? null;
if ($id === null) {
    $id = id_uret();
} elseif (!id_gecerli_mi($id)) {
    hata_gonder('Geçersiz mesaj kimliği (8-32 küçük hex karakter olmalı)', 422);
}

$ad = kisa_metin($govde['gonderenAdi'] ?? '', 80);
$metin = kisa_metin($govde['metin'] ?? '', 5000);
if ($ad === null || $metin === null) {
    hata_gonder('gonderenAdi en fazla 80, metin en fazla 5000 karakter olmalı', 422);
}
$ceviri = $govde['ceviriDurumu'] ?? 'bekliyor';
if (!in_array($ceviri, ['bekliyor', 'tamam', 'hata'], true)) {
    hata_gonder('ceviriDurumu bekliyor, tamam ya da hata olmalı', 422);
}

$yol = VERI_DIZINI . '/mesajlar/' . $id . '.json';
$kilit = kilit_al('mesajlar');
try {
    $var = json_oku($yol);
    $mesaj = [
        'id' => $id,
        'kaynak' => 'ses',
        'gonderenAdi' => $ad,
        'metin' => $metin,
        'ceviriDurumu' => $ceviri,
        'tarih' => is_array($var) && isset($var['tarih']) ? $var['tarih'] : gmdate('c'),
        'okundu' => is_array($var) ? !empty($var['okundu']) : false,
    ];
    json_yaz($yol, $mesaj);
} finally {
    kilit_birak($kilit);
}

json_gonder(['basarili' => true, 'id' => $id], is_array($var) ? 200 : 201);
