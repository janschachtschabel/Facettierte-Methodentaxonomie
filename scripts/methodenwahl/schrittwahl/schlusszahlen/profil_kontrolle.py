"""Einmalige Kontrolle Profil aus Stufe (an gegen aus), gepaart.
  python kontrolle.py eingaben <daten> <profil-ordner>   → gem-ein-zur.jsonl, gem-ein-d2.jsonl (nur Fälle, deren Plan sich in einem Lauf ändert;
        alle Methoden aller vier Pläne des Falls in einem Aufruf, gemischt, Seed 42)
  python kontrolle.py werte <daten> <profil-ordner> <aus.json>
Abläufe (1.000 zurückgehaltene): Maß 4, 4s, passt gut, stummer Impuls, Bereich über Abläufe; getrennt B1 (elementar) und B2–B7.
D2 (325): Maß 1, passt gut, stummer Impuls, Bereich über Anbieter; Großformen unter den ersten drei (Fälle mit verwendeter Großform).
passt gut: geänderte Fälle aus dem gemeinsamen Urteil, gleiche Pläne mit den vorhandenen Urteilen des Laufs (gleich in an und aus).
2.000 Ziehungen, Seed 42."""
import glob, json, os, random, sys, collections
import numpy as np
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
art, D, P = sys.argv[1:4]
def laeufe():
    R = {}
    for l in ('zb', 'zc'):
        for s in ('an', 'aus'): R[(l, s)] = {d['fall']: d for d in zeilen(f'{P}/k-{l}-{s}.jsonl')}
    for s in ('an', 'aus'):
        for d in zeilen(f'{P}/k-d2-{s}.jsonl'): R.setdefault((d['v'], s), {})[d['fall']] = d
    return R
R = laeufe(); ZUR = [('zb', 'zc')]; GR = {'zur': ('zb', 'zc'), 'd2': ('C', 'D')}
def geaendert(gruppe):
    fs = set().union(*[set(R[(l, 'an')]) for l in GR[gruppe]])
    return sorted(f for f in fs if any(R[(l, 'an')].get(f, {}).get('plan') != R[(l, 'aus')].get(f, {}).get('plan') for l in GR[gruppe]))
def zeilen_kand():
    z = {}
    for p in glob.glob(os.path.join(D, '*eingaben*.jsonl')) + glob.glob(os.path.join(D, 'schrittwahl', '**', '*eingaben*.jsonl'), recursive=True):
        if os.path.basename(p).startswith('gem-ein-zur') or os.path.basename(p).startswith('gem-ein-d2'): continue
        for d in zeilen(p):
            if isinstance(d.get('kandidaten'), dict): z.update(d['kandidaten'])
    return z
if art == 'eingaben':
    Z = zeilen_kand(); r = random.Random(42)
    EZ = {d['fall']: d for d in zeilen(D + '/eingaben-zurueck.jsonl')}; EW = {d['fall']: d for d in zeilen(D + '/eingaben-wlo.jsonl')}
    for gruppe, E in (('zur', EZ), ('d2', EW)):
        out = []; fehl = set(); ohne = 0
        for f in geaendert(gruppe):
            if f not in E: ohne += 1; continue
            ks = sorted({k for l in GR[gruppe] for s in ('an', 'aus') for k in R[(l, s)].get(f, {}).get('plan', [])})
            fehl |= {k for k in ks if k not in Z}; ks = [k for k in ks if k in Z]; r.shuffle(ks)
            e = E[f]
            text = ' / '.join(f"{p['nr']}: {p['text']}" for p in e['phasen']) if gruppe == 'zur' else e['phasen'][0]['text']
            out.append({'fall': f, 'kopf': e['kopf'], 'kandidaten': {k: Z[k] for k in ks}, 'phasen': [{'nr': 0, 'text': text, 'k': ks}]})
        open(f'{P}/gem-ein-{gruppe}.jsonl', 'w', encoding='utf8').writelines(json.dumps(x, ensure_ascii=False) + '\n' for x in out)
        print(gruppe, json.dumps({'faelle': len(out), 'paare': sum(len(x['phasen'][0]['k']) for x in out), 'ohne_zeile': sorted(fehl), 'ohne_eingabe': ohne}))
    sys.exit()
AUS = sys.argv[4]
G = {}
for g in ('zur', 'd2'):
    p = f'{P}/gem-urteile-{g}.jsonl'
    if os.path.exists(p):
        for d in zeilen(p): G[(g, d['fall'])] = {k: int(v) for k, v in d['phasen'][0]['u'].items()}
POS = {}
for l in open(D + '/faelle-zurueck.jsonl', encoding='utf8'):
    d = json.loads(l); ph = d['phasen']; n = len(ph); pos = collections.defaultdict(list)
    for i, p in enumerate(ph):
        for k in p.get('verwendet', []): pos[k].append(0.5 if n == 1 else i / (n - 1))
    POS[d['fall']] = pos
