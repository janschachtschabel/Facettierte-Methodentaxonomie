import unittest

from merkmalsliste import kappa
from weitere_merkmale import werte


class Werte(unittest.TestCase):
    def test_formate_der_leser(self):
        m = {'a': ['x', 2], 'b': [['x', 'y'], 1], 'c': ['keine-angabe', 0], 'd': None, 'e': [['x', 0.9], ['y', 0.1]], 'f': [[], 1]}
        self.assertEqual(werte(m), {'a': ['x'], 'b': ['x', 'y'], 'e': ['x']})


class Kappa(unittest.TestCase):
    def test_gleich_zufall_und_konstant(self):
        self.assertEqual(kappa([('a', 'a'), ('b', 'b')]), 1)
        self.assertEqual(kappa([('a', 'a'), ('a', 'b'), ('b', 'a'), ('b', 'b')]), 0)
        self.assertIsNone(kappa([('a', 'a')] * 3))


if __name__ == '__main__':
    unittest.main()
