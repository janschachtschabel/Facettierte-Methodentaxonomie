"""5-neu (e), fairer Vergleich: Die zwei Varianten (Kopf mit der stärksten Planänderung) gegen zweite Pläne, die gleich viele neue Methoden
zeigen, ohne den Umweg über ein fehlendes Merkmal. k = Zahl der Methoden der Varianten, die nicht im Plan stehen.
V-zweit: in den Schritten, in denen die Varianten abweichen, die nächste Methode der Kandidatenfolge nach der gewählten (nicht schon im Plan).
V-knapp: k Schritte mit dem kleinsten Wertabstand zwischen gewählter und nächster Methode, dort die nächste Methode.
V-zufall: dieselben Schritte wie V-zweit, zufällige Methode unter den ersten fünf Kandidaten (ohne gewählte und Planmethoden), Seed 42, 20 Züge.
Maß 1 der Vereinigung (Plan plus Ersatz bzw. beide Varianten), Methoden je Anfrage, Gewinn der Varianten mit Bereich über Anbieter (2.000, Seed 42).
  python e_fair.py <daten> <luecken-ordner> <bausteine-ordner> <aus.json>"""
import glob, json, random, sys, numpy as np
D, L, BS, AUS = sys.argv[1:]
G = {b['kennung'] for b in (json.load(open(p, encoding='utf8')) for p in glob.glob(BS + '/*.json')) if b.get('reichweite') in ('r3', 'r4') and b.get('eintragsart') != 'hilfe'}
MS = {}
for i in range(5):
    for l in open(f'{D}/einfluss/falten-a2/faelle-{i}.jsonl', encoding='utf8'):
        c = json.loads(l); MS[c['fall']] = [k for k in c['methoden'] if k not in G]
B = {d['fall']: d for d in map(json.loads, open(L + '/b-wlo-basis.jsonl', encoding='utf8'))}
SP = {d['fall']: d for d in map(json.loads, open(L + '/spur-wlo.jsonl', encoding='utf8'))}
Z = {d['fall']: d for d in map(json.loads, open(L + '/e-wlo.jsonl.zwei.jsonl', encoding='utf8'))}
P = json.load(open(L + '/annahmen-wlo.json', encoding='utf8'))['annahmen']; ZW = json.load(open(L + '/zwei-wlo.json', encoding='utf8'))
fs = sorted(f for f in Z if f in B and f in SP)
gleich = np.mean([SP[f]['plan'] == B[f]['plan'] for f in fs])
def p2(f, k): return P.get(f, {}).get(k, {}).get(ZW[f][k][1], 0.0)
def wahl(f):
    best = None
    for k, (a, b) in Z[f]['zwei'].items():
        key = (len(set(b) - set(a)), p2(f, k), k)
        if best is None or key > best[0]: best = (key, a, b)
    return best
def schritte(f):
    return [x for x in (SP[f].get('sspur') or []) if x.get('gewaehlt')]
def naechste(x, plan, dazu, ab=None):
    ks = [k[0] for k in x['kand']]; i = ks.index(x['gewaehlt']) if x['gewaehlt'] in ks else -1
    for k in ks[i + 1:]:
        if k not in plan and k not in dazu: return k
    return None
