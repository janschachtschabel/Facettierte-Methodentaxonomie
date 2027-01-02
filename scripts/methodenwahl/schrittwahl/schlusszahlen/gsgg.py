"""Gg gegen Gs an den 1.113 WLO-Trainingsbeiträgen: dieselbe Übergabeform, bekannte Werte einmal aus der großzügigen Lesung (Gg:
N, P1 bis P3, M und G1 bis G3, nur Köpfe des Lesers) und einmal nur aus der strengen (Gs: G1 bis G3 und Kernfelder des Pakets).
Maß 1 und passt gut, gepaart Gg − Gs, Bereich 95 % über Anbieter, 2.000 Ziehungen, Seed 42; dazu nach Zahl der Lücken
(Köpfe, die Gg belegt und Gs nicht) in Dritteln. Belegung je Kopf in beiden Lesungen.
  python gsgg.py <falten-a2> <gs.json> <koepfe.json> <form-ordner> <aus.json>"""
import json, sys, os, collections, numpy as np
FO, GS, KO, FD, AUS = sys.argv[1:]
KA = 'keine-angabe'; RAHMEN = {'kette', 'bildungsstufe', 'fachbereich'}
gs = json.load(open(GS)); koepfe = [k for k in json.load(open(KO, encoding='utf8'))['ziele'] if k not in RAHMEN]
W = {}
for f in range(5):
    for l in open(f'{FO}/faelle-{f}.jsonl', encoding='utf8'):
        c = json.loads(l)
        if c['fall'] in gs: W[c['fall']] = {**(c.get('merkmale') or {}), **c['m']}
bel = lambda m, k: any(x and x != KA for x in (m.get(k) or []))
luecken = {f: sum(1 for k in koepfe if bel(W[f], k) and not bel(gs[f], k)) for f in W}
belegung = {k: {'gg': round(100 * np.mean([bel(W[f], k) for f in W]), 1), 'gs': round(100 * np.mean([bel(gs[f], k) for f in W]), 1)} for k in koepfe}
def lies(p):
    return {d['fall']: d for d in map(json.loads, open(p, encoding='utf8'))}
def vergleich(G, S, fs):
    g, gi = np.unique([G[f]['gruppe'] for f in fs], return_inverse=True)
    rng = np.random.default_rng(42); ZI = [np.bincount(rng.integers(0, len(g), len(g)), minlength=len(g)) for _ in range(2000)]
    Sm = lambda R, k: np.bincount(gi, weights=np.array([R[f][k] for f in fs], float), minlength=len(g))
    o = {}
    for x, (z, n) in {'mass1': ('im_plan', 'einzel'), 'passt_gut': ('gut', 'beurteilt')}.items():
        a, b, c, e = Sm(G, z), Sm(G, n), Sm(S, z), Sm(S, n)
        bb = [(q @ a) / (q @ b) - (q @ c) / (q @ e) for q in ZI]
        o[x] = [round(100 * (a.sum() / b.sum() - c.sum() / e.sum()), 2), round(100 * np.percentile(bb, 2.5), 2), round(100 * np.percentile(bb, 97.5), 2)]
        o[x + '_gs'] = round(100 * c.sum() / e.sum(), 2); o[x + '_gg'] = round(100 * a.sum() / b.sum(), 2)
    o['abdeckung_gs'] = round(100 * sum(S[f]['beurteilt'] for f in fs) / sum(S[f]['schritte'] for f in fs), 1)
    o['abdeckung_gg'] = round(100 * sum(G[f]['beurteilt'] for f in fs) / sum(G[f]['schritte'] for f in fs), 1)
    o['plan_gleich'] = round(100 * np.mean([G[f]['plan'] == S[f]['plan'] for f in fs]), 1)
    return o
out = {'faelle': len(W), 'luecken_je_fall': {'median': float(np.median(list(luecken.values()))), 'p25': float(np.percentile(list(luecken.values()), 25)), 'p75': float(np.percentile(list(luecken.values()), 75))}, 'formen': {}, 'belegung_je_kopf': belegung}
q1, q2 = np.percentile(list(luecken.values()), [100 / 3, 200 / 3])
for form in ('A1', 'F7', 'F7Mw', 'F:planungsprofil'):
    n = form.replace(':', '_'); pg, ps = f'{FD}/wlo-{n}.jsonl', f'{FD}/wlo-Gs-{n}.jsonl'
    if not (os.path.exists(pg) and os.path.exists(ps)): continue
    G, S = lies(pg), lies(ps); fs = sorted(set(G) & set(S))
    o = {'alle': vergleich(G, S, fs)}
    for name, sel in ((f'wenige (bis {int(q1)})', lambda v: v <= q1), (f'mittel ({int(q1) + 1} bis {int(q2)})', lambda v: q1 < v <= q2), (f'viele (über {int(q2)})', lambda v: v > q2)):
        ff = [f for f in fs if sel(luecken[f])]; o[name] = {'faelle': len(ff), **vergleich(G, S, ff)}
    out['formen'][form] = o
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for k, v in out['formen'].items(): print(k, {kk: (vv.get('faelle'), vv['mass1'], vv['passt_gut']) for kk, vv in v.items()})
