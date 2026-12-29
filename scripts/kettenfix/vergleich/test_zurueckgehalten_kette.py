import unittest

from zurueckgehalten_kette import merkmale, wahl


class RechnetWieDieApp(unittest.TestCase):
    def test_wahl(self):
        tab = {'ketten': ['a', 'b'], 'achsen': [0.5, 0], 'gewichte': {'x=1': [0, 1], 'y=2': [0, 0.1]}}
        v = {'fall': 'f', 'x': {'wert': '1', 'p': 0.6, 'top3': [['1', 0.6], ['0', 0.4]]}, 'y': {'wert': '2', 'p': 1, 'top3': [['2', 1.0]]}}
        self.assertEqual(merkmale(v), {'x=1': 0.6, 'x=0': 0.4, 'y=2': 1.0})
        self.assertEqual(wahl(tab, merkmale(v)), 'b')
        self.assertEqual(wahl(tab, {'x=1': 0.3}), 'a')
