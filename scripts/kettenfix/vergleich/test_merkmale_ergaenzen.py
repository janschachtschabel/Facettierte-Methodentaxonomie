import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from merkmale_ergaenzen import baue, etiketten, faecher  # noqa: E402


def m(**werte):
    return {'lernzielniveau': None, 'weltbezug': None, 'repraesentation': None, 'vorwissen': None, 'ansatz': None, 'anleitung': None, **werte}


class Etiketten(unittest.TestCase):
    def test_nimmt_den_wert_ohne_grundlage_und_sortiert_listen(self):
        e = etiketten(m(lernzielniveau=['anwenden', 1], weltbezug=[['selbst', 'andere'], 2]))
        self.assertEqual((e['lernzielniveau'], e['weltbezug']), ('anwenden', ['andere', 'selbst']))

    def test_null_ist_bei_vorwissen_und_ansatz_eine_aussage_sonst_unbekannt(self):
        # Zwei Drittel der Anfragen nennen kein Vorwissen: Ohne eigenen Wert würde das Modell immer eines behaupten.
        e = etiketten(m())
        self.assertEqual((e['vorwissen'], e['ansatz']), ('keine-angabe', []))
        self.assertIsNone(e['anleitung'])
        self.assertIsNone(e['weltbezug'])

    def test_zwei_lesungen_zaehlen_nur_wo_sie_gleich_sind(self):
        a = m(vorwissen=['mittel', 1], weltbezug=[['a', 'b'], 1], anleitung=['offen', 1])
        b = m(vorwissen=None, weltbezug=[['b', 'a'], 2], anleitung=['offen', 2])
        e = etiketten(a, b)
        self.assertEqual((e['vorwissen'], e['weltbezug'], e['anleitung'], e['ansatz']), (None, ['a', 'b'], 'offen', []))


class Faecher(unittest.TestCase):
    def test_seltene_und_nicht_zugeordnete_werden_anderes_fach(self):
        zeilen = [{'fall': f'm{i}', 'oeh_label': 'Mathematik'} for i in range(3)] + [{'fall': 'x', 'oeh_label': 'Komposition'},
                  {'fall': 'y', 'oeh_label': None, 'bereich': 'Berufliche Bildung'}]
        f = faecher(zeilen, {'m0', 'm1', 'm2', 'x', 'y'}, mindestens=3)
        self.assertEqual((f['m0'], f['x'], f['y']), (['Mathematik'], ['anderes-fach'], ['anderes-fach']))

    def test_mehrere_faecher_aus_wlo_zaehlen_alle_ohne_angabe_ist_unbekannt(self):
        f = faecher([{'fall': 'a', 'oeh_label': None, 'quelle': 'wlo', 'oeh_alle': [['u', 'Kunst', 'x'], ['u', 'Geschichte', 'x'], ['u', 'Kunst', 'x']]},
                     {'fall': 's', 'oeh_label': None, 'quelle': None, 'oeh_alle': []}], {'a'}, mindestens=1)
        self.assertEqual(f, {'a': ['Geschichte', 'Kunst']})

    def test_haeufigkeit_zaehlt_nur_im_training(self):
        f = faecher([{'fall': 'a', 'oeh_label': 'Musik'}, {'fall': 'b', 'oeh_label': 'Musik'}], {'a'}, mindestens=2)
        self.assertEqual(f['a'], ['anderes-fach'])


class Paket(unittest.TestCase):
    def test_ergaenzt_beide_dateien_und_laesst_alles_andere_gleich(self):
        with tempfile.TemporaryDirectory() as o:
            def lege(name, zeilen):
                with open(os.path.join(o, name), 'w', encoding='utf8') as f:
                    f.writelines(json.dumps(z) + '\n' for z in zeilen)
                return os.path.join(o, name)
            lege('daten.jsonl', [{'fall': 'u-1', 'split': 'train', 'labels': {'kette': 'k'}, 'kette_ok': ['k']}, {'fall': 't-1', 'split': 'test', 'labels': {'kette': 'k'}}])
            lege('daten-zurueckgehalten.jsonl', [{'fall': 'u-2', 'split': 'z', 'labels': {}}])
            m1 = lege('m1.jsonl', [{'fall': '1', 'm': m(anleitung=['offen', 1])}, {'fall': 'u-2', 'm': m(anleitung=['geleitet', 1])}])
            fach = lege('fach.jsonl', [{'fall': 'u-1', 'oeh_label': 'Musik'}])
            bericht = baue(o, os.path.join(o, 'neu'), [m1], [fach], mindestens=1)
            with open(os.path.join(o, 'neu', 'daten.jsonl'), encoding='utf8') as f:
                a, t = map(json.loads, f)
            self.assertEqual((a['labels']['anleitung'], a['labels']['fach'], a['labels']['kette'], a['kette_ok']), ('offen', ['Musik'], 'k', ['k']))
            self.assertEqual(t['labels'], {'kette': 'k'})
            self.assertEqual(bericht['ohne_merkmale'], {'train': 0, 'test': 1, 'zurueckgehalten': 0})
            self.assertEqual(bericht['werte']['anleitung'], {'offen': 1})

    def test_unbekannte_kennung_ist_ein_fehler(self):
        with tempfile.TemporaryDirectory() as o:
            for n in ('daten.jsonl', 'daten-zurueckgehalten.jsonl'):
                open(os.path.join(o, n), 'w').close()
            with open(os.path.join(o, 'm.jsonl'), 'w') as f:
                f.write(json.dumps({'fall': 'fremd', 'm': m()}) + '\n')
            with self.assertRaisesRegex(ValueError, 'fremd'):
                baue(o, os.path.join(o, 'neu'), [os.path.join(o, 'm.jsonl')], [])


if __name__ == '__main__':
    unittest.main()
