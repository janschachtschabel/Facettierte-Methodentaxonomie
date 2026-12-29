import importlib.util
import unittest

if not all(importlib.util.find_spec(m) for m in ('numpy', 'scipy')):
    raise unittest.SkipTest('numpy und scipy fehlt')

from kandidat_messen import vergleiche

HEUTE = {'ketten': ['a', 'b'], 'achsen': [0.0, 0.0], 'gewichte': {'x=1': [1.0, 0.0]}}
BESSER = {'ketten': ['a', 'b'], 'achsen': [0.0, 0.0], 'gewichte': {'x=1': [1.0, 0.0], 'y=1': [0.0, 3.0]}}
FAELLE = [{'fall': 'f1', 'ok': {'b'}}, {'fall': 'f2', 'ok': {'a'}}]
ZEILEN = {'f1': {'x=1': 1.0, 'y=1': 1.0}, 'f2': {'x=1': 1.0}}


class Vergleich(unittest.TestCase):
    def test_gleiche_tabelle_gewinnt_nichts(self):
        e = vergleiche(HEUTE, HEUTE, FAELLE, {'L': ZEILEN.get}, 'kette')
        self.assertEqual(e['L']['heute'][0], e['L']['Kandidat'][0])
        self.assertEqual(e['L']['gegen heute'][0], 0.0)

    def test_neues_merkmal_hebt_den_treffer(self):
        e = vergleiche(HEUTE, BESSER, FAELLE, {'L': ZEILEN.get}, 'kette')
        self.assertEqual(e['L']['heute'][0], 50.0)
        self.assertEqual(e['L']['Kandidat'][0], 100.0)
        self.assertEqual(e['L']['gegen heute'][0], 50.0)


if __name__ == '__main__':
    unittest.main()
