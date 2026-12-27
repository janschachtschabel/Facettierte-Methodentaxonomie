import json
import os
import tempfile
import types
import unittest

import zieltexte as z

EINGABE = 'Thema: Klima\nPhase 1 von 3: Erarbeiten, 15 Minuten\nSchritte: 1. Lesen\nLehrkraft: Gibt aus.\nLernende: Lesen.\nMaterial: Das Klima (Video): Kurzer Film.\nDavor: x'


def phase(**x):
    return {'id': 'u-1-1', 'eingabe': EINGABE, 'material': ['Das Klima'], 'heute': 'Lehrkraft: Gibt aus. Lernende: Lesen.', **x}


class Pruefung(unittest.TestCase):
    def test_guter_text(self):
        text = 'Die Lernenden sehen „Das Klima“. ' + 'Sie lesen gemeinsam weiter. ' * 14
        self.assertEqual(z.maengel(text, phase()), [])

    def test_maengel(self):
        text = 'In 25 Minuten lesen alle „Das Wetter“ auf https://a.de/x.'
        self.assertEqual(z.maengel(text, phase()), ['laenge 8', 'zahl 25', 'zitat Das Wetter', 'link https://a.de/x', 'material fehlt'])

    def test_kita_hat_fachkraft_und_kinder(self):
        text = 'Die Lehrkraft liest „Das Klima“ vor. ' + 'Alle hören gut zu. ' * 12
        self.assertEqual(z.maengel(text, phase(bereich='Elementarbereich')), ['kita Lehrkraft'])

    def test_zitat_mit_anderem_strich(self):
        text = 'Sie sehen „Das Klima – ein Film“. ' + 'Sie lesen weiter. ' * 16
        self.assertEqual(z.maengel(text, phase(material=['Das Klima - ein Film'], eingabe='Material: Das Klima - ein Film (Video)')), [])

    def test_frage_ist_kein_zitat(self):
        text = 'Sie sehen „Das Klima“ und fragen: „Woran erkennt ihr das?“ ' + 'Sie lesen weiter. ' * 16
        self.assertEqual(z.maengel(text, phase()), [])

    def test_langer_titel_darf_gekuerzt_sein(self):
        text = 'Sie sehen das Video „Das Klima der Erde“. ' + 'Sie lesen weiter. ' * 16
        self.assertEqual(z.maengel(text, phase(material=['Das Klima der Erde - einfach erklärt | Kanal'], eingabe=EINGABE.replace('Das Klima', 'Das Klima der Erde - einfach erklärt | Kanal'))), [])


class Urteil(unittest.TestCase):
    def test_beide_reihenfolgen_ohne_hinweis_auf_die_herkunft(self):
        a = z.urteilsauftraege([phase()], {'u-1-1': 'Neu.'})
        self.assertEqual([x['custom_id'] for x in a], ['u-1-1__nh', 'u-1-1__hn'])
        self.assertLess(a[0]['eingabe'].index('Neu.'), a[0]['eingabe'].index('Gibt aus.'))
        self.assertLess(a[1]['eingabe'].index('Gibt aus.'), a[1]['eingabe'].index('Neu.'))
        self.assertEqual(a[0]['eingabe'].count('Gibt aus.'), 1)

    def test_auswertung_ordnet_die_texte_wieder_zu(self):
        def urteil(erster, zweiter, bester):
            t = lambda nr, n: {'nr': nr, 'themenbezug': n, 'erfunden': ['x'] if n == 2 else [], 'material': 'richtig', 'methode': True, 'deutsch': 5}
            return json.dumps({'texte': [t(1, erster), t(2, zweiter)], 'bester': bester})
        e = z.auswertung({'u-1-1__nh': urteil(4, 2, 1), 'u-1-1__hn': urteil(2, 5, 2)})
        self.assertEqual((e['neu']['themenbezug'], e['heute']['themenbezug'], e['neu']['bester'], e['heute']['bester']), (4.5, 2, 2, 0))
        self.assertEqual((e['neu']['phasen_mit_erfundenem'], e['heute']['phasen_mit_erfundenem']), (0, 1))


class Nachschreiben(unittest.TestCase):
    OHNE = 'Sie lesen gemeinsam weiter. ' * 14
    MIT = 'Die Lernenden sehen „Das Klima“. ' + OHNE

    def test_nur_phasen_deren_text_das_material_nicht_nennt(self):
        p = [phase(id='a'), phase(id='b'), phase(id='c', material=[]), phase(id='d')]
        self.assertEqual([x['id'] for x in z.ohne_material(p, {'a': self.OHNE, 'b': self.MIT, 'c': self.OHNE})], ['a'])

    def test_uebernimmt_nur_einwandfreie_neue_texte(self):
        p = [phase(id=i) for i in 'abcd']
        alt = {i: self.OHNE for i in 'abcd'}
        texte, zahlen = z.uebernimm(p, alt, {'a': self.MIT, 'b': 'UNPASSEND', 'c': self.OHNE, 'x': self.MIT})
        self.assertEqual(texte, {**alt, 'a': self.MIT})
        self.assertEqual(zahlen, {'ersetzt': 1, 'unpassend': 1, 'mangelhaft': 1})


