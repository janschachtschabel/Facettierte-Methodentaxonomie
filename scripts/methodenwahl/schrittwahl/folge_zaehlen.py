"""Abfolge zwischen Schritten (PLAN.md, „Ideen testen“, Punkt 3): welche Sozialform auf welche folgt, gezählt an den
Phasen der Trainingsabläufe 1.001 bis 9.000 (Reihenfolge von faelle.jsonl; urteile.jsonl trägt je Phase „sf“).

  python folge_zaehlen.py <daten> <aus.json>

Ausgabe: Zählungen und PMI(vorher → nachher) = log P(nachher | vorher) / P(nachher), mit +1 geglättet.
"""
import collections
import json
import math
import sys

FORMEN = ['einzeln', 'partner', 'gruppen-gleich', 'gruppen-arbeitsteilig', 'stationen', 'plenum']


def main(daten, aus):
    faelle = [json.loads(z)['fall'] for z in open(f'{daten}/faelle.jsonl', encoding='utf8')][1000:9000]
    nimm = set(faelle)
    n = collections.Counter()
    folge = collections.Counter()
    for z in open(f'{daten}/urteile.jsonl', encoding='utf8'):
        d = json.loads(z)
        if d['fall'] not in nimm:
            continue
        sf = [p.get('sf') for p in sorted(d['phasen'], key=lambda p: p['nr'])]
        for a, b in zip(sf, sf[1:]):
            if a in FORMEN and b in FORMEN:
                folge[(a, b)] += 1
                n[b] += 1
    gesamt = sum(n.values())
    pmi = {}
    for a in FORMEN:
        za = sum(folge[(a, b)] for b in FORMEN)
        pmi[a] = {b: round(math.log(((folge[(a, b)] + 1) / (za + len(FORMEN))) / ((n[b] + 1) / (gesamt + len(FORMEN)))), 4) for b in FORMEN}
    json.dump({'stand': '2026-12-31', 'ablaeufe': len(nimm), 'uebergaenge': gesamt, 'formen': FORMEN,
               'zaehlung': {a: {b: folge[(a, b)] for b in FORMEN} for a in FORMEN}, 'pmi': pmi},
              open(aus, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    for a in FORMEN:
        print(a, pmi[a])


main(sys.argv[1], sys.argv[2])
