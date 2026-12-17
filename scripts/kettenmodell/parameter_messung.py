"""Vermessung der Anfrageparameter für die Kettenwahl (Kettenfix 2026-12-16).

    npx tsx scripts/kettenmodell/merkmale.mts /tmp/km.jsonl
    python3 scripts/kettenmodell/parameter_messung.py /tmp/km.jsonl [--json=docs/qualitaet/kettenfix-parameter.json]

Grundlage:
- evaluation/kettenfix/ketten-gold.jsonl: beste und akzeptable Kette je Szenario (blind gelabelt, 29 Ketten)
- evaluation/kettenfix/parameter-gold.jsonl: alle Anfrageparameter je Szenario, blind aus dem Text bestimmt
  (Quelle t = steht im Text, e = erschlossen)
- km.jsonl: Regelkette, Grund und die Werte des Lesers (`gelesen`), aus dem Laufzeitcode exportiert

Ausgabe (Markdown auf stdout, Kennzahlen optional als JSON):
1. Je Parameter: Abdeckung im Gold, Anteil „steht im Text“, Abdeckung des Lesers, Übereinstimmung Leser = Gold,
   Informationsanteil an der Kette (I(X;Kette)/H(Kette), permutationskorrigiert), zusätzlich über die Regelkette hinaus
   (bedingte Information), und derselbe Anteil für die Leserwerte.
2. Modellvergleich (logistische Regression, 5-fach-Kreuzvalidierung, Anteil akzeptabler Ketten): Regel, Leser,
   Leser+Regel(+Wörter), Parameter-Gold (Obergrenze bei fehlerfreiem Lesen), Pipeline über vorhergesagte Parameter.
3. Weglassversuch: Verlust je Parameter, wenn er im Parameter-Gold-Modell fehlt.
4. Paarabhängigkeiten: Cramér's V zwischen den Gold-Parametern (stärkste Paare).
Braucht numpy, scipy, scikit-learn.
"""
import collections, json, math, os, random, sys, warnings

warnings.filterwarnings('ignore')
import numpy as np
import scipy.stats as st
from scipy.sparse import csr_matrix, hstack
from sklearn.feature_extraction import DictVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import KFold, cross_val_predict

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
EV = os.path.join(ROOT, 'evaluation/kettenfix')
merk = {d['fall']: d for d in map(json.loads, open(sys.argv[1]))}
gold = {d['fall']: d for d in map(json.loads, open(os.path.join(EV, 'ketten-gold.jsonl')))}
P = {d['fall']: d['p'] for d in map(json.loads, open(os.path.join(EV, 'parameter-gold.jsonl')))}
F = sorted(f for f in gold if f in merk and f in P and not gold[f]['passt_keine'])
y = [gold[f]['beste'] for f in F]
Y = np.array(y)
acc = [set([gold[f]['beste'], *gold[f]['auch_gut']]) for f in F]
regel = [merk[f]['kette'] or '∅' for f in F]
# Steuerfelder und Freitext zählen nicht als Parameter.
OHNE = {'text', 'variante', 'bevorzugt', 'thema', 'einheit', 'modus', 'zieltyp', 'handlung2'}
felder = sorted({k for f in F for k in P[f]} - OHNE)


def bucket(k, v):
    if isinstance(v, bool):
        return str(v)
    if isinstance(v, (int, float)):
        if k == 'zeitMin':
            return '≤50' if v <= 50 else '≤100' if v <= 100 else '>100'
        if k == 'gruppe':
            return '≤15' if v <= 15 else '≤30' if v <= 30 else '>30'
        return '1' if v <= 1 else '2-3' if v <= 3 else '4+'
    return str(v)


def erster(v):
    if isinstance(v, list):
        return v[0] if v else None
    return v


def gw(f, k):
    x = P[f].get(k)
    if not x:
        return '∅'
    v = erster(x[0])
    return '∅' if v is None else bucket(k, v)


def lw(f, k):
    v = erster((merk[f].get('gelesen') or {}).get(k))
    return '∅' if v is None else bucket(k, v)


