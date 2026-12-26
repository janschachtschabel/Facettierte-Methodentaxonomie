import unittest

import ein_auftrag as E

SCHEMA = {'properties': {'text': {'type': 'string'}, 'zielart': {'enum': ['urteilen', 'konzepte']}, 'handlung': {'type': 'string'}, 'zeitMin': {'type': 'number'},
                         'ansatzfamilie': {'type': 'array', 'items': {'enum': ['approach.diskursiv', 'approach.forschend', 'keiner']}}}}


class EinAuftrag(unittest.TestCase):
    def test_erfundene_werte_kosten_nur_sich_selbst(self):
        felder, falsch = E.pruefe({'zielart': 'denken', 'handlung': 'act.justify', 'ansatzfamilie': ['approach.diskursiv', 'approach.debatte'], 'laune': 'gut', 'zeitMin': 45}, SCHEMA)
        self.assertEqual(felder, {'handlung': 'act.justify', 'ansatzfamilie': ['approach.diskursiv'], 'zeitMin': 45})
        self.assertEqual(falsch, ['zielart', 'ansatzfamilie', 'laune'])

    def test_text_und_leere_werte_zaehlen_nicht(self):
        self.assertEqual(E.pruefe({'text': 'x', 'zielart': None, 'handlung': ''}, SCHEMA), ({}, []))

    def test_eine_erfundene_lernhandlung_ist_ungueltig(self):
        self.assertEqual(E.pruefe({'handlung': 'act.fliegen'}, SCHEMA, handlungen={'act.justify'}), ({}, ['handlung']))

    def test_merkmale_und_ansaetze_in_der_form_der_lesungen(self):
        m, a = E.als_lesung({'zielart': 'urteilen', 'zeitMin': 45, 'ansatzfamilie': ['approach.diskursiv', 'keiner']})
        self.assertEqual(m, {'m': {'zielart': ['urteilen']}})
        self.assertEqual(a, ['diskursiv', 'keiner'])

    def test_die_genannte_kette_verdraengt_nur_die_zweite(self):
        rang = ['experiment', 'recherche', 'erkundung']
        self.assertEqual(E.zwei_ablaeufe(rang, None), ['experiment', 'recherche'])
        self.assertEqual(E.zwei_ablaeufe(rang, 'experiment'), ['experiment', 'recherche'])
        self.assertEqual(E.zwei_ablaeufe(rang, 'erkundung'), ['experiment', 'erkundung'])


if __name__ == '__main__':
    unittest.main()
