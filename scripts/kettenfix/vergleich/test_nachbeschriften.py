"""Prüft die gezielte Nachbeschriftung. Lauf: python -m unittest discover -s scripts/kettenfix/vergleich -p 'test_*.py'"""
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beschriften import arbeite, eingabetext, pruefe
from nachbeschriften import NEUE, anweisung, fragen, packe, unter_drei, uebernimm


def ergebnis(**m):
    return {'fall': 'u-1', 'anfrage': 'Stunde zu Magneten', 'merkmale': {'handlung': 'act.explain', 'kette': 'experiment'},
            'kette_ok': ['experiment'], 'stellen': [], **m}


def eingabe(*stellen, text='Klasse 4, Magnete'):
    return {'fall': 'u-1', 'text': text, 'stellen': [{'nr': n, 'art': a, 'text': t} for n, a, t in stellen]}


class Auswahl(unittest.TestCase):
    def test_nur_methoden_und_ansaetze_ab_der_schwelle(self):
        ein = eingabe((1, 'methode', 'a'), (2, 'methode', 'b'), (3, 'ansatz', 'c'), (4, 'hilfe', 'd'), (5, 'ansatz', 'e'), (6, 'methode', 'f'))
        erg = ergebnis(stellen=[[1, 'm', 4, 6, 'x'], [2, 'm', 4, 5, 'x'], [3, None, 0, 9, 'y'], [4, None, 0, 9, 'z'],
                                [5, 'kein-ansatz', None], [6, None, None, 'ungültig']])
        self.assertEqual([(f['nr'], f['art']) for f in fragen([ein], [erg])], [(1, 'methode'), (3, 'ansatz')])

    def test_vermuten_im_namen_der_handlung(self):
        ein = eingabe((1, 'lernhandlung', 'Hypothesen bilden: vor dem Versuch'), (2, 'lernhandlung', 'Beobachten: Vermutungen prüfen'))
        erg = ergebnis(stellen=[[1, 'act.explain', 6], [2, 'act.observe', 8]])
        self.assertEqual([f['nr'] for f in fragen([ein], [erg])], [1])

    def test_haupthandlung_nur_wenn_die_kurzanfrage_vermuten_nennt(self):
        self.assertEqual(fragen([eingabe()], [ergebnis()]), [])
        f, = fragen([eingabe()], [ergebnis(anfrage='Die Klasse soll Vermutungen aufstellen')])
        self.assertEqual((f['art'], f['kandidaten']), ('haupthandlung', ['act.explain', 'act.predict']))

    def test_kette_nur_unter_drei(self):
        f, = fragen([eingabe(text='Krippe, Alter 1–3 Jahre')], [ergebnis()])
        self.assertEqual((f['art'], f['kandidaten']), ('kette', ['experiment', 'angebot-unter-drei']))

    def test_alter(self):
        for t in ('Krippe', 'Alter: 0-3 Jahre', 'Alter 1 bis 2 Jahre', 'Kinder unter 3 Jahren', 'unter drei', '18–36 Monate'):
            self.assertTrue(unter_drei(t), t)
        for t in ('Alter 3–6 Jahre', 'Dauer 2 Jahre Ausbildung', 'Klasse 1 bis 2', 'Alter 2–6 Jahre', 'unter 30 Personen'):
            self.assertFalse(unter_drei(t), t)

    def test_weihnachtskrippe_ist_keine_kinderkrippe(self):
        for t in ('Wir gestalten eine Krippenlandschaft, Altersgruppe: 3–6 Jahre', 'Religion – Klasse 3/4, Thema: Krippenfiguren',
                  'Klasse 1/2: Vom Stall zur Weihnachtskrippe. Warum stellen viele eine Krippe auf?'):
            self.assertFalse(unter_drei(t), t)
        self.assertTrue(unter_drei('Weihnachten in der Krippe, 2–3 Jahre'))

    def test_fehlendes_ergebnis_wird_uebergangen(self):
        self.assertEqual(fragen([eingabe((1, 'methode', 'a'))], []), [])


