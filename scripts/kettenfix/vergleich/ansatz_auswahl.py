"""Welche wenigen Merkmale zusätzlich machen den didaktischen Ansatz sicherer? Folgerechnung zu ansatz_messen.py (Nachtrag im Messplan).

  python scripts/kettenfix/vergleich/ansatz_auswahl.py <Ordner der Kettenlesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <A.jsonl> <ergebnis.json>
"""
import json
import os
import statistics
import sys

from ansatz_messen import _bestaetige, ansatzfaelle
from merkmale_messen import FELDER, lies
from parameter_messen import SECHS, SIEBEN, gewinn, kreuz, lade
from parameterlisten import bestaetigung, katalog

SCHRITTE = 8
GEISTBERT = [x for x in SECHS if x != 'ansatz']


def main(ordner, sechs, sieben, a, ziel):
    from concurrent.futures import ProcessPoolExecutor
    faelle = ansatzfaelle(lade(ordner, sechs, sieben), lies(a))
    wahl, rest = [d for d in faelle if not bestaetigung(d['fall'])], [d for d in faelle if bestaetigung(d['fall'])]
    log2 = lambda r: statistics.fmean(x[0] for x in r)
    basis = [*FELDER, 'ansatz']
    offen = [x for x in SECHS + SIEBEN + [k['id'] for k in katalog()['kandidaten']] if x not in ('ansatz', 'verfahren')]
    erg = {'schritte': [], 'saetze': {}, 'allein': {}}
    fest, unter = _bestaetige((wahl, rest, basis))
    with ProcessPoolExecutor() as pool:
        for x, r in zip(FELDER, pool.map(kreuz, [wahl] * 9, [[x] for x in FELDER])):
            erg['allein'][x] = {'passend': 100 * statistics.fmean(y[1] for y in r), 'log2': log2(r)}
        gewaehlt, stand = [], log2(kreuz(wahl, basis))
        for _ in range(SCHRITTE):
            r = dict(zip(offen, pool.map(kreuz, [wahl] * len(offen), [[*basis, *gewaehlt, x] for x in offen])))
            bestes = max(offen, key=lambda x: log2(r[x]))
            if log2(r[bestes]) <= stand:
                break
            gewaehlt.append(bestes)
            offen.remove(bestes)
            w, u = _bestaetige((wahl, rest, [*basis, *gewaehlt]))
            erg['schritte'].append({'dazu': bestes, 'auswahl_log2': log2(r[bestes]) - stand, 'auswahl_passend': 100 * statistics.fmean(y[1] for y in r[bestes]), 'bestaetigung_unter_1_2_3': u,
                                    'gegen_neun_und_ansatzfeld': gewinn(w, fest)})
            stand = log2(r[bestes])
        saetze = {'neun und Ansatzfeld': basis, 'dazu Kette': [*basis, 'ablaufkette'], 'dazu alles, was GeistBERT liest': [*basis, *GEISTBERT],
                  'dazu Kette und alles, was GeistBERT liest': [*basis, 'ablaufkette', *GEISTBERT], 'gewählte und Kette': [*basis, 'ablaufkette', *gewaehlt]}
        for (n, _f), (w, u) in zip(saetze.items(), pool.map(_bestaetige, [(wahl, rest, f) for f in saetze.values()])):
            erg['saetze'][n] = {'bestaetigung_unter_1_2_3': u, 'gegen_neun_und_ansatzfeld': gewinn(w, fest)}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    for n, x in erg['allein'].items():
        print(f"allein {n:20} {x['passend']:.1f}  {x['log2']:+.3f}")
    for n, x in [*((f"+ {s['dazu']}", s) for s in erg['schritte']), *erg['saetze'].items()]:
        print(f'{n:44}', ' / '.join(f'{y:.1f}' for y in x['bestaetigung_unter_1_2_3']), '| gegen neun und Ansatzfeld %+.1f (%+.1f bis %+.1f)' % tuple(x['gegen_neun_und_ansatzfeld']['passend']))


if __name__ == '__main__':
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
