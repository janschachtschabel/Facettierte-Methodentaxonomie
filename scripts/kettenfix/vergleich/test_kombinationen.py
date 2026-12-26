import unittest

from kombinationen import beste_je_groesse, teilmengen


class Kombinationen(unittest.TestCase):
    def test_teilmengen(self):
        self.assertEqual(teilmengen('abc'), [('a',), ('b',), ('c',), ('a', 'b'), ('a', 'c'), ('b', 'c'), ('a', 'b', 'c')])

    def test_beste_je_groesse_nach_log2(self):
        r = [(('a',), -2, .9), (('b',), -1, .5), (('a', 'b'), -.5, .8)]
        self.assertEqual([x[0] for x in beste_je_groesse(r)], [('b',), ('a', 'b')])


if __name__ == '__main__':
    unittest.main()
