<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

function json_gonder($veri, int $kod = 200): void
{
    http_response_code($kod);
    echo json_encode($veri, JSON_UNESCAPED_UNICODE);
    exit;
}

function hata_gonder(string $mesaj, int $kod = 400): void
{
    json_gonder(['hata' => $mesaj], $kod);
}

function istek_govdesi(): array
{
    $ham = file_get_contents('php://input');
    $veri = json_decode($ham, true);
    return is_array($veri) ? $veri : [];
}
