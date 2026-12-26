import collections
import unittest

from portionen import gewichte, je_stufe, portionen


def faelle(**je_zelle):
    return [(f'{z}-{i}', z) for z, n in je_zelle.items() for i in range(n)]


class Portionen(unittest.TestCase):
    def setUp(self):
        self.f = faelle(gross=900, mittel=90, selten=6)
        self.p = portionen(self.f, 100)

    def test_jeder_fall_kommt_genau_einmal_vor(self):
        self.assertEqual(sorted(x for p in self.p for x in p), sorted(k for k, _ in self.f))
        self.assertEqual([len(p) for p in self.p], [100] * 9 + [96])

    def test_seltene_zellen_sind_in_der_ersten_portion_vollstaendig(self):
        zahl = collections.Counter(x.rsplit('-', 1)[0] for x in self.p[0])
        self.assertEqual(zahl['selten'], 6)
        self.assertGreater(zahl['mittel'], 20)
        self.assertGreater(zahl['gross'], 50)

    def test_reihenfolge_ist_wiederholbar_und_haengt_nicht_von_der_eingabe_ab(self):
        self.assertEqual(portionen(self.f[::-1], 100), self.p)

    def test_gewichte_stellen_die_haeufigkeiten_wieder_her(self):
        w = gewichte(self.f, self.p[:3])
        summe = collections.Counter()
        for p in self.p[:3]:
            for x in p:
                summe[x.rsplit('-', 1)[0]] += w[x]
        for zelle, n in (('gross', 900), ('mittel', 90), ('selten', 6)):
            self.assertAlmostEqual(summe[zelle], n)

    def test_jede_portion_enthaelt_gleich_viele_faelle_je_bildungsstufe(self):
        f = [(f'{s}-{k}-{i}', f'{s} {k}') for s, n in (('B1', 200), ('B2', 180)) for k, teil in (('a', .9), ('b', .1)) for i in range(int(n * teil))]
        p = je_stufe(f, 40)
        self.assertEqual([collections.Counter(x[:2] for x in q) for q in p[:9]], [{'B1': 20, 'B2': 20}] * 9)
        self.assertEqual(sorted(x for q in p for x in q), sorted(k for k, _ in f))

    def test_ein_kleiner_rest_haengt_an_der_letzten_portion(self):
        self.assertEqual([len(q) for q in je_stufe([(f'B1-{i}', 'B1 a') for i in range(105)] + [(f'B2-{i}', 'B2 a') for i in range(100)], 100)], [100, 105])


if __name__ == '__main__':
    unittest.main()
