import unittest

from merkmalskandidaten import merkmale


class Merkmalskandidaten(unittest.TestCase):
    fall = {'m': {'zielart': 'x', 'sozialform': 'y'}, 'neu': {'anlass': ['werk', 1], 'sicherung': ['keine-angabe', 0]}}

    def test_kandidat_ohne_angabe_zaehlt_nicht(self):
        self.assertEqual(merkmale(self.fall, ('anlass', 'sicherung')), {'zielart=x': 1.0, 'sozialform=y': 1.0, 'anlass=werk': 1.0})

    def test_weggelassenes_merkmal_fehlt(self):
        self.assertEqual(merkmale(self.fall, (), ('zielart',)), {'sozialform=y': 1.0})


if __name__ == '__main__':
    unittest.main()
