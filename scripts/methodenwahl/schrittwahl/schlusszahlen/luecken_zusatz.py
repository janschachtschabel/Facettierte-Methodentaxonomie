"""5-neu (b): Köpfe, die der Stundenleser nicht hat, an den 1.113 WLO-Trainingsbeiträgen. Schreibt FMT_ZUSATZ-Dateien:
  bek-<kopf>.json / bek-alle.json: bekannter erster Wert (Gg), p = 1
  b1.json: häufigster Wert je Bildungsstufe aus den übrigen Falten (nach Anbieter), p = 1; „fehlt“ als häufigster setzt nichts
  b2.json: logistische Schätzung aus den Gs-Merkmalen und dem Rahmen, gelernt an den übrigen Falten, p = 0,5 · Wahrscheinlichkeit (ohne „fehlt“, ab 0,01)
  python zusatz.py <falten-a2> <gs.json> <koepfe.json> <ausordner>"""
import json, sys, collections, numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
FO, GS, KO, AUS = sys.argv[1:]
KA = 'keine-angabe'; RAHMEN = {'kette', 'bildungsstufe', 'fachbereich'}
gs = json.load(open(GS)); leser = set(json.load(open(KO, encoding='utf8'))['ziele'])
W = {}; FA = {}
for f in range(5):
    for l in open(f'{FO}/faelle-{f}.jsonl', encoding='utf8'):
        c = json.loads(l)
        if c['fall'] in gs: W[c['fall']] = {**(c.get('merkmale') or {}), **c['m']}; FA[c['fall']] = f
fs = sorted(W)
wert = lambda m, k: next((x for x in (m.get(k) or []) if x and x != KA), None)
koepfe = sorted({k for f in fs for k in W[f] if k not in leser and k not in RAHMEN and wert(W[f], k)})
bel = {k: round(100 * np.mean([bool(wert(W[f], k)) for f in fs]), 1) for k in koepfe}
print(len(koepfe), 'Köpfe ohne Leser:', bel)
def schreib(name, d): json.dump(d, open(f'{AUS}/{name}.json', 'w', encoding='utf8'))
for k in koepfe:
    schreib(f'bek-{k}', {f: {k: {wert(W[f], k): 1}} for f in fs if wert(W[f], k)})
schreib('bek-alle', {f: {k: {wert(W[f], k): 1} for k in koepfe if wert(W[f], k)} for f in fs})
stufe = lambda f: wert(W[f], 'bildungsstufe') or '-'
b1 = collections.defaultdict(dict); b2 = collections.defaultdict(dict); treff = collections.defaultdict(lambda: [0, 0, 0])
def x_von(f):
    x = {f'r:{k}={wert(W[f], k)}': 1 for k in ('bildungsstufe', 'fachbereich') if wert(W[f], k)}
    for k, v in gs[f].items():
        for w in v: x[f'{k}={w}'] = 1
    return x
X = {f: x_von(f) for f in fs}
for k in koepfe:
    y = {f: wert(W[f], k) or 'fehlt' for f in fs}
    for fa in range(5):
        tr = [f for f in fs if FA[f] != fa]; te = [f for f in fs if FA[f] == fa]
        je = collections.defaultdict(collections.Counter)
        for f in tr: je[stufe(f)][y[f]] += 1
        alle = collections.Counter(y[f] for f in tr)
        dv = DictVectorizer(); A = dv.fit_transform([X[f] for f in tr])
        m = LogisticRegression(C=1.0, max_iter=2000).fit(A, [y[f] for f in tr]) if len(alle) > 1 else None
        P = m.predict_proba(dv.transform([X[f] for f in te])) if m else None
        for i, f in enumerate(te):
            h = (je[stufe(f)] or alle).most_common(1)[0][0]
            if h != 'fehlt': b1[f][k] = {h: 1}
            if m is not None:
                p = dict(zip(m.classes_, P[i])); b2v = {w: round(0.5 * q, 4) for w, q in p.items() if w != 'fehlt' and q >= 0.01}
                if b2v: b2[f][k] = b2v
                top = max(p, key=p.get)
            else: top = next(iter(alle))
            t = treff[k]; t[0] += 1; t[1] += (h == y[f]); t[2] += (top == y[f])
schreib('b1', b1); schreib('b2', b2)
json.dump({'belegung_gg': bel, 'treffer': {k: {'faelle': v[0], 'b1_grundwert_je_stufe': round(100 * v[1] / v[0], 1), 'b2_modell': round(100 * v[2] / v[0], 1)} for k, v in treff.items()}},
          open(f'{AUS}/zusatz-info.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for k, v in treff.items(): print(k, bel[k], round(100 * v[1] / v[0], 1), round(100 * v[2] / v[0], 1))
