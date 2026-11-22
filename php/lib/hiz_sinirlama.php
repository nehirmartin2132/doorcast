<?php
declare(strict_types=1);

// Dosya tabanlı basit hız sınırlama (IP başına). Blaze/Cloud Functions
// olmadığı için en dayanıklı çözüm bu değil ama App Check'in yerini tutuyor.
function hiz_sinirini_kontrol_et(string $anahtar, int $limit, int $pencereSaniye): bool
{
    $guvenliAd = preg_replace('/[^a-z0-9_.]/i', '_', $anahtar);
    $dosya = VERI_DIZINI . '/hiz_limit_' . $guvenliAd . '.json';
    $simdi = time();
    $kayit = json_oku($dosya, ['denemeler' => []]);
    $kayit['denemeler'] = array_values(array_filter(
        $kayit['denemeler'],
        fn($t) => $t > $simdi - $pencereSaniye
    ));
    if (count($kayit['denemeler']) >= $limit) {
        return false;
    }
    $kayit['denemeler'][] = $simdi;
    json_yaz($dosya, $kayit);
    return true;
}

function istemci_ip(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? 'bilinmiyor';
}
