"""Auftrag 4b: Zeitanteile i und ii gegen heute (A1 mit Profil aus Stufe, 84d5cce5, Zeit wie angegeben). WLO-Training: Maß 1, passt gut
(über Anbieter); 3.000 Trainingsabläufe: Maß 4, 4s, passt gut (über Abläufe). Dazu stummer Impuls, Minuten je Rolle, leere Schritte.
Gepaart, 2.000 Ziehungen, Seed 42.   python eval4b.py <daten> <za-ordner> <aus.json>"""
import collections, json, sys, numpy as np
D, Z, AUS = sys.argv[1:]
L = lambda p: {d['fall']: d for d in map(json.loads, open(p, encoding='utf8'))}
POS = {}
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l); ph = d.get('phasen') or []; n = len(ph); pos = collections.defaultdict(list)
    for i, p in enumerate(ph):
        for k in p.get('verwendet', []): pos[k].append(0.5 if n == 1 else i / (n - 1))
    POS[d['fall']] = pos
def zaehl(d, f, art):
    if art == 'mass1': return d['im_plan'], d['einzel']
    if art == 'mass4': return d['im_ablauf'], d['schritte']
    if art == 'passt_gut': return d['gut'], d['beurteilt']
    if art == 'stummer_impuls': return float('stummer-impuls' in d['plan']), 1
    if art == 'leere_schritte': sl = d.get('schrittliste') or []; return sum(1 for s in sl if not s.get('baustein')), len(sl)
    pl = d['plan']; n = len(pl); pos = POS[f]
    return sum(1 for i, k in enumerate(pl) if k in pos and min(abs((0.5 if n == 1 else i / (n - 1)) - y) for y in pos[k]) <= 0.34), d['schritte']
def rollen(R):
    m = collections.defaultdict(list)
    for d in R.values():
        for s in d.get('schrittliste') or []:
            if s.get('baustein'): m[s.get('rolle') or 'ohne'].append(s.get('minuten') or 0)
    return {k: round(float(np.mean(v)), 1) for k, v in sorted(m.items())}
def vgl(V, B, arten, gruppe):
    fs = sorted(set(V) & set(B)); g, gi = np.unique([B[f]['gruppe'] if gruppe else f for f in fs], return_inverse=True)
    rng = np.random.default_rng(42); ZI = [np.bincount(rng.integers(0, len(g), len(g)), minlength=len(g)) for _ in range(2000)]
    o = {'faelle': len(fs), 'plan_gleich': round(100 * np.mean([V[f]['plan'] == B[f]['plan'] for f in fs]), 1)}
    for a in arten:
        S = lambda R, j: np.bincount(gi, weights=np.array([zaehl(R[f], f, a)[j] for f in fs], float), minlength=len(g))
        zv, nv, zb, nb = S(V, 0), S(V, 1), S(B, 0), S(B, 1)
        d = [100 * ((c @ zv) / (c @ nv) - (c @ zb) / (c @ nb)) for c in ZI]
        o[a] = [round(100 * (zv.sum() / nv.sum() - zb.sum() / nb.sum()), 2), round(float(np.percentile(d, 2.5)), 2), round(float(np.percentile(d, 97.5)), 2)]
        o[a + '_fassung_heute'] = [round(100 * zv.sum() / nv.sum(), 2), round(100 * zb.sum() / nb.sum(), 2)]
    return o
out = {'zweck': __doc__.split('\n')[0]}
for satz, arten, gr in (('wlo', ('mass1', 'passt_gut', 'stummer_impuls', 'leere_schritte'), True), ('train', ('mass4', 'mass4s', 'passt_gut', 'stummer_impuls', 'leere_schritte'), False)):
    H = L(f'{Z}/{satz}-heute.jsonl'); out[satz] = {'minuten_je_rolle_heute': rollen(H)}
    for fa in ('i', 'ii'):
        V = L(f'{Z}/{satz}-{fa}.jsonl'); out[satz][fa] = {**vgl(V, H, arten, gr), 'minuten_je_rolle': rollen(V)}
    out[satz]['abdeckung_passt_gut_heute'] = round(100 * sum(d['beurteilt'] for d in H.values()) / sum(d['schritte'] for d in H.values()), 1)
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
