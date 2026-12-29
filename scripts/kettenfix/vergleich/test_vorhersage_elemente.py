"""vorhersage_elemente.py: Vorzeichentest, Holm und Treffer unter k."""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
try:
    import numpy as np
    import vorhersage_elemente as v
except ImportError:  # pragma: no cover
    raise unittest.SkipTest('numpy oder sklearn fehlt')


class Teile(unittest.TestCase):
    def test_vorzeichen(self):
        self.assertEqual(v.vorzeichen([1, 1, 0, 1], [0, 1, 0, 1]), (1, 0, 1.0))
        b, s, p = v.vorzeichen([1] * 10, [0] * 10)
        self.assertEqual((b, s), (10, 0))
        self.assertAlmostEqual(p, 2 / 1024)

    def test_holm(self):
        e = {'kette': {'d2': {'leser': {'A': {'gegen_etiketten': {'unter_1': {'p': 0.01}, 'unter_3': {'p': 0.04}}}}}}}
        self.assertEqual(v.holm(e), 2)
        g = e['kette']['d2']['leser']['A']['gegen_etiketten']
        self.assertAlmostEqual(g['unter_1']['p_holm'], 0.02)
        self.assertAlmostEqual(g['unter_3']['p_holm'], 0.04)

    def test_unter(self):
        z = np.array([0.1, 0.9, 0.5])
        self.assertEqual(v.unter(z, ['a', 'b', 'c'], {'c'}, 1), 0.0)
        self.assertEqual(v.unter(z, ['a', 'b', 'c'], {'c'}, 2), 1.0)


if __name__ == '__main__':
    unittest.main()
