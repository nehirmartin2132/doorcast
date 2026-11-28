<?php
declare(strict_types=1);

// Henüz kimse bir durum seçmediğinde (ilk kurulum, ya da elle durum bitip takvimden
// bilgi yokken) görünen durum. Hocanın seçimi OLMADIĞI için kaynak 'takvim' sayılır:
// Pi servisi takvimden bir durum bildirirse bunun yerine geçer.
function varsayilan_durum(): array
{
    return ['tip' => 'musait', 'not' => null, 'bitis' => null, 'kaynak' => 'takvim'];
}

// Hocanın elle seçtiği durum hâlâ geçerli mi?
// Bitiş saati varsa o saate kadar; bitiş yoksa hoca değiştirene kadar süresizdir.
function elle_durum_gecerli_mi(array $durum): bool
{
    if (($durum['kaynak'] ?? '') !== 'elle') {
        return false;
    }
    if (empty($durum['bitis'])) {
        return true;
    }
    $bitis = zaman_coz((string) $durum['bitis']);
    return $bitis === null || $bitis > time();
}

// Güncel durumu döndürür. Elle seçilen durumun süresi dolduysa kalıcı olarak geri alınır:
// otomatik durum açık ve takvimden bir durum biliniyorsa ona, yoksa "Müsait"e döner.
function guncel_durum(): array
{
    $dosya = VERI_DIZINI . '/durum.json';
    $durum = json_oku($dosya, varsayilan_durum());
    if (($durum['kaynak'] ?? 'elle') !== 'elle' || elle_durum_gecerli_mi($durum)) {
        return $durum;
    }

    $kilit = kilit_al('durum');
    try {
        // Kilit beklenirken başka istek zaten geri almış olabilir
        $durum = json_oku($dosya, varsayilan_durum());
        if (($durum['kaynak'] ?? 'elle') !== 'elle' || elle_durum_gecerli_mi($durum)) {
            return $durum;
        }
        $ayarlar = json_oku(VERI_DIZINI . '/ayarlar.json', VARSAYILAN_AYARLAR);
        $takvimdeki = $durum['takvimDurumu'] ?? null;
        if (!empty($ayarlar['otomatikDurum']) && in_array($takvimdeki, DURUM_TIPLERI, true)) {
            $yeni = ['tip' => $takvimdeki, 'not' => null, 'bitis' => null, 'kaynak' => 'takvim', 'takvimDurumu' => $takvimdeki];
        } else {
            $yeni = varsayilan_durum();
            if (isset($durum['takvimDurumu'])) {
                $yeni['takvimDurumu'] = $durum['takvimDurumu'];
            }
        }
        json_yaz($dosya, $yeni);
        return $yeni;
    } finally {
        kilit_birak($kilit);
    }
}
