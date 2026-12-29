"""trainiere_alle_ansatzwerte.py: Ziel aus der Ansatzlesung, alle Köpfe als Eingang (auch ansatz und kette), Kopie mit Kern und ansatz."""
import importlib.util
import json
import pathlib
import sys
import tempfile
import unittest

HIER = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
import trainiere_alle_ansatzwerte as t  # noqa: E402

VORLAGE = {'ansaetze': [{'id': 'approach.entdeckend', 'label': 'E'}, {'id': 'approach.uebend', 'label': 'U'}, {'id': 'approach.diskursiv', 'label': 'D'}]}


def paket(o):
    zeilen, lesungen = [], []
    for i in range(60):
        ziel = ['entdeckend', 'uebend'][i % 2]
        zeilen.append({'fall': f'w-{i}', 'satz': 'wlo-praxis', 'split': 'train',
                       'labels': {'kette': 'k1' if i % 2 == 0 else 'k2', 'zielart': 'konzepte', 'ansatz': 'forschend',
                                  'bildungsstufe': 'sek1' if i % 2 == 0 else 'primar', 'material': ['text', 'keine-angabe']}})
        lesungen.append({'fall': f'w-{i}', 'm': {'erster': [ziel, 1], 'zweiter': ['diskursiv', 1]}})
    zeilen.append({'fall': 'u-1', 'satz': 'u', 'split': 'train', 'labels': {'kette': 'k1', 'ansatz': 'forschend'}})  # keine Lesung
    zeilen.append({'fall': 's-1', 'satz': 's', 'split': 'test', 'labels': {'kette': 'k1'}})
    lesungen.append({'fall': 's-1', 'm': {'erster': ['uebend', 1]}})
    (o / 'daten.jsonl').write_text('\n'.join(map(json.dumps, zeilen)) + '\n', encoding='utf8')
    (o / 'A.jsonl').write_text('\n'.join(map(json.dumps, lesungen)) + '\n', encoding='utf8')
    (o / 'vorlage.json').write_text(json.dumps(VORLAGE), encoding='utf8')


class Lernfaelle(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.o = pathlib.Path(self.tmp.name)
        paket(self.o)

    def test_nur_faelle_mit_lesung_nie_test(self):
        f = t.lernfaelle(self.o, self.o / 'A.jsonl', {'w-1'})
        namen = {d['fall'] for d in f}
        self.assertNotIn('s-1', namen)
        self.assertNotIn('u-1', namen)
        self.assertNotIn('w-1', namen)
        self.assertEqual(len(f), 59)

    def test_spalten(self):
        d = next(x for x in t.lernfaelle(self.o, self.o / 'A.jsonl') if x['fall'] == 'w-0')
        self.assertEqual(d['x'], {'kette=k1': 1.0, 'zielart=konzepte': 1.0, 'ansatz=forschend': 1.0, 'bildungsstufe=sek1': 1.0, 'material=text': 1.0})
        self.assertEqual(d['x9'], {'zielart=konzepte': 1.0, 'ansatz=forschend': 1.0})
        self.assertEqual((d['ziel'], d['ok']), ('entdeckend', {'entdeckend', 'diskursiv'}))

    @unittest.skipUnless(importlib.util.find_spec('sklearn'), 'scikit-learn fehlt')
    def test_tabelle(self):
        ziel = self.o / 'tab.json'
        t.main([str(self.o), str(self.o / 'A.jsonl'), str(self.o / 'vorlage.json'), str(ziel), '--C=1', '--kerne=1'])
        tab = json.loads(ziel.read_text(encoding='utf8'))
        self.assertEqual(set(tab), {'version', 'hinweis', 'faelle', 'ansaetze', 'achsen', 'gewichte'})
        self.assertEqual(tab['ansaetze'], VORLAGE['ansaetze'])
        self.assertEqual(tab['achsen'][2], -10.0)  # diskursiv ist nie erste Wahl
        g = tab['gewichte']['bildungsstufe=sek1']
        self.assertGreater(g[0], g[1])  # neuer Kopf trennt die Ansätze
        self.assertEqual(g[2], 0.0)


if __name__ == '__main__':
    unittest.main()