class Lauf(unittest.TestCase):
    def test_pakete_laufen_durch_beschriften(self):
        ein = eingabe((1, 'methode', 'Fühlsäckchen'), (2, 'ansatz', 'Vielfalt'), text='Krippe')
        erg = ergebnis(stellen=[[1, 'm', 3, 6, 'x'], [2, None, 0, 7, 'y']])
        paket, = packe(fragen([ein], [erg]), 40)
        text = eingabetext([paket])
        self.assertIn('1 | methode | Fühlsäckchen\n', text)
        antwort = {'fall': paket['fall'], 'stellen': [[1, 'sinneserkundung', 9], [2, None, 0], [3, 'angebot-unter-drei', 8]]}
        self.assertIsNone(pruefe(antwort, paket, {}))
        self.assertIn('kein Kandidat', pruefe({**antwort, 'stellen': [[1, 'gibt-es-nicht', 9], [2, None, 0], [3, 'experiment', 5]]}, paket, {}))
        with tempfile.TemporaryDirectory() as o:
            stand = arbeite([paket], os.path.join(o, 'a.jsonl'), lambda f: ([antwort], {}), {}, grenze=10**9)
        self.assertEqual((stand['fertig'], stand['offen']), (1, {}))

    def test_feine_handlungen_ohne_eintrag_im_vokabular_haben_einen_namen(self):
        for k in ('act.write', 'act.translate'):
            m = {'handlung': k, 'kette': 'experiment'}
            paket, = packe(fragen([eingabe()], [ergebnis(anfrage='Vermutungen aufschreiben', merkmale=m)]), 40)
            self.assertRegex(paket['stellen'][0]['kandidaten'][0], rf'^{k}: \w+')

    def test_ein_paket_mischt_die_arten_nicht_durcheinander(self):
        f = [{'fall': f'u-{i}', 'nr': 1, 'art': 'methode', 'text': 't'} for i in range(5)]
        pakete = packe(f, 2)
        self.assertEqual([len(p['stellen']) for p in pakete], [2, 2, 1])
        self.assertEqual(pakete[1]['stellen'][0]['bezug'], ['u-2', 1])
        self.assertEqual(len({p['fall'] for p in pakete}), 3)


class Uebernahme(unittest.TestCase):
    def nimm(self, ein, erg, *antworten, **schalter):
        pakete = packe(fragen([ein], [erg]), 40)
        neu, zahl = uebernimm([erg], pakete, [{'fall': pakete[0]['fall'], 'stellen': list(antworten)}], **schalter)
        return neu[0], zahl

    def test_neues_element_nur_wenn_es_besser_passt(self):
        ein = eingabe((1, 'methode', 'a'), (2, 'methode', 'b'), (3, 'methode', 'c'))
        erg = ergebnis(stellen=[[1, 'm', 4, 6, 'x'], [2, 'm', 4, 6, 'x'], [3, 'm', 4, 6, 'x']])
        neu, zahl = self.nimm(ein, erg, [1, 'sinneserkundung', 8], [2, 'sinneserkundung', 4], [3, None, 0])
        self.assertEqual(neu['stellen'], [[1, 'sinneserkundung', 8], [2, 'm', 4, 6, 'x'], [3, 'm', 4, 6, 'x']])
        self.assertEqual(zahl['methode'], 1)
        self.assertEqual(erg['stellen'][0][1], 'm')  # Eingabe bleibt unverändert

    def test_unter_der_schwelle_bleibt_das_alte(self):
        ein = eingabe((1, 'methode', 'a'), (2, 'lernhandlung', 'Vermuten: b'), (3, 'ansatz', 'c'))
        erg = ergebnis(stellen=[[1, 'm', 3, 6, 'x'], [2, None, None, 'ungültig'], [3, None, 0, 7, 'y']])
        antworten = [1, 'sinneserkundung', 5], [2, 'act.predict', 6], [3, 'approach.minimale-hilfe', 5]
        neu, zahl = self.nimm(ein, erg, *antworten)
        self.assertEqual(neu['stellen'], [[1, 'm', 3, 6, 'x'], [2, 'act.predict', 6], [3, None, 0, 7, 'y']])
        self.assertEqual(dict(zahl), {'lernhandlung': 1})
        neu, _ = self.nimm(ein, erg, *antworten, ab=5)
        self.assertEqual([x[1] for x in neu['stellen']], ['sinneserkundung', 'act.predict', 'approach.minimale-hilfe'])

    def test_haupthandlung_und_kette(self):
        erg = ergebnis(anfrage='Vermutungen in der Krippe')
        neu, _ = self.nimm(eingabe(text='Krippe'), erg, [1, 'act.predict', 8], [2, 'angebot-unter-drei', 9])
        self.assertEqual(neu['merkmale'], {'handlung': 'act.predict', 'kette': 'angebot-unter-drei'})
        self.assertEqual(neu['kette_ok'], ['angebot-unter-drei', 'experiment'])

    def test_alte_wahl_bleibt(self):
        erg = ergebnis(anfrage='Vermutungen in der Krippe')
        neu, zahl = self.nimm(eingabe(text='Krippe'), erg, [1, 'act.explain', 8], [2, 'experiment', 6])
        self.assertEqual((neu, sum(zahl.values())), (erg, 0))


class Anweisung(unittest.TestCase):
    def test_nennt_jedes_neue_element_mit_beschreibung(self):
        text = anweisung()
        for k in [k for w in NEUE.values() for k in w]:
            self.assertRegex(text, rf'(?m)^{k}: .{{40,}}')


if __name__ == '__main__':
    unittest.main()
