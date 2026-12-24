import json
import os
import sys
import tempfile
import threading
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beschriften import arbeite, aufteilen, ist_kein_ansatz, pruefe, schwache_stellen  # noqa: E402

ERLAUBT = {'zielart': {'konzepte'}, 'kette': {'k1', 'k2'}}
EIN = {'fall': 'u-1', 'text': 'Ablauf', 'stellen': [{'nr': 1, 'art': 'methode', 'text': 'x', 'kandidaten': ['m1: Eins', 'm2: Zwei']}]}


def antwort(**mehr):
    return {'fall': 'u-1', 'anfrage': 'Bitte planen', 'merkmale': {'zielart': 'konzepte', 'kette': 'k1'}, 'kette_ok': ['k1'],
            'stellen': [[1, 'm1', 3]], **mehr}


def usage(ein=100, aus=10):
    return {'input_tokens': ein, 'cache_read_input_tokens': 0, 'cache_creation_input_tokens': 0, 'output_tokens': aus}


class Pruefen(unittest.TestCase):
    def test_gute_antwort(self):
        self.assertIsNone(pruefe(antwort(), EIN, ERLAUBT))

    def test_fehler(self):
        faelle = {
            'zielart=quatsch': antwort(merkmale={'zielart': 'quatsch', 'kette': 'k1'}),
            'merkmale fehlen: kette': antwort(merkmale={'zielart': 'konzepte'}),
            'unbekannte Kette k9': antwort(kette_ok=['k9']),
            'anfrage leer': antwort(anfrage=' '),
            'Stellen [1] erwartet': antwort(stellen=[]),
            'm9 war kein Kandidat': antwort(stellen=[[1, 'm9', 2]]),
            'Passung 7': antwort(stellen=[[1, 'm1', 7]]),
            'Stichwort fehlt': antwort(stellen=[[1, 'm1', 1]]),
            'Passung 0 nur ohne Element': antwort(stellen=[[1, 'm1', 0, 'fehlt']]),
        }
        for text, a in faelle.items():
            with self.subTest(text):
                self.assertIn(text, pruefe(a, EIN, ERLAUBT) or '')

    def test_nichts_passt(self):
        self.assertIsNone(pruefe(antwort(stellen=[[1, None, 0, 'Lerntheke']]), EIN, ERLAUBT))

    def test_festes_vokabular_ohne_kandidaten(self):
        ein = {**EIN, 'stellen': [{'nr': 1, 'art': 'phase', 'text': 'Phase 1'}, {'nr': 2, 'art': 'kette', 'text': 'ganze Stunde'}]}
        self.assertIsNone(pruefe(antwort(stellen=[[1, 'erwerb', 3], [2, 'k1', 2]]), ein, ERLAUBT))
        self.assertIn('war kein Kandidat', pruefe(antwort(stellen=[[1, 'k1', 3], [2, 'k1', 2]]), ein, ERLAUBT))

    def test_kein_ansatz_ist_eine_eigene_antwort(self):
        ein = {**EIN, 'stellen': [{'nr': 1, 'art': 'ansatz', 'text': 'x', 'kandidaten': ['a1: Eins']}, {'nr': 2, 'art': 'methode', 'text': 'y', 'kandidaten': ['m1: Eins']}]}
        self.assertIsNone(pruefe(antwort(stellen=[[1, 'kein-ansatz', None], [2, 'm1', 3]]), ein, ERLAUBT))
        self.assertIsNone(pruefe(antwort(stellen=[[1, None, 0, 'fehlt'], [2, 'm1', 3]]), ein, ERLAUBT))
        self.assertIn('nur bei Ansätzen', pruefe(antwort(stellen=[[1, 'a1', 3], [2, 'kein-ansatz', None]]), ein, ERLAUBT))
        self.assertIn('ohne Passung', pruefe(antwort(stellen=[[1, 'kein-ansatz', 0, 'x'], [2, 'm1', 3]]), ein, ERLAUBT))

    def test_kaputte_form_ist_ein_fehler_kein_absturz(self):
        for a in (None, [], {'fall': 'u-1'}, antwort(stellen=[None]), antwort(merkmale=3), antwort(merkmale={'zielart': [], 'kette': 'k1'})):
            self.assertIsInstance(pruefe(a, EIN, ERLAUBT), str)


