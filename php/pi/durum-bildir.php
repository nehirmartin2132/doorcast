<?php
declare(strict_types=1);
require __DIR__ . '/../config.php';
require __DIR__ . '/../lib/dosya.php';
require __DIR__ . '/../lib/yanit.php';
require __DIR__ . '/../lib/oturum.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    hata_gonder('Desteklenmeyen yöntem', 405);
}
pi_anahtarini_dogrula();

$ayarlar = json_oku(VERI_DIZINI . '/ayarlar.json', VARSAYILAN_AYARLAR);
if (empty($ayarlar['otomatikDurum'])) {
    json_gonder(['uygulandi' => false, 'sebep' => 'otomatik durum kapalı']);
}

$dosya = VERI_DIZINI . '/durum.json';
$mevcut = json_oku($dosya, ['tip' => 'musait', 'kaynak' => 'elle']);

// Hocanın elle seçtiği durum, bitiş saatine kadar takvimin önüne geçer;
// Pi servisi bunu ezemez (CLAUDE.md §5).
$elleHalaGecerli = ($mevcut['kaynak'] ?? '') === 'elle'
    && !empty($mevcut['bitis'])
    && strtotime($mevcut['bitis']) > time();
if ($elleHalaGecerli) {
    json_gonder(['uygulandi' => false, 'sebep' => 'elle seçilen durum hâlâ geçerli']);
}

$govde = istek_govdesi();
$gecerliTipler = ['musait', 'mesgul', 'derste', 'ofiste_degil'];
if (!in_array($govde['tip'] ?? '', $gecerliTipler, true)) {
    hata_gonder('Geçersiz durum tipi', 422);
}

json_yaz($dosya, [
    'tip' => $govde['tip'],
    'not' => null,
    'bitis' => null,
    'kaynak' => 'takvim',
    'takvimDurumu' => $govde['takvimDurumu'] ?? null,
]);

json_gonder(['uygulandi' => true]);
