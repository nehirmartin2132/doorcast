<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';

oturumu_baslat();
$_SESSION = [];
session_destroy();

// Tarayıcıdaki çerezi de sil
$ayar = oturum_cerez_ayarlari();
setcookie(OTURUM_COOKIE_ADI, '', [
    'expires' => time() - 3600,
    'path' => $ayar['path'],
    'httponly' => true,
    'samesite' => 'Strict',
    'secure' => $ayar['secure'],
]);

json_gonder(['basarili' => true]);
