"""D-A neu (Mindestdauern je Stufe ohne Elementar, Methodenwerte mit Katalogdauer) gegen heute, gemeinsam beurteilt.
WLO (400 Trainingsbeiträge): Maß 1 (im Plan / verwendet), passt gut, stummer Impuls; Bereich über Anbieter.
Abläufe (600 Trainingsabläufe ohne Elementar, Seed 42 aus den 3.000): je Anfrage Anteil der verwendeten Methoden im Plan, Methoden mit
„passt gut“ je Plan, Anteil nur einzelne Phase; dazu passt gut und stummer Impuls; Bereich über Abläufe. Gesamt und je Stufe. 2.000 Ziehungen, Seed 42.
  python eval_da.py <daten> <heute-wlo> <da-wlo> <heute-abl> <da-abl> <wlo-400.json> <train-600.json> <urteile.jsonl> <aus.json>"""
import json, sys, numpy as np
D, HW, VW, HA, VA, SW, SA, U, AUS = sys.argv[1:]
z = lambda p, S: {d['fall']: d for d in map(json.loads, open(p, encoding='utf8')) if d['fall'] in S}
G = {d['fall']: {k: int(v) for k, v in d['phasen'][0]['u'].items()} for d in map(json.loads, open(U, encoding='utf8'))}
SW, SA = set(json.load(open(SW))), set(json.load(open(SA)))
STUFE_A = {'B2': 'primar', 'B3': 'erwachsenenbildung', 'B4': 'berufsbildung', 'B5': 'sek2', 'B6': 'sek1', 'B7': 'hochschule'}
VER = {}
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] in SA: VER[d['fall']] = {k for p in d['phasen'] for k in (p['verwendet'] or [])}
def bereich(x, gruppen, fn):
    g, gi = np.unique(gruppen, return_inverse=True); rng = np.random.default_rng(42); bs = []
    for _ in range(2000):
        w = np.bincount(rng.integers(0, len(g), len(g)), minlength=len(g))[gi]; bs.append(fn(w))
    return [round(float(fn(np.ones(len(gi)))), 2), round(float(np.percentile(bs, 2.5)), 2), round(float(np.percentile(bs, 97.5)), 2)]
def vgl(H, V, fs, gruppe, art):
    o = {'faelle': len(fs), 'plan_gleich': round(100 * np.mean([H[f]['plan'] == V[f]['plan'] for f in fs]), 1)}
    def pg(R):
        g = np.array([sum(G.get(f, {}).get(k) == 2 for k in R[f]['plan'] if k in G.get(f, {})) for f in fs], float)
        n = np.array([sum(k in G.get(f, {}) for k in R[f]['plan']) for f in fs], float); return g, n
    (gv, nv), (gh, nh) = pg(V), pg(H)
    o['passt_gut_heute'] = round(100 * gh.sum() / nh.sum(), 2); o['passt_gut_da'] = round(100 * gv.sum() / nv.sum(), 2)
    o['passt_gut'] = bereich(None, gruppe, lambda w: 100 * ((w * gv).sum() / (w * nv).sum() - (w * gh).sum() / (w * nh).sum()))
    si = lambda R: np.array([float('stummer-impuls' in R[f]['plan']) for f in fs])
    o['si_heute'] = round(100 * si(H).mean(), 2); o['si_da'] = round(100 * si(V).mean(), 2)
    o['si'] = bereich(None, gruppe, lambda w: 100 * ((w * (si(V) - si(H))).sum() / w.sum()))
    if art == 'wlo':
        a = lambda R: (np.array([R[f]['im_plan'] for f in fs], float), np.array([R[f]['einzel'] for f in fs], float))
        (iv, ev), (ih, eh) = a(V), a(H)
        o['mass1_heute'] = round(100 * ih.sum() / eh.sum(), 2); o['mass1_da'] = round(100 * iv.sum() / ev.sum(), 2)
        o['mass1'] = bereich(None, gruppe, lambda w: 100 * ((w * iv).sum() / (w * ev).sum() - (w * ih).sum() / (w * eh).sum()))
    else:
        gef = lambda R: np.array([len(VER[f] & set(R[f]['plan'])) / len(VER[f]) if VER[f] else np.nan for f in fs])
        gp = lambda R: np.array([sum(G.get(f, {}).get(k) == 2 for k in R[f]['plan'] if k in G.get(f, {})) for f in fs], float)
        ph = lambda R: np.array([float((R[f].get('pa') or {}).get('modus') == 'phase') for f in fs])
        for m, fn, s in (('gefunden', gef, 100), ('gut_plan', gp, 1), ('phase', ph, 100)):
            x = fn(V) - fn(H); ok = ~np.isnan(x)
            o[m + '_heute'] = round(float(np.nanmean(fn(H))) * s, 3); o[m + '_da'] = round(float(np.nanmean(fn(V))) * s, 3)
            o[m] = bereich(None, gruppe, lambda w: s * (w[ok] * x[ok]).sum() / w[ok].sum())
        o['methoden_heute'] = round(float(np.mean([len(H[f]['plan']) for f in fs])), 2); o['methoden_da'] = round(float(np.mean([len(V[f]['plan']) for f in fs])), 2)
    return o
out = {'zweck': __doc__.split('\n')[0], 'erklaerung': ' '.join(x.strip() for x in __doc__.split('\n')[1:4]), 'abdeckung_gemeinsam': {}}
H, V = z(HW, SW), z(VW, SW); fs = sorted(set(H) & set(V)); out['abdeckung_gemeinsam']['wlo'] = round(100 * np.mean([f in G for f in fs]), 1)
out['wlo'] = {'gesamt': vgl(H, V, fs, [H[f]['gruppe'] for f in fs], 'wlo')}
import re
SWS = {}
for l in open(D + '/eingaben-wlo.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] in SW: m = re.match(r'Bildungsstufe: ([^;]*)', d['kopf']); SWS[d['fall']] = m.group(1).strip() if m else None
for s_ in sorted({v for v in SWS.values() if v}):
    fb = [f for f in fs if SWS.get(f) == s_]
    if len(fb) >= 30: out['wlo'][s_] = vgl(H, V, fb, [H[f]['gruppe'] for f in fb], 'wlo')
st = lambda d: (d.get('m', {}) or {}).get('bildungsstufe', [None])[0] if isinstance((d.get('m', {}) or {}).get('bildungsstufe'), list) else None
H2, V2 = z(HA, SA), z(VA, SA); fa = sorted(set(H2) & set(V2)); out['abdeckung_gemeinsam']['ablaeufe'] = round(100 * np.mean([f in G for f in fa]), 1)
out['ablaeufe'] = {'gesamt': vgl(H2, V2, fa, fa, 'abl')}
for b, s in STUFE_A.items():
    fb = [f for f in fa if f.split('-')[1] == b]
    if len(fb) >= 30: out['ablaeufe'][s] = vgl(H2, V2, fb, fb, 'abl')
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False))
