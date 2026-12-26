import unittest

import leser_mischen as L


class Mischen(unittest.TestCase):
    def test_gewichte_summieren_zu_eins(self):
        g = L.raster(3)
        self.assertEqual(len(g), 15)
        self.assertTrue(all(abs(sum(x) - 1) < 1e-9 for x in g))
        self.assertIn((0.5, 0.5, 0.0), g)

    def test_mischung_zaehlt_anteilig(self):
        p = L.gemischt([{'a': 1.0}, {'a': 0.2, 'b': 0.8}], (0.5, 0.5))
        self.assertAlmostEqual(p['a'], 0.6)
        self.assertAlmostEqual(p['b'], 0.4)

    def test_waehlt_den_besseren_leser(self):
        gut, schlecht = {'a': 1.0}, {'b': 1.0}
        faelle = [([gut, schlecht], 'a')] * 20
        self.assertEqual(L.waehle(faelle, L.raster(2)), (1.0, 0.0))

    def test_gleichstand_nimmt_die_ausgewogene_mischung(self):
        faelle = [([{'a': 1.0}, {'a': 1.0}], 'a')] * 4
        self.assertEqual(L.waehle(faelle, L.raster(2)), (0.5, 0.5))

    def test_verteilung_liest_alle_drei_formen(self):
        self.assertEqual(L.verteilung({'m': {'a': ['x', 'wörtlich']}}, 'a'), {'x': 1.0})
        self.assertEqual(L.verteilung({'m': {'a': [['x', 0.7], ['y', 0.2]]}}, 'a'), {'x': 0.7, 'y': 0.2})
        self.assertEqual(L.verteilung({'a': {'top3': [['x', 0.9]]}}, 'a'), {'x': 0.9})
        self.assertEqual(L.verteilung({'m': {}}, 'a'), {})


if __name__ == '__main__':
    unittest.main()
