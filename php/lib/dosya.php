<?php
declare(strict_types=1);

// Ortak dosyalar flock ile kilitlenir, yazma önce geçici dosyaya yapılıp
// sonra atomik olarak rename edilir (yarım yazılmış dosya asla okunmaz).

function json_oku(string $yol, $varsayilan = null)
{
    if (!file_exists($yol)) {
        return $varsayilan;
    }
    $tutamac = fopen($yol, 'r');
    if ($tutamac === false) {
        return $varsayilan;
    }
    flock($tutamac, LOCK_SH);
    $icerik = stream_get_contents($tutamac);
    flock($tutamac, LOCK_UN);
    fclose($tutamac);
    $veri = json_decode($icerik, true);
    return $veri === null ? $varsayilan : $veri;
}

function json_yaz(string $yol, $veri): void
{
    $dizin = dirname($yol);
    if (!is_dir($dizin)) {
        mkdir($dizin, 0750, true);
    }
    $gecici = $yol . '.tmp.' . getmypid();
    $tutamac = fopen($gecici, 'w');
    flock($tutamac, LOCK_EX);
    fwrite($tutamac, json_encode($veri, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
    flock($tutamac, LOCK_UN);
    fclose($tutamac);
    rename($gecici, $yol);
}

function id_uret(): string
{
    return bin2hex(random_bytes(6));
}
