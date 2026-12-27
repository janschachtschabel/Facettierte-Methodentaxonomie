import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from alte_merkmale import tabelle, vergleiche  # noqa: E402

GOLD = {'a': {'x': '1', 'y': ['p', 'q']}, 'b': {'x': '2', 'y': None}, 'c': {'x': None, 'y': []}}


def v(**je):
    return {f: {'x': {'wert': x}, 'y': {'werte': y}} for f, (x, y) in je.items()}


GUT, MITTEL = v(a=('1', ['q', 'p']), b=('2', []), c=('1', [])), v(a=('1', ['p']), b=('1', []), c=('1', []))


class AlteMerkmale(unittest.TestCase):
    def test_treffer_je_fall_ohne_etikett_zaehlt_nicht(self):
        self.assertEqual(tabelle(GOLD, GUT, ['x', 'y']), {'a': [1, 1], 'b': [1, None], 'c': [None, 1]})
        self.assertEqual(tabelle(GOLD, MITTEL, ['x', 'y']), {'a': [1, 0], 'b': [0, None], 'c': [None, 1]})

    def test_mittel_ueber_merkmale_nicht_ueber_angaben(self):
        e = vergleiche(GOLD, [(MITTEL, GUT)], ['x', 'y'])
        self.assertEqual((e['mittel']['bezug'], e['mittel']['neu'], e['mittel']['abstand'][0]), (50.0, 100.0, 50.0))
        self.assertEqual(e['je_merkmal']['x']['abstand'][0], 50.0)

    def test_seeds_werden_gemittelt(self):
        e = vergleiche(GOLD, [(MITTEL, GUT), (GUT, GUT)], ['x', 'y'])
        self.assertEqual(e['mittel']['abstand'][0], 25.0)

    def test_fehlender_fall_ist_ein_fehler(self):
        with self.assertRaisesRegex(ValueError, 'c'):
            vergleiche(GOLD, [(MITTEL, {k: x for k, x in GUT.items() if k != 'c'})], ['x', 'y'])

    def test_ohne_gemeinsame_faelle_ist_es_ein_fehler(self):
        with self.assertRaisesRegex(ValueError, 'keine Etiketten'):
            vergleiche({}, [(MITTEL, GUT)], ['x', 'y'])


if __name__ == '__main__':
    unittest.main()
