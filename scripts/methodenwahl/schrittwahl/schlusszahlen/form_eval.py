"""Auftrag 1, Ursache Form, Stufe 0: bekannte Merkmale in verschiedener Form, gepaart gegen A1. Nur Maße, ohne Nachbeurteilung.
  python form_eval.py <daten> <form-ordner> <aus.json>
WLO (1.113 Trainingsbeiträge): Maß 1 (im_plan/einzel), passt gut (gut/beurteilt), Abdeckung (beurteilt/Planschritte); Bereich über
Anbieter. Trainingsabläufe (3.000, Seed 42): Maß 4 (im_ablauf/Planschritte), Maß 4s (dazu Lage ±0,34), passt gut, Abdeckung; Bereich
über Abläufe. 2.000 Ziehungen, Seed 42, Bereich 95 %. Fassungen: A (Felder wie bisher), A0 (A ohne Köpfe, die der Leser nicht hat),
A1 (Form der Lesung), F7 (A1 + sieben Köpfe als Feld), F:<kopf>, Mw (alle bekannten Werte in der Verteilung), F7Mw."""
import json, sys, collections, os, numpy as np
D, FO, AUS = sys.argv[1:]
POS = {}
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l); ph = d['phasen']; n = len(ph); pos = collections.defaultdict(list)
    for i, p in enumerate(ph):
        for k in p.get('verwendet', []): pos[k].append(0.5 if n == 1 else i / (n - 1))
    POS[d['fall']] = pos
FORMEN = ['A', 'A0', 'A1', 'F7', 'F:ansatz', 'F:anleitung', 'F:weltbezug', 'F:repraesentation', 'F:lernzielniveau', 'F:vorwissen', 'F:planungsprofil', 'Mw', 'F7Mw', 'F:planungsprofil,anleitung']
def lies(satz, form):
    p = f"{FO}/{satz}-{form.replace(':', '_')}.jsonl"
    if not os.path.exists(p): return None
    R = {}
    for l in open(p, encoding='utf8'):
        d = json.loads(l); pl = d['plan']; n = len(pl); x = dict(n=d['schritte'], gut=d['gut'], beu=d['beurteilt'], plan=pl, gr=d['gruppe'])
        if satz == 'wlo': x.update(m1=d['im_plan'], e=d['einzel'])
        else:
            pos = POS[d['fall']]; x.update(m4=d['im_ablauf'], m4s=sum(1 for i, k in enumerate(pl) if k in pos and min(abs((0.5 if n == 1 else i / (n - 1)) - y) for y in pos[k]) <= 0.34))
        R[d['fall']] = x
    return R
MASS = {'wlo': {'mass1': ('m1', 'e'), 'passt_gut': ('gut', 'beu')}, 'train': {'mass4': ('m4', 'n'), 'mass4s': ('m4s', 'n'), 'passt_gut': ('gut', 'beu')}}
out = {}
for satz in ('wlo', 'train'):
    V = {f: lies(satz, f) for f in FORMEN}; V = {k: v for k, v in V.items() if v}
    if 'A1' not in V: continue
    fs = sorted(set.intersection(*[set(v) for v in V.values()]))
    g, gi = np.unique([V['A1'][f]['gr'] for f in fs], return_inverse=True)
    rng = np.random.default_rng(42); ZI = [np.bincount(rng.integers(0, len(g), len(g)), minlength=len(g)) for _ in range(2000)]
    S = lambda R, k: np.bincount(gi, weights=np.array([R[f][k] for f in fs], float), minlength=len(g))
    def q(R, z, n):
        Z, N = S(R, z), S(R, n); b = [(c @ Z) / (c @ N) for c in ZI]; return [round(100 * Z.sum() / N.sum(), 2), round(100 * np.percentile(b, 2.5), 2), round(100 * np.percentile(b, 97.5), 2)]
    def d(R, B, z, n):
        Z, N, Zb, Nb = S(R, z), S(R, n), S(B, z), S(B, n); b = [(c @ Z) / (c @ N) - (c @ Zb) / (c @ Nb) for c in ZI]
        return [round(100 * (Z.sum() / N.sum() - Zb.sum() / Nb.sum()), 2), round(100 * np.percentile(b, 2.5), 2), round(100 * np.percentile(b, 97.5), 2)]
    o = {'faelle': len(fs), 'gruppen': len(g), 'laeufe': {}, 'gegen_A1': {}}
    for k, R in V.items():
        o['laeufe'][k] = {**{x: q(R, *zn) for x, zn in MASS[satz].items()}, 'abdeckung_passt_gut': round(100 * S(R, 'beu').sum() / S(R, 'n').sum(), 1),
                          'plan_gleich_A1': round(100 * np.mean([R[f]['plan'] == V['A1'][f]['plan'] for f in fs]), 1)}
        if k != 'A1': o['gegen_A1'][k] = {x: d(R, V['A1'], *zn) for x, zn in MASS[satz].items()}
    if 'F7' in V:
        o['gegen_F7'] = {k: {x: d(V[k], V['F7'], *zn) for x, zn in MASS[satz].items()} for k in ('F:planungsprofil', 'F:planungsprofil,anleitung', 'F7Mw') if k in V}
    if 'A0' in V and 'F7' in V:
        o['anteil_des_abstands_A0_A1_durch_F7'] = {x: (round(o['gegen_A1']['F7'][x][0] / o['gegen_A1']['A0'][x][0], 2) if o['gegen_A1']['A0'][x][0] else None) for x in MASS[satz]}
    out[satz] = o
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for satz, o in out.items():
    print(satz, o['faelle'], {k: [v[x][0] for x in MASS[satz]] for k, v in o['gegen_A1'].items()})
