"""DoorCast takvim modülü. Doğrudan çalıştırılırsa tek bir önizleme gönderir ve (otomatikDurum açıksa) şu anki durumu bildirir."""
import hashlib
import os
import re
import unicodedata
from datetime import datetime, timedelta
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

import requests
from icalendar import Calendar
import recurring_ical_events

TR = ZoneInfo("Europe/Istanbul")


def tip(baslik):
    ad = unicodedata.normalize("NFC", baslik.strip())
    ad = ad.translate(str.maketrans("İI", "iı")).lower()
    if re.match(r"ders\b", ad) or re.match(r"lab\b", ad):
        return "derste"
    if re.match(r"ofis\s+saati\b", ad):
        return "musait"
    return "mesgul"


def indir(link):
    adres = urlsplit(link)
    if adres.scheme != "https" or adres.hostname not in ("calendar.google.com", "www.google.com") or not adres.path.startswith("/calendar/ical/"):
        raise ValueError("Google Takvim iCal adresi bekleniyor.")
    # PHP anahtarı takvim sağlayıcısına gönderilmez.
    cevap = requests.get(link, timeout=20, allow_redirects=False)
    if cevap.status_code != 200:
        raise ValueError("Takvim indirilemedi.")
    return cevap.content


def yerel(an):
    return an.astimezone(TR) if an.tzinfo else an.replace(tzinfo=TR)


def birlestir(kaynaklar, ilk, son):
    kayitlar = {}
    for kaynak, veri in kaynaklar:
        takvim = Calendar.from_ical(veri)
        for e in recurring_ical_events.of(takvim).between(ilk, son):
            bas = e.decoded("DTSTART")
            if not isinstance(bas, datetime):
                continue
            bas, bit = yerel(bas), yerel(e.decoded("DTEND"))
            # Tekrarlı seride her örneğin ilk planlanan saati ayırt edicidir.
            tekrar = e.decoded("RECURRENCE-ID") if "RECURRENCE-ID" in e else bas
            zaman = yerel(tekrar) if isinstance(tekrar, datetime) else bas
            kimlik = str(e["UID"]) + "|" + zaman.isoformat()
            kod = hashlib.sha256(kimlik.encode()).hexdigest()[:24]
            kayitlar.setdefault(kod, {
                "id": kod, "baslik": (str(e.get("SUMMARY", "")).strip() or "Etkinlik")[:200],
                "baslangic": bas.isoformat(), "bitis": bit.isoformat(),
                "tumGun": False, "kaynakId": kaynak
            })
    return sorted(kayitlar.values(), key=lambda e: e["baslangic"])


def simdiki_durum(etkinlikler, an=None):
    an = yerel(an or datetime.now(TR))
    devam_eden = {
        tip(e["baslik"]) for e in etkinlikler
        if datetime.fromisoformat(e["baslangic"]) <= an < datetime.fromisoformat(e["bitis"])
    }
    # Aynı anda birden fazla etkinlik çakışırsa Derste en önde, sonra Meşgul; Müsait sadece hiçbiri yoksa.
    if "derste" in devam_eden:
        return "derste"
    if "mesgul" in devam_eden:
        return "mesgul"
    return "musait"


def esitle(api, anahtar, an=None):
    adres = urlsplit(api)
    if adres.scheme != "https" and not (adres.scheme == "http" and adres.hostname in ("localhost", "127.0.0.1")):
        raise ValueError("Yerel test dışında HTTPS gerekli.")
    kok = api.rstrip("/") + "/pi/"
    basliklar = {"X-Api-Key": anahtar, "Content-Type": "application/json"}

    def istek(yontem, yol, veri=None):
        r = requests.request(yontem, kok + yol, headers=basliklar, json=veri,
                             timeout=20, allow_redirects=False)
        if not 200 <= r.status_code < 300:
            raise RuntimeError(f"PHP {yol} HTTP {r.status_code}")
        return r

    bilgi = istek("GET", "takvim-link.php").json()
    linkler = bilgi["icalLinkler"]
    if not isinstance(linkler, list) or len(linkler) > 5:
        raise ValueError("En fazla beş takvim bekleniyor.")
    simdi = yerel(an or datetime.now(TR))
    if not linkler:
        # Takvim bağlantıları kaldırıldıysa sunucudaki eski önizlemeyi de temizle.
        istek("POST", "takvim-onizleme.php", {"etkinlikler": []})
        liste = []
    else:
        ilk = (simdi - timedelta(days=simdi.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
        try:
            kaynaklar = ((k["id"], indir(k["link"])) for k in linkler)
            liste = birlestir(kaynaklar, ilk, ilk + timedelta(days=7))
            if len(liste) > 500:
                raise ValueError("Önizleme sınırı aşıldı.")
        except Exception:
            istek("POST", "takvim-onizleme.php", {"hata": True})
            raise RuntimeError("Takvimler okunamadı veya önizleme sınırı aşıldı.") from None
        istek("POST", "takvim-onizleme.php", {"etkinlikler": liste})
    # otomatikDurum kapalıysa (hoca Ayarlar'dan kapattıysa) durum bildirmeye gerek yok.
    if bilgi.get("otomatikDurum"):
        istek("POST", "durum-bildir.php", {"tip": simdiki_durum(liste, simdi)})
    return liste


if __name__ == "__main__":
    if not os.getenv("DOORCAST_API") or not os.getenv("DOORCAST_KEY"):
        raise SystemExit("DOORCAST_API ve DOORCAST_KEY gerekli. Yerel test için python3 test_takvim.py")
    liste = esitle(os.environ["DOORCAST_API"], os.environ["DOORCAST_KEY"])
    for etkinlik in liste:
        print(etkinlik["baslangic"], tip(etkinlik["baslik"]))
    print("Şu anki durum:", simdiki_durum(liste))
