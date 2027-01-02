"""Stufe 0 Profil aus Stufe: an gegen aus, gepaart, WLO Maß 1 / passt gut über Anbieter, Abläufe Maß 4 / 4s / passt gut über Abläufe; dazu gegen die Form-Läufe F:planungsprofil.
  python s0_eval.py <daten> <profil-ordner> <form-ordner> <aus.json>"""
import json, sys, collections, numpy as np
D, P, F, AUS = sys.argv[1:]
L = lambda p: {d['fall']: d for d in map(json.loads, open(p, encoding='utf8'))}
POS = {}
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l); ph = d.get('phasen') or []; n = len(ph); pos = collections.defaultdict(list)
    for i, p in enumerate(ph):
        for k in p.get('verwendet', []): pos[k].append(0.5 if n == 1 else i / (n - 1))
    POS[d['fall']] = pos
def zaehl(R, f, art):
    d = R[f]
    if art == 'mass1': return d['im_plan'], d['einzel']
    if art == 'mass4': return d['im_ablauf'], d['schritte']
    if art == 'passt_gut': return d['gut'], d['beurteilt']
    pl = d['plan']; n = len(pl); pos = POS[f]
    hs = sum(1 for i, k in enumerate(pl) if k in pos and min(abs((0.5 if n == 1 else i / (n - 1)) - y) for y in pos[k]) <= 0.34)
    return hs, d['schritte']
def vgl(V, B, arten, gruppe):
    fs = sorted(set(V) & set(B))
    g, gi = np.unique([B[f]['gruppe'] if gruppe else f for f in fs], return_inverse=True)
    rng = np.random.default_rng(42); Z = [np.bincount(rng.integers(0, len(g), len(g)), minlength=len(g)) for _ in range(2000)]
    o = {'faelle': len(fs), 'plan_gleich': round(100 * np.mean([V[f]['plan'] == B[f]['plan'] for f in fs]), 1)}
    for a in arten:
        S = lambda R, j: np.bincount(gi, weights=np.array([zaehl(R, f, a)[j] for f in fs], float), minlength=len(g))
        zv, nv, zb, nb = S(V, 0), S(V, 1), S(B, 0), S(B, 1)
        d = [100 * ((c @ zv) / (c @ nv) - (c @ zb) / (c @ nb)) for c in Z]
        o[a] = [round(100 * (zv.sum() / nv.sum() - zb.sum() / nb.sum()), 2), round(float(np.percentile(d, 2.5)), 2), round(float(np.percentile(d, 97.5)), 2)]
        o[a + '_an_aus'] = [round(100 * zv.sum() / nv.sum(), 2), round(100 * zb.sum() / nb.sum(), 2)]
    return o
out = {}
for satz, arten, gr in (('wlo', ('mass1', 'passt_gut'), True), ('train', ('mass4', 'mass4s', 'passt_gut'), False)):
    an, aus = L(f'{P}/s0-{satz}-an.jsonl'), L(f'{P}/s0-{satz}-aus.jsonl')
    out[satz] = {'an_gegen_aus': vgl(an, aus, arten, gr), 'an_gegen_feld_planungsprofil': vgl(an, L(f'{F}/{satz}-F_planungsprofil.jsonl'), arten, gr),
                 'aus_gegen_A1_alt': vgl(aus, L(f'{F}/{satz}-A1.jsonl'), arten, gr)}
    for k in ('an', 'aus'):
        R = an if k == 'an' else aus; out[satz]['abdeckung_passt_gut_' + k] = round(100 * sum(R[f]['beurteilt'] for f in R) / sum(R[f]['schritte'] for f in R), 1)
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False))
