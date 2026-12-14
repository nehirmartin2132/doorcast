import unittest
from pathlib import Path
from unittest.mock import patch, Mock
from takvim import TR, datetime, esitle, birlestir, tip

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
        for ad in ["Lab – CE 221", "ARIA-LAB", "Ek Ders", "Derslik", "İdari Toplantı"]:
            self.assertEqual(tip(ad), "mesgul")

    def test_5_turkce(self):
        self.assertEqual(tip("OFİS SAATİ"), "musait")

    def test_6_tekrar(self):
        self.assertEqual([datetime.fromisoformat(e["baslangic"]).day for e in liste
                          if e["baslik"].startswith("FENG")], [9,16,23,30])

    def test_7_tum_gun(self):
        self.assertNotIn("TİK", [e["baslik"] for e in liste])


if __name__ == "__main__":
    unittest.main(verbosity=2)
