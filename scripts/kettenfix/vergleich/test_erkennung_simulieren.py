import importlib.util
import unittest

from erkennung_simulieren import bekannt, gelesen


class Lesungen(unittest.TestCase):
    def test_bekannt_ein_und_mehrere_werte(self):
        self.assertEqual(bekannt(['konzepte', 2]), {'konzepte': 1.0})
        self.assertEqual(bekannt([['forschend', 'offen'], 1]), {'forschend': 1.0, 'offen': 1.0})
        self.assertEqual(bekannt('konzepte'), {'konzepte': 1.0})
        self.assertEqual(bekannt(None), {})
        self.assertEqual(bekannt(['keine-angabe', 1]), {})

    def test_gelesen_mit_top3(self):
        self.assertEqual(gelesen({'wert': 'a', 'p': .7, 'top3': [['a', .7], ['keine-angabe', .2], ['b', .1]]}), {'a': .7, 'b': .1})
        self.assertEqual(gelesen({'werte': [], 'top3': [['a', .3]]}), {'a': .3})
        self.assertEqual(gelesen(None), {})


@unittest.skipUnless(importlib.util.find_spec('numpy'), 'numpy fehlt')
class Simulation(unittest.TestCase):
    def setUp(self):
        from erkennung_simulieren import Messung
        # Merkmal eins entscheidet die Kette und wird in der Hälfte der Fälle falsch gelesen, zwei ist bedeutungslos und immer richtig.
        T = {'ketten': ['a', 'b'], 'achsen': [0, 0], 'gewichte': {'eins=u': [2, 0], 'eins=v': [0, 2], 'zwei=x': [0.1, 0]}}
        faelle = []
        for i in range(400):
            w = 'uv'[i % 2]
            falsch = 'vu'[i % 2] if i % 4 < 2 else w
            faelle.append({'fall': str(i), 'ok': {'ab'[i % 2]}, 'bekannt': {'eins': {w: 1.0}, 'zwei': {'x': 1.0}}, 'gelesen': {'eins': {falsch: 1.0}, 'zwei': {'x': 1.0}}})
        self.m = Messung(T, faelle, ['eins', 'zwei'])

    def test_erkennung(self):
        self.assertEqual(self.m.erkennung('eins'), 0.5)
        self.assertEqual(self.m.erkennung('zwei'), 1.0)

    def test_heute_und_obergrenze(self):
        self.assertEqual(self.m.passend({}).mean(), 0.5)
        self.assertEqual(self.m.passend({'eins': 1.0}).mean(), 1.0)
        self.assertEqual(self.m.passend({'zwei': 1.0}).mean(), 0.5)

    def test_stufe(self):
        # 80 % richtig erkannt heißt: 60 % der Fälle bekommen den bekannten Wert, drei Zehntel Verlust sind damit behoben.
        self.assertAlmostEqual(self.m.anteil('eins', 0.8), 0.6)
        self.assertEqual(self.m.anteil('zwei', 0.8), 0.0)
        self.assertAlmostEqual(self.m.passend({'eins': 0.6}).mean(), 0.8, delta=0.02)

    def test_reihenfolge(self):
        r = self.m.reihenfolge([0, 1, 2, 3])
        self.assertEqual(r[0], 'eins')

    def test_faktoren(self):
        self.assertEqual(self.m.passend({}, {'eins': 0.0}).mean(), 0.5)


if __name__ == '__main__':
    unittest.main()
