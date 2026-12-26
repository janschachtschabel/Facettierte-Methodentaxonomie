"""Helfen die 15 Methodenmerkmale (Block M) auch bei Kette und Ansatz? Bekannte Werte: Sonnet liest die Merkmale, Opus Kette und Ansatz. Beschreibend, wählt nichts aus.

  python scripts/kettenfix/vergleich/block_m.py <Ordner der Lesungen mit M.jsonl> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <Ordner der Ansatzlesungen> <ergebnis.json>

Je Ziel fünffach geprüft über alle Fälle: jedes Merkmal einzeln zu den neun, alle 15 zu den neun und alle 15 zu den bisherigen 73. Schrumpfung wie in voller_satz.py.
"""
import json
import os
import sys

from ansatz_messen import ansatzfaelle
from merkmale_messen import FELDER, lies
from parameter_messen import SECHS, SIEBEN, bereich, gewinn, lade
from parameterlisten import katalog
from voller_satz import kreuz, lauf


def dazu(faelle, lesung):
    o = []
    for d in faelle:
        if d['fall'] in lesung:
            neu = {k: v[0] if isinstance(v[0], list) else [v[0]] for k, v in lesung[d['fall']]['m'].items() if v and v[0] != 'keine-angabe'}
            o.append({**d, 'm': {**d['m'], **neu}})
    return o


def voll(faelle, felder):
    c, _, k = lauf(faelle, felder)
    return c, k


def main(ordner, sechs, sieben, ansatzordner, ziel):
    from concurrent.futures import ProcessPoolExecutor
    m = lies(ordner, 'M.jsonl')
    kette = dazu(lade(ordner, sechs, sieben), m)
    ansatz = ansatzfaelle(kette, lies(ansatzordner, 'A.jsonl'))
    neue = sorted({k for d in m.values() for k in d['m']})
    alle = [*FELDER, *SECHS, *SIEBEN, *(x['id'] for x in katalog()['kandidaten'])]
    saetze = {'neun': FELDER, 'neun und 15': [*FELDER, *neue], 'alle 73': alle, 'alle 73 und 15': [*alle, *neue]}
    erg = {}
    with ProcessPoolExecutor(3) as pool:
        for name, faelle in (('kette', kette), ('ansatz', ansatz)):
            s = dict(zip(saetze, pool.map(voll, [faelle] * 4, saetze.values())))
            einzeln = dict(zip(neue, pool.map(kreuz, [faelle] * len(neue), [[*FELDER, k] for k in neue], [s['neun'][0]] * len(neue))))
            erg[name] = {'faelle': len(faelle), 'saetze': {n: {'C': c, 'passend': [100 * x for x in bereich([y[1] for y in k])]} for n, (c, k) in s.items()},
                         'gewinn': {'15 zu den neun': gewinn(s['neun und 15'][1], s['neun'][1]), '15 zu den 73': gewinn(s['alle 73 und 15'][1], s['alle 73'][1])},
                         'einzeln_zu_den_neun': {k: gewinn(r, s['neun'][1]) for k, r in einzeln.items()}}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    p = lambda x: '%+.1f (%+.1f bis %+.1f)' % tuple(x['passend'])
    for name, e in erg.items():
        print(name, e['faelle'], {n: round(x['passend'][0], 1) for n, x in e['saetze'].items()}, {n: p(x) for n, x in e['gewinn'].items()})
        for k, x in sorted(e['einzeln_zu_den_neun'].items(), key=lambda y: -y[1]['passend'][0]):
            print('  ', k, p(x), 'log2 %+.3f (%+.3f bis %+.3f)' % tuple(x['log2']))


if __name__ == '__main__':
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    main(*map(os.path.abspath, sys.argv[1:]))
