import json
import os
import sys
import tempfile
import threading
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beschriften import Drossel, arbeite, aufteilen, eingabetext, ist_kein_ansatz, lies_antworten, lies_strom, pruefe, schwache_stellen  # noqa: E402

ERLAUBT = {'zielart': {'konzepte'}, 'kette': {'k1', 'k2'}}
EIN = {'fall': 'u-1', 'text': 'Ablauf', 'stellen': [{'nr': 1, 'art': 'methode', 'text': 'x', 'kandidaten': ['m1: Eins', 'm2: Zwei']}]}


def antwort(**mehr):
    return {'fall': 'u-1', 'anfrage': 'Bitte planen', 'merkmale': {'zielart': 'konzepte', 'kette': 'k1'}, 'kette_ok': ['k1'],
            'stellen': [[1, 'm1', 9]], **mehr}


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
            'm9 war kein Kandidat': antwort(stellen=[[1, 'm9', 8]]),
            'Passung 11': antwort(stellen=[[1, 'm1', 11]]),
            'Passung True': antwort(stellen=[[1, 'm1', True]]),
            'Lücke fehlt': antwort(stellen=[[1, 'm1', 4]]),
            'Lücke 12': antwort(stellen=[[1, 'm1', 4, 12, 'x']]),
            'Stichwort fehlt': antwort(stellen=[[1, 'm1', 4, 3]]),
            'Passung 0 nur ohne Element': antwort(stellen=[[1, 'm1', 0, 0]]),
        }
        for text, a in faelle.items():
            with self.subTest(text):
                self.assertIn(text, pruefe(a, EIN, ERLAUBT) or '')

    def test_nichts_passt(self):
        self.assertIsNone(pruefe(antwort(stellen=[[1, None, 0, 9, 'Lerntheke']]), EIN, ERLAUBT))

    def test_schwache_passung_ohne_luecke_braucht_kein_stichwort(self):
        for s in ([1, None, 0, 0], [1, 'm1', 4, 2], [1, 'm1', 4, 0, '']):
            with self.subTest(s):
                self.assertIsNone(pruefe(antwort(stellen=[s]), EIN, ERLAUBT))

    def test_festes_vokabular_ohne_kandidaten(self):
        ein = {**EIN, 'stellen': [{'nr': 1, 'art': 'phase', 'text': 'Phase 1'}, {'nr': 2, 'art': 'kette', 'text': 'ganze Stunde'}]}
        self.assertIsNone(pruefe(antwort(stellen=[[1, 'erwerb', 10], [2, 'k1', 7]]), ein, ERLAUBT))
        self.assertIn('war kein Kandidat', pruefe(antwort(stellen=[[1, 'k1', 10], [2, 'k1', 7]]), ein, ERLAUBT))

    def test_kein_ansatz_ist_eine_eigene_antwort(self):
        ein = {**EIN, 'stellen': [{'nr': 1, 'art': 'ansatz', 'text': 'x', 'kandidaten': ['a1: Eins']}, {'nr': 2, 'art': 'methode', 'text': 'y', 'kandidaten': ['m1: Eins']}]}
        self.assertIsNone(pruefe(antwort(stellen=[[1, 'kein-ansatz', None], [2, 'm1', 9]]), ein, ERLAUBT))
        self.assertIsNone(pruefe(antwort(stellen=[[1, None, 0, 6, 'fehlt'], [2, 'm1', 9]]), ein, ERLAUBT))
        self.assertIn('nur bei Ansätzen', pruefe(antwort(stellen=[[1, 'a1', 9], [2, 'kein-ansatz', None]]), ein, ERLAUBT))
        self.assertIn('ohne Passung', pruefe(antwort(stellen=[[1, 'kein-ansatz', 0, 'x'], [2, 'm1', 9]]), ein, ERLAUBT))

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
        _, zeilen = self.lauf([EIN], lambda stapel: ([antwort(stellen=[[1, 'm1: Eins', 9]])], usage()))
        self.assertEqual(zeilen[0]['stellen'], [[1, 'm1', 9]])

    def test_element_mit_passung_0_wird_leer(self):
        _, zeilen = self.lauf([EIN], lambda stapel: ([antwort(stellen=[[1, 'm1', 0, 6, 'fehlt']])], usage()))
        self.assertEqual(zeilen[0]['stellen'], [[1, None, 0, 6, 'fehlt']])

    def test_luecke_bei_guter_passung_entfaellt(self):
        _, zeilen = self.lauf([EIN], lambda stapel: ([antwort(stellen=[[1, 'm1', 5, 0, '']])], usage()))
        self.assertEqual(zeilen[0]['stellen'], [[1, 'm1', 5]])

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
        gut = [[n, 'm1', 9] for n in range(1, 8)]
        for schlecht in ([[8, 'm9', 9]], [[8, 'm1', 1]], []):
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
        stand, zeilen = self.lauf([ein], lambda f: ([antwort(stellen=[[1, 'm1', 9], [2, 'm1', 9], [3, 'm9', 9], [4, 'm9', 9]])], usage()))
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
    def test_kein_ansatz_ist_keine_luecke(self):
        self.assertEqual(schwache_stellen([{**EIN, 'stellen': [{'nr': 1, 'art': 'ansatz', 'text': 'x'}]}], [antwort(stellen=[[1, 'kein-ansatz', None]])], 3), [])

    def test_ab_schwelle_nach_art_und_haeufigkeit(self):
        ein = [{**EIN, 'fall': f'u-{i}'} for i in range(5)]
        erg = [antwort(fall='u-0', stellen=[[1, None, 0, 9, 'Lerntheke']]), antwort(fall='u-1', stellen=[[1, 'm1', 3, 6, 'lerntheke ']]),
               antwort(fall='u-2', stellen=[[1, None, 0, 7, 'Podcast']]), antwort(fall='u-3'), antwort(fall='u-4', stellen=[[1, None, 0, 5, 'Rand']])]
        self.assertEqual(schwache_stellen(ein, erg, 6), [
            {'art': 'methode', 'stichwort': 'lerntheke', 'anzahl': 2, 'nichts_passt': 1, 'naechste': ['m1'], 'stellen': ['u-0#1', 'u-1#1']},
            {'art': 'methode', 'stichwort': 'podcast', 'anzahl': 1, 'nichts_passt': 1, 'naechste': [], 'stellen': ['u-2#1']}])


