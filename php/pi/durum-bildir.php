<?php
declare(strict_types=1);
require __DIR__ . '/../config.php';
require __DIR__ . '/../lib/dosya.php';
require __DIR__ . '/../lib/yanit.php';
require __DIR__ . '/../lib/oturum.php';
require __DIR__ . '/../lib/dogrulama.php';
require __DIR__ . '/../lib/durum.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    hata_gonder('Desteklenmeyen yöntem', 405);
}
pi_anahtarini_dogrula();

$govde = istek_govdesi();
$tip = $govde['tip'] ?? '';
if (!is_string($tip) || !in_array($tip, DURUM_TIPLERI, true)) {
    hata_gonder('Geçersiz durum tipi', 422);
}

$ayarlar = json_oku(VERI_DIZINI . '/ayarlar.json', VARSAYILAN_AYARLAR);
if (empty($ayarlar['otomatikDurum'])) {
    json_gonder(['uygulandi' => false, 'sebep' => 'otomatik durum kapalı']);
}

$dosya = VERI_DIZINI . '/durum.json';
$kilit = kilit_al('durum');
try {
    $mevcut = json_oku($dosya, varsayilan_durum());

    // Hocanın elle seçtiği durum, bitiş saatine kadar (bitiş yoksa o durumu değiştirene kadar)
    // takvimin önüne geçer; Pi servisi bunu ezemez (CLAUDE.md §5). Yine de takvimin şu anki
    // durumu kaydedilir ki elle seçilen durumun süresi dolunca doğru durum geçerli olsun.
    if (elle_durum_gecerli_mi($mevcut)) {
        $mevcut['takvimDurumu'] = $tip;
        json_yaz($dosya, $mevcut);
        json_gonder(['uygulandi' => false, 'sebep' => 'elle seçilen durum hâlâ geçerli']);
    }

    json_yaz($dosya, [
        'tip' => $tip,
        'not' => null,
        'bitis' => null,
        'kaynak' => 'takvim',
        'takvimDurumu' => $tip,
    ]);
} finally {
    kilit_birak($kilit);
}

json_gonder(['uygulandi' => true]);
