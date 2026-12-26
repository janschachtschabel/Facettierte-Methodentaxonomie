import unittest
from auswerten import fehler, kappa, kern, trennschaerfe


class Auswerten(unittest.TestCase):
    erlaubt = {'a': ['x', 'y'], 'b': ['z']}

    def test_gueltig(self):
        self.assertEqual(fehler({'m': {'a': ['x', '+y'], 'b': []}}, self.erlaubt), [])

    def test_verstoesse(self):
        f = fehler({'m': {'a': ['x', '-x', 'q'], 'c': []}}, self.erlaubt)
        self.assertEqual(f, ['fehlt: b', 'a: unbekannter Wert q', 'a: Wert doppelt', 'unbekanntes Merkmal: c'])

    def test_kern_ohne_moeglich_und_unpassend(self):
        self.assertEqual(kern(['x', '+y', '-z']), {'x'})

    def test_kappa(self):
        self.assertEqual(kappa(['x', 'y'], ['x', 'y']), 1.0)
        self.assertAlmostEqual(kappa(['x', 'x', 'y', 'y'], ['x', 'y', 'x', 'y']), 0.0)
        self.assertIsNone(kappa([], []))

    def test_trennschaerfe(self):
        self.assertEqual(trennschaerfe(['x', 'x']), 0)
        self.assertEqual(trennschaerfe(['x', 'y']), 1)


if __name__ == '__main__':
    unittest.main()
