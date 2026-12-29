import json
import os
import random
import tempfile
import unittest

import numpy as np

import alle_faelle as af
import bericht_alle as ba
import alle_merkmale as am


def faelle(n=600, seed=3):
    """a bestimmt das Ziel fast ganz, b etwas, c gar nicht; d fehlt meist."""
    r = random.Random(seed)
    aus = []
    for i in range(n):
        a, b, c = r.choice('xyz'), r.choice('uv'), r.choice('pq')
        ziel = a if r.random() < 0.9 else r.choice('xyz')
        if b == 'u' and r.random() < 0.3:
            ziel = 'x'
        aus.append({'fall': f'f{i}', 'gruppe': f'g{i % 40}', 'ziel': [ziel],
                    'm': {'a': [a], 'b': [b], 'c': [c], 'd': ['keine-angabe'] if i % 4 else ['w', 's']}})
    return aus


class Aufbau(unittest.TestCase):
    def test_spalten_je_wert_ohne_keine_angabe(self):
        X, Y, gruppen, info = am.aufbau(faelle(8))
        self.assertEqual(info['merkmale'], ['a', 'b', 'c', 'd'])
        d = gruppen[3]
        self.assertEqual(len(d), 2)
        self.assertEqual(X[0, list(d)].tolist(), [1, 1])
        self.assertEqual(X[1, list(d)].tolist(), [0, 0])
        self.assertEqual(info['belegt']['d'], 0.25)
        self.assertEqual(Y.sum(1).tolist(), [1] * 8)

    def test_ohne_laesst_merkmale_weg(self):
        _, _, gruppen, info = am.aufbau(faelle(8), ohne={'c'})
        self.assertEqual(info['merkmale'], ['a', 'b', 'd'])
        self.assertEqual(len(gruppen), 3)

    def test_falten_trennen_gruppen(self):
        f = faelle(200)
        teile = am.falten(f, 5)
        self.assertEqual(len(teile), 5)
        for lern, mess in teile:
            self.assertFalse({f[i]['gruppe'] for i in lern} & {f[i]['gruppe'] for i in mess})
        self.assertEqual(sorted(i for _, mess in teile for i in mess), list(range(200)))


