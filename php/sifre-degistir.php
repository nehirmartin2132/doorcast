<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';
require __DIR__ . '/lib/hiz_sinirlama.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    hata_gonder('Desteklenmeyen yöntem', 405);
}
hoca_girisini_dogrula();

// Mevcut şifreyi tahmin etmeye karşı: 5 dakikada 5 yanlış denemeden sonra kapanır.
$sinirAnahtari = 'sifre_' . istemci_ip();
if (hiz_engellendi_mi($sinirAnahtari, 5, 300)) {
    hata_gonder('Çok fazla deneme yapıldı, birkaç dakika sonra tekrar deneyin', 429);
}

$govde = istek_govdesi();
$mevcut = is_string($govde['mevcutSifre'] ?? null) ? $govde['mevcutSifre'] : '';
$yeni = is_string($govde['yeniSifre'] ?? null) ? $govde['yeniSifre'] : '';

if (strlen($yeni) < 6) {
    hata_gonder('Yeni şifre en az 6 karakter olmalı', 422);
}
if (strlen($yeni) > 72) {
    hata_gonder('Yeni şifre en fazla 72 karakter olmalı', 422);
}

$hesapDosyasi = VERI_DIZINI . '/hesap.json';
$kilit = kilit_al('hesap');
try {
    $hesap = json_oku($hesapDosyasi);
    if (!is_array($hesap)) {
        hata_gonder('Hesap bulunamadı', 404);
    }
    if (!password_verify($mevcut, (string) $hesap['sifreHash'])) {
        hiz_basarisizligi_kaydet($sinirAnahtari, 300);
        hata_gonder('Mevcut şifre hatalı', 400, ['alan' => 'mevcut']);
    }
    $hesap['sifreHash'] = password_hash($yeni, PASSWORD_DEFAULT);
    json_yaz($hesapDosyasi, $hesap);
} finally {
    kilit_birak($kilit);
}
hiz_sifirla($sinirAnahtari);

session_regenerate_id(true);
json_gonder(['basarili' => true]);
