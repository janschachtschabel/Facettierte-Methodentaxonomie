import unittest

import entscheidung as e

GOLD = {
    'p-1': {'beste': 'a', 'auch_gut': ['b'], 'passt_keine': False},
    'f-2': {'beste': 'a', 'auch_gut': [], 'passt_keine': False},
    's-3': {'beste': 'c', 'auch_gut': [], 'passt_keine': True},
}


class Treffer(unittest.TestCase):
    def test_beste_und_auch_gute_kette_zaehlen(self):
        self.assertEqual(e.treffer({'p-1': 'b', 'f-2': 'c'}, GOLD), {'p-1': True, 'f-2': False})

    def test_faelle_ohne_passende_kette_zaehlen_nicht(self):
        self.assertNotIn('s-3', e.treffer({'p-1': 'a', 'f-2': 'a', 's-3': 'c'}, GOLD))


class Abstand(unittest.TestCase):
    def test_gleiche_treffer_ergeben_null_ohne_streuung(self):
        t = {f'p-{i}': i % 2 == 0 for i in range(50)}
        self.assertEqual(e.abstand(t, t), (0.0, 0.0, 0.0))

    def test_vorzeichen_kandidat_minus_bezug(self):
        kand, bezug = {f'p-{i}': True for i in range(50)}, {f'p-{i}': i >= 10 for i in range(50)}
        d, lo, hi = e.abstand(kand, bezug)
        self.assertAlmostEqual(d, 20.0)
        self.assertTrue(0 < lo < d < hi)

    def test_verschiedene_faelle_werden_abgelehnt(self):
        with self.assertRaises(ValueError):
            e.abstand({'p-1': True}, {'p-2': True})

    def test_gleiche_herkunft_verbreitert_den_bereich(self):
        # 100 Fälle aus nur 10 Vorlagen: je Vorlage gleiches Ergebnis, also nur 10 unabhängige Beobachtungen.
        kand = {f's-{i}': i // 10 < 5 for i in range(100)}
        bezug = {f: False for f in kand}
        _, lo, hi = e.abstand(kand, bezug)
        _, glo, ghi = e.abstand(kand, bezug, {f: int(f[2:]) // 10 for f in kand})
        self.assertGreater(ghi - glo, 2 * (hi - lo))


class Urteil(unittest.TestCase):
    def test_leichter_nur_wenn_untere_grenze_in_jeder_gruppe_haelt(self):
        self.assertEqual(e.urteil({'gesamt': (-1, -2.5, 0.5), 'echt': (0, -2.9, 3)}, {'': 3}), 'leichteres Modell übernehmen')
        self.assertEqual(e.urteil({'gesamt': (-1, -2.5, 0.5), 'echt': (-1, -6, 4)}, {'': 3}), 'nicht entscheidbar: echt')

    def test_gesicherter_rueckstand_ueber_der_marge_lehnt_ab(self):
        self.assertEqual(e.urteil({'gesamt': (-1, -2, 0), 'selten': (-9, -13, -5)}, {'': 3}), 'gbert-large bleibt: selten')

    def test_besser_nur_bei_gesichertem_vorsprung(self):
        g = {'gesamt': (4, 1, 7), 'echt': (2, -2, 6)}
        self.assertEqual(e.urteil(g, {'': 3}, 'besser'), 'besseres Modell übernehmen')
        self.assertEqual(e.urteil({**g, 'gesamt': (4, -1, 9)}, {'': 3}, 'besser'), 'Vorsprung nicht gesichert')

    def test_besser_scheitert_an_rueckstand_bei_echten_faellen(self):
        g = {'gesamt': (4, 1, 7), 'echt': (-6, -9, -4)}
        self.assertEqual(e.urteil(g, {'': 3}, 'besser'), 'gbert-large bleibt: echt')

    def test_eigene_marge_je_gruppe(self):
        g = {'gesamt': (-1, -2.5, 0.5), 'echt': (-1, -4.5, 3)}
        self.assertEqual(e.urteil(g, {'echt': 5, '': 3}), 'leichteres Modell übernehmen')
        self.assertEqual(e.urteil(g, {'gesamt': 5, '': 3}), 'nicht entscheidbar: echt')

    def test_margen_aus_der_kommandozeile(self):
        self.assertEqual(e.margen('3'), {'': 3.0})
        self.assertEqual(e.margen('3,echt=5'), {'': 3.0, 'echt': 5.0})
        with self.assertRaises(ValueError):
            e.margen('3,ehct=5')


class Gruppen(unittest.TestCase):
    def test_echte_geschriebene_und_seltene_faelle_getrennt(self):
        g = e.gruppen(['w-1', 'p-1', 'f-1', 'q-1', 's-1'])
        self.assertEqual(g['echt'], ['w-1', 'p-1', 'f-1'])
        self.assertEqual(g['geschrieben'], ['q-1', 's-1'])
        self.assertEqual(g['selten'], ['s-1'])
        self.assertEqual(len(g['gesamt']), 5)

    def test_leere_gruppen_fehlen(self):
        self.assertEqual(set(e.gruppen(['p-1'])), {'gesamt', 'echt'})


if __name__ == '__main__':
    unittest.main()
