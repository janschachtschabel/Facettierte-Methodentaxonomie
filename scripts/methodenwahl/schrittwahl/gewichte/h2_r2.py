"""H2: allgemeine Regel R2 gegen K und K+R an den WLO-Trainingsbeiträgen, gesamt und kreuzweise nach Anbieterhälften.

  python h2_r2.py <ordner> <urteile1,urteile2,...> <aus.json>

ordner: heute.jsonl, K.jsonl, KR.jsonl (Abzug 1), KR-2.jsonl, KR2-1.jsonl, KR2-2.jsonl (messen.mts). Maß 1 = verwendete
Einzelmethoden im Plan / verwendete Einzelmethoden; passt gut = Urteil 2 / beurteilte Methoden im Plan. Bereiche: 2.000 Ziehungen
über Anbieter, gepaart, Seed 42. Kreuzweise: Anbieter nach Kennung gemischt (Seed 42) in zwei Hälften; in Hälfte A wird der Abzug
(1 oder 2) nach passt gut gewählt, in Hälfte B gemessen, und umgekehrt. Nur Zählungen.
"""
import collections
import json
import random
import sys

import numpy as np

ordner, urt, aus = sys.argv[1:4]
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
U = collections.defaultdict(dict)
for p in urt.split(','):
    for d in zeilen(p):
        U[d['fall']].update({k: int(v) for k, v in d['phasen'][0]['u'].items()})
NAMEN = {'heute': 'heute', 'K': 'K', 'KR': 'KR', 'KR-2': 'KR-2', 'KR2-1': 'KR2-1', 'KR2-2': 'KR2-2'}
V = {n: {d['fall']: d for d in zeilen(f'{ordner}/{p}.jsonl')} for n, p in NAMEN.items()}
F = sorted(V['heute'])
G = [V['heute'][f]['gruppe'] for f in F]


def werte(n):
    im = np.array([V[n][f]['im_plan'] for f in F], float)
    ei = np.array([V[n][f]['einzel'] for f in F], float)
    gut, beu = [], []
    for f in F:
        u = U.get(f, {})
        pl = [k for k in V[n][f]['plan'] if k in u]
        beu.append(len(pl)); gut.append(sum(u[k] == 2 for k in pl))
    return {'m1': (im, ei), 'pg': (np.array(gut, float), np.array(beu, float))}


W = {n: werte(n) for n in NAMEN}


def ziehungen(maske, n=2000):
    rng = np.random.default_rng(42)
    gr = sorted({g for g, m in zip(G, maske) if m})
    idx = collections.defaultdict(list)
    for i, (g, m) in enumerate(zip(G, maske)):
        if m:
            idx[g].append(i)
    for _ in range(n):
        yield np.concatenate([idx[gr[j]] for j in rng.integers(0, len(gr), len(gr))])


def diff(a, b, mass, maske):
    (za, na), (zb, nb) = W[a][mass], W[b][mass]
    m = np.array(maske)
    wert = 100 * (za[m].sum() / na[m].sum() - zb[m].sum() / nb[m].sum())
    d = [100 * (za[i].sum() / na[i].sum() - zb[i].sum() / nb[i].sum()) for i in ziehungen(maske)]
    return [round(wert, 1), round(float(np.percentile(d, 2.5)), 1), round(float(np.percentile(d, 97.5)), 1)]


def wert(a, mass, maske):
    z, n = W[a][mass]
    m = np.array(maske)
    return round(100 * z[m].sum() / n[m].sum(), 1)


alle = [True] * len(F)
out = {'hinweis': __doc__.strip().split('\n')[0], 'faelle': len(F), 'gesamt': {}, 'kreuzweise': {}}
for mass in ('m1', 'pg'):
    out['gesamt'][mass] = {n: wert(n, mass, alle) for n in NAMEN}
    for a in ('KR2-1', 'KR2-2'):
        for b in ('K', 'heute', 'KR'):
            out['gesamt'][mass][f'{a}_gegen_{b}'] = diff(a, b, mass, alle)
    out['gesamt'][mass]['KR-2_gegen_K'] = diff('KR-2', 'K', mass, alle)
    out['gesamt'][mass]['KR_gegen_K'] = diff('KR', 'K', mass, alle)
anb = sorted(set(G))
random.Random(42).shuffle(anb)
halb = set(anb[: len(anb) // 2])
for name, finden in (('A_finden_B_messen', True), ('B_finden_A_messen', False)):
    mf = [(g in halb) == finden for g in G]
    mm = [not x for x in mf]
    wahl = max(('KR2-1', 'KR2-2'), key=lambda n: wert(n, 'pg', mf))
    out['kreuzweise'][name] = {'faelle_finden': sum(mf), 'faelle_messen': sum(mm), 'gewaehlt': wahl,
                               'finden_pg': {n: wert(n, 'pg', mf) for n in ('K', 'KR2-1', 'KR2-2')},
                               'm1_gegen_K': diff(wahl, 'K', 'm1', mm), 'pg_gegen_K': diff(wahl, 'K', 'pg', mm),
                               'm1_gegen_KR': diff(wahl, 'KR', 'm1', mm), 'pg_gegen_KR': diff(wahl, 'KR', 'pg', mm)}
json.dump(out, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
