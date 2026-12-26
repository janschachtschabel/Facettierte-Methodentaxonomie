"""Was geschieht, wenn nur ein Teil der Merkmale bekannt ist? Rohe Gewichte gegen Gewichte, die je Merkmal um ihren Mittelwert verschoben sind.

  python scripts/kettenfix/vergleich/fehlende_merkmale.py

Beim Lernen sind fast immer alle neun Merkmale bekannt. Fehlt später eines, fehlt sein Beitrag, und der Achsenabschnitt allein stimmt nicht mehr. Verschoben gilt: Ein
fehlendes Merkmal zählt wie der Durchschnitt der Lernfälle; sind alle bekannt, ändert sich nichts. Fünffache Kreuzprüfung an den 2.518 Trainingsfällen, die Merkmale
fallen zufällig weg. Richtig ist die erste oder zweite Wahl von Opus.
"""
import json
import os
import random

import numpy as np
from sklearn.feature_extraction import DictVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import KFold

from merkmale_messen import E, FELDER, WURZEL, lies
from verlust import bereich

P = os.path.join(E, 'parameterlisten', 'lesungen')
A = os.path.join(WURZEL, 'evaluation', 'ansaetze')


def verschoben(coef, achse, namen, X, felder):
    """Gewichte je Merkmal um ihren Mittelwert über die Lernfälle verschieben; der Mittelwert geht in den Achsenabschnitt."""
    coef, achse, anteil = coef.copy(), achse.copy(), np.asarray(X.mean(axis=0)).ravel()
    for feld in felder:
        i = [j for j, n in enumerate(namen) if n.split('=')[0] == feld]
        mittel = coef[:, i] @ anteil[i] / anteil[i].sum()
        coef[:, i] -= mittel[:, None]
        achse += mittel
    return coef, achse


def messen(zeilen, ziele, richtig, zahlen=(3, 4, 5, 6, 7, 8, 9)):
    rnd = random.Random(26)
    reihen = {k: [rnd.sample(FELDER, k) for _ in zeilen] for k in zahlen}
    treffer = {(k, art, n): [0] * len(zeilen) for k in zahlen for art in ('roh', 'verschoben') for n in (1, 2)}
    for lern, pruef in KFold(5, shuffle=True, random_state=1).split(zeilen):
        dv = DictVectorizer()
        X = dv.fit_transform([zeilen[i] for i in lern])
        m = LogisticRegression(max_iter=2000).fit(X, [ziele[i] for i in lern])
        arten = {'roh': (m.coef_, m.intercept_), 'verschoben': verschoben(m.coef_, m.intercept_, dv.get_feature_names_out(), X, FELDER)}
        for k in zahlen:
            T = dv.transform([{n: v for n, v in zeilen[i].items() if n.split('=')[0] in reihen[k][i] or (k == 9)} for i in pruef])
            for art, (c, b) in arten.items():
                rang = np.argsort(-(T @ c.T + b), axis=1)[:, :2]
                for i, r in zip(pruef, rang):
                    for n in (1, 2):
                        treffer[k, art, n][i] = int(any(m.classes_[j] in richtig[i] for j in r[:n]))
    out = {}
    for k in zahlen:
        for n in (1, 2):
            a, b = treffer[k, 'roh', n], treffer[k, 'verschoben', n]
            out[f'{k} Merkmale, unter {n}'] = {'roh': bereich(a)[0], 'verschoben': bereich(b)[0], 'unterschied': bereich([y - x for x, y in zip(a, b)])}
    return out


def main():
    N, K = lies(P, 'N.jsonl'), lies(P, 'K.jsonl')
    F, AN = lies(A, 'lesungen', 'F-sonnet.jsonl'), lies(A, 'lesungen', 'A.jsonl')
    faelle = sorted(set(N) & set(K) & set(F) & set(AN))
    grund = [{f'{k}={v[0]}': 1 for k, v in N[f]['m'].items() if v and k in FELDER} for f in faelle]
    mit = [{**z, **{f'ansatz={w}': 1 for w in (F[f]['m']['ansatz'] or [[]])[0]}} for f, z in zip(faelle, grund)]
    ansatz = [[AN[f]['m'][w][0] for w in ('erster', 'zweiter') if AN[f]['m'].get(w)] for f in faelle]
    kette = [[w for w in (K[f].get('kette'), K[f].get('zweite')) if w] for f in faelle]
    ergebnis = {'faelle': len(faelle), 'ansatz': messen(mit, [a[0] for a in ansatz], ansatz), 'kette': messen(grund, [k[0] for k in kette], kette)}
    print(json.dumps(ergebnis, ensure_ascii=False, indent=1))
    with open(os.path.join(A, 'ergebnisse', 'fehlende-merkmale.json'), 'w', encoding='utf8', newline='\n') as f:
        json.dump(ergebnis, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main()
