<?php
declare(strict_types=1);

// Gelen verilerin sunucuda doğrulanması (ön yüzdeki kontroller yalnızca kolaylık içindir).

function gecerli_utf8(string $s): bool
{
    return preg_match('//u', $s) === 1;
}

// Karakter sayısı (Türkçe harfler 1 sayılır); mbstring yoksa /u ile sayılır
function metin_uzunlugu(string $s): int
{
    if (function_exists('mb_strlen')) {
        return mb_strlen($s, 'UTF-8');
    }
    $n = preg_match_all('/./su', $s);
    return $n === false ? strlen($s) : $n;
}

// ISO tarih metnini zaman damgasına çevirir; geçersizse null
function zaman_coz($deger): ?int
{
    if (!is_string($deger) || $deger === '' || strlen($deger) > 40) {
        return null;
    }
    $t = strtotime($deger);
    return $t === false ? null : $t;
}

function zaman_iso(int $zaman): string
{
    return gmdate('c', $zaman);
}

// Kısa metin alanı: kırpılmış metin döner; geçersizse null
function kisa_metin($deger, int $enFazla): ?string
{
    if (!is_string($deger) || !gecerli_utf8($deger)) {
        return null;
    }
    $metin = trim($deger);
    return metin_uzunlugu($metin) <= $enFazla ? $metin : null;
}

// Ayar güncellemesini doğrular. Yalnızca bilinen anahtarlar kabul edilir, tipler ve aralıklar denetlenir.
// Dönen: [yeniAyarlar, null] ya da [null, hataMesajı]
function ayarlari_dogrula(array $girdi, array $mevcut): array
{
    $sonuc = array_merge(VARSAYILAN_AYARLAR, array_intersect_key($mevcut, VARSAYILAN_AYARLAR));

    $metinler = ['ad' => ['Ad', 80], 'unvan' => ['Unvan', 80], 'ofis' => ['Ofis numarası', 40]];
    foreach ($metinler as $anahtar => $bilgi) {
        if (array_key_exists($anahtar, $girdi)) {
            $deger = kisa_metin($girdi[$anahtar], $bilgi[1]);
            if ($deger === null) {
                return [null, $bilgi[0] . ' en fazla ' . $bilgi[1] . ' karakter olmalı'];
            }
            $sonuc[$anahtar] = $deger;
        }
    }

    $anahtarlar = [
        'otomatikDurum' => 'Otomatik durum',
        'mesajAlma' => 'Mesaj alma',
        'sesliMesaj' => 'Sesli mesaj',
        'mesajBildirimi' => 'Mesaj bildirimi',
    ];
    foreach ($anahtarlar as $anahtar => $ad) {
        if (array_key_exists($anahtar, $girdi)) {
            if (!is_bool($girdi[$anahtar])) {
                return [null, $ad . ' açık/kapalı olmalı'];
            }
            $sonuc[$anahtar] = $girdi[$anahtar];
        }
    }

    $sayilar = [
        'saklamaGunu' => ['Mesaj saklama süresi', 1, 365, 'gün'],
        'duyuruSuresi' => ['Varsayılan duyuru süresi', 1, 720, 'saat'],
    ];
    foreach ($sayilar as $anahtar => $bilgi) {
        if (array_key_exists($anahtar, $girdi)) {
            $deger = $girdi[$anahtar];
            if (!is_int($deger) || $deger < $bilgi[1] || $deger > $bilgi[2]) {
                return [null, $bilgi[0] . ' ' . $bilgi[1] . ' ile ' . $bilgi[2] . ' ' . $bilgi[3] . ' arasında olmalı'];
            }
            $sonuc[$anahtar] = $deger;
        }
    }

    return [$sonuc, null];
}
