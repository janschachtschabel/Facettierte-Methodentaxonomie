"""python scripts/wlo-praxis/test_reihen.py"""
import unittest

import reihen as R


def stunde(*bereiche, detail=2):
    return {"titel": "x", "zeilen": [list(b) for b in bereiche], "minuten": None, "detail": detail}


class Reihen(unittest.TestCase):
    def test_zeilen_verlieren_nichts(self):
        t = "Kurz.\n\n" + "Ein Satz mit Inhalt. " * 60 + "\n" + "x" * 1200
        z = R.zeilen(t)
        self.assertTrue(all(0 < len(a) <= R.ZEILE for a in z))
        self.assertEqual("".join("".join(z).split()), "".join(t.split()))

    def test_pruefe(self):
        self.assertIsNone(R.pruefe({"stunden": []}, 5))
        self.assertIsNone(R.pruefe({"stunden": [stunde((1, 2), (5, 5)), stunde((3, 4))]}, 5))
        for falsch in (None, {}, {"stunden": [stunde()]}, {"stunden": [stunde((0, 2))]}, {"stunden": [stunde((1, 6))]}, {"stunden": [stunde((3, 2))]},
                       {"stunden": [stunde((1, 3)), stunde((3, 4))]}, {"stunden": [stunde((1, 2), detail=4)]}):
            self.assertIsNotNone(R.pruefe(falsch, 5), falsch)

    def test_schnitt(self):
        self.assertEqual(R.schnitt(["a", "b", "c", "d"], stunde((4, 4), (1, 2))), "a\nb\nd")

    def test_deckung(self):
        self.assertEqual(R.deckung([stunde((1, 10)), stunde((11, 20))], [stunde((1, 9)), stunde((15, 30))]), 1)

    def test_hochrechnung(self):
        self.assertEqual(R.hochrechnung([2] * 50, 1228), (2456, 2456, 2456))
        m, u, o = R.hochrechnung([0] * 40 + [10] * 10, 1228)
        self.assertTrue(u < m < o)

    def test_reihen_und_probe(self):
        alle = R.reihen()
        self.assertEqual(len(alle), 1228)
        self.assertEqual(len(set(R.probe()) & set(alle)), 50)


if __name__ == "__main__":
    unittest.main()