class Pruefer(unittest.TestCase):
    def test_vergleich_mit_den_urteilen(self):
        def urteil(neu_nr, erfunden):
            return json.dumps({'bester': 1, 'texte': [{'nr': n, 'erfunden': erfunden if n == neu_nr else ['heute']} for n in (1, 2)]})
        urteile = {'a__nh': urteil(1, ['x']), 'a__hn': urteil(2, []), 'b__nh': urteil(1, []), 'b__hn': urteil(2, []), 'c__nh': urteil(1, ['y']), 'c__hn': urteil(2, ['y'])}
        funde = {'a': '{"erfunden": []}', 'b': '{"erfunden": ["z"]}', 'c': '{"erfunden": ["y"]}'}
        self.assertEqual(z.pruefer_vergleich(urteile, funde), {'phasen': 3, 'laut_urteil': 2, 'in_beiden_urteilen': 1, 'gemeldet': 2, 'davon_laut_urteil': 1, 'gefunden_von_beiden': 1})


class FalscherClient:
    """Batch-Schnittstelle, die sofort fertig ist und jede Anfrage beantwortet."""
    def __init__(self):
        self.gestellt = []
        self.messages = types.SimpleNamespace(batches=self)

    def create(self, requests):
        self.gestellt.append(requests)
        return types.SimpleNamespace(id=f'b{len(self.gestellt)}')

    def retrieve(self, _):
        return types.SimpleNamespace(processing_status='ended')

    def results(self, kennung):
        for r in self.gestellt[int(kennung[1:]) - 1]:
            u = types.SimpleNamespace(input_tokens=1000, output_tokens=100)
            m = types.SimpleNamespace(stop_reason='end_turn', usage=u, content=[types.SimpleNamespace(type='text', text='ok ' + r['custom_id'])])
            yield types.SimpleNamespace(custom_id=r['custom_id'], result=types.SimpleNamespace(type='succeeded', message=m))


class Batches(unittest.TestCase):
    def test_teilt_auf_und_bezahlt_nichts_doppelt(self):
        auftraege = [{'custom_id': f'a{i}', 'eingabe': 'x'} for i in range(5)]
        with tempfile.TemporaryDirectory() as d:
            aus, client = os.path.join(d, 'aus.jsonl'), FalscherClient()
            erg = z.lauf(client, auftraege, aus, 'claude-haiku-5-5', 'System', je_batch=2, pause=0)
            self.assertEqual([len(r) for r in client.gestellt], [2, 2, 1])
            self.assertEqual(len(erg), 5)
            z.lauf(client, auftraege, aus, 'claude-haiku-5-5', 'System', je_batch=2, pause=0)
            self.assertEqual(len(client.gestellt), 3)

    def test_nimmt_einen_abgebrochenen_batch_wieder_auf(self):
        with tempfile.TemporaryDirectory() as d:
            aus, client = os.path.join(d, 'aus.jsonl'), FalscherClient()
            client.create([{'custom_id': 'a0'}])
            with open(aus + '.batches', 'w', encoding='utf8') as f:
                f.write('b1\n')
            erg = z.lauf(client, [{'custom_id': 'a0', 'eingabe': 'x'}], aus, 'claude-haiku-5-5', 'System', pause=0)
            self.assertEqual((len(client.gestellt), erg['a0']), (1, 'ok a0'))

    def test_ein_auftrag_kann_seine_eigene_anweisung_mitbringen(self):
        with tempfile.TemporaryDirectory() as d:
            client = FalscherClient()
            z.lauf(client, [{'custom_id': 'a', 'eingabe': 'x', 'system': 'Eigene'}, {'custom_id': 'b', 'eingabe': 'x'}], os.path.join(d, 'aus.jsonl'), 'claude-haiku-5-5', 'Allgemein', pause=0)
            self.assertEqual([r['params']['system'] for r in client.gestellt[0]], ['Eigene', 'Allgemein'])

    def test_batches_laufen_gleichzeitig_bis_zur_grenze(self):
        class Langsam(FalscherClient):
            """Ein Batch ist erst beim zweiten Nachsehen fertig."""
            def __init__(self):
                super().__init__()
                self.gesehen, self.geholt, self.hoechstens = set(), 0, 0

            def retrieve(self, kennung):
                self.hoechstens = max(self.hoechstens, len(self.gestellt) - self.geholt)
                fertig = kennung in self.gesehen
                self.gesehen.add(kennung)
                return types.SimpleNamespace(processing_status='ended' if fertig else 'in_progress')

            def results(self, kennung):
                self.geholt += 1
                return super().results(kennung)

        with tempfile.TemporaryDirectory() as d:
            client = Langsam()
            erg = z.lauf(client, [{'custom_id': f'a{i}', 'eingabe': 'x'} for i in range(10)], os.path.join(d, 'aus.jsonl'), 'claude-haiku-5-5', 'System', je_batch=2, pause=0, gleichzeitig=3)
            self.assertEqual((len(erg), len(client.gestellt), client.hoechstens), (10, 5, 3))


if __name__ == '__main__':
    unittest.main()