def werte(g, d):
    f = d['fall']; pl = d['plan']; n = len(pl); u = G.get((g, f))
    if u is not None: b = [k for k in pl if k in u]; gut, beu = sum(u[k] == 2 for k in b), len(b)
    else: gut, beu = d['gut'], d['beurteilt']
    o = {'gut': gut, 'beurteilt': beu, 'schritte': d['schritte'], 'si': int('stummer-impuls' in pl), 'eins': 1}
    if g == 'zur':
        pos = POS[f]; o['im_ablauf'] = d['im_ablauf']
        o['hs'] = sum(1 for i, k in enumerate(pl) if k in pos and min(abs((0.5 if n == 1 else i / (n - 1)) - y) for y in pos[k]) <= 0.34)
    else: o['im_plan'] = d['im_plan']; o['einzel'] = d['einzel']
    return o
MASS = {'zur': {'mass4': ('im_ablauf', 'schritte'), 'mass4s': ('hs', 'schritte'), 'passt_gut': ('gut', 'beurteilt'), 'stummer_impuls': ('si', 'eins')},
        'd2': {'mass1': ('im_plan', 'einzel'), 'passt_gut': ('gut', 'beurteilt'), 'stummer_impuls': ('si', 'eins')}}
def vgl(g, l, sel):
    A, B = R[(l, 'an')], R[(l, 'aus')]; fs = sorted(f for f in set(A) & set(B) if sel(f))
    WA = {f: werte(g, A[f]) for f in fs}; WB = {f: werte(g, B[f]) for f in fs}
    grp = [A[f]['gruppe'] if g == 'd2' else f for f in fs]
    u, gi = np.unique(grp, return_inverse=True); rng = np.random.default_rng(42); Zs = [np.bincount(rng.integers(0, len(u), len(u)), minlength=len(u)) for _ in range(2000)]
    o = {'faelle': len(fs), 'plan_gleich': round(100 * np.mean([A[f]['plan'] == B[f]['plan'] for f in fs]), 1)}
    for m, (z, n) in MASS[g].items():
        S = lambda W, k: np.bincount(gi, weights=np.array([W[f][k] for f in fs], float), minlength=len(u))
        za, na, zb, nb = S(WA, z), S(WA, n), S(WB, z), S(WB, n)
        d = [100 * ((c @ za) / (c @ na) - (c @ zb) / (c @ nb)) for c in Zs]
        o[m] = {'an': round(100 * za.sum() / na.sum(), 2), 'aus': round(100 * zb.sum() / nb.sum(), 2),
                'an_gegen_aus': [round(100 * (za.sum() / na.sum() - zb.sum() / nb.sum()), 2), round(float(np.percentile(d, 2.5)), 2), round(float(np.percentile(d, 97.5)), 2)]}
    for s, W in (('an', WA), ('aus', WB)): o['abdeckung_passt_gut_' + s] = round(100 * sum(W[f]['beurteilt'] for f in fs) / sum(W[f]['schritte'] for f in fs), 1)
    return o
out = {'zurueckgehalten_1000': {}, 'd2_325': {}}
for l, name in (('zb', 'ablauf_vorgegeben'), ('zc', 'betrieb')):
    out['zurueckgehalten_1000'][name] = {'alle': vgl('zur', l, lambda f: True), 'B2_bis_B7': vgl('zur', l, lambda f: f.split('-')[1] != 'B1'), 'B1_elementar': vgl('zur', l, lambda f: f.split('-')[1] == 'B1')}
for l, name in (('C', 'C_vorgegeben'), ('D', 'betrieb')): out['d2_325'][name] = vgl('d2', l, lambda f: True)
# Großformen unter den ersten drei (Rang nach Methodenwert + Elementteil unter allen Großformen)
for l, name in (('C', 'C_vorgegeben'), ('D', 'betrieb')):
    o = {}
    for s in ('an', 'aus'):
        T = {}; gr = {}
        for f, z in R[(l, s)].items():
            if not z.get('gross_v'): continue
            w = dict(z.get('gross_rang') or []); gr[f] = z['gruppe']
            T[f] = float(np.mean([sum(x > w[k] for x in w.values()) < 3 for k in z['gross_v'] if k in w])) if any(k in w for k in z['gross_v']) else 0.0
        o[s] = T; o['gr'] = gr
    fs = sorted(set(o['an']) & set(o['aus'])); u, gi = np.unique([o['gr'][f] for f in fs], return_inverse=True)
    rng = np.random.default_rng(42); Zs = [np.bincount(rng.integers(0, len(u), len(u)), minlength=len(u)) for _ in range(2000)]
    n = np.bincount(gi, minlength=len(u)).astype(float); sa = np.bincount(gi, weights=[o['an'][f] for f in fs], minlength=len(u)); sb = np.bincount(gi, weights=[o['aus'][f] for f in fs], minlength=len(u))
    d = [100 * ((c @ sa) - (c @ sb)) / (c @ n) for c in Zs]
    out['d2_325'][name]['grossformen_unter_ersten_drei'] = {'faelle': len(fs), 'an': round(100 * sa.sum() / n.sum(), 1), 'aus': round(100 * sb.sum() / n.sum(), 1),
        'an_gegen_aus': [round(100 * (sa.sum() - sb.sum()) / n.sum(), 2), round(float(np.percentile(d, 2.5)), 2), round(float(np.percentile(d, 97.5)), 2)]}
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False))
