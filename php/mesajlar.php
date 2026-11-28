<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';
require __DIR__ . '/lib/hiz_sinirlama.php';
require __DIR__ . '/lib/dogrulama.php';
require __DIR__ . '/lib/temizlik.php';

$dizin = VERI_DIZINI . '/mesajlar';

// KVKK: saklama süresi dolan mesajlar silinir. Hoca panele girmese de her istekte (dakikada bir) çalışır.
temizlik_yap();

function mesajlari_yukle(string $dizin): array
{
    $liste = [];
    foreach (glob($dizin . '/*.json') ?: [] as $yol) {
        $mesaj = json_oku($yol);
        if (is_array($mesaj)) {
            $liste[] = $mesaj;
        }
    }
    usort($liste, function ($a, $b) {
        return strcmp((string) ($b['tarih'] ?? ''), (string) ($a['tarih'] ?? ''));
    });
    return $liste;
}

function mesaj_yolu(string $dizin): string
{
    $id = $_GET['id'] ?? '';
    if (!id_gecerli_mi($id)) {
        hata_gonder('Mesaj bulunamadı', 404);
    }
    return $dizin . '/' . $id . '.json';
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    hoca_girisini_dogrula();
    json_gonder(mesajlari_yukle($dizin));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $ayarlar = json_oku(VERI_DIZINI . '/ayarlar.json', VARSAYILAN_AYARLAR);
    if (empty($ayarlar['mesajAlma'])) {
        hata_gonder('Şu an mesaj kabul edilmiyor', 403);
    }
    if (!hiz_sinirini_kontrol_et('mesaj_' . istemci_ip(), 10, 3600)) {
        hata_gonder('Çok fazla mesaj gönderildi, daha sonra tekrar deneyin', 429);
    }

    $govde = istek_govdesi();
    $ad = is_string($govde['gonderenAdi'] ?? null) ? trim($govde['gonderenAdi']) : '';
    $metin = is_string($govde['metin'] ?? null) ? trim($govde['metin']) : '';
    if (!gecerli_utf8($ad) || !gecerli_utf8($metin)) {
        hata_gonder('Geçersiz karakter', 422);
    }
    // Türkçe karakterler 1 karakter sayılır (bayt değil)
    if (metin_uzunlugu($ad) < 2 || metin_uzunlugu($ad) > 80) {
        hata_gonder('Ad 2-80 karakter olmalı', 422);
    }
    if (metin_uzunlugu($metin) < 1 || metin_uzunlugu($metin) > 1000) {
        hata_gonder('Mesaj 1-1000 karakter olmalı', 422);
    }

    $mesaj = [
        'id' => id_uret(),
        'kaynak' => 'form',
        'gonderenAdi' => $ad,
        'metin' => $metin,
        'tarih' => gmdate('c'),
        'okundu' => false,
    ];
    json_yaz($dizin . '/' . $mesaj['id'] . '.json', $mesaj);
    json_gonder(['basarili' => true], 201);
}

if ($_SERVER['REQUEST_METHOD'] === 'PATCH') {
    hoca_girisini_dogrula();
    $yol = mesaj_yolu($dizin);
    $govde = istek_govdesi();
    $okundu = array_key_exists('okundu', $govde) ? $govde['okundu'] : true;
    if (!is_bool($okundu)) {
        hata_gonder('okundu true ya da false olmalı', 422);
    }
    $kilit = kilit_al('mesajlar');
    try {
        $mesaj = json_oku($yol);
        if (!is_array($mesaj)) {
            hata_gonder('Mesaj bulunamadı', 404);
        }
        $mesaj['okundu'] = $okundu;
        json_yaz($yol, $mesaj);
    } finally {
        kilit_birak($kilit);
    }
    json_gonder($mesaj);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    hoca_girisini_dogrula();
    $yol = mesaj_yolu($dizin);
    if (file_exists($yol)) {
        unlink($yol);
    }
    json_gonder(['basarili' => true]);
}

hata_gonder('Desteklenmeyen yöntem', 405);
