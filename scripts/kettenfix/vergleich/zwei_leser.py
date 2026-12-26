"""Zwei Lesungen derselben Merkmale zusammen: Ergänzen sich ein Sprachmodell und der Stundenleser bei der Kettenwahl?

  python scripts/kettenfix/vergleich/zwei_leser.py <Ordner der Tabellen> <vorhersagen.jsonl> [<weitere Seeds> …]

Tabellen: kw-pf.json, kw-w.json und kw-s2.json, jeweils ohne die geprüfte Gruppe des Testsatzes gelernt (trainiere_werte.py). Jede Lesung zählt zur
Hälfte, der Stundenleser mit seinen Wahrscheinlichkeiten. Das Verhältnis wurde an den Entwicklungsfällen festgelegt, nicht hier.
"""
import json
import os
import sys

from merkmale_messen import E, gold_faelle, gruppe, lies
from verlust import MERKMALE, bereich, rangfolge

TABELLEN = {'pf': 'kw-pf.json', 'w': 'kw-w.json', 's': 'kw-s2.json'}


def halb(a, b):
    """Beide Lesungen je zur Hälfte; fehlt ein Merkmal in einer, zählt die andere ganz."""
    out = {}
    for k in {**a, **b}:
        anteil = 0.5 if k in a and k in b else 1
        out[k] = [(w, p * anteil) for lesung in (a, b) for w, p in lesung.get(k, [])]
    return out


def main(ordner, dateien):
    tabellen = {}
    for g, name in TABELLEN.items():
        with open(os.path.join(ordner, name), encoding='utf8') as f:
            tabellen[g] = json.load(f)
    gold, sonnet, seeds = gold_faelle(), lies(E, 'llm', 'neun-merkmale-sonnet-zweifach.jsonl'), [lies(d) for d in dateien]
    faelle = [f for f in gold if f in sonnet and all(f in s for s in seeds)]

    def treffer(lesung):
        return [float(rangfolge(tabellen[gruppe(f)], lesung(f))[0][0] in gold[f]['ok']) for f in faelle]

    def mittel(je_seed):
        return [sum(t) / len(t) for t in zip(*(treffer(je_seed(s)) for s in seeds))]

    def zeile(name, werte, basis=None):
        wlo = [x for f, x in zip(faelle, werte) if f[0] != 's']
        gegen = [f'gegen {n}: {bereich([a - b for a, b in zip(werte, w)])}' for n, w in (basis or {}).items()]
        print(f'{name}: alle {bereich(werte)}, WLO {bereich(wlo)}', *gegen, sep='; ')

    def modell(s):
        return lambda f: {k: s[f][k]['top3'] for k in MERKMALE}

    print(len(faelle), 'Testfälle, passende Kette in % mit 95-%-Bereich')
    geistbert = mittel(modell)
    zeile('GeistBERT', geistbert)
    for name, lesung in (('Haiku', lambda f: {k: [(v, 1)] for k, v in gold[f]['m'].items() if v}), ('Sonnet', lambda f: {k: [(sonnet[f]['m'][k][0], 1)] for k in MERKMALE})):
        allein = treffer(lesung)
        zeile(name, allein)
        zeile(f'{name} und GeistBERT', mittel(lambda s: lambda f: halb(lesung(f), modell(s)(f))), {name: allein, 'GeistBERT': geistbert})


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2:])
