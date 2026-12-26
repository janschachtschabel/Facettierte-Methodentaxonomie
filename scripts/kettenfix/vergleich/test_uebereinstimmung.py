import unittest

import uebereinstimmung as U


class Uebereinstimmung(unittest.TestCase):
    def test_keine_angabe_und_fehlend_sind_dasselbe_listen_ohne_reihenfolge(self):
        self.assertEqual([U.wert({'a': w}, 'a') for w in (None, ['keine-angabe', 0], [[], 1])] + [U.wert({}, 'a')], [None] * 4)
        self.assertEqual(U.wert({'a': [['y', 'x'], 1]}, 'a'), U.wert({'a': [['x', 'y'], 2]}, 'a'))

    def test_kappa(self):
        self.assertEqual(U.kappa([('x', 'x'), ('y', 'y')]), 1)
        self.assertAlmostEqual(U.kappa([('x', 'x'), ('x', 'y'), ('y', 'x'), ('y', 'y')]), 0)
        self.assertIsNone(U.kappa([('x', 'x')] * 3))  # nur ein Wert: nicht bestimmbar

    def test_vergleich_trennt_weglassen_von_anderem_wert(self):
        a = {1: {'m': {'k': ['x', 2]}}, 2: {'m': {'k': ['x', 2]}}, 3: {'m': {'k': ['y', 2]}}, 4: {'m': {'k': ['y', 1]}}}
        b = {1: {'m': {'k': ['x', 1]}}, 2: {'m': {'k': ['y', 1]}}, 3: {'m': {}}, 4: {'m': {'k': ['y', 1]}}, 5: {'m': {}}}
        z = U.vergleich(a, b, 'k')
        self.assertEqual((z['faelle'], z['gesetzt_a'], z['gesetzt_b'], z['beide_gesetzt'], round(z['gleich_wenn_beide'], 1)), (4, 100, 75, 3, 66.7))


if __name__ == '__main__':
    unittest.main()