def H(xs):
    c = collections.Counter(xs)
    n = len(xs)
    return -sum(v / n * math.log2(v / n) for v in c.values())


MI = lambda a, b: H(a) + H(b) - H(list(zip(a, b)))
CMI = lambda a, b, c: H(list(zip(a, c))) + H(list(zip(b, c))) - H(list(zip(a, b, c))) - H(c)


def korr(f, a, *rest, n=20):
    """Wert minus Mittel über n Permutationen von a (viele Werte überschätzen die Information sonst)."""
    rnd = random.Random(1)
    base = []
    for _ in range(n):
        s = a[:]
        rnd.shuffle(s)
        base.append(f(s, *rest))
    return f(a, *rest) - float(np.mean(base))


def cramer(a, b):
    ka, kb = sorted(set(a)), sorted(set(b))
    if len(ka) < 2 or len(kb) < 2:
        return 0.0
    t = np.zeros((len(ka), len(kb)))
    for x, z in zip(a, b):
        t[ka.index(x), kb.index(z)] += 1
    chi = st.chi2_contingency(t, correction=False)[0]
    return math.sqrt(chi / (t.sum() * (min(t.shape) - 1)))


Hy = H(y)
out = {'faelle': len(F), 'H_kette_bit': Hy, 'parameter': [], 'modelle': {}, 'weglassen': [], 'paare': []}
print(f'# Parameter und Kettenwahl\n\n{len(F)} Szenarien, H(Kette) = {Hy:.2f} bit, I(Regelkette; Gold) / H = {MI(regel, y) / Hy:.1%}.\n')
print('| Parameter | im Gold belegt | davon im Text | Leser liest | Leser = Gold | Info Gold | über Regel hinaus | Info Leser |')
print('|---|---:|---:|---:|---:|---:|---:|---:|')
stat = []
for k in felder:
    g = [gw(f, k) for f in F]
    l = [lw(f, k) for f in F]
    cov = np.mean([x != '∅' for x in g])
    tq = np.mean([P[f][k][1] == 't' for f in F if P[f].get(k)]) if cov else 0.0
    lc = np.mean([x != '∅' for x in l])
    both = [(a, b) for a, b in zip(g, l) if a != '∅' and b != '∅']
    agree = float(np.mean([a == b for a, b in both])) if both else float('nan')
    ig, cg, il = korr(MI, g, y) / Hy, korr(CMI, g, y, regel) / Hy, korr(MI, l, y) / Hy
    stat.append(dict(feld=k, gold=cov, text=tq, leser=lc, gleich=agree, info_gold=ig, info_ueber_regel=cg, info_leser=il))
for s in sorted(stat, key=lambda s: -s['info_gold']):
    gl = '–' if math.isnan(s['gleich']) else f"{s['gleich']:.0%}"
    print(f"| {s['feld']} | {s['gold']:.0%} | {s['text']:.0%} | {s['leser']:.0%} | {gl} | {s['info_gold']:.1%} | {s['info_ueber_regel']:.1%} | {s['info_leser']:.1%} |")
out['parameter'] = stat


def merk_gold(f, ohne=()):
    d = {}
    for k, x in P[f].items():
        if k in ohne or k not in felder or not x:
            continue
        for z in x[0] if isinstance(x[0], list) else [x[0]]:
            d[f'g:{k}={bucket(k, z)}'] = 1
    return d


def merk_leser(f):
    d = {}
    for k, v in (merk[f].get('gelesen') or {}).items():
        if k not in felder or v is None:
            continue
        for z in v if isinstance(v, list) else [v]:
            d[f'l:{k}={bucket(k, z)}'] = 1
    return d


woerter = lambda f: {m: 1 for m in merk[f]['merkmale'] if m.startswith('w:')}
reg = lambda f: {'regel=' + str(merk[f]['kette']): 1}
FOLD = list(KFold(5, shuffle=True, random_state=7).split(F))


