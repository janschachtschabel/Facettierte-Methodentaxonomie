import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from neue_merkmale_messen import aus_lesung, messe, wahl  # noqa: E402


class Messen(unittest.TestCase):
    def test_wahl_rechnet_keine_angabe_heraus(self):
        v = {'wert': 'keine-angabe', 'p': .6, 'top3': [['keine-angabe', .6], ['a', .3], ['b', .1]]}
        self.assertEqual(wahl(v), (None, 'a'))
        m = {'werte': ['keine-angabe'], 'p': {'keine-angabe': .9, 'a': .2, 'b': .4}}
        self.assertEqual(wahl(m), (None, ['b']))  # nichts über 0,5: der stärkste Wert
        self.assertEqual(wahl({'werte': ['a', 'b'], 'p': {'keine-angabe': .1, 'a': .8, 'b': .7}}), (['a', 'b'], ['a', 'b']))
        self.assertEqual(wahl({'werte': [], 'p': {'a': .2, 'b': .1}}), (None, ['a']))

    def test_sagt_etwas_und_keine_angabe_zugleich_zaehlt_als_genannt(self):
        self.assertEqual(wahl({'werte': ['a', 'keine-angabe'], 'p': {'a': .8, 'keine-angabe': .6}}), (['a'], ['a']))

    def test_masse_trennen_erkennen_und_wert(self):
        gold = {'1': 'a', '2': 'a', '3': None, '4': 'b'}
        lesung = {'1': ('a', 'a'), '2': (None, 'b'), '3': ('b', 'b'), '4': ('a', 'a')}
        e = messe(gold, lesung)
        self.assertEqual((e['genannt'], e['angaben']), (3, 3))
        self.assertAlmostEqual(e['erkennen_f1'], 2 / 3, 3)
        self.assertAlmostEqual(e['wert'], 1 / 3, 3)       # richtiger Wert unter den genannten
        self.assertAlmostEqual(e['verlaesslich'], 1 / 3, 3)  # richtige unter den eigenen Angaben

    def test_bei_mehreren_werten_zaehlt_jeder_wert(self):
        self.assertEqual(messe({'1': ['a', 'b']}, {'1': (['b', 'a'], ['b', 'a'])})['wert'], 1)
        e = messe({'1': ['a', 'b'], '2': None}, {'1': (['a'], ['a']), '2': (['c'], ['c'])})
        self.assertEqual((e['wert'], e['verlaesslich']), (.5, .5))  # Schnitt durch Vereinigung; 1 von 2 behaupteten Werten stimmt

    def test_lesung_eines_sprachmodells(self):
        self.assertEqual(aus_lesung({'x': ['a', 2]}, 'x'), ('a', 'a'))
        self.assertEqual(aus_lesung({}, 'x'), (None, None))


if __name__ == '__main__':
    unittest.main()
