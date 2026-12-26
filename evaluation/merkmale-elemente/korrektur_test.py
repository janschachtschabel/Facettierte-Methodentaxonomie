import copy, unittest
from korrektur import anwenden, neue_werte, zurueck

PROFIL = {'kennung': 'm', 'aussagen': [
    {'facette': 'teacher.role', 'wert': 'moderator', 'rolle': 'angebot', 'stand': 'aktiv', 'review': 'entwurf', 'quelle': 'fmt2.1'},
    {'facette': 'teacher.role', 'wert': 'instrukteur', 'rolle': 'angebot', 'stand': 'aktiv', 'review': 'entwurf', 'quelle': 'fmt2.1'},
    {'facette': 'teacher.role', 'wert': 'coach', 'rolle': 'angebot', 'stand': 'vorschlag', 'review': 'unreviewed', 'quelle': 'fmt3:x'},
    {'facette': 'x', 'wert': 'y', 'stand': 'aktiv'}], 'provenienz': {}}


class Korrektur(unittest.TestCase):
    def test_ersetzt_und_behaelt_was_das_urteil_als_moeglich_nennt(self):
        self.assertEqual(neue_werte('rolle', ['moderator', 'instrukteur'], ['begleiten', '+anleiten', '-moderieren']), ['coach', 'instrukteur'])

    def test_begriffe_die_im_katalog_dasselbe_heissen_sind_kein_widerspruch(self):
        self.assertIsNone(neue_werte('rolle', ['instrukteur'], ['erklaeren']))
        self.assertIsNone(neue_werte('aktivitaet', ['aktiv', 'passiv'], ['aufnehmend']))
        self.assertIsNone(neue_werte('reihenfolge', ['problem-vor-instruktion'], ['erkunden-zuerst']))
        self.assertIsNone(neue_werte('wissensart', ['prozeduren', 'psychomotorik'], ['koerperlich']))

    def test_ohne_passenden_wert_im_katalog_bleibt_alles(self):
        self.assertIsNone(neue_werte('rueckmeldung', ['fb-lehrkraft'], ['keine', '+selbst']))
        self.assertIsNone(neue_werte('reihenfolge', ['instruktion-vor-problem'], ['+aufgabe-zuerst']))

    def test_entfernt_nur_wo_der_katalog_leer_vorsieht(self):
        self.assertEqual(neue_werte('raumbedarf', ['schreibplatz'], ['keiner', '+schreibplatz']), [])
        self.assertEqual(neue_werte('problemstruktur', ['wohlstrukturiert'], ['keine-loesung']), [])

    def test_anforderungsbereich_ist_ein_spielraum_und_wird_ergaenzt(self):
        self.assertEqual(neue_werte('anforderungsbereich', ['afb2'], ['drei']), ['afb2', 'afb3'])

    def test_anwenden_haelt_alte_werte_fest_und_ist_umkehrbar(self):
        p = copy.deepcopy(PROFIL)
        anwenden(p, 'teacher.role', ['coach', 'instrukteur'], 'KM-1', 'Grund')
        self.assertEqual([(a['wert'], a['stand']) for a in p['aussagen']], [('coach', 'aktiv'), ('instrukteur', 'aktiv'), ('coach', 'vorschlag'), ('y', 'aktiv')])
        self.assertEqual((p['aussagen'][0]['quelle'], p['aussagen'][1]['quelle']), ('entscheidung:claude', 'fmt2.1'))
        k = p['provenienz']['korrekturen_4_0'][0]
        self.assertEqual((k['vorher'], k['nachher']), (['moderator', 'instrukteur'], ['coach', 'instrukteur']))
        zurueck(p)
        self.assertEqual(p, PROFIL)

    def test_zurueck_laesst_fremde_korrekturen_stehen(self):
        p = copy.deepcopy(PROFIL)
        p['provenienz']['korrekturen_4_0'] = [{'id': 'K41', 'facette': 'x', 'vorher': [], 'nachher': ['y']}]
        vorher = copy.deepcopy(p)
        anwenden(p, 'x', [], 'KM-1', 'Grund')
        zurueck(p)
        self.assertEqual(p, vorher)


if __name__ == '__main__':
    unittest.main()
