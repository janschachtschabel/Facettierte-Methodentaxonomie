"""trainiere_alle_werte.py: Lernfälle ohne Testsatz und Prüffälle, Kopie mit den neun Kernmerkmalen, Format wie data/kettenwerte.json."""
import importlib.util
import json
import pathlib
import sys
import tempfile
import unittest

HIER = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
import trainiere_alle_werte as t  # noqa: E402

KETTEN = ['konzeptaufbau', 'uebungssequenz']


def paket(o):
    zeilen = []
    for i in range(60):
        k = KETTEN[i % 2]
        zeilen.append({'fall': f'u-{i}', 'satz': 'u', 'split': 'train', 'kette_ok': [k],
                       'labels': {'kette': k, 'zielart': 'konzepte', 'ausgangspunkt': 'sachfrage',
                                  'lernprozess': 'erarbeiten' if i % 2 == 0 else 'ueben', 'material': ['text', 'keine-angabe']}})
    zeilen.append({'fall': 'x-1', 'satz': 'wlo-praxis', 'split': 'train', 'labels': {'kette': KETTEN[0], 'zielart': 'konzepte'}})
    zeilen.append({'fall': 'x-2', 'satz': 'wlo-praxis', 'split': 'train', 'labels': {'kette': KETTEN[1], 'zielart': 'konzepte'}})
    zeilen.append({'fall': 's-1', 'satz': 's', 'split': 'test', 'labels': {'kette': KETTEN[1], 'zielart': 'konzepte'}})
    zeilen.append({'fall': 'BD-1', 'satz': 'differenzierung', 'split': 'train', 'labels': {'kette': None}})
    (o / 'daten.jsonl').write_text('\n'.join(map(json.dumps, zeilen)) + '\n', encoding='utf8')


class Lernfaelle(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.o = pathlib.Path(self.tmp.name)
        paket(self.o)

    def test_auswahl_der_faelle(self):
        f = t.lernfaelle(self.o, {'x-2'})
        namen = {d['fall'] for d in f}
        self.assertNotIn('s-1', namen)  # split=test
        self.assertNotIn('x-2', namen)  # --ohne-faelle
        self.assertNotIn('BD-1', namen)  # ohne Kette
        self.assertEqual({d['herkunft'] for d in f}, {'ablauf', 'wlo'})

    def test_spalten_und_kern(self):
        d = next(x for x in t.lernfaelle(self.o) if x['fall'] == 'u-0')
        self.assertEqual(d['x'], {'zielart=konzepte': 1.0, 'ausgangspunkt=sachfrage': 1.0, 'lernprozess=erarbeiten': 1.0, 'material=text': 1.0})
        self.assertEqual(d['x9'], {'zielart=konzepte': 1.0, 'ausgangspunkt=sachfrage': 1.0})
        self.assertNotIn('kette=konzeptaufbau', d['x'])

    @unittest.skipUnless(importlib.util.find_spec('sklearn'), 'scikit-learn fehlt')
    def test_tabelle(self):
        ziel = self.o / 'tab.json'
        t.main([str(self.o), str(ziel), '--C=1', '--ablauf=0.3', '--kerne=1', f'--auswahl={self.o / "a.json"}'])
        tab = json.loads(ziel.read_text(encoding='utf8'))
        self.assertEqual(set(tab), {'version', 'hinweis', 'faelle', 'herkunft', 'ketten', 'achsen', 'gewichte'})
        self.assertEqual(tab['ketten'], KETTEN)
        g = tab['gewichte']['lernprozess=erarbeiten']
        self.assertGreater(g[0], g[1])  # das neue Merkmal trennt die Ketten
        self.assertEqual(len(tab['achsen']), 2)
        self.assertEqual(json.loads((self.o / 'a.json').read_text(encoding='utf8'))['gewaehlt'], {'C': 1.0, 'ablauf': 0.3})


if __name__ == '__main__':
    unittest.main()
