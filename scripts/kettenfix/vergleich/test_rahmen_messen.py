import unittest

from rahmen_messen import ergaenze


class RahmenMessen(unittest.TestCase):
    def test_ergaenze(self):
        faelle = [{'fall': f, 'm': {'zielart': ['konzepte']}} for f in ('x-1', 'x-2', 'q-1')]
        fach = {'x-1': {'oeh_alle': [['u', 'Chemie', 'nawi-technik'], ['v', 'Allgemein', 'uebergreifend']]}, 'q-1': {'oeh_alle': None}}
        wlo = {'x-1': {'weitere': {'bildungsstufe': 'sek1'}}, 'x-2': {'weitere': {'bildungsstufe': None}}}
        quelle = ergaenze(faelle, fach, wlo, {'q-1': {'m': {'jahrgang': ['7-8']}}})
        self.assertEqual(faelle[0]['m'], {'zielart': ['konzepte'], 'fach': ['Chemie'], 'fachbereich': ['nawi-technik'], 'bildungsstufe': ['sek1']})
        self.assertEqual(faelle[1]['m'], {'zielart': ['konzepte']})
        self.assertEqual(faelle[2]['m']['jahrgang'], ['7-8'])
        self.assertEqual(quelle['fach'], {'x-1'})
        self.assertEqual(quelle['bildungsstufe'], {'x-1', 'x-2'})
        self.assertEqual(quelle['zeit'], {'q-1'})


if __name__ == '__main__':
    unittest.main()
