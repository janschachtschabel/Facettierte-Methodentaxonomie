import os
import unittest

import bau

M = [{'id': 'reihenfolge', 'name': 'R', 'frage': 'Wie herum?', 'werte': {'regel': 'erst Regel', 'beispiel': 'erst Beispiel'}, 'werteJeText': '1', 'seite': 'B', 'gruppe': 'g'},
     {'id': 'gerät', 'name': 'Geräte', 'frage': '', 'werte': {'tafel': 'Tafel', 'keine': 'nichts davon', 'film': 'Film'}, 'werteJeText': 'n', 'seite': 'T', 'gruppe': 'g'}]


class TestBau(unittest.TestCase):
    def test_auswahl_ohne_vorhandene_und_ohne_elementseite(self):
        k = [*M, {**M[0], 'id': 'zielart'}, {**M[0], 'id': 'wirkung', 'seite': 'E'}, {**M[0], 'id': 'leer', 'werte': {}}]
        self.assertEqual([x['id'] for x in bau.auswahl(k)], ['reihenfolge', 'gerät'])

    def test_bloecke_etwa_gleich_gross_in_der_reihenfolge(self):
        b = bau.bloecke(list(range(11)), 3)
        self.assertEqual([len(x) for x in b], [4, 4, 3])
        self.assertEqual([y for x in b for y in x], list(range(11)))

    def test_auftrag_nennt_frage_werte_und_mehrere(self):
        a = bau.auftrag('T1', M, kurz=False)
        self.assertIn('- `reihenfolge` (Wie herum?)', a)
        self.assertIn('- `gerät` (Geräte, mehrere möglich)', a)
        self.assertIn('  - film: Film', a)

    def test_beispiel_zeigt_einen_und_mehrere_werte(self):
        einzeln = [{**M[0], 'id': f'e{i}'} for i in range(5)]
        self.assertEqual(bau.beispiel([*einzeln, M[1]]), {'e0': ['regel', 2], 'e1': ['regel', 1], 'gerät': [['tafel', 'keine'], 1]})
        self.assertEqual(bau.beispiel(einzeln), {'e0': ['regel', 2], 'e1': ['regel', 1]})

    def test_zusatzregel_steht_beim_merkmal(self):
        a = bau.auftrag('T1', [{**M[0], 'id': 'transfer'}], kurz=False)
        self.assertIn(f"  Abgrenzung: {bau.ABGRENZUNG['transfer']}", a)

    def test_d1_ist_mit_den_aktuellen_abgrenzungen_gebaut(self):
        with open(os.path.join(bau.ORT, 'D1-AUFTRAG.md'), encoding='utf8') as f:
            a = f.read()
        for k in ('unterschied', 'zielstruktur', 'differenzierungsart', 'zuweisung', 'heterogenitaet'):
            self.assertIn(bau.ABGRENZUNG[k], a)

    def test_lange_antwort_wird_nachsichtig_gelesen(self):
        o, fehler = bau.pruefe({'reihenfolge': [['regel'], 2], 'gerät': ['tafel', 'film', 1]}, M)
        self.assertEqual((o, fehler), ({'reihenfolge': ['regel', 2], 'gerät': [['tafel', 'film'], 1]}, []))
        self.assertEqual(bau.pruefe({'gerät': ['tafel', 1]}, M), ({'gerät': [['tafel'], 1]}, []))
        self.assertEqual(bau.pruefe({'gerät': [['tafel', 'erfunden'], 1]}, M), ({'gerät': [['tafel'], 1]}, ['gerät: erfunden']))

    def test_lange_antwort_verwirft_was_nicht_passt(self):
        o, fehler = bau.pruefe({'reihenfolge': [['regel', 'beispiel'], 2], 'gerät': ['tafel'], 'fremd': ['x', 1], 'leer': None}, M)
        self.assertEqual(o, {})
        self.assertEqual(fehler, ['reihenfolge: mehrere Werte', 'gerät: keine Grundlage', 'fremd: unbekanntes Merkmal'])

    def test_kurzer_auftrag_nummeriert(self):
        a = bau.auftrag('T1', M, kurz=True)
        self.assertIn('2. Geräte, mehrere möglich', a)
        self.assertIn('   c = Film', a)
        self.assertNotIn('`gerät`', a)

    def test_kurze_antwort_wird_zur_langen(self):
        z, fehler = bau.lies_kurz('X-1: 1b2 2a+c1\nX-2: -\n', M)
        self.assertEqual(z, {'X-1': {'reihenfolge': ['beispiel', 2], 'gerät': [['tafel', 'film'], 1]}, 'X-2': {}})
        self.assertEqual(fehler, [])

    def test_kurze_antwort_meldet_unbekanntes(self):
        z, fehler = bau.lies_kurz('X-1: 1z2 3a1 1a+b2 2a1 Unsinn\n', M)
        self.assertEqual(z, {'X-1': {'gerät': [['tafel'], 1]}})
        self.assertEqual(fehler, ['X-1: 1z2', 'X-1: 3a1', 'X-1: 1a+b2', 'X-1: Unsinn'])

    def test_text_um_die_antwort_stoert_nicht(self):
        self.assertEqual(bau.lies_kurz('```\nX-1: 1a2\n```\n', M)[0], {'X-1': {'reihenfolge': ['regel', 2]}})


if __name__ == '__main__':
    unittest.main()
