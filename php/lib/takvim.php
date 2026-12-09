<?php
declare(strict_types=1);

// takvim.json okuma/taşıma: hoca ekranı (takvim.php) ve Pi uçları (pi/*.php) ortak kullanır.

function takvim_varsayilan(): array
{
    return ['icalLinkler' => [], 'etkinlikler' => []];
}

// Eski tek-link biçiminden (icalLink/esitlemeDurumu/sonEsitleme) yeni icalLinkler[] listesine taşır.
function takvim_bicimine_getir(array $veri): array
{
    if (array_key_exists('icalLinkler', $veri) && is_array($veri['icalLinkler'])) {
        if (!isset($veri['etkinlikler']) || !is_array($veri['etkinlikler'])) {
            $veri['etkinlikler'] = [];
        }
        return $veri;
    }

    $eskiLink = is_string($veri['icalLink'] ?? null) ? trim($veri['icalLink']) : '';
    return [
        'icalLinkler' => $eskiLink === '' ? [] : [[
            'id' => id_uret(),
            'etiket' => '',
            'link' => $eskiLink,
            'durum' => is_string($veri['esitlemeDurumu'] ?? null) ? $veri['esitlemeDurumu'] : 'baglaniyor',
            'sonEsitleme' => $veri['sonEsitleme'] ?? null,
        ]],
        'etkinlikler' => is_array($veri['etkinlikler'] ?? null) ? $veri['etkinlikler'] : [],
    ];
}

// Dosyayı okur; eski biçimdeyse taşır ve diske yazar. Kilitsiz çağrılabilir (okuma amaçlı).
function takvim_oku_ve_tasi(string $dosya): array
{
    $ham = json_oku($dosya, null);
    if ($ham === null || !is_array($ham)) {
        return takvim_varsayilan();
    }
    if (array_key_exists('icalLinkler', $ham) && is_array($ham['icalLinkler'])) {
        return takvim_bicimine_getir($ham);
    }
    $kilit = kilit_al('takvim');
    try {
        $guncel = json_oku($dosya, null);
        $veri = takvim_bicimine_getir(is_array($guncel) ? $guncel : []);
        json_yaz($dosya, $veri);
    } finally {
        kilit_birak($kilit);
    }
    return $veri;
}
