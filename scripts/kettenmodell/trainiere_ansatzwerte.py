"""Gewichtstabelle für den didaktischen Ansatz (data/ansatzwerte.json) aus den neun Merkmalen der Kettenwahl und dem Ansatzfeld.

  python scripts/kettenmodell/trainiere_ansatzwerte.py [<ansatz.jsonl> <merkmale.jsonl> <ansatzfeld.jsonl> <ziel.json>]

Ohne Angaben: die Lesungen im Repo (evaluation/ansaetze/ERGEBNIS.md). Gelernt wird die erste Wahl je Fall, „keiner“ ist ein eigenes Ziel. Je Wert eine Spalte,
logistische Regression mit C = 1 wie in der Messung. Kein Testfall. Danach npm run build:data.
"""
import json
import os
import sys

from sklearn.feature_extraction import DictVectorizer
from sklearn.linear_model import LogisticRegression

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
E = os.path.join(WURZEL, 'evaluation')
STANDARD = [os.path.join(E, 'ansaetze/lesungen/A.jsonl'), os.path.join(E, 'kettenfix/parameterlisten/lesungen/N.jsonl'), os.path.join(E, 'ansaetze/lesungen/F-sonnet.jsonl'),
            os.path.join(WURZEL, 'data/ansatzwerte.json')]


def lies(pfad):
    with open(pfad, encoding='utf8') as f:
        return {d['fall']: d['m'] for d in map(json.loads, f)}


def main(ansatz, merkmale, feld, ziel):
    A, N, F = lies(ansatz), lies(merkmale), lies(feld)
    faelle = sorted(set(A) & set(N) & set(F))
    zeilen = [{**{f'{k}={v[0]}': 1 for k, v in N[f].items() if v}, **{f'ansatz={w}': 1 for w in (F[f]['ansatz'] or [[]])[0]}} for f in faelle]
    dv = DictVectorizer()
    m = LogisticRegression(max_iter=2000, tol=1e-4).fit(dv.fit_transform(zeilen), [A[f]['erster'][0] for f in faelle])
    with open(os.path.join(WURZEL, 'data/fmt4/ansatzregister.json'), encoding='utf8') as f:
        namen = {a['id']: a['name'] for a in json.load(f)['ansaetze']}
    # Bei zwei Zielen liefert scikit-learn nur eine Gewichtszeile, sie gilt für das zweite.
    gewichte, achsen = (m.coef_, m.intercept_) if len(m.classes_) > 2 else ([-m.coef_[0], m.coef_[0]], [-m.intercept_[0], m.intercept_[0]])
    tabelle = {'version': 1, 'hinweis': 'Erzeugt von scripts/kettenmodell/trainiere_ansatzwerte.py; nicht von Hand ändern.', 'faelle': len(faelle),
               'ansaetze': [{'id': 'keiner', 'label': 'Kein Ansatz'} if k == 'keiner' else {'id': f'approach.{k}', 'label': namen[f'approach.{k}']} for k in m.classes_],
               'achsen': [round(float(x), 3) for x in achsen],
               'gewichte': {n: [round(float(g[i]), 3) for g in gewichte] for i, n in enumerate(dv.get_feature_names_out())}}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(tabelle, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(f'{len(faelle)} Fälle, {len(m.classes_)} Ansätze, {len(tabelle["gewichte"])} Merkmale → {os.path.basename(ziel)}')


if __name__ == '__main__':
    if len(sys.argv) not in (1, 5):
        sys.exit(__doc__)
    main(*(sys.argv[1:] or STANDARD))
