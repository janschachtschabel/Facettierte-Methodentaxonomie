import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import alle_koepfe as A  # noqa: E402


class FachTest(unittest.TestCase):
    def test_fach_aus_oeh_etikett_oder_allen_faechern(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'fach.jsonl')
            with open(p, 'w', encoding='utf8') as f:
                for z in ({'fall': 'x-1', 'oeh_label': 'Mathematik', 'oeh_alle': []},
                          {'fall': 'x-2', 'oeh_label': None, 'oeh_alle': [['u', 'Kunst', 'a'], ['u', 'Deutsch', 's'], ['u', 'Kunst', 'a']]},
                          {'fall': 'x-3', 'oeh_label': None, 'oeh_alle': []}):
                    f.write(json.dumps(z) + '\n')
            self.assertEqual(A.fach_je_fall(p), {'x-1': ['Mathematik'], 'x-2': ['Deutsch', 'Kunst']})

    def test_fach_geht_an_der_vokabelpruefung_vorbei_in_die_tabelle(self):
        W = [{'fall': 'x-1', 'e': {'zielart': ['konzepte']}}, {'fall': 'x-2', 'e': {}}]
        A.mit_fach(W, {'x-1': ['Mathematik']})
        self.assertEqual(W[0]['e']['fach'], ['Mathematik'])
        self.assertNotIn('fach', W[1]['e'])

    def test_kern_laesst_nur_die_alten_felder(self):
        f = {'fall': 'a', 'e': {'zielart': ['k'], 'fach': ['M'], 'unterschied': ['lesen']}}
        self.assertEqual(A.nur_kern([f], ['zielart'])[0]['e'], {'zielart': ['k']})

    def test_kopie_haengt_jeden_lernfall_nur_mit_kern_an(self):
        f = {'fall': 'a', 'gruppe': 'g', 'e': {'zielart': ['k'], 'fach': ['M']}}
        k = A.mit_kopie([f], ['zielart'])
        self.assertEqual([x['fall'] for x in k], ['a', 'a#kern'])
        self.assertEqual(k[1]['e'], {'zielart': ['k']})
        self.assertEqual(k[1]['gruppe'], 'g')


if __name__ == '__main__':
    unittest.main()