class Ablauf(unittest.TestCase):
    def test_aufteilen(self):
        self.assertEqual(aufteilen([1, 2, 3], 2), [[1, 2], [3]])

    def lauf(self, ein, rufe, **mehr):
        with tempfile.TemporaryDirectory() as o:
            aus = os.path.join(o, 'aus.jsonl')
            for _ in range(mehr.pop('mal', 1)):
                stand = arbeite(ein, aus, rufe, ERLAUBT, **{'stapel': 1, 'parallel': 2, 'grenze': 10**9, **mehr})
            with open(aus, encoding='utf8') as f:
                return stand, [json.loads(z) for z in f]

    def test_ergebnis_verbrauch_und_fortsetzen(self):
        rufe = []

        def ruf(stapel):
            rufe.append([d['fall'] for d in stapel])
            return [antwort(fall=d['fall']) for d in stapel], usage()
        ein = [{**EIN, 'fall': f'u-{i}'} for i in range(3)]
        stand, zeilen = self.lauf(ein, ruf, mal=2)
        self.assertEqual(sorted(z['fall'] for z in zeilen), ['u-0', 'u-1', 'u-2'])
        self.assertEqual(len(rufe), 3)
        self.assertEqual(stand['fertig'], 3)

    def test_ungueltige_antwort_wird_einmal_wiederholt(self):
        rufe = []

        def ruf(stapel):
            rufe.append(1)
            return [antwort(anfrage='')], usage()
        stand, zeilen = self.lauf([EIN], ruf)
        self.assertEqual((len(rufe), zeilen, list(stand['offen'])), (2, [], ['u-1']))

    def test_beste_kette_kommt_in_kette_ok(self):
        _, zeilen = self.lauf([EIN], lambda stapel: ([antwort(kette_ok=['k2'])], usage()))
        self.assertEqual(zeilen[0]['kette_ok'], ['k1', 'k2'])

    def test_kennung_mit_name_wird_gekuerzt(self):
        _, zeilen = self.lauf([EIN], lambda stapel: ([antwort(stellen=[[1, 'm1: Eins', 3]])], usage()))
        self.assertEqual(zeilen[0]['stellen'], [[1, 'm1', 3]])

    def test_element_mit_passung_0_wird_leer(self):
        _, zeilen = self.lauf([EIN], lambda stapel: ([antwort(stellen=[[1, 'm1', 0, 'fehlt']])], usage()))
        self.assertEqual(zeilen[0]['stellen'], [[1, None, 0, 'fehlt']])

    def test_grenze_haelt_an(self):
        def ruf(stapel):
            return [antwort(fall=d['fall']) for d in stapel], usage(ein=60, aus=0)
        ein = [{**EIN, 'fall': f'u-{i}'} for i in range(10)]
        stand, zeilen = self.lauf(ein, ruf, parallel=1, grenze=130)
        self.assertEqual((len(zeilen), stand['angehalten']), (2, 'Tokengrenze erreicht'))

    def test_grenze_rechnet_laufende_stapel_mit(self):
        ein = [{**EIN, 'fall': f'u-{i}'} for i in range(12)]
        tor = threading.Barrier(3, timeout=5)

        def ruf(faelle):
            try:
                tor.wait(0.2)
            except threading.BrokenBarrierError:
                pass
            return [antwort(fall=d['fall']) for d in faelle], usage(90, 10)
        stand, zeilen = self.lauf(ein, ruf, parallel=3, grenze=550)
        self.assertLessEqual(sum(stand['verbrauch'][k] for k in ('input_tokens', 'output_tokens')), 550)
        self.assertGreaterEqual(len(zeilen), 3)
        self.assertEqual(stand['angehalten'], 'Tokengrenze erreicht')

    def test_einzelne_falsche_stelle_kostet_nicht_den_ganzen_ablauf(self):
        ein = {**EIN, 'stellen': [{**EIN['stellen'][0], 'nr': n} for n in range(1, 9)]}
        gut = [[n, 'm1', 3] for n in range(1, 8)]
        for schlecht in ([[8, 'm9', 3]], [[8, 'm1', 1]], []):
            with self.subTest(schlecht):
                rufe = []

                def ruf(faelle):
                    rufe.append(1)
                    return [antwort(stellen=gut + schlecht)], usage()
                stand, zeilen = self.lauf([ein], ruf)
                self.assertEqual((len(rufe), stand['stellen_ungueltig']), (1, 1))
                self.assertEqual(zeilen[0]['stellen'][-1], [8, None, None, 'ungültig'])

    def test_viele_falsche_stellen_werden_wiederholt(self):
        ein = {**EIN, 'stellen': [{**EIN['stellen'][0], 'nr': n} for n in range(1, 5)]}
        stand, zeilen = self.lauf([ein], lambda f: ([antwort(stellen=[[1, 'm1', 3], [2, 'm1', 3], [3, 'm9', 3], [4, 'm9', 3]])], usage()))
        self.assertEqual((zeilen, stand['verbrauch']['aufrufe']), ([], 2))

    def test_kontingentfehler_haelt_alles_an(self):
        rufe = []

        def ruf(stapel):
            rufe.append(1)
            raise RuntimeError('usage limit reached')
        stand, _ = self.lauf([{**EIN, 'fall': f'u-{i}'} for i in range(10)], ruf, parallel=1)
        self.assertEqual(len(rufe), 1)
        self.assertIn('usage limit', stand['angehalten'])

    def test_abgelaufene_anmeldung_haelt_alles_an(self):
        def ruf(stapel):
            raise RuntimeError('Failed to authenticate: OAuth session expired and could not be refreshed')
        stand, _ = self.lauf([{**EIN, 'fall': f'u-{i}'} for i in range(3)], ruf, parallel=1)
        self.assertIn('OAuth', stand['angehalten'])

    def test_laeuft_parallel(self):
        barriere = threading.Barrier(2, timeout=5)

        def ruf(stapel):
            barriere.wait()
            return [antwort(fall=d['fall']) for d in stapel], usage()
        stand, _ = self.lauf([{**EIN, 'fall': f'u-{i}'} for i in range(4)], ruf)
        self.assertEqual(stand['fertig'], 4)


