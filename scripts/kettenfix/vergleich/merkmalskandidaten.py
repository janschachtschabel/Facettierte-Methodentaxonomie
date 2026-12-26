"""Verbessert ein weiteres Merkmal die Kettenwahl? Kreuzprüfung der Gewichtstabelle mit und ohne Kandidat, ohne Testfälle.

  python scripts/kettenfix/vergleich/merkmalskandidaten.py <Ordner der Etiketten> <Ordner der Trainingslesung>

Etiketten: wlo-stellen.jsonl (Merkmale der WLO-Stunden). Trainingslesung: merkmalskandidaten.jsonl (Auftrag:
llm/merkmalskandidaten-AUFTRAG.md) und kette-getrennt.jsonl (Kette der WLO-Stunden aus einem eigenen Aufruf, damit Merkmale
und Kette nicht aus derselben Antwort stammen). Beides ohne Texte, nicht im Repo. Fünffach geprüft, drei Mischungen; der Bereich ist ein
gepaarter 95-%-Bootstrap über die Fälle. Braucht scikit-learn und numpy.
"""
import json
import os
import random
import sys

from merkmale_messen import E, FELDER, hart, lies

NEU = ['reihenfolge', 'sicherung', 'zusammenarbeit', 'problemstruktur', 'beurteilung', 'entscheidungsrecht', 'anlass']


def merkmale(fall, zusatz=(), ohne=()):
    """Tabellenmerkmale eines Falls; ein Kandidat ohne Angabe im Text zählt nicht."""
    o = {k: v for k, v in hart(fall['m']).items() if k.split('=')[0] not in ohne}
    for x in zusatz:
        wert = fall['neu'][x][0]
        if wert != 'keine-angabe':
            o[f'{x}={wert}'] = 1.0
    return o


def passend(faelle, zusatz=(), ohne=(), mischungen=3):
    """Je Fall der Anteil der Mischungen, in denen die Tabelle eine passende Kette wählt."""
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    x = [merkmale(d, zusatz, ohne) for d in faelle]
    r = [0.0] * len(faelle)
    for seed in range(mischungen):
        ix = list(range(len(faelle)))
        random.Random(seed).shuffle(ix)
        for i in range(5):
            pruef = ix[i::5]
            lern = sorted(set(ix) - set(pruef))
            dv = DictVectorizer()
            m = LogisticRegression(C=1, max_iter=400, tol=1e-3).fit(dv.fit_transform([x[j] for j in lern]), [faelle[j]['kette'] for j in lern])
            for j, k in zip(pruef, m.predict(dv.transform([x[j] for j in pruef]))):
                r[j] += (k in faelle[j]['ok']) / mischungen
    return r


def main(etiketten, lesung):
    import numpy as np
    neu, kette = lies(lesung, 'merkmalskandidaten.jsonl'), lies(lesung, 'kette-getrennt.jsonl')
    test = set(lies(E, 'setfit', 'vorhersagen-v5-geistbert-base-voll-s42.jsonl'))
    if test & set(neu):
        raise SystemExit('Testfälle in der Trainingslesung')
    stellen = lies(etiketten, 'wlo-stellen.jsonl')
    faelle = [{'m': stellen[f]['merkmale'], 'neu': neu[f]['m'], 'kette': d['kette'], 'ok': {d['kette'], d['zweite']}}
              for f, d in kette.items() if f in stellen and stellen[f]['merkmale'].get('kette')]
    basis = np.array(passend(faelle))
    print(f'{len(faelle)} WLO-Fälle, passende Kette mit den neun Merkmalen {100 * basis.mean():.1f} %')
    rng = np.random.default_rng(1)
    for name, zusatz, ohne in [*((f'+ {x}', (x,), ()) for x in NEU), ('+ alle sieben', NEU, ()), *((f'− {x}', (), (x,)) for x in FELDER)]:
        d = np.array(passend(faelle, zusatz, ohne)) - basis
        b = [rng.choice(d, len(d)).mean() * 100 for _ in range(2000)]
        print(f'{name:22} {100 * d.mean():+.1f} ({np.percentile(b, 2.5):+.1f} bis {np.percentile(b, 97.5):+.1f})')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:3]))
