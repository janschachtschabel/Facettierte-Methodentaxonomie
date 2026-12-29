"""trainiere_elementteil.py: Tafel wie elementteil der App, gewichtetes Lernen findet das Vorzeichen."""
import importlib.util
import os
import sys
import unittest

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
sys.path.insert(0, os.path.join(HIER, '..', 'kettenfix', 'vergleich'))

if not importlib.util.find_spec('numpy'):
    raise unittest.SkipTest('numpy fehlt')

import numpy as np  # noqa: E402

import trainiere_elementteil as t  # noqa: E402
from zurueckgehalten_kette import elementteil, stundenwerte  # noqa: E402

PROFILE = {'a': {'zielart': ['konzepte', '+verfahren'], 'sozialform': ['-gruppe']}, 'b': {'zielart': ['verfahren']}, 'c': {}}
MERKMALE = ['zielart', 'sozialform']


class Tafel(unittest.TestCase):
    def test_wie_elementteil(self):
        zeilen = [{'zielart=verfahren': 1.0, 'sozialform=gruppe': 1.0}, {'zielart=konzepte': 0.6, 'zielart=fakten': 0.3}, {}]
        X = t.tafel(zeilen, ['a', 'b', 'c'], PROFILE, MERKMALE)
        gew = {'zielart': [0.7, -0.4], 'sozialform': [0.2, -0.9]}
        w = np.array([0.7, -0.4, 0.2, -0.9])
        for i, z in enumerate(zeilen):
            for e, k in enumerate('abc'):
                self.assertAlmostEqual(float(X[i, e] @ w), elementteil(gew, PROFILE[k], stundenwerte(z)), places=5)

    def test_lernen_findet_das_vorzeichen(self):
        r = np.random.default_rng(0)
        n = 400
        zeilen = [{'zielart=' + ('verfahren' if r.random() < 0.5 else 'konzepte'): 1.0} for _ in range(n)]
        X = t.tafel(zeilen, ['a', 'b'], PROFILE, ['zielart'])
        # Ziel folgt der Passung: verfahren → b, konzepte → a.
        Y = np.array([[0.0, 1.0] if 'zielart=verfahren' in z else [1.0, 0.0] for z in zeilen])
        w = t.lerne(X, Y, np.zeros((n, 2)), np.ones(n), strafe=1.0)
        self.assertGreater(w[0], 0)


if __name__ == '__main__':
    unittest.main()
