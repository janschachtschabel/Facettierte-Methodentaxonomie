"""5a, Annahmen für fehlende Merkmale an den 1.113 WLO-Trainingsbeiträgen: je Kopf des Lesers, der in der strengen Lesung (Gs)
fehlt, die Verteilung seines Werts in der großzügigen Lesung (Gg) aus den vorhandenen Gs-Merkmalen schätzen. Logistisch je Kopf
(L2, C fest 1,0), Merkmale = alle vorhandenen Gs-Werte (eins je Kopf=Wert) und Rahmen. Ziel = erster Gg-Wert oder „fehlt“.
Gelernt an Fällen außerhalb der Falte (fünf Falten nach Anbieter, falten-a2). Güte nur an Fällen, in denen der Kopf in Gs fehlt:
Treffer (wahrscheinlichster Wert = Gg-Wert) und Kappa, gegen die Grundrate (häufigster Gg-Wert unter den Gs-Lücken der übrigen Falten).
  python annahmen.py <falten-a2> <gs.json> <koepfe.json> <aus-guete.json> <aus-annahmen.json>
aus-annahmen: {fall: {kopf: {wert: p}}} für die Gs-Lücken (out-of-fold), dazu Grundrate je Falte."""
import json, sys, collections, numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
FO, GS, KO, AUSG, AUSA = sys.argv[1:]
KA = 'keine-angabe'; RAHMEN = {'kette', 'bildungsstufe', 'fachbereich'}
gs = json.load(open(GS)); koepfe = [k for k in json.load(open(KO, encoding='utf8'))['ziele'] if k not in RAHMEN]
W = {}; FALTE = {}
for f in range(5):
    for l in open(f'{FO}/faelle-{f}.jsonl', encoding='utf8'):
        c = json.loads(l)
        if c['fall'] in gs: W[c['fall']] = {**(c.get('merkmale') or {}), **c['m']}; FALTE[c['fall']] = f
fs = sorted(W)
wert = lambda m, k: next((x for x in (m.get(k) or []) if x and x != KA), None)
def x_von(f):
    g = gs[f]; r = W[f]; x = {f'r:{k}={wert(r, k)}': 1 for k in ('bildungsstufe', 'fachbereich') if wert(r, k)}
    for k, v in g.items():
        for w in v: x[f'{k}={w}'] = 1
    return x
X = {f: x_von(f) for f in fs}
guete = {}; ann = collections.defaultdict(dict); grund = {}
for k in koepfe:
    luecke = [f for f in fs if not wert(gs[f], k)]
    if not luecke: continue
    y = {f: wert(W[f], k) or 'fehlt' for f in fs}
    tr_all, pr_all, gr_all = [], [], []
    for fa in range(5):
        tr = [f for f in fs if FALTE[f] != fa and not wert(gs[f], k)]; te = [f for f in luecke if FALTE[f] == fa]
        if not te or not tr: continue
        cnt = collections.Counter(y[f] for f in tr); basis = cnt.most_common(1)[0][0]
        grund[(k, fa)] = {w: n / len(tr) for w, n in cnt.items()}
        if len(cnt) == 1:
            probs = [{basis: 1.0} for _ in te]
        else:
            dv = DictVectorizer(); A = dv.fit_transform([{kk: v for kk, v in X[f].items() if not kk.startswith(k + '=')} for f in tr])
            m = LogisticRegression(C=1.0, max_iter=2000).fit(A, [y[f] for f in tr])
            P = m.predict_proba(dv.transform([{kk: v for kk, v in X[f].items() if not kk.startswith(k + '=')} for f in te]))
            probs = [dict(zip(m.classes_, p)) for p in P]
        for f, p in zip(te, probs):
            ann[f][k] = {w: round(float(q), 4) for w, q in p.items() if q >= 0.01}
            tr_all.append(y[f]); pr_all.append(max(p, key=p.get)); gr_all.append(basis)
    if not tr_all: continue
    def kappa(a, b):
        n = len(a); po = sum(x == z for x, z in zip(a, b)) / n; ca, cb = collections.Counter(a), collections.Counter(b)
        pe = sum(ca[w] * cb[w] for w in ca) / n / n; return round((po - pe) / (1 - pe), 3) if pe < 1 else 0.0
    guete[k] = {'luecken': len(tr_all), 'anteil_gg_belegt': round(100 * np.mean([v != 'fehlt' for v in tr_all]), 1),
                'treffer_modell': round(100 * np.mean([a == b for a, b in zip(tr_all, pr_all)]), 1), 'treffer_grundrate': round(100 * np.mean([a == b for a, b in zip(tr_all, gr_all)]), 1),
                'kappa_modell': kappa(tr_all, pr_all), 'kappa_grundrate': kappa(tr_all, gr_all)}
json.dump(guete, open(AUSG, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
json.dump({'annahmen': ann, 'grundrate': {f'{k}|{fa}': v for (k, fa), v in grund.items()}, 'falte': FALTE}, open(AUSA, 'w', encoding='utf8'))
besser = [k for k, v in guete.items() if v['treffer_modell'] > v['treffer_grundrate']]
print(len(guete), 'Köpfe mit Lücken;', len(besser), 'mit mehr Treffern als die Grundrate')
for k, v in sorted(guete.items(), key=lambda kv: -(kv[1]['treffer_modell'] - kv[1]['treffer_grundrate']))[:12]: print(k, v)
