<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    hata_gonder('Desteklenmeyen yöntem', 405);
}

$hesapDosyasi = VERI_DIZINI . '/hesap.json';
if (file_exists($hesapDosyasi)) {
    hata_gonder('Hesap zaten var', 409);
}

$govde = istek_govdesi();
$eposta = trim((string) ($govde['eposta'] ?? ''));
$sifre = (string) ($govde['sifre'] ?? '');

if (!filter_var($eposta, FILTER_VALIDATE_EMAIL)) {
    hata_gonder('Geçerli bir e-posta girin', 422);
}
if (strlen($sifre) < 6) {
    hata_gonder('Şifre en az 6 karakter olmalı', 422);
}

json_yaz($hesapDosyasi, [
    'eposta' => $eposta,
    'sifreHash' => password_hash($sifre, PASSWORD_DEFAULT),
]);

if (!file_exists(VERI_DIZINI . '/durum.json')) {
    json_yaz(VERI_DIZINI . '/durum.json', ['tip' => 'musait', 'kaynak' => 'elle']);
}
if (!file_exists(VERI_DIZINI . '/ayarlar.json')) {
    json_yaz(VERI_DIZINI . '/ayarlar.json', VARSAYILAN_AYARLAR);
}
if (!file_exists(VERI_DIZINI . '/duyurular.json')) {
    json_yaz(VERI_DIZINI . '/duyurular.json', []);
}
if (!file_exists(VERI_DIZINI . '/takvim.json')) {
    json_yaz(VERI_DIZINI . '/takvim.json', [
        'icalLink' => '',
        'esitlemeDurumu' => 'baglanmadi',
        'etkinlikler' => [],
    ]);
}

oturumu_baslat();
$_SESSION['giris_yapildi'] = true;
session_regenerate_id(true);

json_gonder(['basarili' => true]);
