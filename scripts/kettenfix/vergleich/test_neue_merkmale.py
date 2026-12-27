import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from neue_merkmale import OHNE, baue, etiketten  # noqa: E402

BLOCK = [{'id': 'reflexion', 'werteJeText': '1', 'werte': {'keine': '', 'ergebnis': ''}}, {'id': 'material', 'werteJeText': 'n', 'werte': {'karten': '', 'bild': ''}}]


class Etiketten(unittest.TestCase):
    def test_nicht_gesetzt_ist_ein_eigener_wert(self):
        self.assertEqual(etiketten({'reflexion': ['ergebnis', 2]}, BLOCK), {'reflexion': 'ergebnis', 'material': [OHNE]})
        self.assertEqual(etiketten({'material': [['karten', 'bild'], 1]}, BLOCK), {'reflexion': OHNE, 'material': ['bild', 'karten']})

    def test_mit_maske_bleibt_nicht_gesetztes_unbekannt(self):
        self.assertEqual(etiketten({'reflexion': ['ergebnis', 2]}, BLOCK, maske=True), {'reflexion': 'ergebnis'})

    def test_unerlaubter_wert_ist_ein_fehler(self):
        for m in ({'reflexion': ['erfunden', 2]}, {'fremd': ['x', 2]}, {'reflexion': [['ergebnis'], 2]}):
            with self.assertRaises(ValueError):
                etiketten(m, BLOCK)


class Paket(unittest.TestCase):
    def setUp(self):
        self.ordner = tempfile.TemporaryDirectory()
        self.addCleanup(self.ordner.cleanup)
        self.o = self.ordner.name
        self.lege('daten.jsonl', [{'fall': 'x-1', 'split': 'train', 'labels': {'kette': 'k'}}, {'fall': 'u-1', 'split': 'train', 'labels': {'kette': 'k'}},
                                  {'fall': 't-1', 'split': 'test', 'labels': {'kette': 'k'}}])
        self.lege('daten-zurueckgehalten.jsonl', [{'fall': 'u-2', 'split': 'z', 'labels': {}}])
        self.erlaubt = self.lege('erlaubt.json', None, BLOCK)

    def lege(self, name, zeilen, ganz=None):
        p = os.path.join(self.o, name)
        with open(p, 'w', encoding='utf8') as f:
            f.write(json.dumps(ganz) if zeilen is None else ''.join(json.dumps(z) + '\n' for z in zeilen))
        return p

    def lies(self, *teile):
        with open(os.path.join(self.o, *teile), encoding='utf8') as f:
            return [json.loads(z) for z in f]

    def test_ergaenzt_gelesene_faelle_und_laesst_andere_unberuehrt(self):
        les = self.lege('g.jsonl', [{'fall': 'x-1', 'm': {}}, {'fall': 'u-2', 'm': {'reflexion': ['keine', 1]}}])
        b = baue(self.o, os.path.join(self.o, 'neu'), {self.erlaubt: [les]})
        x, u, t = self.lies('neu', 'daten.jsonl')
        self.assertEqual(x['labels'], {'kette': 'k', 'reflexion': OHNE, 'material': [OHNE]})
        self.assertEqual((u['labels'], t['labels']), ({'kette': 'k'}, {'kette': 'k'}))
        self.assertEqual(self.lies('neu', 'daten-zurueckgehalten.jsonl')[0]['labels']['reflexion'], 'keine')
        self.assertEqual(b['werte']['reflexion'], {OHNE: 1})
        self.assertEqual(b['ohne_lesung'], {'train': 1, 'test': 1, 'zurueckgehalten': 0})

    def test_weitere_faelle_kommen_nur_mit_neuen_merkmalen_ins_training(self):
        les = self.lege('g.jsonl', [{'fall': 'x-9', 'm': {'reflexion': ['ergebnis', 2]}}])
        weitere, texte = self.lege('w.jsonl', [{'fall': 'x-9', 'text': 'neu'}]), self.lege('texte.jsonl', [{'fall': 'x-1', 'text': 'alt'}])
        with self.assertRaisesRegex(ValueError, 'x-9'):
            baue(self.o, os.path.join(self.o, 'neu'), {self.erlaubt: [les]})
        baue(self.o, os.path.join(self.o, 'neu'), {self.erlaubt: [les]}, weitere=weitere, texte=texte)
        self.assertEqual(self.lies('neu', 'daten.jsonl')[-1], {'fall': 'x-9', 'split': 'train', 'satz': 'wlo-weitere', 'labels': {'reflexion': 'ergebnis', 'material': [OHNE]}})
        self.assertEqual([z['fall'] for z in self.lies('neu', 'texte.jsonl')], ['x-1', 'x-9'])

    def test_weitere_faelle_behalten_ihren_satz(self):
        les = self.lege('g.jsonl', [{'fall': 'BD-1', 'm': {}}])
        weitere, texte = self.lege('w.jsonl', [{'fall': 'BD-1', 'satz': 'differenzierung', 'text': 'neu'}]), self.lege('texte.jsonl', [])
        baue(self.o, os.path.join(self.o, 'neu'), {self.erlaubt: [les]}, weitere=weitere, texte=texte)
        self.assertEqual(self.lies('neu', 'daten.jsonl')[-1]['satz'], 'differenzierung')

    def test_doppelte_lesung_eines_blocks_ist_ein_fehler(self):
        les = self.lege('g.jsonl', [{'fall': 'x-1', 'm': {}}, {'fall': 'x-1', 'm': {}}])
        with self.assertRaisesRegex(ValueError, 'x-1'):
            baue(self.o, os.path.join(self.o, 'neu'), {self.erlaubt: [les]})


if __name__ == '__main__':
    unittest.main()
