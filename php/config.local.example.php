<?php
// Bu dosyayı config.local.php adıyla kopyalayıp sunucuya göre doldurun.
// config.local.php repoya girmez ve web'den erişilemez (.htaccess).

// Veri klasörü: public_html DIŞINDA olmalı (örn. /home/koguz/doorcast-data).
define('VERI_DIZINI', '/home/koguz/doorcast-data');

// Pi servisinin X-Api-Key başlığında göndereceği gizli anahtar (uzun ve rastgele olsun).
define('PI_API_ANAHTARI', 'BURAYA-UZUN-RASTGELE-BIR-ANAHTAR-YAZIN');
