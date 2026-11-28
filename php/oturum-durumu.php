<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';

$hesap = json_oku(VERI_DIZINI . '/hesap.json');
$girisYapildi = hoca_girisi_yapildi_mi();

$yanit = [
    'hesapVar' => is_array($hesap),
    'girisYapildi' => $girisYapildi,
];
// Giriş e-postası yalnızca giriş yapmış hocaya gösterilir
if ($girisYapildi && is_array($hesap)) {
    $yanit['eposta'] = $hesap['eposta'] ?? '';
}
json_gonder($yanit);
