"""Punkt 4 (PLAN.md, „Ideen testen“): mindestens eine gut passende Methode unter der Wahl und den 3 Alternativen je
Schritt, vorher (main 6d8c2e43, Alternativen aus der Regelreihenfolge) gegen nachher (main 48097a7a, in der Ordnung der Wahl).

  python auswerten_alt.py <alt-vorher.jsonl> <alt-nachher.jsonl> <daten> <falten-a2> <aus.json>

Urteile wie Maß 2: je Fall das beste Urteil einer Methode über die Phasen (WLO: Urteil des Beitrags). Nicht beurteilte
Kandidaten werden getrennt gezählt, kein Nachfragen. Dazu an WLO: eine im Beitrag verwendete Einzelmethode unter den vier.
Gepaart je Fall, 2.000 Ziehungen über Anbieter (WLO) bzw. Fälle.
"""
import collections
import glob
import json
import sys

import numpy as np


def lade(p):
    return {(d['satz'], d['fall']): d for d in map(json.loads, open(p, encoding='utf8'))}


def main(vp, np_, daten, falten, aus):
    V, N = lade(vp), lade(np_)
    U = {}
    for z in open(f'{daten}/urteile-zurueck.jsonl', encoding='utf8'):
        d = json.loads(z)
        u = {}
        for p in d['phasen']:
            for k, x in p['u'].items():
                u[k] = max(u.get(k, 0), int(x))
        U[('zurueck', d['fall'])] = u
    for z in open(f'{daten}/urteile-wlo.jsonl', encoding='utf8'):
        d = json.loads(z)
        U[('wlo', d['fall'])] = {k: int(x) for k, x in d['phasen'][0]['u'].items()}
    VERW = {}
    for p in glob.glob(f'{falten}/faelle-*.jsonl'):
        for z in open(p, encoding='utf8'):
            d = json.loads(z)
            VERW[('wlo', d['fall'])] = set(d['methoden'])
    rng = np.random.default_rng(1)
    erg = {}
    for satz in ('wlo', 'zurueck'):
        keys = [k for k in V if k[0] == satz and k in N]
        zahl = {}
        for name, R in (('vorher', V), ('nachher', N)):
            per = []
            for k in keys:
                u = U.get(k, {})
                ve = VERW.get(k, set())
                a = []
                for s in R[k]['schritte']:
                    alt = [x[0] if len(x) == 1 else next((y for y in x if y in u), x[0]) for x in s['alt']][:3]
                    vier = [s['k']] + alt
                    beurteilt = [x for x in vier if x in u]
                    a.append((any(u[x] == 2 for x in beurteilt), bool(beurteilt), u.get(s['k']) == 2, len(beurteilt),
                              any(x in ve for x in vier), s['k'] in ve, len(alt)))
                per.append(a)
            zahl[name] = per
        def anteil(per, f):  # Anteil der Schritte je Fall, dann Mittel über Fälle
            return np.array([np.mean([f(x) for x in a]) if a else np.nan for a in per])
        G = [R_['gruppe'] for R_ in (V[k] for k in keys)]
        gr = collections.defaultdict(list)
        for i, g in enumerate(G):
            gr[g].append(i)
        gl = list(gr.values())
        B = [np.concatenate([gl[j] for j in rng.integers(0, len(gl), len(gl))]) for _ in range(2000)]
        out = {'faelle': len(keys), 'schritte_vorher': sum(map(len, zahl['vorher'])), 'schritte_nachher': sum(map(len, zahl['nachher']))}
        masse = {'mind_eine_gut_unter_wahl_und_3_alternativen': lambda x: x[0],
                 'wahl_gut': lambda x: x[2],
                 'keine_der_vier_beurteilt': lambda x: not x[1],
                 'beurteilte_unter_den_vier_mittel': lambda x: x[3],
                 'alternativen_je_schritt_mittel': lambda x: x[6]}
        if satz == 'wlo':
            masse['verwendete_unter_wahl_und_3_alternativen'] = lambda x: x[4]
            masse['wahl_verwendet'] = lambda x: x[5]
        for m, f in masse.items():
            a, b = anteil(zahl['vorher'], f), anteil(zahl['nachher'], f)
            ok = ~np.isnan(a) & ~np.isnan(b)
            dlt = (b - a)
            bs = [np.nanmean(dlt[i][ok[i]]) for i in B]
            fak = 1 if 'mittel' in m else 100
            out[m] = {'vorher': round(fak * float(np.nanmean(a[ok])), 2), 'nachher': round(fak * float(np.nanmean(b[ok])), 2),
                      'gegen': [round(fak * float(np.nanmean(dlt[ok])), 2), round(fak * float(np.percentile(bs, 2.5)), 2), round(fak * float(np.percentile(bs, 97.5)), 2)]}
        # unter den Schritten mit mindestens einer beurteilten der vier
        for name in ('vorher', 'nachher'):
            xs = [x for a in zahl[name] for x in a if x[1]]
            out[f'mind_eine_gut_unter_beurteilten_schritten_{name}'] = [len(xs), round(100 * np.mean([x[0] for x in xs]), 1)]
        erg[satz] = out
        print(satz, json.dumps(out, ensure_ascii=False, indent=1))
    json.dump({'stand': {'vorher': 'main 6d8c2e43', 'nachher': 'main 48097a7a'}, 'saetze': erg}, open(aus, 'w', encoding='utf8'), ensure_ascii=False, indent=1)


main(*sys.argv[1:6])
