"""Auswertung zum Plan evaluation/methodenwahl/schrittwahl/PLAN.md: Maße 1 bis 4 je Variante, gepaart gegen heute.

  python auswerten.py <plaene.jsonl aus messen.mts> <messung.json>
Bereich: 2.000 Ziehungen über Anbieter (WLO) bzw. Abläufe (zurückgehalten), Seed 42; gesichert, wenn der Bereich 0 nicht enthält.
"""
import collections
import json
import sys

import numpy as np

VAR = ['ohne', 'mit'] if '--phase' in sys.argv else ['heute', 'v1', 'v2', 'v3']
if '--tafeln' in sys.argv:  # Varianten aus der Datei, „ohne“ zuerst
    _v = []
    for _z in open(sys.argv[1], encoding='utf8'):
        _x = json.loads(_z)['v']
        if _x not in _v:
            _v.append(_x)
    VAR = ['ohne'] + [x for x in _v if x != 'ohne']
BASIS = VAR[0]
HAEUFIG = ['blitz-anwendung', 'partnerarbeit', 'stummer-impuls']


def bereich(zaehler, nenner, gruppen, n=2000, seed=42):
    if not len(gruppen):
        return None
    g, gi = np.unique(np.array(gruppen, dtype=object).astype(str), return_inverse=True)
    S = np.bincount(gi, zaehler, len(g))
    N = np.bincount(gi, nenner, len(g))
    if N.sum() == 0:
        return None
    r = np.random.default_rng(seed)
    z = []
    for _ in range(n):
        j = r.integers(0, len(g), len(g))
        z.append(S[j].sum() / max(N[j].sum(), 1e-9))
    return [round(100 * S.sum() / N.sum(), 1), round(100 * float(np.percentile(z, 2.5)), 1), round(100 * float(np.percentile(z, 97.5)), 1)]


def main(ein, aus):
    R = collections.defaultdict(dict)
    for z in open(ein, encoding='utf8'):
        d = json.loads(z)
        R[(d['satz'], d['fall'])][d['v']] = d
    erg = {'stand': '2026-12-31', 'messplan': 'evaluation/methodenwahl/schrittwahl/PLAN.md', 'bereich': '[Wert, 2,5 %, 97,5 %], 2.000 Ziehungen, Seed 42', 'saetze': {}}
    for satz, teil in (('wlo', lambda d: True), ('d2', lambda d: d.get('d2')), ('zurueck', lambda d: True)):
        quelle = 'zurueck' if satz == 'zurueck' else 'wlo'
        F = [v for (s, _), v in R.items() if s == quelle and len(v) == len(VAR) and teil(v[BASIS])]
        if not F:
            continue
        gr = [f[BASIS]['gruppe'] for f in F]
        x = {'faelle': len(F), 'varianten': {}}
        for v in VAR:
            y = {}
            if quelle == 'wlo':
                z = np.array([f[v]['im_plan'] for f in F], float); n = np.array([f[v]['einzel'] for f in F], float)
                y['mass1_verwendete_einzelmethode_im_plan'] = bereich(z, n, gr)
            else:
                z = np.array([f[v]['im_ablauf'] for f in F], float); n = np.array([f[v]['schritte'] for f in F], float)
                y['mass4_planschritte_im_ablauf'] = bereich(z, n, gr)
            g = np.array([f[v]['gut'] for f in F], float); b = np.array([f[v]['beurteilt'] for f in F], float)
            p = np.array([len(f[v]['plan']) for f in F], float)
            y['mass2_passt_gut_unter_beurteilten'] = bereich(g, b, gr)
            y['mass2_deckung_beurteilt'] = round(100 * b.sum() / p.sum(), 1)
            zahl = collections.Counter(k for f in F for k in set(f[v]['plan']))
            y['mass3_anteil_plaene_mit'] = {k: round(100 * zahl[k] / len(F), 1) for k in HAEUFIG}
            y['mass3_verschiedene_methoden'] = len(zahl)
            y['minuten_mittel'] = round(float(np.mean([f[v]['minuten'] for f in F])), 1)
            y['plan_gleich_heute'] = round(100 * np.mean([f[v]['plan'] == f[BASIS]['plan'] for f in F]), 1)
            if v != BASIS:
                h = BASIS
                if quelle == 'wlo':
                    # gepaart: Differenz der Treffer je Fall, Nenner die verwendeten Einzelmethoden
                    y['mass1_gegen_heute'] = bereich(np.array([f[v]['im_plan'] - f[h]['im_plan'] for f in F], float), n, gr)
                else:
                    y['mass4_gegen_heute'] = bereich(np.array([f[v]['im_ablauf'] - f[h]['im_ablauf'] for f in F], float), n, gr)
                # Maß 2 gepaart über die Fälle mit Beurteilung in beiden: Anteil je Fall, Mittel über Fälle
                ii = [i for i, f in enumerate(F) if f[v]['beurteilt'] and f[h]['beurteilt']]
                y['mass2_gegen_heute_je_fall'] = bereich(np.array([F[i][v]['gut'] / F[i][v]['beurteilt'] - F[i][h]['gut'] / F[i][h]['beurteilt'] for i in ii]),
                                                         np.ones(len(ii)), [gr[i] for i in ii])
                y['mass2_faelle_gepaart'] = len(ii)
            x['varianten'][v] = y
        erg['saetze'][satz] = x
    with open(aus, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(json.dumps(erg, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main(*sys.argv[1:3])
