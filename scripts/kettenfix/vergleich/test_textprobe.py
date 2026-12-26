import unittest

import textprobe as tp

A = {'u-1': {'m': {'x': ['a', 2]}}, 'u-2': {'m': {'x': ['b', 1]}}, 'x-1': {'m': {}}, 'x-2': {'m': {'x': [['b', 'a'], 2]}}}
B = {'u-1': {'m': {'x': ['a', 1]}}, 'u-2': {'m': {}}, 'x-1': {'m': {'x': ['a', 1]}}, 'x-2': {'m': {'x': [['a', 'b'], 2]}}}


class TestTextprobe(unittest.TestCase):
    def test_nur_grundlage_zwei(self):
        self.assertEqual(tp.nur_genannt(A)['u-2']['m'], {})
        self.assertEqual(tp.nur_genannt(A)['u-1']['m'], {'x': ['a', 2]})

    def test_anteil_gesetzt_je_quelle(self):
        self.assertEqual(tp.gesetzt(A, 'x', 'u-'), 100.0)
        self.assertEqual(tp.gesetzt(A, 'x', 'x-'), 50.0)

    def test_gleich_zaehlt_auch_beide_leer_und_ohne_reihenfolge(self):
        self.assertEqual(tp.gleich(A, B, 'x'), 50.0)

    def test_regel_kurzform(self):
        self.assertTrue(tp.kurzform_genuegt(gleich_lang=90.0, gleich_kurz=88.0, gesetzt_lang=50.0, gesetzt_kurz=48.5, unlesbar=0.5))
        self.assertFalse(tp.kurzform_genuegt(90.0, 87.9, 50.0, 50.0, 0.0))
        self.assertFalse(tp.kurzform_genuegt(90.0, 90.0, 50.0, 47.0, 0.0))
        self.assertFalse(tp.kurzform_genuegt(90.0, 90.0, 50.0, 50.0, 1.1))


if __name__ == '__main__':
    unittest.main()
