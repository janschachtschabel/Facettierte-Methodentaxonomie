import math
import unittest

import direkte_kette as dk

T = {'ketten': ['a', 'b', 'c'], 'achsen': [0.0, 0.0, 0.0], 'gewichte': {'x=1': [math.log(2), 0.0, 0.0], 'x=2': [0.0, math.log(4), 0.0]}}


class TestDirekteKette(unittest.TestCase):
    def test_tabelle_als_wahrscheinlichkeit(self):
        p = dk.aus_tabelle(T, {'x=1': 1.0, 'unbekannt=1': 1.0})
        self.assertAlmostEqual(p['a'], 0.5)
        self.assertAlmostEqual(p['b'], 0.25)

    def test_halbe_angabe_zaehlt_halb(self):
        p = dk.aus_tabelle(T, {'x=2': 0.5})
        self.assertAlmostEqual(p['b'], 0.5)

    def test_genannt_ohne_leere_und_doppelte(self):
        self.assertEqual(dk.genannt({'kette': 'a', 'zweite': 'b'}), ['a', 'b'])
        self.assertEqual(dk.genannt({'kette': 'a', 'zweite': None}), ['a'])
        self.assertEqual(dk.genannt({'kette': 'a', 'zweite': 'a'}), ['a'])

    def test_wahlen_je_weg(self):
        p = {'a': 0.6, 'b': 0.3, 'c': 0.1}
        w = dk.wege(p, ['c', 'b'])
        self.assertEqual(w['Merkmale'][:2], ['a', 'b'])
        self.assertEqual(w['direkt'], ['c', 'b'])
        self.assertEqual(w['gemischt'][0], 'b')           # 0,15 + 0,25 gegen 0,30 und 0,30
        self.assertEqual(w['gemischt, nur erste genannte'][0], 'c')

    def test_ohne_nennung_bleiben_die_merkmale(self):
        p = {'a': 0.6, 'b': 0.4}
        self.assertEqual(dk.wege(p, [])['gemischt'][0], 'a')

    def test_einig_und_widerspruch(self):
        faelle = [({'Merkmale': ['a'], 'direkt': ['a']}, {'a'}), ({'Merkmale': ['a'], 'direkt': ['b']}, {'a'}),
                  ({'Merkmale': ['a'], 'direkt': ['b']}, {'b'}), ({'Merkmale': ['a'], 'direkt': ['b']}, {'a', 'b'}), ({'Merkmale': ['a'], 'direkt': ['b']}, {'c'})]
        self.assertEqual(dk.einigkeit(faelle), {'einig': 1, 'einig_passend': 1, 'uneins': 4, 'nur_merkmale': 1, 'nur_direkt': 1, 'beide': 1, 'keiner': 1})


if __name__ == '__main__':
    unittest.main()