class Einfluss(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        f = faelle()
        X, Y, gruppen, _ = am.aufbau(f)
        cls.aus, cls.rest = am.bewerte(X, Y, gruppen, am.falten(f, 5), reihenfolgen=40, seed=1)

    def test_rangfolge_folgt_dem_wahren_einfluss(self):
        s = self.aus['shapley']
        self.assertGreater(s[0], s[1])
        self.assertGreater(s[1], abs(s[2]))

    def test_merkmal_ohne_einfluss_bringt_zuletzt_nichts(self):
        self.assertLess(abs(self.aus['zuletzt'][2]), 0.005)
        self.assertLess(abs(self.aus['allein'][2]), 0.005)

    def test_shapley_summe_ist_gesamtanteil(self):
        self.assertAlmostEqual(float(self.aus['shapley'].sum()), self.aus['gesamt'], places=6)

    def test_ziehung_gewichtet_faelle(self):
        f = faelle(300)
        X, Y, gruppen, _ = am.aufbau(f)
        a, _ = am.bewerte(X, Y, gruppen, am.falten(f, 5), reihenfolgen=0, seed=1, ziehung=3)
        b, _ = am.bewerte(X, Y, gruppen, am.falten(f, 5), reihenfolgen=0, seed=1, ziehung=3)
        c, _ = am.bewerte(X, Y, gruppen, am.falten(f, 5), reihenfolgen=0, seed=1, ziehung=4)
        self.assertEqual(a['gesamt'], b['gesamt'])
        self.assertNotEqual(a['gesamt'], c['gesamt'])
        self.assertNotIn('shapley', a)


class Paket(unittest.TestCase):
    def test_abläufe_ohne_kita_mit_allen_etiketten(self):
        with tempfile.TemporaryDirectory() as d:
            for name, faelle in (('daten.jsonl', [{'fall': 'u-B2-1', 'labels': {'kette': 'k1', 'zielart': 'fakten', 'spielform': 'keine-angabe', 'transfer': ['a', 'b']}},
                                                  {'fall': 'u-B1-2', 'labels': {'kette': 'k1'}}, {'fall': 'x-3', 'labels': {'kette': 'k2'}}]),
                                 ('daten-zurueckgehalten.jsonl', [{'fall': 'u-B3-4', 'labels': {'kette': 'k2', 'vorlauf': 'keiner'}}, {'fall': 'u-B3-5', 'labels': {}}])):
                with open(os.path.join(d, name), 'w') as f:
                    f.writelines(json.dumps(z) + '\n' for z in faelle)
            f = af.paketfaelle(d)
        self.assertEqual([x['fall'] for x in f], ['u-B2-1', 'u-B3-4'])
        self.assertEqual(f[0]['m'], {'zielart': ['fakten'], 'transfer': ['a', 'b']})
        self.assertEqual(f[1]['ziel'], ['k2'])


class Teile(unittest.TestCase):
    def test_teile_mitteln_und_fehler_schrumpft(self):
        t = [({'shapley': np.array([1.0, 3.0])}, np.array([0.2, 0.2])), ({'shapley': np.array([3.0, 5.0])}, np.array([0.2, 0.2]))]
        w, e = am.teile_zusammen(t)
        np.testing.assert_allclose(w, [2, 4])
        np.testing.assert_allclose(e, [0.2 / np.sqrt(2)] * 2)


class Mengen(unittest.TestCase):
    def test_anteil_einer_menge_und_zusatz_der_uebrigen(self):
        f = faelle()
        X, Y, gruppen, info = am.aufbau(f)
        mengen = am.mengen(info['merkmale'], {'nur a': ['a'], 'a und fremd': ['a', 'gibt-es-nicht']})
        self.assertEqual(mengen, {'nur a': [0]})  # gleiche Menge wie die vorige fällt weg
        aus, _ = am.bewerte(X, Y, gruppen, am.falten(f, 5), reihenfolgen=0, mengen=mengen)
        self.assertAlmostEqual(aus['menge|nur a'], aus['allein'][0])
        self.assertAlmostEqual(aus['zusatz zu|nur a'], aus['gesamt'] - aus['allein'][0])


class Zusammenfassung(unittest.TestCase):
    def test_bereich_in_prozentpunkten(self):
        punkt = {'gesamt': 0.5, 'allein': np.array([0.2, 0.0])}
        zuege = [{'gesamt': 0.4 + i / 1000, 'allein': np.array([0.1, 0.01])} for i in range(100)]
        z = am.zusammenfassen(punkt, zuege, ['a', 'b'])
        self.assertEqual(z['gesamt'][0], 50.0)
        self.assertTrue(z['gesamt'][1] < z['gesamt'][2])
        self.assertEqual(z['allein']['a'][0], 20.0)

    def test_bereich_liegt_um_den_punktwert(self):
        # Ziehungen lernen aus weniger verschiedenen Fällen und liegen im Mittel tiefer: der Bereich wird am Punktwert angelegt.
        punkt = {'gesamt': 0.5}
        zuege = [{'gesamt': 0.40 + i / 10000} for i in range(101)]
        lo, hi = am.zusammenfassen(punkt, zuege, [])['gesamt'][1:]
        self.assertLess(lo, 50.0)
        self.assertGreater(hi, 50.0)
        self.assertAlmostEqual(hi - 50.0, 50.0 - lo, places=1)


class Bericht(unittest.TestCase):
    def test_gruppen_und_zahlen(self):
        self.assertEqual(ba.gruppe('sozialform'), 'Kern der Stunde (7)')
        self.assertEqual(ba.gruppe('spielform'), 'weitere Merkmale')
        self.assertEqual(ba.spanne([1.5, -0.25, 3.0]), '1,50 (−0,25 bis 3,00)')

    def test_p_wert(self):
        self.assertEqual(ba.p_text(0.0004), '< 0,001')
        self.assertEqual(ba.p_text(0.0213), '0,021')
        self.assertEqual(ba.p_text(1), '1')

    def test_seltene_merkmale_mit_untergrenze(self):
        d = {'faelle': 100, 'zielwerte': 3, 'merkmale': ['a', 'b'], 'belegt': {'a': 1.0, 'b': 0.02}, 'seed': 7, 'reihenfolgen': 10, 'ziehungen': 5,
             'ridge': [5, 20], 'pruefsumme': 'abc', 'software': {'python': '3.13', 'numpy': '2.5'}, 'shapley_fehler': {'a': 0.1, 'b': 0.1},
             'anteil': {'gesamt': [10.0, 9.0, 11.0], 'shapley': {'a': 9.0, 'b': 1.0}, 'allein': {'a': [9.0, 8.0, 10.0], 'b': [0.5, -0.2, 1.0]},
                        'zuletzt': {'a': [5.0, 4.0, 6.0], 'b': [0.1, -0.1, 0.3]}}}
        md = '\n'.join(ba.satz_tabelle('X', d))
        self.assertIn('| b | 2 % | 0,50 (−0,20 bis 1,00) | 0,10 (−0,10 bis 0,30) | nein |', md)
        self.assertIn('Seed 7', md)
        self.assertIn('Prüfsumme der Fälle abc', md)

    def test_satz_tabelle_zeigt_alle_merkmale_ohne_mengen(self):
        d = {'faelle': 10, 'zielwerte': 2, 'merkmale': [f'm{i}' for i in range(20)], 'belegt': {f'm{i}': 1.0 for i in range(20)},
             'shapley_fehler': {f'm{i}': 0.1 for i in range(20)},
             'anteil': {'gesamt': [10.0, 9.0, 11.0], 'menge|Kern 9': [5.0, 4.0, 6.0], 'zusatz zu|Kern 9': [5.0, 4.0, 6.0],
                        'shapley': {f'm{i}': 0.5 for i in range(20)}, 'allein': {f'm{i}': [1.0, 0.5, 1.5] for i in range(20)},
                        'zuletzt': {f'm{i}': [0.1, 0.0, 0.2] for i in range(20)}}}
        md = '\n'.join(ba.satz_tabelle('X', d))
        self.assertIn('| m19 |', md)
        self.assertNotIn('Kern 9', md)
        self.assertNotIn('Übrige', md)

    def test_app_tabelle_zeigt_auch_merkmale_ohne_wechsel(self):
        x = lambda w: {'belegt': 50, 'wechsel': w, 'treffer': [0.0, 0.0, 0.0], 'schlechter': 0, 'besser': 0, 'p': 1, 'p_holm': 1}
        d = {'ziele': {'kette': {'faelle': 10, 'treffer': [90.0, 85.0, 95.0], 'merkmale': {f'm{i}': x(20 - i) for i in range(20)} | {'leer': x(0)}}}}
        md = '\n'.join(ba.app_tabelle(d))
        self.assertIn('| m19 |', md)
        self.assertIn('| leer | 0,0 % |', md)

    def test_app_tabelle_trennt_gruppen_und_nennt_holm(self):
        x = lambda w, p: {'belegt': 100, 'wechsel': w, 'treffer': [-1.0, -2.0, 0.0], 'schlechter': 3, 'besser': 1, 'p': p, 'p_holm': p}
        d = {'ziele': {'kette': {'faelle': 10, 'treffer': [90.0, 85.0, 95.0], 'merkmale': {'Gruppe: Ziel (2)': x(20.0, 0.01), 'zielart': x(10.0, 0.5), 'spielform': x(0, 1)}}}}
        md = '\n'.join(ba.app_tabelle(d))
        self.assertIn('| Ziel (2) | 20,0 % |', md)
        self.assertIn('| zielart | 10,0 % | −1,00 (−2,00 bis 0,00) | 0,500 |', md)
        self.assertIn('1 Merkmale ändern die Wahl, 1 gelesene nie', md)


if __name__ == '__main__':
    unittest.main()
