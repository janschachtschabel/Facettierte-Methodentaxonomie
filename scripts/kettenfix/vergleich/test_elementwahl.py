import importlib.util
import unittest

if not all(importlib.util.find_spec(m) for m in ('numpy',)):
    raise unittest.SkipTest('numpy fehlt')

import numpy as np

from elementwahl import lerne_elemente, passung, stundenwerte, tafel


class Elementwahl(unittest.TestCase):
    def test_passung_kern_moeglich_widerspruch(self):
        assert passung({'a': 1.0}, ['a', '+b']) == (1.0, 0.0)
        assert passung({'b': 1.0}, ['a', '+b']) == (0.5, 0.0)
        assert passung({'c': 1.0}, ['a', '+b']) == (0.0, 1.0)
        assert passung({'c': 1.0}, ['+b', '-c']) == (0.0, 1.0)
        assert passung({'d': 1.0}, ['+b', '-c']) == (0.0, 0.0)
        assert passung({}, ['a']) == (0.0, 0.0)
        assert passung({'a': 1.0}, []) == (0.0, 0.0)


    def test_passung_gewichte_anteilig(self):
        assert passung({'a': 0.5, 'c': 0.5}, ['a']) == (0.5, 0.5)
        assert passung({'a': 0.25}, ['a']) == (0.25, 0.0)


    def test_stundenwerte_namen_und_paare(self):
        s = stundenwerte({'interaktion=paar': 1.0, 'zielart=wissen': 0.5, 'zielart=wissen|x': 1.0, 'material=keine-angabe': 1.0})
        assert s == {'wer-mit-wem': {'paar': 1.0}, 'zielart': {'wissen': 0.5}}


    def test_tafel_und_lernen_finden_passendes_element(self):
        profile = {'x': {'m': ['a']}, 'y': {'m': ['b']}}
        lesungen = [{'m=a': 1.0}, {'m=b': 1.0}] * 20
        X = tafel(lesungen, ['x', 'y', 'keiner'], profile, ['m'])
        assert X.shape == (40, 3, 2)
        assert X[0, 0].tolist() == [1.0, 0.0] and X[0, 1].tolist() == [0.0, 1.0] and X[0, 2].tolist() == [0.0, 0.0]
        Y = np.array([[1.0, 0, 0], [0, 1.0, 0]] * 20)
        w = lerne_elemente(X, Y, np.zeros((40, 3)))
        assert w[0] > 0 and w[1] < 0
