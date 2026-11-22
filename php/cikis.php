<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';

oturumu_baslat();
$_SESSION = [];
session_destroy();

json_gonder(['basarili' => true]);
