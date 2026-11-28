<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';

json_gonder([
    'hesapVar' => file_exists(VERI_DIZINI . '/hesap.json'),
    'girisYapildi' => hoca_girisi_yapildi_mi(),
]);
