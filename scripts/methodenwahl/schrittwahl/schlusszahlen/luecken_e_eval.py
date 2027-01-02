"""5-neu (e): zwei Varianten für die fehlenden Köpfe. Je Beitrag der Kopf, dessen zwei wahrscheinlichste Werte den Plan am stärksten
ändern (Anzahl Methoden des zweiten Plans, die im ersten fehlen; bei Gleichstand höhere Wahrscheinlichkeit des zweiten Werts). Maß:
verwendete Methode in mindestens einem der beiden Pläne (Maß 1 der Vereinigung), gegen Plan + „Anderer Vorschlag“ (Variante 1 bis 6,
erste mit anderem Plan; ohne ihn der Plan allein). Schwellen: (a) geänderte Methoden ≥ 1/2/3, (b) Wahrscheinlichkeit des zweiten Werts
≥ 0,2/0,3/0,4 (dann nur Köpfe über der Schwelle). Gepaart, Bereich über Anbieter, 2.000 Ziehungen, Seed 42. WLO-Trainingsbeiträge.
  python e_eval.py <daten> <luecken-ordner> <bausteine-ordner> <aus.json>"""
import glob, json, sys, numpy as np
D, L, BS, AUS = sys.argv[1:]
G = {b['kennung'] for b in (json.load(open(p, encoding='utf8')) for p in glob.glob(BS + '/*.json')) if b.get('reichweite') in ('r3', 'r4') and b.get('eintragsart') != 'hilfe'}
MS = {}
for i in range(5):
    for l in open(f'{D}/einfluss/falten-a2/faelle-{i}.jsonl', encoding='utf8'):
        c = json.loads(l); MS[c['fall']] = [k for k in c['methoden'] if k not in G]
U = {d['fall']: {k: int(v) for k, v in d['phasen'][0]['u'].items()} for d in map(json.loads, open(D + '/urteile-wlo.jsonl', encoding='utf8'))}
B = {d['fall']: d for d in map(json.loads, open(L + '/b-wlo-basis.jsonl', encoding='utf8'))}
import os
E = {d['fall']: d for d in map(json.loads, open(L + '/e-wlo.jsonl', encoding='utf8'))} if os.path.exists(L + '/e-wlo.jsonl') else {}
Z = {d['fall']: d for d in map(json.loads, open(L + '/e-wlo.jsonl.zwei.jsonl', encoding='utf8'))}
P = json.load(open(L + '/annahmen-wlo.json', encoding='utf8'))['annahmen']; ZW = json.load(open(L + '/zwei-wlo.json', encoding='utf8'))
fs = sorted(f for f in Z if f in B)
gleich = np.mean([E[f]['plan'] == B[f]['plan'] for f in fs if f in E]) if E else float('nan')
def p2(f, k): return P.get(f, {}).get(k, {}).get(ZW[f][k][1], 0.0)
def wahl(f, schw=None):
    best = None
    for k, (a, b) in Z[f]['zwei'].items():
        if schw is not None and p2(f, k) < schw: continue
        key = (len(set(b) - set(a)), p2(f, k), k)
        if best is None or key > best[0]: best = (key, a, b)
    return best
g, gi = np.unique([B[f]['gruppe'] for f in fs], return_inverse=True)
rng = np.random.default_rng(42); ZI = [np.bincount(rng.integers(0, len(g), len(g)), minlength=len(g)) for _ in range(2000)]
def m1(plaene, f): s = set().union(*plaene); return sum(k in s for k in MS[f]), len(MS[f])
def vergleich(auswahl):
    idx = [i for i, f in enumerate(fs) if f in auswahl]
    if not idx: return None
    def S(fn, j): return np.bincount(gi[idx], weights=np.array([float(fn(fs[i])[j]) for i in idx]), minlength=len(g))
    var = lambda f: m1(auswahl[f], f); ref = lambda f: m1([B[f]['plan']] + ([Z[f]['anders']] if Z[f]['anders'] else []), f)
    allein = lambda f: m1([B[f]['plan']], f)
    zv, nv, zr, nr, za = S(var, 0), S(var, 1), S(ref, 0), S(ref, 1), S(allein, 0)
    dd = [100 * ((c @ zv) / (c @ nv) - (c @ zr) / (c @ nr)) for c in ZI if c @ nv > 0]
    return {'anfragen': len(idx), 'anteil': round(100 * len(idx) / len(fs), 1), 'mass1_plan_allein': round(100 * za.sum() / nv.sum(), 2),
            'mass1_plan_und_anderer_vorschlag': round(100 * zr.sum() / nr.sum(), 2), 'mass1_zwei_varianten': round(100 * zv.sum() / nv.sum(), 2),
            'methoden_je_anfrage_varianten': round(float(np.mean([len(set().union(*auswahl[fs[i]])) for i in idx])), 2),
            'methoden_je_anfrage_plan_und_anderer_vorschlag': round(float(np.mean([len(set(B[fs[i]]['plan']) | set(Z[fs[i]]['anders'] or [])) for i in idx])), 2),
            'gewinn_gegen_anderen_vorschlag': [round(100 * (zv.sum() / nv.sum() - zr.sum() / nr.sum()), 2), round(float(np.percentile(dd, 2.5)), 2), round(float(np.percentile(dd, 97.5)), 2)]}
W = {f: wahl(f) for f in fs}
alle = {f: [w[1], w[2]] for f, w in W.items() if w}
out = {'zweck': __doc__.split('\n')[0], 'beitraege': len(fs), 'hauptplan_gleich_basis_prozent': round(100 * gleich, 1),
       'anderer_vorschlag_vorhanden_prozent': round(100 * np.mean([Z[f]['anders'] is not None for f in fs]), 1),
       'varianten_verschieden_prozent': round(100 * np.mean([bool(w) and w[0][0] >= 1 for w in W.values()]), 1),
       'varianten_mind_zwei_methoden_verschieden_prozent': round(100 * np.mean([bool(w) and w[0][0] >= 2 for w in W.values()]), 1),
       'immer_zwei_varianten': vergleich(alle), 'schwelle_geaenderte_methoden': {}, 'schwelle_zweiter_wert': {}}
for t in (1, 2, 3):
    out['schwelle_geaenderte_methoden'][str(t)] = vergleich({f: [w[1], w[2]] for f, w in W.items() if w and w[0][0] >= t})
for s in (0.2, 0.3, 0.4):
    Ws = {f: wahl(f, s) for f in fs}
    out['schwelle_zweiter_wert'][str(s)] = vergleich({f: [w[1], w[2]] for f, w in Ws.items() if w and w[0][0] >= 1})
import collections
out['gewaehlter_kopf_haeufigste'] = dict(collections.Counter(w[0][2] for w in W.values() if w and w[0][0] >= 1).most_common(10))
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