rng = random.Random(42)
R = {}; PL = {}
for f in fs:
    plan = B[f]['plan']; w = wahl(f); p1, p2_ = (w[1], w[2]) if w else (plan, plan)
    neu = (set(p1) | set(p2_)) - set(plan); k = len(neu); S = schritte(f)
    abw = [i for i, m in enumerate(plan) if (len(p1) == len(plan) and p1[i] != m) or (len(p2_) == len(plan) and p2_[i] != m)]
    abw_s = [x for x in S if x['gewaehlt'] in {plan[i] for i in abw}]
    def luecke(x):
        ks = x['kand']; i = [a[0] for a in ks].index(x['gewaehlt']) if x['gewaehlt'] in [a[0] for a in ks] else -1
        if i < 0 or i + 1 >= len(ks) or ks[i][2] is None or ks[i + 1][2] is None: return 9e9
        return ks[i][2] - ks[i + 1][2]
    knapp = sorted(S, key=luecke)
    wahl_s = (abw_s + [x for x in knapp if x not in abw_s])[:k]
    def ersatz(schr):
        dazu = []
        for x in schr:
            n = naechste(x, plan, dazu)
            if n: dazu.append(n)
        return dazu
    zweit = ersatz(wahl_s); kn = ersatz(knapp[:k])
    zp = list(plan); ers = {}
    for x in wahl_s:
        n = naechste(x, plan, list(ers.values()))
        if n: ers[x['gewaehlt']] = n
    zp = [ers.get(m, m) for m in plan]
    PL[f] = {'fall': f, 'gruppe': B[f]['gruppe'], 'ab2': bool(w) and w[0][0] >= 2, 'plan': plan, 'zweit': zp, 'var1': p1, 'var2': p2_}
    zuf = []
    for _ in range(20):
        dazu = []
        for x in wahl_s:
            pool = [a[0] for a in x['kand'][:5] if a[0] != x['gewaehlt'] and a[0] not in plan and a[0] not in dazu]
            if pool: dazu.append(rng.choice(pool))
        zuf.append(dazu)
    ms = MS[f]; tr = lambda s: sum(m in s for m in ms)
    R[f] = {'n': len(ms), 'ab2': bool(w) and w[0][0] >= 2, 'k': k,
            'var': tr(set(p1) | set(p2_)), 'var_m': len(set(p1) | set(p2_)),
            'anders': tr(set(plan) | set(Z[f]['anders'] or [])), 'anders_m': len(set(plan) | set(Z[f]['anders'] or [])),
            'zweit': tr(set(plan) | set(zweit)), 'zweit_m': len(set(plan) | set(zweit)),
            'knapp': tr(set(plan) | set(kn)), 'knapp_m': len(set(plan) | set(kn)),
            'zufall': float(np.mean([tr(set(plan) | set(z)) for z in zuf])), 'zufall_m': float(np.mean([len(set(plan) | set(z)) for z in zuf])),
            'plan': tr(set(plan)), 'plan_m': len(set(plan))}
g, gi = np.unique([B[f]['gruppe'] for f in fs], return_inverse=True)
ZI = [np.bincount(np.random.default_rng(42).integers(0, len(g), len(g)), minlength=len(g))]
rg = np.random.default_rng(42); ZI = [np.bincount(rg.integers(0, len(g), len(g)), minlength=len(g)) for _ in range(2000)]
def teil(sel):
    idx = [i for i, f in enumerate(fs) if sel(R[f])]
    S = lambda key: np.bincount(gi[idx], weights=np.array([float(R[fs[i]][key]) for i in idx]), minlength=len(g))
    n = S('n'); o = {'anfragen': len(idx)}
    for v in ('plan', 'anders', 'zweit', 'knapp', 'zufall', 'var'):
        o[v] = {'mass1': round(100 * S(v).sum() / n.sum(), 2), 'methoden_je_anfrage': round(float(np.mean([R[fs[i]][v + '_m'] for i in idx])), 2)}
    zv = S('var')
    for v in ('anders', 'zweit', 'knapp', 'zufall'):
        zr = S(v); d = [100 * ((c @ zv) - (c @ zr)) / (c @ n) for c in ZI if c @ n > 0]
        o['gewinn_varianten_gegen_' + v] = [round(100 * (zv.sum() - zr.sum()) / n.sum(), 2), round(float(np.percentile(d, 2.5)), 2), round(float(np.percentile(d, 97.5)), 2)]
    o['k_mittel'] = round(float(np.mean([R[fs[i]]['k'] for i in idx])), 2)
    return o
out = {'zweck': __doc__.split('\n')[0], 'erklaerung': __doc__.split('\n')[1:5], 'beitraege': len(fs), 'plan_gleich_basis_prozent': round(100 * gleich, 1),
       'alle': teil(lambda r: True), 'ab_2_geaendert': teil(lambda r: r['ab2'])}
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
open(AUS.replace('.json', '-plaene.jsonl'), 'w', encoding='utf8').writelines(json.dumps(v, ensure_ascii=False) + '\n' for v in PL.values())
print(json.dumps(out, ensure_ascii=False, indent=1))
