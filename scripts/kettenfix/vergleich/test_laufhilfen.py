import hashlib
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from laufhilfen import fallgewichte, gewichte_lesen, klassen_je_ziel, laufangaben, mehrfach_vorhersage, mehrfach_werte, vektor  # noqa: E402


def fall(**labels):
    return {'labels': labels}


class MehrereWerte(unittest.TestCase):
    def test_ziel_mit_listen_ist_mehrfach(self):
        klassen, mehrfach = klassen_je_ziel([fall(kette='b', bezug=['x', 'y']), fall(kette='a', bezug=[]), fall(kette=None, bezug=None)],
                                            ['kette', 'bezug'])
        self.assertEqual(klassen, {'kette': ['a', 'b'], 'bezug': ['x', 'y']})
        self.assertEqual(mehrfach, ['bezug'])

    def test_gemischte_etiketten_sind_ein_fehler(self):
        with self.assertRaisesRegex(ValueError, 'bezug'):
            klassen_je_ziel([fall(bezug=['x']), fall(bezug='y')], ['bezug'])

    def test_leere_liste_heisst_nichts_davon_und_none_heisst_unbekannt(self):
        self.assertEqual(vektor(['y'], ['x', 'y']), [0.0, 1.0])
        self.assertEqual(vektor([], ['x', 'y']), [0.0, 0.0])
        self.assertIsNone(vektor(None, ['x', 'y']))

    def test_vorhersage_nennt_alle_werte_ab_der_schwelle_staerkste_zuerst(self):
        self.assertEqual(mehrfach_vorhersage([0.5, 0.2, 0.91234], ['x', 'y', 'z']),
                         {'werte': ['z', 'x'], 'p': {'x': 0.5, 'y': 0.2, 'z': 0.9123}})

    def test_werte_zaehlen_treffer_je_klasse(self):
        # x: 1 richtig; y: 1 übersehen; z: 1 zu viel. Unbekannte Fälle zählen nicht.
        w = mehrfach_werte([['x', 'y'], [], None], [['x'], ['z'], ['y']])
        self.assertEqual(w, {'n_test': 2, 'genau_gleich': 0.0, 'mikro_f1': 0.5, 'makro_f1': 0.3333,
                             'je_klasse': {'x': {'n': 1, 'f1': 1.0}, 'y': {'n': 1, 'f1': 0.0}, 'z': {'n': 0, 'f1': 0.0}}})

    def test_ohne_bekannte_faelle_keine_werte(self):
        self.assertIsNone(mehrfach_werte([None], [['x']]))


class Laufangaben(unittest.TestCase):
    def test_nennt_pruefsumme_zeilen_und_fassungen_ohne_ordner(self):
        with tempfile.TemporaryDirectory() as o:
            p = os.path.join(o, 'daten.jsonl')
            with open(p, 'wb') as f:
                f.write(b'{}\n{}\n')
            a = laufangaben([p], ['gibt-es-nicht'], ['lauf.py', f'--daten={p}', os.path.join(o, 'texte.jsonl'), 'deepset/gbert-base'])
            self.assertEqual(a['dateien'], {'daten.jsonl': {'sha256': hashlib.sha256(b'{}\n{}\n').hexdigest(), 'zeilen': 2}})
            self.assertEqual(a['software']['python'], sys.version.split()[0])
            self.assertIsNone(a['software']['gibt-es-nicht'])
            self.assertEqual(a['aufruf'], ['lauf.py', '--daten=daten.jsonl', 'texte.jsonl', 'deepset/gbert-base'])
            self.assertNotIn(o, str(a))
            self.assertRegex(a['commit'], r'^[0-9a-f]{40}$')


class Fallgewichte(unittest.TestCase):
    FAELLE = [{'satz': 'u'}] * 3 + [{'satz': 'wlo'}]

    def test_mittel_ist_eins_und_das_verhaeltnis_stimmt(self):
        g = fallgewichte(self.FAELLE, {'wlo': 5})
        self.assertAlmostEqual(sum(g) / len(g), 1)
        self.assertAlmostEqual(g[3] / g[0], 5)

    def test_unbekannter_satz_ist_ein_fehler(self):
        with self.assertRaises(ValueError):
            fallgewichte(self.FAELLE, {'wlo-praxis': 5})

    def test_schalter_lesen(self):
        self.assertEqual(gewichte_lesen('wlo:5,a:0.5'), {'wlo': 5.0, 'a': 0.5})
        self.assertEqual(gewichte_lesen(''), {})


if __name__ == '__main__':
    unittest.main()
