import unittest

from ansatz_leser import feld, haelftig, merkmalszeile


class AnsatzLeser(unittest.TestCase):
    def test_ansatzfeld_beider_formate(self):
        self.assertEqual(feld({'m': {'ansatz': [['forschend', 'offen'], 1]}}), ['forschend', 'offen'])
        self.assertEqual(feld({'m': {'ansatz': None}}), [])
        self.assertEqual(feld({'ansatz': {'werte': ['offen'], 'top3': [['offen', .6], ['uebung', .2]]}}), ['offen'])

    def test_merkmalszeile_fest_und_mit_wahrscheinlichkeit(self):
        self.assertEqual(merkmalszeile({'m': {'zielart': ['konzepte', 2], 'ansatz': [['offen'], 1]}}, ['zielart', 'ansatz', 'handlung']), {'zielart=konzepte': 1.0, 'ansatz=offen': 1.0})
        self.assertEqual(merkmalszeile({'zielart': {'top3': [['konzepte', .7], ['fakten', .3]]}}, ['zielart']), {'zielart=konzepte': .7, 'zielart=fakten': .3})

    def test_zwei_leser_je_zur_haelfte(self):
        self.assertEqual(haelftig({'a': 1.0}, {'a': .5, 'b': .5}), {'a': .75, 'b': .25})


if __name__ == '__main__':
    unittest.main()
