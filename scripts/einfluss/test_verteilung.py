import unittest

import verteilung as v


class Phasen(unittest.TestCase):
    def test_luecken_der_sicheren_zuordnung_werden_der_reihe_nach_gefuellt(self):
        stellen = [[1, 'kette', 'x', 9], [2, 'phase', 'verstehen', 7], [3, 'phase', 'anwendung', 8]]
        sicher = [[1, 5, 'orientierung', 0.9], [2, 5, None, 0.4], [3, None, None, 0.3], [4, 5, 'konsolidierung', 0.9]]
        self.assertEqual(v.phasenfolge(stellen, sicher), ['orientierung', 'verstehen', 'anwendung', 'konsolidierung'])
        self.assertEqual(v.phasenfolge(stellen), ['verstehen', 'anwendung'])

    def test_vier_zaehlweisen(self):
        folge = ['organisation', 'orientierung', 'anwendung', 'alternative', 'anwendung', 'orientierung']
        self.assertEqual(v.zaehlweisen(folge), {'teilschritte': 6, 'schritte_lernweg': 4, 'abschnitte': 3, 'verschiedene_funktionen': 2})


if __name__ == '__main__':
    unittest.main()
