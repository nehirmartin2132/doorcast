#!/usr/bin/env bash
# doorCast kapı ekranı: Raspberry Pi'de Chromium'u kiosk (tam ekran) modunda açar ve açık tutar.
#
#  - Önce yerel pi/baglaniyor.html açılır; o sayfa ağ gelene kadar yeniden dener ve
#    <site>/kapi adresine kendisi geçer (Pi açılırken ağ geç gelirse boş hata sayfası kalmaz).
#  - Chromium kapanırsa (çökme, gece yenilemesi) otomatik yeniden başlatılır.
#  - Her gün YENILEME_SAATI'nde Chromium yeniden başlatılır (yeni site sürümü yüklenir).
#  - Ekran uykusu kapatılır, istenirse ekran döndürülür.
#
# Ayarlar: pi/kiosk.conf (örnek: kiosk.conf.example). Günlük: ~/doorcast-kiosk.log
#
# Otomatik başlatma (Raspberry Pi OS masaüstü oturumu açılınca):
#   Wayland/labwc (Bookworm):  ~/.config/labwc/autostart dosyasına şu satırı ekle:
#                                /home/pi/doorcast/pi/kiosk.sh &
#   X11/LXDE:                  pi/doorcast-kapi.desktop dosyasını ~/.config/autostart/ içine kopyala.
# Masaüstüne otomatik giriş açık olmalı: sudo raspi-config → System Options → Auto Login.
#
# Deneme için: TEK_SEFER=1 ./kiosk.sh  (Chromium bir kez açılır, kapanınca betik de biter)

set -u

KLASOR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck disable=SC1091
[ -f "$KLASOR/kiosk.conf" ] && . "$KLASOR/kiosk.conf"

SITE_ADRESI="${SITE_ADRESI:-https://homes.ieu.edu.tr/koguz/doorcast}"
YENILEME_SAATI="${YENILEME_SAATI:-04:00}"
EKRAN_YONU="${EKRAN_YONU:-}"
EKRAN_CIKISI="${EKRAN_CIKISI:-}"
CHROMIUM="${CHROMIUM:-}"
GUNLUK="${GUNLUK:-$HOME/doorcast-kiosk.log}"
KAPI_ADRESI="${SITE_ADRESI%/}/kapi"

gunluk() { printf '%s %s\n' "$(date '+%F %T')" "$*" >>"$GUNLUK" 2>/dev/null || true; }

chromium_bul() {
  if [ -n "$CHROMIUM" ]; then echo "$CHROMIUM"; return 0; fi
  for aday in chromium chromium-browser; do
    if command -v "$aday" >/dev/null 2>&1; then echo "$aday"; return 0; fi
  done
  return 1
}

adres_kodla() {
  if command -v python3 >/dev/null 2>&1; then
    python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""))' "$1"
  else
    printf '%s' "$1"
  fi
}

# Ekranın uykuya geçmesini ve karartmayı kapatır (X11 ve Wayland için ayrı yollar)
ekrani_uyanik_tut() {
  if command -v xset >/dev/null 2>&1 && [ -n "${DISPLAY:-}" ]; then
    xset s off 2>/dev/null; xset -dpms 2>/dev/null; xset s noblank 2>/dev/null
    gunluk "xset ile ekran uykusu kapatıldı"
  fi
  if command -v raspi-config >/dev/null 2>&1; then
    # 1 = karartma kapalı (Raspberry Pi OS). Yetki yoksa sessizce geçer.
    sudo -n raspi-config nonint do_blanking 1 2>/dev/null && gunluk "raspi-config ile karartma kapatıldı"
  fi
}

# Ekran yönü: EKRAN_YONU = normal | 90 | 180 | 270 (boşsa dokunulmaz)
ekrani_dondur() {
  [ -z "$EKRAN_YONU" ] && return 0
  if command -v wlr-randr >/dev/null 2>&1 && [ -n "${WAYLAND_DISPLAY:-}" ]; then
    cikis="${EKRAN_CIKISI:-$(wlr-randr | awk '/^[^ ]/ {print $1; exit}')}"
    [ -n "$cikis" ] && wlr-randr --output "$cikis" --transform "$EKRAN_YONU" && gunluk "wlr-randr: $cikis → $EKRAN_YONU"
  elif command -v xrandr >/dev/null 2>&1 && [ -n "${DISPLAY:-}" ]; then
    cikis="${EKRAN_CIKISI:-$(xrandr | awk '/ connected/ {print $1; exit}')}"
    case "$EKRAN_YONU" in
      90) yon=right ;; 180) yon=inverted ;; 270) yon=left ;; *) yon=normal ;;
    esac
    [ -n "$cikis" ] && xrandr --output "$cikis" --rotate "$yon" && gunluk "xrandr: $cikis → $yon"
  else
    gunluk "UYARI: ekran döndürülemedi (wlr-randr/xrandr yok ya da grafik oturumu bulunamadı)"
  fi
}

# Bir sonraki YENILEME_SAATI'ne kadar kaç saniye kaldığını yazar
saniye_kaldi() {
  hedef="$(date -d "today $YENILEME_SAATI" +%s 2>/dev/null)" || { echo 86400; return; }
  simdi="$(date +%s)"
  if [ "$hedef" -le "$simdi" ]; then hedef="$(date -d "tomorrow $YENILEME_SAATI" +%s)"; fi
  echo $((hedef - simdi))
}

CHROMIUM_KOMUTU="$(chromium_bul)" || {
  gunluk "HATA: chromium bulunamadı (sudo apt install chromium)"
  echo "HATA: chromium bulunamadı. Kurmak için: sudo apt install chromium" >&2
  exit 1
}

gunluk "kiosk başlıyor: $KAPI_ADRESI (yenileme $YENILEME_SAATI, chromium: $CHROMIUM_KOMUTU)"
ekrani_uyanik_tut
ekrani_dondur

BASLANGIC_SAYFASI="file://$KLASOR/baglaniyor.html?hedef=$(adres_kodla "$KAPI_ADRESI")"

while true; do
  PROFIL="$(mktemp -d "${TMPDIR:-/tmp}/doorcast-kiosk.XXXXXX")"
  basladi="$(date +%s)"
  gunluk "chromium açılıyor"
  "$CHROMIUM_KOMUTU" \
    --kiosk \
    --noerrdialogs \
    --disable-infobars \
    --no-first-run \
    --disable-session-crashed-bubble \
    --disable-translate \
    --overscroll-history-navigation=0 \
    --check-for-update-interval=31536000 \
    --user-data-dir="$PROFIL" \
    "$BASLANGIC_SAYFASI" &
  CHROMIUM_PID=$!

  # Gece yenilemesi: zamanı gelince Chromium'u kapatır, döngü yeniden açar
  ( sleep "$(saniye_kaldi)"; kill "$CHROMIUM_PID" 2>/dev/null ) &
  ZAMANLAYICI_PID=$!

  wait "$CHROMIUM_PID"
  cikis=$?
  kill "$ZAMANLAYICI_PID" 2>/dev/null
  wait "$ZAMANLAYICI_PID" 2>/dev/null
  rm -rf "$PROFIL"
  gunluk "chromium kapandı (çıkış kodu $cikis)"

  [ "${TEK_SEFER:-0}" = "1" ] && exit "$cikis"

  # Hemen kapanıp duruyorsa (örn. grafik oturumu hazır değil) işlemciyi yormamak için bekle
  if [ $(($(date +%s) - basladi)) -lt 15 ]; then sleep 10; else sleep 2; fi
done
