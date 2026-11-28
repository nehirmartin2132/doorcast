<?php
declare(strict_types=1);

function https_mi(): bool
{
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        return true;
    }
    return ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}

function oturum_cerez_ayarlari(): array
{
    return [
        'path' => '/koguz/doorcast',
        'httponly' => true,
        'samesite' => 'Strict',
        'secure' => https_mi(), // HTTPS'te çerez yalnızca şifreli bağlantıda gider
    ];
}

function oturumu_baslat(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params(oturum_cerez_ayarlari());
        session_name(OTURUM_COOKIE_ADI);
        session_start();
    }
}

function hoca_girisi_yapildi_mi(): bool
{
    oturumu_baslat();
    return !empty($_SESSION['giris_yapildi']);
}

function hoca_girisini_dogrula(): void
{
    if (!hoca_girisi_yapildi_mi()) {
        hata_gonder('Giriş gerekli', 401);
    }
}

function pi_anahtarini_dogrula(): void
{
    if (PI_API_ANAHTARI === '') {
        // Anahtar tanımlanmadıysa Pi uçları kapalıdır (varsayılan anahtar yok).
        hata_gonder('Pi API anahtarı sunucuda ayarlanmamış', 503);
    }
    $anahtar = $_SERVER['HTTP_X_API_KEY'] ?? '';
    if (!is_string($anahtar) || !hash_equals(PI_API_ANAHTARI, $anahtar)) {
        hata_gonder('Geçersiz API anahtarı', 401);
    }
}
