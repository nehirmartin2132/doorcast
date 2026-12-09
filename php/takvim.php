<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';
require __DIR__ . '/lib/dogrulama.php';
require __DIR__ . '/lib/takvim.php';

const TAKVIM_LINK_SINIRI = 5;

$dosya = VERI_DIZINI . '/takvim.json';

function takvim_link_alanlari(array $govde): array
{
    $etiket = kisa_metin($govde['etiket'] ?? '', 80) ?? null;
    if ($etiket === null) {
        hata_gonder('Etiket en fazla 80 karakter olmalı', 422);
    }
    $link = is_string($govde['link'] ?? null) ? trim($govde['link']) : null;
    if ($link === null || $link === '' || strlen($link) > 600) {
        hata_gonder('Geçerli bir takvim adresi girilmeli', 422);
    }
    if (!preg_match('#^https://[^\s]+$#i', $link)) {
        hata_gonder('Adres https:// ile başlamalı', 422);
    }
    return [$etiket, $link];
}

// Takvim linki ve önizlemesi sadece hocaya görünür (CLAUDE.md §8).
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    hoca_girisini_dogrula();
    json_gonder(takvim_oku_ve_tasi($dosya));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    hoca_girisini_dogrula();
    list($etiket, $link) = takvim_link_alanlari(istek_govdesi());

    $kilit = kilit_al('takvim');
    try {
        $veri = takvim_bicimine_getir(json_oku($dosya, null) ?? []);
        if (count($veri['icalLinkler']) >= TAKVIM_LINK_SINIRI) {
            hata_gonder('En fazla ' . TAKVIM_LINK_SINIRI . ' takvim linki eklenebilir', 422);
        }
        $yeni = [
            'id' => id_uret(),
            'etiket' => $etiket,
            'link' => $link,
            'durum' => 'baglaniyor',
            'sonEsitleme' => null,
        ];
        $veri['icalLinkler'][] = $yeni;
        // Yeni kaynak eklendi: Pi tüm takvimleri yeniden çekene kadar eski liste güvenilir değil.
        $veri['etkinlikler'] = [];
        json_yaz($dosya, $veri);
    } finally {
        kilit_birak($kilit);
    }
    json_gonder($yeni, 201);
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    hoca_girisini_dogrula();
    $id = $_GET['id'] ?? '';
    if (!id_gecerli_mi($id)) {
        hata_gonder('Takvim linki bulunamadı', 404);
    }
    list($etiket, $link) = takvim_link_alanlari(istek_govdesi());

    $kilit = kilit_al('takvim');
    try {
        $veri = takvim_bicimine_getir(json_oku($dosya, null) ?? []);
        $bulundu = null;
        foreach ($veri['icalLinkler'] as $i => $mevcut) {
            if ($mevcut['id'] !== $id) {
                continue;
            }
            $linkDegisti = $mevcut['link'] !== $link;
            $bulundu = [
                'id' => $id,
                'etiket' => $etiket,
                'link' => $link,
                'durum' => $linkDegisti ? 'baglaniyor' : $mevcut['durum'],
                'sonEsitleme' => $linkDegisti ? null : ($mevcut['sonEsitleme'] ?? null),
            ];
            $veri['icalLinkler'][$i] = $bulundu;
            if ($linkDegisti) {
                // Bu linkin etkinlikleri hangileri bilinmiyor (kaynakId yok), güvenli taraf: tümünü sıfırla.
                $veri['etkinlikler'] = [];
            }
        }
        if ($bulundu === null) {
            hata_gonder('Takvim linki bulunamadı', 404);
        }
        json_yaz($dosya, $veri);
    } finally {
        kilit_birak($kilit);
    }
    json_gonder($bulundu);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    hoca_girisini_dogrula();
    $id = $_GET['id'] ?? '';

    $kilit = kilit_al('takvim');
    try {
        $veri = takvim_bicimine_getir(json_oku($dosya, null) ?? []);
        $oncekiSayi = count($veri['icalLinkler']);
        $veri['icalLinkler'] = array_values(array_filter(
            $veri['icalLinkler'],
            function ($mevcut) use ($id) {
                return ($mevcut['id'] ?? null) !== $id;
            }
        ));
        if (count($veri['icalLinkler']) !== $oncekiSayi) {
            // Silinen linkin etkinlikleri hangileri bilinmiyor (kaynakId yok), güvenli taraf: tümünü sıfırla.
            $veri['etkinlikler'] = [];
        }
        json_yaz($dosya, $veri);
    } finally {
        kilit_birak($kilit);
    }
    json_gonder(['basarili' => true]);
}

hata_gonder('Desteklenmeyen yöntem', 405);
