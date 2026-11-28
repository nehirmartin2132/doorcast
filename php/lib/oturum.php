<?php
declare(strict_types=1);

function oturumu_baslat(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'path' => '/koguz/doorcast',
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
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
    $anahtar = $_SERVER['HTTP_X_API_KEY'] ?? '';
    if (!hash_equals(PI_API_ANAHTARI, $anahtar)) {
        hata_gonder('Geçersiz API anahtarı', 401);
    }
}
