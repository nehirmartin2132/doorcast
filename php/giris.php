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

// Yalnızca BAŞARISIZ denemeler sayılır: 5 dakikada 5 yanlış denemeden sonra giriş kapanır.
$sinirAnahtari = 'giris_' . istemci_ip();
if (hiz_engellendi_mi($sinirAnahtari, 5, 300)) {
    hata_gonder('Çok fazla deneme yapıldı, birkaç dakika sonra tekrar deneyin', 429);
}

$govde = istek_govdesi();
$eposta = is_string($govde['eposta'] ?? null) ? trim($govde['eposta']) : '';
$sifre = is_string($govde['sifre'] ?? null) ? $govde['sifre'] : '';

$hesap = json_oku(VERI_DIZINI . '/hesap.json');
if (!is_array($hesap) || ($hesap['eposta'] ?? null) !== $eposta) {
    hiz_basarisizligi_kaydet($sinirAnahtari, 300);
    json_gonder(['basarili' => false, 'alan' => 'eposta', 'hata' => 'Bu e-posta ile kayıtlı hesap yok']);
}
if (!password_verify($sifre, (string) $hesap['sifreHash'])) {
    hiz_basarisizligi_kaydet($sinirAnahtari, 300);
    json_gonder(['basarili' => false, 'alan' => 'sifre', 'hata' => 'Şifre yanlış']);
}

hiz_sifirla($sinirAnahtari);
oturumu_baslat();
$_SESSION['giris_yapildi'] = true;
session_regenerate_id(true);

json_gonder(['basarili' => true]);
