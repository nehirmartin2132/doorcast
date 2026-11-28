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

if (!hiz_sinirini_kontrol_et('giris_' . istemci_ip(), 5, 300)) {
    hata_gonder('Çok fazla deneme yapıldı, birkaç dakika sonra tekrar deneyin', 429);
}

$govde = istek_govdesi();
$eposta = trim((string) ($govde['eposta'] ?? ''));
$sifre = (string) ($govde['sifre'] ?? '');

$hesap = json_oku(VERI_DIZINI . '/hesap.json');
if (!$hesap || $hesap['eposta'] !== $eposta) {
    json_gonder(['basarili' => false, 'alan' => 'eposta', 'hata' => 'Bu e-posta ile kayıtlı hesap yok']);
}
if (!password_verify($sifre, $hesap['sifreHash'])) {
    json_gonder(['basarili' => false, 'alan' => 'sifre', 'hata' => 'Şifre yanlış']);
}

oturumu_baslat();
$_SESSION['giris_yapildi'] = true;
session_regenerate_id(true);

json_gonder(['basarili' => true]);
