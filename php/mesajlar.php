<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
require __DIR__ . '/lib/dosya.php';
require __DIR__ . '/lib/yanit.php';
require __DIR__ . '/lib/oturum.php';
require __DIR__ . '/lib/hiz_sinirlama.php';

$dizin = VERI_DIZINI . '/mesajlar';

function mesajlari_yukle(string $dizin): array
{
    $liste = [];
    foreach (glob($dizin . '/*.json') ?: [] as $yol) {
        $mesaj = json_oku($yol);
        if ($mesaj) {
            $liste[] = $mesaj;
        }
    }
    usort($liste, fn($a, $b) => strcmp($b['tarih'], $a['tarih']));
    return $liste;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    hoca_girisini_dogrula();

    // KVKK: saklama süresini aşan mesajlar panel her açıldığında silinir.
    $ayarlar = json_oku(VERI_DIZINI . '/ayarlar.json', VARSAYILAN_AYARLAR);
    $sinir = time() - (int) ($ayarlar['saklamaGunu'] ?? 14) * 86400;
    foreach (glob($dizin . '/*.json') ?: [] as $yol) {
        $mesaj = json_oku($yol);
        if ($mesaj && strtotime($mesaj['tarih']) < $sinir) {
            unlink($yol);
        }
    }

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
    $ad = trim((string) ($govde['gonderenAdi'] ?? ''));
    $metin = trim((string) ($govde['metin'] ?? ''));
    // mbstring her sunucuda garanti olmadığı için byte uzunluğu kullanılıyor
    // (Türkçe karakterlerde sınır birkaç karakter daha erken dolabilir, sorun değil).
    if (strlen($ad) < 2 || strlen($ad) > 80) {
        hata_gonder('Ad 2-80 karakter olmalı', 422);
    }
    if (strlen($metin) < 1 || strlen($metin) > 1000) {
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
    $id = basename((string) ($_GET['id'] ?? ''));
    $yol = $dizin . '/' . $id . '.json';
    $mesaj = json_oku($yol);
    if (!$mesaj) {
        hata_gonder('Mesaj bulunamadı', 404);
    }
    $mesaj['okundu'] = true;
    json_yaz($yol, $mesaj);
    json_gonder($mesaj);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    hoca_girisini_dogrula();
    $id = basename((string) ($_GET['id'] ?? ''));
    $yol = $dizin . '/' . $id . '.json';
    if (file_exists($yol)) {
        unlink($yol);
    }
    json_gonder(['basarili' => true]);
}

hata_gonder('Desteklenmeyen yöntem', 405);
