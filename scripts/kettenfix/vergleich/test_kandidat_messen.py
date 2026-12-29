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


class OhneMerkmalsdateien(unittest.TestCase):
    def test_ansatzfaelle_aus_der_lesung(self):
        from kandidat_messen import ansatz_pruefaelle
        A = {'f1': {'fall': 'f1', 'm': {'erster': ['x', 1], 'zweiter': ['y', 1]}}, 'f2': {'fall': 'f2', 'm': {'erster': ['z', 1]}}, 'f3': {'fall': 'f3', 'm': {}}}
        self.assertEqual(ansatz_pruefaelle(['f1', 'f2', 'f3', 'f4'], A), [{'fall': 'f1', 'ok': {'x', 'y'}}, {'fall': 'f2', 'ok': {'z'}}])


class MitElementteil(unittest.TestCase):
    def test_elementteil_hebt_den_passenden_kandidaten(self):
        el = {'zielart': [2.0, -2.0]}
        profile = {'a': {'zielart': ['k']}, 'b': {'zielart': ['v']}}
        faelle = [{'fall': 'f1', 'ok': {'b'}}, {'fall': 'f2', 'ok': {'b'}}]
        zeilen = {'f1': {'x=1': 1.0, 'zielart=v': 1.0}, 'f2': {'x=1': 1.0, 'zielart=v': 1.0}}
        ohne = vergleiche(HEUTE, HEUTE, faelle, {'L': zeilen.get}, 'kette')
        mit = vergleiche(HEUTE, HEUTE, faelle, {'L': zeilen.get}, 'kette', elemente=(None, el), profile=profile)
        self.assertEqual(ohne['L']['Kandidat'][0], 0.0)
        self.assertEqual(mit['L']['Kandidat'][0], 100.0)
        self.assertEqual(mit['L']['heute'][0], 0.0)


if __name__ == '__main__':
    unittest.main()
