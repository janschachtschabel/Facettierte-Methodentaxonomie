"""5-neu (b): je Fassung gegen die Basis (A1 mit Profil aus Stufe, Gs), WLO-Trainingsbeiträge. Maß 1 und passt gut (ohne Nachbeurteilung),
Anteil der Pläne mit stummem Impuls und mit Brainstorming, gepaart, Bereich über Anbieter, 2.000 Ziehungen, Seed 42.
  python b_eval.py <ordner> <aus.json> name1 name2 …"""
import json, sys, numpy as np
O, AUS, *NAMEN = sys.argv[1:]
L = lambda n: {d['fall']: d for d in map(json.loads, open(f'{O}/b-wlo-{n}.jsonl', encoding='utf8'))}
B = L(__import__('os').environ.get('BASIS', 'basis')); fs = sorted(B); g, gi = np.unique([B[f]['gruppe'] for f in fs], return_inverse=True)
rng = np.random.default_rng(42); Z = [np.bincount(rng.integers(0, len(g), len(g)), minlength=len(g)) for _ in range(2000)]
MASS = {'mass1': lambda d: (d['im_plan'], d['einzel']), 'passt_gut': lambda d: (d['gut'], d['beurteilt']),
        'stummer_impuls': lambda d: ('stummer-impuls' in d['plan'], 1), 'brainstorming': lambda d: ('brainstorming' in d['plan'], 1)}
out = {}
for n in NAMEN:
    V = L(n); o = {'plan_gleich': round(100 * np.mean([V[f]['plan'] == B[f]['plan'] for f in fs]), 1)}
    for m, fn in MASS.items():
        S = lambda R, j: np.bincount(gi, weights=np.array([float(fn(R[f])[j]) for f in fs]), minlength=len(g))
        zv, nv, zb, nb = S(V, 0), S(V, 1), S(B, 0), S(B, 1)
        d = [100 * ((c @ zv) / (c @ nv) - (c @ zb) / (c @ nb)) for c in Z]
        o[m] = [round(100 * (zv.sum() / nv.sum() - zb.sum() / nb.sum()), 2), round(float(np.percentile(d, 2.5)), 2), round(float(np.percentile(d, 97.5)), 2)]
        o[m + '_wert'] = round(100 * zv.sum() / nv.sum(), 2)
        if n == NAMEN[0]: out.setdefault('basis', {})[m] = round(100 * zb.sum() / nb.sum(), 2)
    out[n] = o
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for k, v in out.items(): print(k, v)
