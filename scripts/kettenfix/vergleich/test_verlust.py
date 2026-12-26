import unittest

from verlust import bereich, rangfolge

T = {'ketten': ['a', 'b', 'c'], 'achsen': [0.5, 0, 0], 'gewichte': {'x=1': [0, 2, 0], 'x=2': [0, 0, 2]}}


class Verlust(unittest.TestCase):
    def test_rangfolge_zaehlt_werte_anteilig(self):
        self.assertEqual(rangfolge(T, {'x': [('1', 1)]}), (['b', 'a', 'c'], 1.5))
        ketten, vorsprung = rangfolge(T, {'x': [('1', .6), ('2', .4)]})
        self.assertEqual(ketten, ['b', 'c', 'a'])
        self.assertAlmostEqual(vorsprung, .4)

    def test_unbekannter_wert_zaehlt_nicht(self):
        self.assertEqual(rangfolge(T, {'x': [('neu', 1)]})[0][0], 'a')

    def test_bereich(self):
        self.assertEqual(bereich([1, 1, 1]), (100.0, 100.0, 100.0))


if __name__ == '__main__':
    unittest.main()