class Eingabe(unittest.TestCase):
    def test_kandidaten_je_stapel_nur_einmal_beschrieben(self):
        t = eingabetext([EIN, {**EIN, 'fall': 'u-2', 'stellen': [{'nr': 1, 'art': 'phase', 'text': 'Phase 1'}, *[{**EIN['stellen'][0], 'nr': 2}]]}])
        self.assertEqual(t.count('m1: Eins'), 1)
        self.assertIn('=== FALL u-2 ===\nAblauf\n', t)
        self.assertIn('2 | methode | x | m1, m2', t)
        self.assertIn('1 | phase | Phase 1\n', t)


class Antworten(unittest.TestCase):
    def test_ein_kaputter_fall_kostet_nicht_den_stapel(self):
        gut = json.dumps(antwort(), ensure_ascii=False)
        for t in (f'[{gut},{gut}]', f'[{{"fall":"u-0","anfrage":"„so"",}},{gut},\n{gut}', f'Hier:\n```json\n[{gut}\n{gut}]\n```'):
            with self.subTest(t[:30]):
                self.assertEqual(lies_antworten(t), [antwort(), antwort()])
        self.assertEqual(lies_antworten('nichts'), [])


class Regler(unittest.TestCase):
    def test_plaetze_folgen_der_last(self):
        d = Drossel(hoechstens=3, last=60, start=2)
        verlauf = []
        for wert in (40, 40, 55, 70, 90, 90, 90, 30):
            d.regle(wert)
            verlauf.append(d.plaetze)
        self.assertEqual(verlauf, [3, 3, 3, 2, 1, 1, 1, 3])

    def test_wenig_speicher_bremst_auch_bei_freier_cpu(self):
        d = Drossel(hoechstens=20, last=60, start=10)
        d.regle(20, frei_gb=2.5)
        self.assertEqual(d.plaetze, 8)
        d.regle(20, frei_gb=3.5)
        self.assertEqual(d.plaetze, 8)
        d.regle(20, frei_gb=6)
        self.assertEqual(d.plaetze, 11)
        d.reserve = 2
        d.regle(45, frei_gb=2.5)
        self.assertEqual(d.plaetze, 11)
        d.regle(45, frei_gb=3.2)
        self.assertEqual(d.plaetze, 12)
        d.regle(45, frei_gb=1.9)
        self.assertEqual(d.plaetze, 10)

    def test_nie_mehr_als_plaetze_gleichzeitig(self):
        d, laufen, spitze, schloss = Drossel(hoechstens=6, last=60, start=2), [0], [0], threading.Lock()

        def ruf(_):
            with schloss:
                laufen[0] += 1
                spitze[0] = max(spitze[0], laufen[0])
            threading.Event().wait(0.02)
            with schloss:
                laufen[0] -= 1
            return 'x'
        faeden = [threading.Thread(target=d.umhuelle(ruf), args=(1,)) for _ in range(10)]
        [f.start() for f in faeden]
        [f.join() for f in faeden]
        self.assertEqual(spitze[0], 2)


