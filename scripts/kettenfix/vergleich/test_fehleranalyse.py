import unittest

from fehleranalyse import seiten


class Seiten(unittest.TestCase):
    def test_ordnet_a_und_b_der_herkunft_zu(self):
        u = {'A': 2, 'B': 0, 'besser': 'A', 'grund': 'ziel'}
        s = {'direkt': 'x', 'tabelle': 'y'}
        self.assertEqual(seiten(u, {'A': 'x', 'B': 'y'}, s), {'direkt': 2, 'tabelle': 0, 'besser': 'direkt', 'grund': 'ziel'})
        self.assertEqual(seiten(u, {'A': 'y', 'B': 'x'}, s), {'direkt': 0, 'tabelle': 2, 'besser': 'tabelle', 'grund': 'ziel'})

    def test_gleich(self):
        u = {'A': 1, 'B': 1, 'besser': 'gleich', 'grund': 'offen'}
        self.assertEqual(seiten(u, {'A': 'x', 'B': 'y'}, {'direkt': 'x', 'tabelle': 'y'})['besser'], 'gleich')


if __name__ == '__main__':
    unittest.main()
