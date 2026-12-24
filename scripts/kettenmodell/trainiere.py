"""Gelernte Kettenwahl trainieren (Kettenfix 2026-12-16).

    npx tsx scripts/kettenmodell/merkmale.mts /tmp/km.jsonl
    python3 scripts/kettenmodell/trainiere.py /tmp/km.jsonl [--pruefen] [--holdout|--ohne=w] [--ziel=/tmp/modell.json]

Liest die Merkmale (aus dem Laufzeitcode exportiert) und das Gold (evaluation/kettenfix/ketten-gold.jsonl), meldet
die Kreuzvalidierung (5 Falten) und den Gruppen-Holdout (Training 300er + WLO-Grundsatz, Test Prüf- und Frischsatz)
und schreibt das auf allen Fällen trainierte Modell nach data/kettenmodell.json. Mit --pruefen wird nichts geschrieben.
--ohne=w lässt beim gespeicherten Modell die Fälle mit diesen Anfangsbuchstaben aus (fairer Vergleich auf ihnen).
Braucht scikit-learn und numpy.
"""
import collections, json, os, sys
import numpy as np
from sklearn.feature_extraction import DictVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import KFold

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C, MIN_DF, DELTA = 1.0, 5, 0.1

merk = {d['fall']: d for d in map(json.loads, open(sys.argv[1]))}
gold = {d['fall']: d for d in map(json.loads, open(os.path.join(ROOT, 'evaluation/kettenfix/ketten-gold.jsonl')))}
faelle = sorted(f for f in gold if f in merk and not gold[f]['passt_keine'])
df = collections.Counter(m for f in faelle for m in merk[f]['merkmale'])
X = [{m: 1 for m in merk[f]['merkmale'] if not m.startswith('w:') or df[m] >= MIN_DF} for f in faelle]
Y = np.array([gold[f]['beste'] for f in faelle])
akz = [set([gold[f]['beste'], *gold[f]['auch_gut']]) for f in faelle]
regel = [merk[f]['kette'] for f in faelle]
# Gründe der Regelkette, die das Modell überstimmen darf (wie KETTENMODELL_SCHWACH in zuordnung.ts)
SCHWACH = {'zielart-signal', 'ansatz', 'handlung', 'standard'}
# Eine vom Leser gelesene Zielart überstimmt es nur bei diesen Regelketten (dort lag das Modell in der CV deutlich vorn: 18:7; Programmieren-Einstiege sind laut Gold meist Prozeduren).
LESER_SCHWACH = {'produktion'}
# Paare Grund:Regelkette, die das Modell nie überstimmt (genannter Lehrervortrag → direkte Instruktion)
GESCHUETZT = {'ansatz:direkte-instruktion'}
darf = lambda i: f'{grund[i]}:{regel[i]}' not in GESCHUETZT and (grund[i] in SCHWACH or (grund[i] == 'zielart-leser' and regel[i] in LESER_SCHWACH))
grund = [merk[f].get('grund') for f in faelle]


def wahl(m, v, idx):
    pr = m.predict_proba(v.transform([X[i] for i in idx]))
    out = []
    for j, i in enumerate(idx):
        p = dict(zip(m.classes_, pr[j]))
        best = max(p, key=p.get)
        out.append(best if darf(i) and p[best] - p.get(regel[i], 0) >= DELTA else regel[i])
    return out


def fit(idx):
    v = DictVectorizer()
    m = LogisticRegression(C=C, max_iter=5000).fit(v.fit_transform([X[i] for i in idx]), Y[idx])
    return m, v


rate = lambda w, idx: np.mean([w[j] in akz[i] for j, i in enumerate(idx)])
pred = [None] * len(faelle)
for tr, te in KFold(5, shuffle=True, random_state=7).split(faelle):
    m, v = fit(tr)
    for j, i in enumerate(te):
        pred[i] = wahl(m, v, [i])[0]
alle = list(range(len(faelle)))
print(f'{len(faelle)} Fälle. Regel akzeptabel {rate(regel, alle):.1%}; Modell (5-fach CV) {rate(pred, alle):.1%}, '
      f'geändert {sum(p != r for p, r in zip(pred, regel))}')
tr = [i for i, f in enumerate(faelle) if f[0] in 'qw']
te = [i for i, f in enumerate(faelle) if f[0] in 'pf']
m, v = fit(tr)
w = wahl(m, v, te)
print(f'Holdout Prüf-/Frischsatz ({len(te)}): Regel {rate([regel[i] for i in te], te):.1%}, Modell {rate(w, te):.1%}')

if '--pruefen' not in sys.argv:
    # --holdout: nur auf 300er + WLO-Grundsatz trainieren (für Blindvergleiche auf Prüf- und Frischsatz)
    ohne = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--ohne=')), 'pf' if '--holdout' in sys.argv else '')
    m, v = fit([i for i in alle if faelle[i][0] not in ohne])
    namen = list(v.feature_names_)
    modell = {
        'version': '2026-12-16',
        'herkunft': f'Logistische Regression (C={C}, Wortanfänge ab {MIN_DF} Fällen) auf {len(faelle)} blind gelabelten Szenarien '
                    f'(evaluation/kettenfix/ketten-gold.jsonl); CV akzeptabel {rate(pred, alle):.1%} gegen Regel {rate(regel, alle):.1%}.',
        'delta': DELTA,
        'schwach': sorted(SCHWACH),
        'leserSchwach': sorted(LESER_SCHWACH),
        'geschuetzt': sorted(GESCHUETZT),
        'klassen': list(m.classes_),
        'merkmale': namen,
        'achsen': [round(float(x), 5) for x in m.intercept_],
        'gewichte': [[round(float(x), 4) for x in row] for row in m.coef_],
    }
    ziel = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--ziel=')), os.path.join(ROOT, 'data/kettenmodell.json'))
    with open(ziel, 'w') as f:
        json.dump(modell, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(f'{len(namen)} Merkmale × {len(m.classes_)} Ketten → {ziel}')
