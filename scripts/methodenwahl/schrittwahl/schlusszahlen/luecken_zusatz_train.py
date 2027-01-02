"""(b2) an den 3.000 Trainingsabläufen: Die 17 Köpfe ohne Leser gibt es an den Abläufen nicht als Etikett. Deshalb die logistische Schätzung
aus (b2) an allen 1.113 WLO-Trainingsbeiträgen lernen (Gs-Merkmale und Rahmen) und auf die Abläufe mit ihren künstlichen Lücken (gs-train)
übertragen; p = 0,5 · Wahrscheinlichkeit (ohne „fehlt“, ab 0,01).
  python zusatz_train.py <daten> <falten-a2> <gs-wlo.json> <gs-train.json> <koepfe.json> <aus.json>"""
import json, sys, numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
D, FO, GSW, GST, KO, AUS = sys.argv[1:]
KA = 'keine-angabe'; RAHMEN = {'kette', 'bildungsstufe', 'fachbereich'}
gs = json.load(open(GSW)); gt = json.load(open(GST)); leser = set(json.load(open(KO, encoding='utf8'))['ziele'])
W = {}
for f in range(5):
    for l in open(f'{FO}/faelle-{f}.jsonl', encoding='utf8'):
        c = json.loads(l)
        if c['fall'] in gs: W[c['fall']] = {**(c.get('merkmale') or {}), **c['m']}
wert = lambda m, k: next((x for x in (m.get(k) or []) if x and x != KA), None)
fs = sorted(W); koepfe = sorted({k for f in fs for k in W[f] if k not in leser and k not in RAHMEN and wert(W[f], k)})
STUFE = {'B1': 'elementar', 'B2': 'primar', 'B3': 'erwachsenenbildung', 'B4': 'berufsbildung', 'B5': 'sek2', 'B6': 'sek1', 'B7': 'hochschule'}
RA = {}
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] in gt: RA[d['fall']] = {'bildungsstufe': STUFE[d['fall'].split('-')[1]], 'fachbereich': wert(d['m'], 'fachbereich')}
def x(rahmen, werte):
    o = {f'r:{k}={v}': 1 for k, v in rahmen.items() if v}
    for k, v in werte.items():
        for w in v: o[f'{k}={w}'] = 1
    return o
XW = [x({k: wert(W[f], k) for k in ('bildungsstufe', 'fachbereich')}, gs[f]) for f in fs]
ts = sorted(gt); XT = [x(RA[f], gt[f]) for f in ts]
dv = DictVectorizer(); A = dv.fit_transform(XW); T = dv.transform(XT)
out = {f: {} for f in ts}
for k in koepfe:
    y = [wert(W[f], k) or 'fehlt' for f in fs]
    if len(set(y)) < 2: continue
    m = LogisticRegression(C=1.0, max_iter=2000).fit(A, y); P = m.predict_proba(T)
    for i, f in enumerate(ts):
        v = {w: round(0.5 * q, 4) for w, q in zip(m.classes_, P[i]) if w != 'fehlt' and q >= 0.01}
        if v: out[f][k] = v
json.dump({f: v for f, v in out.items() if v}, open(AUS, 'w', encoding='utf8'))
print(len(koepfe), sum(1 for v in out.values() if v), np.mean([len(v) for v in out.values()]))
