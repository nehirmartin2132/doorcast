<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

function json_gonder($veri, int $kod = 200): void
{
    http_response_code($kod);
    echo json_encode($veri, JSON_UNESCAPED_UNICODE);
    exit;
}

function hata_gonder(string $mesaj, int $kod = 400, array $ek = []): void
{
    json_gonder(array_merge(['hata' => $mesaj], $ek), $kod);
}

// Beklenmeyen hatada ayrıntı sızdırmadan JSON döner
set_exception_handler(function (Throwable $e): void {
    error_log('doorCast: ' . $e->getMessage());
    if (!headers_sent()) {
        http_response_code(500);
    }
    echo json_encode(['hata' => 'Sunucu hatası'], JSON_UNESCAPED_UNICODE);
});

function istek_govdesi(): array
{
    // Gövde 200 KB'ı geçemez
    $ham = file_get_contents('php://input', false, null, 0, 200000);
    $veri = json_decode($ham === false ? '' : $ham, true);
    return is_array($veri) ? $veri : [];
}
