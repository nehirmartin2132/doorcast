<?php
declare(strict_types=1);

// Süresi dolan mesajlar (KVKK saklama süresi) ve duyurular her istekte silinir (CLAUDE.md §2).
// Dosya taramasını sık sık yapmamak için en fazla dakikada bir çalışır; kapı ekranı
// 4 sn'de bir sorduğu için hoca panele hiç girmese bile temizlik yapılır.
function temizlik_yap(bool $zorla = false): void
{
    $damga = VERI_DIZINI . '/.temizlik';
    if (!$zorla && file_exists($damga) && @filemtime($damga) > time() - 60) {
        return;
    }
    @touch($damga);

    $ayarlar = json_oku(VERI_DIZINI . '/ayarlar.json', VARSAYILAN_AYARLAR);
    $gun = $ayarlar['saklamaGunu'] ?? 14;
    if (!is_int($gun) || $gun < 1 || $gun > 365) {
        $gun = 14;
    }
    $sinir = time() - $gun * 86400;
    foreach (glob(VERI_DIZINI . '/mesajlar/*.json') ?: [] as $yol) {
        $mesaj = json_oku($yol);
        $tarih = is_array($mesaj) && isset($mesaj['tarih']) ? zaman_coz((string) $mesaj['tarih']) : null;
        if ($tarih === null) {
            $tarih = (int) @filemtime($yol); // tarihi okunamayan mesaj dosya zamanına göre
        }
        if ($tarih < $sinir) {
            @unlink($yol);
        }
    }

    $duyuruDosyasi = VERI_DIZINI . '/duyurular.json';
    if (file_exists($duyuruDosyasi)) {
        $liste = json_oku($duyuruDosyasi, []);
        $kalan = suresi_dolmamis_duyurular(is_array($liste) ? $liste : []);
        if (count($kalan) !== count($liste)) {
            json_yaz($duyuruDosyasi, $kalan);
        }
    }
}

function suresi_dolmamis_duyurular(array $liste): array
{
    $simdi = time();
    return array_values(array_filter($liste, function ($d) use ($simdi) {
        if (!is_array($d) || !isset($d['bitis'])) {
            return false;
        }
        $bitis = zaman_coz((string) $d['bitis']);
        return $bitis !== null && $bitis > $simdi;
    }));
}
