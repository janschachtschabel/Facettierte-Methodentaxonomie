import unittest

from zwei_leser import halb


class Halb(unittest.TestCase):
    def test_beide_zaehlen_zur_haelfte(self):
        self.assertEqual(halb({'x': [('a', 1)]}, {'x': [('b', .8), ('a', .2)]}), {'x': [('a', .5), ('b', .4), ('a', .1)]})

    def test_fehlt_ein_merkmal_zaehlt_die_andere_lesung_ganz(self):
        self.assertEqual(halb({}, {'x': [('b', .8)]}), {'x': [('b', .8)]})


if __name__ == '__main__':
    unittest.main()
