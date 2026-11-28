<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';
require __DIR__ . '/lib/dogrulama.php';
require __DIR__ . '/lib/durum.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    hata_gonder('Desteklenmeyen yöntem', 405);
}

$hesapDosyasi = VERI_DIZINI . '/hesap.json';
$govde = istek_govdesi();
$eposta = is_string($govde['eposta'] ?? null) ? trim($govde['eposta']) : '';
$sifre = is_string($govde['sifre'] ?? null) ? $govde['sifre'] : '';

if (strlen($eposta) > 120 || !filter_var($eposta, FILTER_VALIDATE_EMAIL)) {
    hata_gonder('Geçerli bir e-posta girin', 422);
}
if (strlen($sifre) < 6) {
    hata_gonder('Şifre en az 6 karakter olmalı', 422);
}
if (strlen($sifre) > 72) {
    hata_gonder('Şifre en fazla 72 karakter olmalı', 422); // bcrypt sınırı
}

// İki istek aynı anda gelse bile hesap yalnızca bir kez oluşur
$kilit = kilit_al('kurulum');
try {
    if (file_exists($hesapDosyasi)) {
        hata_gonder('Hesap zaten var', 409);
    }
    json_yaz($hesapDosyasi, [
        'eposta' => $eposta,
        'sifreHash' => password_hash($sifre, PASSWORD_DEFAULT),
    ]);

    if (!file_exists(VERI_DIZINI . '/durum.json')) {
        json_yaz(VERI_DIZINI . '/durum.json', varsayilan_durum());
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
} finally {
    kilit_birak($kilit);
}

oturumu_baslat();
$_SESSION['giris_yapildi'] = true;
session_regenerate_id(true);

json_gonder(['basarili' => true]);