class Kontingent(unittest.TestCase):
    def strom(self, **info):
        return '\n'.join(json.dumps(d) for d in ({'type': 'system'}, {'type': 'rate_limit_event', 'rate_limit_info': {'status': 'allowed', **info}},
                                                 {'type': 'result', 'is_error': False, 'result': '[]', 'usage': usage()}))

    def test_strom_liefert_ergebnis_und_kontingent(self):
        d, k = lies_strom('Warnung\n' + self.strom(resetsAt=99, isUsingOverage=False, unifiedWindows={'five_hour': {'utilization': 0.4, 'resetsAt': 50}}))
        self.assertEqual((d['result'], k['fenster']['five_hour'], k['kostenpflichtig'], k['abgelehnt']), ('[]', (0.4, 50), False, False))

    def lauf(self, antworten, n=3, voll=0.95):
        warten, rufe, ein = [], [], [{**EIN, 'fall': f'u-{i}'} for i in range(n)]

        def ruf(faelle):
            rufe.append(1)
            k = antworten[min(len(rufe), len(antworten)) - 1]
            if isinstance(k, Exception):
                raise k
            return [antwort(fall=d['fall']) for d in faelle], {**usage(), 'kontingent': k}
        with tempfile.TemporaryDirectory() as o:
            stand = arbeite(ein, os.path.join(o, 'a.jsonl'), ruf, ERLAUBT, stapel=1, parallel=1, warte=warten.append, uhr=lambda: 1000, voll=voll)
        return stand, warten, len(rufe)

    def k(self, anteil=0.1, **mehr):
        return {'fenster': {'five_hour': (anteil, 1600)}, 'kostenpflichtig': False, 'abgelehnt': False, 'zurueck': 1600, **mehr}

    def test_volles_kontingent_wartet_und_macht_weiter(self):
        stand, warten, rufe = self.lauf([self.k(0.97), self.k()])
        self.assertEqual((stand['fertig'], rufe, len(warten)), (3, 3, 1))
        self.assertGreaterEqual(warten[0], 600)

    def test_abgelehnter_aufruf_wartet_und_wird_wiederholt(self):
        from beschriften import Kontingentende
        stand, warten, _ = self.lauf([Kontingentende(self.k(1.0, abgelehnt=True)), self.k()])
        self.assertEqual((stand['fertig'], len(warten)), (3, 1))

    def test_langes_warten_haelt_an_statt_tagelang_zu_schlafen(self):
        k = {**self.k(), 'fenster': {'seven_day': (0.81, 1000 + 6 * 86400)}}
        stand, warten, rufe = self.lauf([k], voll=0.8)
        self.assertEqual((stand['fertig'], rufe, warten), (1, 1, []))
        self.assertIn('81 %', stand['angehalten'])

    def test_kostenpflichtig_haelt_sofort_an(self):
        stand, warten, rufe = self.lauf([self.k(kostenpflichtig=True)])
        self.assertEqual((rufe, warten), (1, []))
        self.assertIn('kostenpflichtig', stand['angehalten'])


if __name__ == '__main__':
    unittest.main()
