"""python scripts/wlo-praxis/test_auswerten.py"""
import unittest

import auswerten as A

WORTE = [f"wort{i}" for i in range(400)]
K = {"methode": {"abrufquiz": ""}, "phase": {"erwerb": ""}, "kette": {"experiment": ""}}
ERLAUBT = {"kette": {"experiment"}, "handlung": {"act.read"}}


def antwort(**neu):
    return {"fall": "x-1", "brauchbar": True, "art": "stunde", "anfrage": "Plane …", "merkmale": {"kette": "experiment", "handlung": None}, "kette_ok": [],
            "elemente": [["methode", "Quiz am Anfang", "abrufquiz", 9]], **neu}


class Auswerten(unittest.TestCase):
    def test_adresse(self):
        self.assertEqual(A.adresse("https://www.a.de/B/?utm_source=x&id=3#oben"), A.adresse("http://a.de/b?id=3"))
        self.assertNotEqual(A.adresse("https://a.de/x?id=3"), A.adresse("https://a.de/x?id=4"))

    def test_gleiche_herkunft(self):
        plan = " ".join(WORTE[:200])
        texte = {"t": plan, "teil": " ".join(WORTE[:80]), "fremd": " ".join(WORTE[200:])}
        self.assertEqual(A.gleiche_herkunft(texte, {"t"}), {"teil"})
        menue = {str(i): plan + f" eigen{i}" for i in range(12)}  # derselbe Baustein auf zwölf Seiten ist keine gemeinsame Herkunft
        self.assertEqual(A.gleiche_herkunft(menue, {"0"}), set())

    def test_ohne_dokument(self):
        self.assertEqual(A.ohne_dokument("=== a-www.html ===\nModul\n=== a-link1.pdf ===\nStandardblatt\n"), "=== a-www.html ===\nModul\n")

    def test_sperre_nennt_grund(self):
        z = lambda titel, url: {"titel": titel, "anbieter": "X", "url": url, "url_ursprung": ""}
        korpus = {"t": z("Plan", "https://a.de/1"), "a": z("Anders", "http://www.a.de/1/"), "b": z("plan!", "https://b.de"), "c": z("Neu", "https://c.de")}
        self.assertEqual(A.gesperrt(korpus, {"t": korpus["t"]}, {}), {"t": "testfall", "a": "adresse", "b": "titel"})

    def test_element(self):
        self.assertIsNone(A.pruefe_element(["methode", "s", "abrufquiz", 8], K))
        self.assertIsNone(A.pruefe_element(["methode", "s", None, 0, 6, "Feier"], K))
        for falsch in (["methode", "s", "gibtsnicht", 8], ["methode", "s", None, 3, 0], ["methode", "s", "abrufquiz", 3], ["methode", "s", None, 0, 6], ["ort", "s", None, 0, 0]):
            self.assertIsNotNone(A.pruefe_element(falsch, K), falsch)

    def test_ordne(self):
        a = A.ordne(antwort(), K, ERLAUBT)
        self.assertIsNone(A.S.pruefe(a, {"stellen": []}, ERLAUBT))
        self.assertIsNone(A.ordne(antwort(elemente=[["methode", "s", "falsch", 8]]), K, ERLAUBT))
        ohne = A.ordne(antwort(elemente=[["methode", "s", None, 2, 6, "Feier"]]), K, ERLAUBT)
        self.assertEqual((ohne["elemente"], ohne["ungueltig"]), ([["methode", "s", None, 0, 6, "Feier"]], []))
        nein = A.ordne({"fall": "x-1", "brauchbar": False, "grund": "nur Links"}, K, ERLAUBT)
        self.assertIsNone(A.S.pruefe(nein, {"stellen": []}, ERLAUBT))

    def test_training_ohne_test_und_vorbehalt(self):
        zeilen = [{"fall": f"x-{i}", "wlo_id": str(i), "teil": t, "lizenz": ""} for i, t in enumerate(("offen", "test", "luecke", "offen", "offen"))]
        erg = [A.ordne(antwort(fall=f"x-{i}"), K, ERLAUBT) for i in range(5)]
        erg[3]["art"] = "reihe"
        erg[4] = A.ordne({"fall": "x-4", "brauchbar": False}, K, ERLAUBT)
        zweite = [{"fall": a["fall"], "merkmale": {"kette": "experiment", "handlung": "act.read"}, "kette_ok": ["experiment"]} for a in erg]
        erg[0]["kette_ok"] = ["experiment"]
        faelle = A.trainingsfaelle(erg, zeilen, zweite)
        self.assertEqual([f["fall"] for f in faelle], ["x-0"])
        self.assertIsNone(faelle[0]["labels"]["handlung"])
        self.assertEqual(A.trainingsfaelle(erg, zeilen, []), [])

    def test_einig(self):
        a = {"merkmale": {"kette": "a", "handlung": "act.read"}, "kette_ok": ["a", "b"]}
        self.assertEqual(A.einig(a, {"merkmale": {"kette": "b", "handlung": "act.read"}, "kette_ok": ["b", "a"]}), {"kette": "a", "handlung": "act.read"})
        self.assertIsNone(A.einig(a, {"merkmale": {"kette": "b", "handlung": None}, "kette_ok": ["b"]})["kette"])


if __name__ == "__main__":
    unittest.main()
