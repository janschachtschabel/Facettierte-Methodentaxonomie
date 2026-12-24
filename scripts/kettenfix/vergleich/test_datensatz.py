import json
import os
import subprocess
import sys
import tempfile
import unittest

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
from datensatz import baue  # noqa: E402


def fall(f, **mehr):
    return {'fall': f, 'satz': f[0], 'split': 'train', 'labels': {'kette': 'k'}, 'kette_ok': ['k'], **mehr}


class Datensatz(unittest.TestCase):
    def test_echte_und_s2_nur_im_test(self):
        alt = [fall('w-1'), fall('p-1'), fall('f-1'), fall('q-1'), fall('s-01-1'), fall('s-05-1')]
        texte = {d['fall']: 'Text ' + d['fall'] for d in alt}
        neu = [fall('u-1', anfrage='Kurz', vorlage='a7')]
        daten, alle = baue(alt, texte, neu, {'s-05-1'}, 'anfrage', 'vorlage')
        split = {d['fall']: d['split'] for d in daten}
        self.assertEqual({f for f, s in split.items() if s == 'test'}, {'w-1', 'p-1', 'f-1', 's-05-1'})
        self.assertEqual(split['u-1'], 'train')
        self.assertEqual(alle['u-1'], 'Kurz')
        self.assertEqual(daten[-1]['herkunft'], 'a7')
        self.assertNotIn('anfrage', daten[-1])

    def test_doppelte_kennung(self):
        with self.assertRaisesRegex(ValueError, 'doppelte Kennung'):
            baue([fall('q-1')], {'q-1': 'a'}, [fall('q-1', t='b', h='1')], set(), 't', 'h')

    def test_gleicher_text_in_training_und_test(self):
        with self.assertRaisesRegex(ValueError, 'Training und Test'):
            baue([fall('w-1')], {'w-1': 'Brüche  üben.'}, [fall('u-1', t='brüche üben.', h='1')], set(), 't', 'h')

    def test_fehlender_oder_leerer_text(self):
        with self.assertRaisesRegex(ValueError, 'ohne Text.*u-1'):
            baue([], {}, [fall('u-1', t=' ', h='1')], set(), 't', 'h')

    def test_fehlende_herkunft(self):
        with self.assertRaisesRegex(ValueError, 'ohne Herkunft.*u-1'):
            baue([], {}, [fall('u-1', t='x')], set(), 't', 'h')

    def test_herkunft_als_objekt(self):
        neu = [fall('u-1', t='x', h={'art': 'ablauf', 'id': 7}), fall('a-1', t='y', h={'art': 'eigens-geschrieben'})]
        daten, _ = baue([], {}, neu, set(), 't', 'h.id')
        self.assertEqual([d['herkunft'] for d in daten], ['7', 'a-1'])

    def test_testteil_der_ablaeufe_kommt_nicht_ins_training(self):
        neu = [fall('u-1', t='x', h='1', teil='train'), fall('u-2', t='y', h='2', teil='test')]
        daten, alle = baue([], {}, neu, set(), 't', 'h')
        self.assertEqual(([d['fall'] for d in daten], set(alle)), (['u-1'], {'u-1'}))

    def test_weitere_ziele_aus_dem_parameter_gold(self):
        gold = {'w-1': {'fachbereich': ['nawi-technik', 'e'], 'ansatz': [['forschend', 'offen'], 't']}}
        daten, _ = baue([fall('w-1'), fall('q-1')], {'w-1': 'a', 'q-1': 'b'}, [], set(), 't', 'h', parameter=gold, weitere=['fachbereich', 'ansatz'])
        self.assertEqual(daten[0]['labels'], {'kette': 'k', 'fachbereich': 'nawi-technik', 'ansatz': 'forschend'})
        self.assertEqual(daten[1]['labels'], {'kette': 'k', 'fachbereich': None, 'ansatz': None})

    def test_unbekannter_wert_wird_gemeldet(self):
        alt = [fall('w-1', labels={'zielart': 'konzepte'})]
        neu = [fall('u-1', t='x', h='1', labels={'zielart': 'konzpte'})]
        with self.assertRaisesRegex(ValueError, 'zielart=konzpte'):
            baue(alt, {'w-1': 'a'}, neu, set(), 't', 'h', erlaubt={'zielart': {'konzepte'}})

    def test_aufruf_schreibt_beide_dateien(self):
        with tempfile.TemporaryDirectory() as o:
            p = lambda n: os.path.join(o, n)

            def jsonl(name, zeilen):
                with open(p(name), 'w', encoding='utf8') as f:
                    f.writelines(json.dumps(z, ensure_ascii=False) + '\n' for z in zeilen)
            wurzel = os.path.join(HIER, '..', '..', '..', 'evaluation', 'kettenfix', 'setfit', 'daten-final.jsonl')
            with open(wurzel, encoding='utf8') as f:
                faelle = [json.loads(z)['fall'] for z in f]
            jsonl('texte.jsonl', [{'fall': f, 'text': 'Text ' + f} for f in faelle])
            jsonl('neu1.jsonl', [fall('u-1', text='Übung', herkunft='a', labels={'zielart': 'konzepte'})])
            jsonl('neu2.jsonl', [fall('u-2', text='Diagnose', herkunft='b', labels={'zielart': 'konzepte'})])
            r = subprocess.run([sys.executable, os.path.join(HIER, 'datensatz.py'), p('texte.jsonl'), p('daten.jsonl'),
                                p('alle.jsonl'), p('neu1.jsonl'), p('neu2.jsonl')], capture_output=True, text=True, encoding='utf8')
            self.assertEqual(r.returncode, 0, r.stderr)
            with open(p('daten.jsonl'), encoding='utf8') as f:
                daten = [json.loads(z) for z in f]
            self.assertEqual(len(daten), len(faelle) + 2)
            self.assertEqual(sum(d['split'] == 'test' for d in daten), 710)
            with open(p('alle.jsonl'), encoding='utf8') as f:
                self.assertEqual(len(f.readlines()), len(daten))


if __name__ == '__main__':
    unittest.main()
