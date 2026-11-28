<?php
declare(strict_types=1);
require __DIR__ . '/../config.php';
require __DIR__ . '/../lib/dosya.php';
require __DIR__ . '/../lib/yanit.php';
require __DIR__ . '/../lib/oturum.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    hata_gonder('Desteklenmeyen yöntem', 405);
}
pi_anahtarini_dogrula();

$govde = istek_govdesi();
$mesaj = [
    'id' => id_uret(),
    'kaynak' => 'ses',
    'gonderenAdi' => (string) ($govde['gonderenAdi'] ?? ''),
    'metin' => (string) ($govde['metin'] ?? ''),
    'ceviriDurumu' => $govde['ceviriDurumu'] ?? 'bekliyor',
    'tarih' => gmdate('c'),
    'okundu' => false,
];
json_yaz(VERI_DIZINI . '/mesajlar/' . $mesaj['id'] . '.json', $mesaj);

json_gonder(['basarili' => true, 'id' => $mesaj['id']], 201);
