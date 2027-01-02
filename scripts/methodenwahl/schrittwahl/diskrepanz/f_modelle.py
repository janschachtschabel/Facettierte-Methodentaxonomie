"""F1 und F2 der Leiter: Messgeräte, keine Kandidaten für die App. Lernen an den gezielten Urteilen (k1: Rang 2–4, verwendet,
zufällig mit Ziehungswahrscheinlichkeit, Sieger), kreuzvalidiert nach Anbieter (5 Falten, Seed 42), dann je Schritt die freie Methode mit
der höchsten vorhergesagten Passung wählen.

  python f_modelle.py <kand.jsonl> <paare.jsonl> <urteile,…> <repo> <falten> <plaene.jsonl> <aus-ordner>
F1: logistisch, additiv (Summanden des Werts, Übereinstimmung der Stundenmerkmale mit dem Kern der Methode, Dauer passt, Lernfunktion
passt, Rolle). F2: dieselben Merkmale, Gradient Boosting (Wechselwirkungen). Gewicht je Paar: 1, zufällige 1/p. Schreibt wahl-F1.jsonl,
wahl-F2.jsonl (fall, i, rolle, methode, sieger) und diff.jsonl (Methoden ohne Urteil, für urteil_neu_wlo.py). Privat.
"""
import collections, glob, json, os, random, sys
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
STM = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf']


def main(kand, paare, urteile, repo, falten, plaene, aus):
    U = collections.defaultdict(dict)
    for p in urteile.split(','):
        for d in zeilen(p):
            U[d['fall']].update({k: int(v) for k, v in d['phasen'][0]['u'].items()})
    em = json.load(open(os.path.join(repo, 'data', 'elementmerkmale.json'), encoding='utf8'))['elemente']
    bs = {}
    for p in glob.glob(os.path.join(repo, 'data', 'bausteine', '*.json')):
        b = json.load(open(p, encoding='utf8'))
        if isinstance(b, dict) and 'kennung' in b:
            bs[b['kennung']] = b
    fa = {}
    for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
        for d in zeilen(p):
            fa[d['fall']] = d
    P = zeilen(paare)
    faelle = sorted({x['fall'] for x in P})
    S, W = {}, {}
    for s in zeilen(kand):
        if s['fall'] in fa and s['fall'] in set(faelle):
            S[(s['fall'], s['i'])] = s
    for d in zeilen(kand + '.wahl'):
        W[(d['fall'], d['i'])] = d['w']
    schritte = sorted({(x['fall'], x['i']) for x in P})
    gew = {(x['fall'], x['i'], x['methode']): (1.0 / x['p'] if x['herkunft'] == 'zufaellig' else 1.0) for x in P}

    def merkmale(f, s, k):
        a = s['k'][k]
        kern = lambda m: {v for v in (em.get('methode:' + k) or {}).get(m, []) if not v.startswith('+')}
        st = fa[f]['merkmale']
        b = bs.get(k, {})
        minuten = s.get('zeit') or 0
        x = [a[i] or 0.0 for i in range(7)] + [a[7]]
        x += [1.0 if kern(m) & set(st.get(m, [])) else 0.0 for m in STM]
        x += [1.0 if (b.get('dauerMin') or 0) <= minuten else 0.0, 1.0 if set(b.get('lernfunktion') or []) & set(s['f']) else 0.0]
        x += [1.0 if s['r'] == r else 0.0 for r in ('rand', 'haupt', 'sicherung')]
        return x
    gruppen = sorted({fa[f]['gruppe'] for f in faelle})
    r = random.Random(42)
    g2 = gruppen[:]
    r.shuffle(g2)
    falte = {g: j % 5 for j, g in enumerate(g2)}
    daten = []
    for (f, i) in schritte:
        s = S.get((f, i))
        if not s:
            continue
        fest = {a for a, _ in s['fest']}
        for k in s['k']:
            if k in fest:
                continue
            daten.append((f, i, k, merkmale(f, s, k), U[f].get(k), gew.get((f, i, k), 1.0 if k == W.get((f, i)) else 0.0)))
    X = np.array([d[3] for d in daten])
    y = np.array([-1 if d[4] is None else d[4] for d in daten])
    w = np.array([d[5] for d in daten])
    fo = np.array([falte[fa[d[0]]['gruppe']] for d in daten])
    vorh = {'F1': np.zeros(len(daten)), 'F2': np.zeros(len(daten))}
    for j in range(5):
        tr = (fo != j) & (y >= 0) & (w > 0)
        for name, mod in (('F1', LogisticRegression(C=1.0, max_iter=2000)), ('F2', HistGradientBoostingClassifier(max_iter=200, learning_rate=0.05, max_leaf_nodes=15, random_state=42))):
            mod.fit(X[tr], (y[tr] == 2).astype(int), sample_weight=w[tr])
            vorh[name][fo == j] = mod.predict_proba(X[fo == j])[:, 1]
    os.makedirs(aus, exist_ok=True)
    neu = collections.defaultdict(set)
    for name in ('F1', 'F2'):
        best = {}
        for d, v in zip(daten, vorh[name]):
            key = (d[0], d[1])
            if key not in best or v > best[key][1]:
                best[key] = (d[2], v)
        with open(os.path.join(aus, f'wahl-{name}.jsonl'), 'w', encoding='utf8', newline='\n') as o:
            for (f, i), (k, v) in sorted(best.items()):
                o.write(json.dumps({'fall': f, 'i': i, 'rolle': S[(f, i)]['r'], 'methode': k, 'sieger': W.get((f, i)), 'p': round(float(v), 3)}) + '\n')
                if k not in U[f]:
                    neu[f].add(k)
    with open(os.path.join(aus, 'diff.jsonl'), 'w', encoding='utf8', newline='\n') as o:
        for f in sorted(neu):
            o.write(json.dumps({'fall': f, 'plan': sorted(neu[f])}) + '\n')
    print('Paare', len(daten), 'beurteilt', int((y >= 0).sum()), 'Schritte', len({(d[0], d[1]) for d in daten}), 'neu zu beurteilen', sum(len(v) for v in neu.values()))


if __name__ == '__main__':
    main(*sys.argv[1:8])