class Sieb(unittest.TestCase):
    def test_lernziele_material_und_sicherheit_fallen_heraus(self):
        for t in ('Sicherheitsrahmen: Nur spannungsfreie Modelle.', 'Materialverteilung nach Paaren: Karopapier und Stifte.',
                  'Sozialformen und Gruppenorganisation: Einzelarbeit und Plenum.', 'Getrennte Stationsbereiche: Bereiche in der Halle.',
                  'Zeiteinheit kennenlernen: Die Kinder sollen die Sekunde als kurze Zeiteinheit kennen.'):
            with self.subTest(t):
                self.assertTrue(ist_kein_ansatz(t))

    def test_ansaetze_bleiben(self):
        for t in ('Lernen durch Vormachen: Die Lehrkraft macht vor, Hilfen werden abgebaut.', 'Feste Gruppenrollen: Moderation und Protokoll verteilen die Beteiligung.',
                  'Offene Antwortformen: Niemand muss vor allen sprechen.', 'Sicherheit durch Fehlerfreundlichkeit: Fehler gelten als Lernanlass.'):
            with self.subTest(t):
                self.assertFalse(ist_kein_ansatz(t))


class Schwach(unittest.TestCase):
    def test_kein_ansatz_ist_keine_schwache_stelle(self):
        self.assertEqual(schwache_stellen([{**EIN, 'stellen': [{'nr': 1, 'art': 'ansatz', 'text': 'x'}]}], [antwort(stellen=[[1, 'kein-ansatz', None]])]), [])

    def test_nach_art_und_haeufigkeit(self):
        ein = [{**EIN, 'fall': f'u-{i}'} for i in range(4)]
        erg = [antwort(fall='u-0', stellen=[[1, None, 0, 'Lerntheke']]), antwort(fall='u-1', stellen=[[1, 'm1', 1, 'lerntheke ']]),
               antwort(fall='u-2', stellen=[[1, None, 0, 'Podcast']]), antwort(fall='u-3')]
        self.assertEqual(schwache_stellen(ein, erg), [
            {'art': 'methode', 'stichwort': 'lerntheke', 'anzahl': 2, 'nichts_passt': 1, 'naechste': ['m1'], 'stellen': ['u-0#1', 'u-1#1']},
            {'art': 'methode', 'stichwort': 'podcast', 'anzahl': 1, 'nichts_passt': 1, 'naechste': [], 'stellen': ['u-2#1']}])


if __name__ == '__main__':
    unittest.main()
