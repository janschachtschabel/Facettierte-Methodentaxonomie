import importlib.util
import unittest

if not all(importlib.util.find_spec(m) for m in ('numpy', 'scipy')):
    raise unittest.SkipTest('numpy und scipy fehlt')

import numpy as np

from aufsatz import Tabelle, lerne_aufsatz, matrix, softmax, spalten


class Aufsatz(unittest.TestCase):
    def test_tabelle_rechnet_wie_die_app(self):
        t = Tabelle({'ketten': ['a', 'b'], 'achsen': [0.5, 0], 'gewichte': {'x=1': [1, -1]}}, 'kette')
        assert np.allclose(t.z({'x=1': 0.5, 'neu=2': 1}), [1.0, -0.5])


    def test_ansatz_ohne_vorsilbe(self):
        t = Tabelle({'ansaetze': [{'id': 'approach.forschend'}, {'id': 'keiner'}], 'achsen': [0, 0], 'gewichte': {}}, 'ansatz')
        assert t.kandidaten == ['forschend', 'keiner']


    def test_aufsatz_lernt_nur_unbekannte_spalten_und_aendert_ohne_sie_nichts(self):
        zeilen = [{'x=1': 1, 'neu=a': 1}, {'x=1': 1, 'neu=b': 1}] * 20
        namen = spalten(zeilen, {'x=1'})
        assert namen == ['neu=a', 'neu=b']
        B = np.zeros((40, 2))
        t = np.array([0, 1] * 20)
        V = lerne_aufsatz(B, matrix(zeilen, namen), t, 1.0)
        P = softmax(B + matrix(zeilen, namen) @ V)
        assert P[0, 0] > 0.8 and P[1, 1] > 0.8
        assert np.allclose(matrix([{'x=1': 1}], namen) @ V, 0)
