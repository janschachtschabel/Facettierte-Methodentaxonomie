"""Alle Merkmale mit Schrumpfung oder eine Auswahl? Vergleich bei bekannten Werten, Verfahren und Dateien wie parameter_messen.py und rahmen_messen.py.

  python scripts/kettenfix/vergleich/voller_satz.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <fach.jsonl> <wlo-stellen.jsonl> <rahmen.jsonl> <ergebnis.json>

Sätze: die neun heutigen, die neun mit den neun bestätigten, die neun mit den zwölf gesetzten, alle, alle mit Rahmen (Fach, Stufe, Schulform, Jahrgang, Zeit).
Die Schrumpfung (C der logistischen Regression, kleiner heißt stärker) wird je Satz am Auswahlteil fünffach gewählt, geprüft wird am festen Bestätigungsteil und,
mit derselben Wahl, fünffach über alle Fälle. Ein schwaches Merkmal bleibt so im Satz und zählt nur weniger.
"""
import json
import os
import random
import sys

from merkmale_messen import FELDER, lies
from parameter_messen import SECHS, SIEBEN, bereich, gewinn, lade, werte, zeile
from parameterlisten import bestaetigung, katalog
from rahmen_messen import BESTAETIGT, NOCHMAL, ergaenze

C = [0.03, 0.1, 0.2, 0.3, 0.5, 1.0]
RAHMEN = ['fach', 'fachbereich', 'bildungsstufe', 'schulform', 'jahrgang', 'zeit']


def pruefe(lern, pruef, felder, c):
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    dv = DictVectorizer()
    m = LogisticRegression(C=c, max_iter=600, tol=1e-3).fit(dv.fit_transform([zeile(d, felder) for d in lern]), [d['kette'] for d in lern])
    return [werte(d, dict(zip(m.classes_, p))) for d, p in zip(pruef, m.predict_proba(dv.transform([zeile(d, felder) for d in pruef])))]


def kreuz(faelle, felder, c, mischungen=3):
    summe = [[0.0, 0.0] for _ in faelle]
    for seed in range(mischungen):
        ix = list(range(len(faelle)))
        random.Random(seed).shuffle(ix)
        for i in range(5):
            weg = set(ix[i::5])
            for j, r in zip(ix[i::5], pruefe([faelle[j] for j in ix if j not in weg], [faelle[j] for j in ix[i::5]], felder, c)):
                summe[j][0] += r[0] / mischungen
                summe[j][1] += r[1] / mischungen
    return [tuple(s) for s in summe]


def lauf(faelle, felder):
    wahl, rest = [d for d in faelle if not bestaetigung(d['fall'])], [d for d in faelle if bestaetigung(d['fall'])]
    guete = {c: bereich([x[0] for x in kreuz(wahl, felder, c, 1)])[0] for c in C}
    c = max(guete, key=guete.get)
    return c, pruefe(wahl, rest, felder, c), kreuz(faelle, felder, c)


def main(ordner, sechs, sieben, fach, wlo, rahmen, ziel):
    from concurrent.futures import ProcessPoolExecutor
    faelle = lade(ordner, sechs, sieben)
    ergaenze(faelle, lies(fach), lies(wlo), lies(rahmen))
    alle = [*FELDER, *SECHS, *SIEBEN, *(x['id'] for x in katalog()['kandidaten'])]
    saetze = {'neun': FELDER, 'neun bestätigte dazu': [*FELDER, *BESTAETIGT], 'zwölf gesetzte dazu': [*FELDER, *BESTAETIGT, *NOCHMAL], 'alle': alle, 'alle mit Rahmen': [*alle, *RAHMEN]}
    with ProcessPoolExecutor() as pool:
        r = dict(zip(saetze, pool.map(lauf, [faelle] * len(saetze), saetze.values())))
    erg = {'faelle': len(faelle), 'bestaetigung': len(r['neun'][1]), 'saetze': {}, 'vergleiche': {}}
    for n, (c, b, k) in r.items():
        erg['saetze'][n] = {'merkmale': len(saetze[n]), 'C': c, 'bestaetigung_passend': [100 * x for x in bereich([y[1] for y in b])], 'alle_faelle_passend': [100 * x for x in bereich([y[1] for y in k])]}
        for m in list(r)[:list(r).index(n)]:
            erg['vergleiche'][f'{n} gegen {m}'] = {'bestaetigung': gewinn(b, r[m][1]), 'alle_faelle': gewinn(k, r[m][2])}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    s = lambda w, f='.1f': f'{w[0]:{f}} ({w[1]:{f}} bis {w[2]:{f}})'
    for n, x in erg['saetze'].items():
        print(f"{n:24} {x['merkmale']:3} Merkmale, C {x['C']}, Bestätigung {s(x['bestaetigung_passend'])}, alle Fälle {s(x['alle_faelle_passend'])}")
    for n, x in erg['vergleiche'].items():
        print(f'{n:48}', '; '.join(f"{t} passend {s(x[t]['passend'], '+.1f')}, log2 {s(x[t]['log2'], '+.3f')}" for t in x))


if __name__ == '__main__':
    if len(sys.argv) != 8:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
