<?php
declare(strict_types=1);

// Ortak dosyalar flock ile kilitlenir, yazma önce geçici dosyaya yapılıp
// sonra atomik olarak rename edilir (yarım yazılmış dosya asla okunmaz).

function json_oku(string $yol, $varsayilan = null)
{
    if (!file_exists($yol)) {
        return $varsayilan;
    }
    $tutamac = @fopen($yol, 'r');
    if ($tutamac === false) {
        return $varsayilan;
    }
    flock($tutamac, LOCK_SH);
    $icerik = stream_get_contents($tutamac);
    flock($tutamac, LOCK_UN);
    fclose($tutamac);
    $veri = json_decode((string) $icerik, true);
    return $veri === null ? $varsayilan : $veri;
}

function json_yaz(string $yol, $veri): void
{
    $dizin = dirname($yol);
    if (!is_dir($dizin) && !@mkdir($dizin, 0750, true) && !is_dir($dizin)) {
        throw new RuntimeException('Klasör oluşturulamadı');
    }
    $icerik = json_encode($veri, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    if ($icerik === false) {
        throw new RuntimeException('Veri JSON\'a çevrilemedi');
    }
    $gecici = $yol . '.tmp.' . getmypid() . '.' . bin2hex(random_bytes(3));
    $tutamac = @fopen($gecici, 'w');
    if ($tutamac === false) {
        throw new RuntimeException('Geçici dosya açılamadı');
    }
    flock($tutamac, LOCK_EX);
    fwrite($tutamac, $icerik);
    fflush($tutamac);
    flock($tutamac, LOCK_UN);
    fclose($tutamac);
    if (!@rename($gecici, $yol)) {
        @unlink($gecici);
        throw new RuntimeException('Dosya yazılamadı');
    }
}

// Oku-değiştir-yaz işlemlerinin aynı anda çalışıp birbirini ezmemesi için adlandırılmış kilit.
// Dönen kaynağı kilit_birak() ile bırakın.
function kilit_al(string $ad)
{
    $tutamac = fopen(VERI_DIZINI . '/' . $ad . '.lock', 'c');
    if ($tutamac === false) {
        throw new RuntimeException('Kilit dosyası açılamadı');
    }
    flock($tutamac, LOCK_EX);
    return $tutamac;
}

function kilit_birak($tutamac): void
{
    flock($tutamac, LOCK_UN);
    fclose($tutamac);
}

function id_uret(): string
{
    return bin2hex(random_bytes(6));
}

// Pi'nin kendi ürettiği ya da bizim ürettiğimiz mesaj/duyuru kimliği biçimi
function id_gecerli_mi($id): bool
{
    return is_string($id) && preg_match('/^[a-f0-9]{8,32}$/', $id) === 1;
}