def ev(fn, C=0.5):
    X = [fn(f) for f in F]
    pred = np.empty(len(F), dtype=object)
    for tr, te in FOLD:
        v = DictVectorizer()
        m = LogisticRegression(C=C, max_iter=4000).fit(v.fit_transform([X[i] for i in tr]), Y[tr])
        pred[te] = m.predict(v.transform([X[i] for i in te]))
    return float(np.mean([p in s for p, s in zip(pred, acc)]))


def pipeline(par):
    """Erst die Parameter aus Leser+Regel+Wörtern vorhersagen (innere CV), dann die Kette aus allem."""
    base = [{**merk_leser(f), **reg(f), **woerter(f)} for f in F]
    pred = np.empty(len(F), dtype=object)
    for tr, te in FOLD:
        v = DictVectorizer()
        Xtr, Xte = v.fit_transform([base[i] for i in tr]), v.transform([base[i] for i in te])
        ztr, zte = [Xtr], [Xte]
        for k in par:
            yk = np.array([gw(F[i], k) for i in tr])
            if len(set(yk)) < 2 or min(collections.Counter(yk).values()) < 1:
                continue
            m = LogisticRegression(C=0.5, max_iter=3000)
            ztr.append(csr_matrix(cross_val_predict(m, Xtr, yk, cv=4, method='predict_proba')))
            m.fit(Xtr, yk)
            zte.append(csr_matrix(m.predict_proba(Xte)))
        m = LogisticRegression(C=0.5, max_iter=4000).fit(hstack(ztr).tocsr(), Y[tr])
        pred[te] = m.predict(hstack(zte).tocsr())
    return float(np.mean([p in s for p, s in zip(pred, acc)]))


print('\n## Modellvergleich (5-fach-Kreuzvalidierung, akzeptable Kette)\n\n| Variante | akzeptabel |\n|---|---:|')
res = {'Regel allein': float(np.mean([merk[f]['kette'] in s for f, s in zip(F, acc)]))}
for name, fn in [
    ('Leser', merk_leser),
    ('Leser + Regel', lambda f: {**merk_leser(f), **reg(f)}),
    ('Leser + Regel + Wörter', lambda f: {**merk_leser(f), **reg(f), **woerter(f)}),
    ('Parameter-Gold (Obergrenze)', merk_gold),
    ('Parameter-Gold + Regel', lambda f: {**merk_gold(f), **reg(f)}),
    ('Parameter-Gold ohne Zielart', lambda f: merk_gold(f, ('zielart',))),
]:
    res[name] = ev(fn)
res['Pipeline über 9 vorhergesagte Parameter'] = pipeline(
    ['zielart', 'handlung', 'lernzielniveau', 'weltbezug', 'repraesentation', 'lernfunktion', 'ansatz', 'interaktion', 'raum'])
for k, v in res.items():
    print(f'| {k} | {v:.1%} |')
out['modelle'] = res

print('\n## Weglassversuch (Parameter-Gold ohne Zielart, je ein Parameter weg)\n\n| Parameter | Verlust (Punkte) |\n|---|---:|')
basis = res['Parameter-Gold ohne Zielart']
abl = sorted(((basis - ev(lambda f, k=k: merk_gold(f, ('zielart', k))), k) for k in felder if k != 'zielart'), reverse=True)
for d, k in abl:
    print(f'| {k} | {d * 100:+.1f} |')
out['weglassen'] = [dict(feld=k, verlust=d) for d, k in abl]

print('\n## Abhängigkeiten zwischen Parametern (Cramér\'s V, Gold, stärkste 25 Paare)\n\n| Paar | V |\n|---|---:|')
paare = []
gwerte = {k: [gw(f, k) for f in F] for k in felder}
for i, a in enumerate(felder):
    for b in felder[i + 1:]:
        paare.append((cramer(gwerte[a], gwerte[b]), a, b))
for v, a, b in sorted(paare, reverse=True)[:25]:
    print(f'| {a} × {b} | {v:.2f} |')
out['paare'] = [dict(a=a, b=b, v=v) for v, a, b in sorted(paare, reverse=True)]

for a in sys.argv[2:]:
    if a.startswith('--json='):
        json.dump(out, open(a.split('=', 1)[1], 'w'), ensure_ascii=False, indent=1)
