import unittest

from merkmale_messen import FELDER, treffer_je_grundlage, weich, zusammen


class MerkmaleMessen(unittest.TestCase):
    def test_nur_gleiche_lesungen_zaehlen_und_die_kleinere_grundlage_gilt(self):
        les = {'a': {'m': {'zielart': ['x', 2]}, 'm2': {'zielart': ['x', 1]}},
               'b': {'m': {'zielart': ['x', 2]}, 'm2': {'zielart': ['y', 2]}},
               'c': {'m': {'zielart': ['x', 2]}, 'm2': {'zielart': ['x', 2]}}}
        v1 = {f: {'zielart': {'wert': 'x'}} for f in les}
        v2 = {**v1, 'c': {'zielart': {'wert': 'y'}}}
        self.assertEqual(treffer_je_grundlage(les, [v1, v2], 'zielart', les), {'alle': (0.75, 2), 1: (1.0, 1), 2: (0.5, 1)})

    def test_zwei_lesungen_zaehlen_je_zur_haelfte(self):
        a = {k: ['x', 2] for k in FELDER}
        o = zusammen(a, {**a, 'zielart': ['y', 0]})
        self.assertEqual((o['zielart=x'], o['zielart=y'], o['handlung=x']), (0.5, 0.5, 1.0))

    def test_vorhersagen_zaehlen_mit_wahrscheinlichkeit(self):
        v = {k: {'top3': [['x', 0.7], ['y', 0.3]]} for k in FELDER}
        self.assertEqual(weich(v)['zielart=y'], 0.3)


if __name__ == '__main__':
    unittest.main()
