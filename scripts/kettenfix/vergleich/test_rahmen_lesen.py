import unittest

from rahmen_lesen import band, rahmen


class RahmenLesen(unittest.TestCase):
    def test_jahrgang(self):
        self.assertEqual([band(n) for n in (1, 2, 3, 7, 10, 11, 13)], ['1-2', '1-2', '3-4', '7-8', '9-10', '11-13', '11-13'])
        self.assertEqual(rahmen('Mathe, Klasse 7, Brüche')['jahrgang'], ['7-8'])
        self.assertEqual(rahmen('Biologie in der 8. Klasse')['jahrgang'], ['7-8'])
        self.assertEqual(rahmen('Kunst, Klassen 5 bis 8')['jahrgang'], ['5-6', '7-8'])
        self.assertEqual(rahmen('Klasse 9/10')['jahrgang'], ['9-10'])
        self.assertNotIn('jahrgang', rahmen('Eine Klasse mit 25 Kindern, 3 Gruppen'))

    def test_schulform(self):
        self.assertEqual(rahmen('Deutsch am Gymnasium')['schulform'], ['gymnasium'])
        self.assertEqual(rahmen('für Grundschülerinnen')['schulform'], ['grundschule'])
        self.assertEqual(rahmen('Berufsschule, Lernfeld 3')['schulform'], ['berufsschule'])
        self.assertNotIn('schulform', rahmen('Mathe Klasse 7'))

    def test_zeit(self):
        self.assertEqual(rahmen('45 Minuten')['zeit'], ['einzelstunde'])
        self.assertEqual(rahmen('90 min, davon 10 Minuten Einstieg')['zeit'], ['doppelstunde'])
        self.assertEqual(rahmen('eine Doppelstunde')['zeit'], ['doppelstunde'])
        self.assertEqual(rahmen('2 x 90 Minuten')['zeit'], ['laenger'])
        self.assertEqual(rahmen('Einstieg, 15 Minuten')['zeit'], ['kurz'])
        self.assertEqual(rahmen('Unterrichtsreihe über sechs Stunden')['zeit'], ['laenger'])
        self.assertNotIn('zeit', rahmen('Thema Keimung'))


if __name__ == '__main__':
    unittest.main()
