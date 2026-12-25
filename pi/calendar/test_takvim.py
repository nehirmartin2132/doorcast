import unittest
from pathlib import Path
from unittest.mock import patch, Mock
from takvim import TR, datetime, esitle, birlestir, tip, simdiki_durum

dosyalar = sorted((Path(__file__).parent / "tests").glob("*.ics"))
veriler = [(f"{i:012x}", yol.read_bytes()) for i, yol in enumerate(dosyalar, 1)]
ilk = datetime(2026, 12, 1, tzinfo=TR)
liste = birlestir(veriler, ilk, datetime(2027, 1, 1, tzinfo=TR))
linkler = [dict(id=k, etiket=k, link=f"https://calendar.google.com/calendar/ical/{k}/basic.ics")
           for k, _ in veriler]


class TestTakvim(unittest.TestCase):
    @patch("takvim.requests.get")
    @patch("takvim.requests.request")
    def test_1_ve_3_indirme_ve_onizleme(self, php, google):
        php.return_value.status_code = 200
        php.return_value.json.return_value = {"icalLinkler": linkler, "icalLink": "eski"}
        google.side_effect = [Mock(status_code=200, content=v) for _, v in veriler]
        sonuc = esitle("http://localhost:8000", "test", datetime(2026,12,9,tzinfo=TR))
        self.assertEqual([c.args[0] for c in google.call_args_list], [k["link"] for k in linkler])
        self.assertTrue(all("headers" not in c.kwargs for c in google.call_args_list))
        self.assertEqual(php.call_args_list[0].args, ("GET","http://localhost:8000/pi/takvim-link.php"))
        self.assertEqual(php.call_args.args, ("POST","http://localhost:8000/pi/takvim-onizleme.php"))
        self.assertEqual(php.call_args.kwargs["json"], {"etkinlikler":sonuc})
        self.assertEqual({e["kaynakId"] for e in sonuc}, {k for k,_ in veriler})

    @patch("takvim.requests.request")
    def test_bos_takvimler_eski_onizlemeyi_temizler(self, php):
        php.side_effect = [
            Mock(status_code=200, json=Mock(return_value={"icalLinkler": []})),
            Mock(status_code=200),
        ]
        sonuc = esitle("http://localhost:8000", "test", datetime(2026, 12, 9, tzinfo=TR))
        self.assertEqual(sonuc, [])
        self.assertEqual(php.call_count, 2)
        self.assertEqual(php.call_args.args, ("POST", "http://localhost:8000/pi/takvim-onizleme.php"))
        self.assertEqual(php.call_args.kwargs["json"], {"etkinlikler": []})

    def test_2_tekillestirme(self):
        self.assertEqual(sum(e["baslik"]=="İdari Toplantı" for e in liste), 1)

    def test_4_baslik(self):
        self.assertEqual(tip("Ders – CE 221"), "derste")
        self.assertEqual(tip("Lab – CE 221"), "derste")
        for ad in ["ARIA-LAB", "Ek Ders", "Derslik", "İdari Toplantı"]:
            self.assertEqual(tip(ad), "mesgul")

    def test_5_turkce(self):
        self.assertEqual(tip("OFİS SAATİ"), "musait")

    def test_6_tekrar(self):
        self.assertEqual([datetime.fromisoformat(e["baslangic"]).day for e in liste
                          if e["baslik"].startswith("FENG")], [9,16,23,30])

    def test_7_tum_gun(self):
        self.assertNotIn("TİK", [e["baslik"] for e in liste])

    def test_8_simdiki_durum_hicbir_etkinlik_yokken_musait(self):
        self.assertEqual(simdiki_durum(liste, datetime(2026, 12, 5, 12, 0, tzinfo=TR)), "musait")

    def test_9_simdiki_durum_derste(self):
        # Ders - CE221-1: Dec 10 08:30-11:05 (dersler.ics)
        self.assertEqual(simdiki_durum(liste, datetime(2026, 12, 10, 9, 0, tzinfo=TR)), "derste")

    def test_10_simdiki_durum_lab_derste(self):
        # Lab - CE221: Dec 10 13:05-16:35, Ders bu saatte bitmiş (dersler.ics); Lab artık Derste sayılıyor
        self.assertEqual(simdiki_durum(liste, datetime(2026, 12, 10, 14, 0, tzinfo=TR)), "derste")

    def test_11_simdiki_durum_oncelik_derste_once_gelir(self):
        cakisan = [
            {"baslik": "Ofis Saati", "baslangic": "2026-12-09T10:00:00+03:00", "bitis": "2026-12-09T11:00:00+03:00"},
            {"baslik": "Ders - CE100", "baslangic": "2026-12-09T10:30:00+03:00", "bitis": "2026-12-09T11:30:00+03:00"},
        ]
        self.assertEqual(simdiki_durum(cakisan, datetime(2026, 12, 9, 10, 45, tzinfo=TR)), "derste")

    def test_12_simdiki_durum_oncelik_mesgul_musaitten_once_gelir(self):
        cakisan = [
            {"baslik": "Ofis Saati", "baslangic": "2026-12-09T10:00:00+03:00", "bitis": "2026-12-09T11:00:00+03:00"},
            {"baslik": "Komite Toplantısı", "baslangic": "2026-12-09T10:30:00+03:00", "bitis": "2026-12-09T11:30:00+03:00"},
        ]
        self.assertEqual(simdiki_durum(cakisan, datetime(2026, 12, 9, 10, 45, tzinfo=TR)), "mesgul")

    @patch("takvim.requests.get")
    @patch("takvim.requests.request")
    def test_13_esitle_otomatik_durum_acikken_bildirir(self, php, google):
        php.return_value.status_code = 200
        php.return_value.json.return_value = {"icalLinkler": linkler, "otomatikDurum": True}
        google.side_effect = [Mock(status_code=200, content=v) for _, v in veriler]
        esitle("http://localhost:8000", "test", datetime(2026, 12, 10, 9, 0, tzinfo=TR))
        self.assertEqual(php.call_count, 3)
        self.assertEqual(php.call_args.args, ("POST", "http://localhost:8000/pi/durum-bildir.php"))
        self.assertEqual(php.call_args.kwargs["json"], {"tip": "derste"})

    @patch("takvim.requests.get")
    @patch("takvim.requests.request")
    def test_14_esitle_otomatik_durum_kapaliyken_bildirmez(self, php, google):
        php.return_value.status_code = 200
        php.return_value.json.return_value = {"icalLinkler": linkler, "otomatikDurum": False}
        google.side_effect = [Mock(status_code=200, content=v) for _, v in veriler]
        esitle("http://localhost:8000", "test", datetime(2026, 12, 10, 9, 0, tzinfo=TR))
        self.assertEqual(php.call_count, 2)
        self.assertNotIn("durum-bildir.php", php.call_args.args[1])

    @patch("takvim.requests.request")
    def test_15_esitle_takvim_yokken_otomatik_durum_musait_bildirir(self, php):
        php.side_effect = [
            Mock(status_code=200, json=Mock(return_value={"icalLinkler": [], "otomatikDurum": True})),
            Mock(status_code=200),
            Mock(status_code=200),
        ]
        esitle("http://localhost:8000", "test", datetime(2026, 12, 9, tzinfo=TR))
        self.assertEqual(php.call_count, 3)
        self.assertEqual(php.call_args.args, ("POST", "http://localhost:8000/pi/durum-bildir.php"))
        self.assertEqual(php.call_args.kwargs["json"], {"tip": "musait"})


if __name__ == "__main__":
    unittest.main(verbosity=2)
