<?php
declare(strict_types=1);

// Dosya tabanlı basit hız sınırlama (IP başına). Veritabanı olmadığı için sayım
// VERI_DIZINI içinde küçük dosyalarda tutulur; dosyalar kilitlenerek güncellenir.

function hiz_dosyasi(string $anahtar): string
{
    return VERI_DIZINI . '/hiz_limit_' . preg_replace('/[^a-z0-9_.-]/i', '_', $anahtar) . '.json';
}

// Bir günden eski sayaç dosyalarını siler (kimsenin işine yaramazlar)
function hiz_dosyalarini_temizle(): void
{
    foreach (glob(VERI_DIZINI . '/hiz_limit_*.json') ?: [] as $yol) {
        if (@filemtime($yol) < time() - 86400) {
            @unlink($yol);
        }
    }
}

// Kilit altında sayacı okur, pencere dışındakileri atar. $ekle verilirse deneme olarak ekler.
// Dönen değer: işlemden sonraki deneme sayısı (ekleme yapılmadıysa mevcut sayı).
function hiz_sayaci(string $anahtar, int $pencereSaniye, bool $ekle): int
{
    $tutamac = @fopen(hiz_dosyasi($anahtar), 'c+');
    if ($tutamac === false) {
        return 0; // sayaç tutulamıyorsa isteği engelleme
    }
    flock($tutamac, LOCK_EX);
    $kayit = json_decode((string) stream_get_contents($tutamac), true);
    $simdi = time();
    $denemeler = [];
    if (is_array($kayit) && isset($kayit['denemeler']) && is_array($kayit['denemeler'])) {
        foreach ($kayit['denemeler'] as $t) {
            if (is_int($t) && $t > $simdi - $pencereSaniye) {
                $denemeler[] = $t;
            }
        }
    }
    if ($ekle) {
        $denemeler[] = $simdi;
    }
    ftruncate($tutamac, 0);
    rewind($tutamac);
    fwrite($tutamac, json_encode(['denemeler' => $denemeler]));
    fflush($tutamac);
    flock($tutamac, LOCK_UN);
    fclose($tutamac);
    if (random_int(1, 50) === 1) {
        hiz_dosyalarini_temizle();
    }
    return count($denemeler);
}

// Her çağrı bir deneme sayılır (mesaj formu için). Sınır aşıldıysa false döner.
function hiz_sinirini_kontrol_et(string $anahtar, int $limit, int $pencereSaniye): bool
{
    if (hiz_sayaci($anahtar, $pencereSaniye, false) >= $limit) {
        return false;
    }
    hiz_sayaci($anahtar, $pencereSaniye, true);
    return true;
}

// Giriş / şifre değiştirme için: yalnızca BAŞARISIZ denemeler sayılır.
function hiz_engellendi_mi(string $anahtar, int $limit, int $pencereSaniye): bool
{
    return hiz_sayaci($anahtar, $pencereSaniye, false) >= $limit;
}

function hiz_basarisizligi_kaydet(string $anahtar, int $pencereSaniye): void
{
    hiz_sayaci($anahtar, $pencereSaniye, true);
}

function hiz_sifirla(string $anahtar): void
{
    @unlink(hiz_dosyasi($anahtar));
}

function istemci_ip(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? 'bilinmiyor';
}
