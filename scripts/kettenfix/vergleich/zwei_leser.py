"""Zwei Lesungen derselben Merkmale zusammen: Ergänzen sich ein Sprachmodell und der Stundenleser bei der Kettenwahl?

  python scripts/kettenfix/vergleich/zwei_leser.py <Ordner der Tabellen> <vorhersagen.jsonl> [<weitere Seeds> …] [--gegen=<Ordner früherer Tabellen>] [--ansatz=<merkmale-uebrige.jsonl>]

Tabellen: kw-pf.json, kw-w.json und kw-s2.json, jeweils ohne die geprüfte Gruppe des Testsatzes gelernt (trainiere_werte.py). Jede Lesung zählt zur
Hälfte, der Stundenleser mit seinen Wahrscheinlichkeiten. Das Verhältnis wurde an den Entwicklungsfällen festgelegt, nicht hier.
Kennt die Tabelle den Ansatz, zählt GeistBERTs Lesung mit, Sonnets nur mit --ansatz; Haiku hat ihn am Testsatz nicht gelesen. --gegen misst dieselben
Lesungen auch mit den früheren Tabellen und nennt den Unterschied je Fall gepaart.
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


def vorhersage(v, merkmale):
    """Merkmale mit mehreren Werten tragen je nach Lauf alle Wahrscheinlichkeiten (p) statt der drei stärksten; die App zählt ab 0,01."""
    werte = lambda x: x['top3'] if 'top3' in x else [(w, p) for w, p in x['p'].items() if p >= 0.01]
    return {k: [x for x in werte(v[k]) if x[0] != 'keine-angabe'] for k in merkmale if v.get(k)}


def sonnet_ansatz(lesung):
    v = lesung['m'].get('ansatz')
    return {'ansatz': [(w, 1) for w in v[0]] if v else []}


def lade_tabellen(ordner):
    tabellen = {}
    for g, name in TABELLEN.items():
        with open(os.path.join(ordner, name), encoding='utf8') as f:
            tabellen[g] = json.load(f)
    return tabellen


def main(ordner, dateien, gegen=None, ansatz=None):
    fassungen = [lade_tabellen(x) for x in (ordner, gegen) if x]
    ansaetze = lies(ansatz) if ansatz else {}
    gold, sonnet, seeds = gold_faelle(), lies(E, 'llm', 'neun-merkmale-sonnet-zweifach.jsonl'), [lies(d) for d in dateien]
    faelle = [f for f in gold if f in sonnet and all(f in s for s in seeds)]

    def treffer(lesung, t=0):
        return [float(rangfolge(fassungen[t][gruppe(f)], lesung(f))[0][0] in gold[f]['ok']) for f in faelle]

    def mittel(je_seed, t=0):
        return [sum(z) / len(z) for z in zip(*(treffer(je_seed(s), t) for s in seeds))]

    def frueher(name, werte, rechne, *lesung):
        if gegen:
            alt = rechne(*lesung, 1)
            zeile(f'  {name}, frühere Tabelle', alt)
            for teil, drin in (('alle', lambda f: True), ('WLO', lambda f: f[0] != 's'), ('geschrieben', lambda f: f[0] == 's')):
                print(f'  Unterschied {teil}:', bereich([a - b for f, a, b in zip(faelle, werte, alt) if drin(f)]))

    def zeile(name, werte, basis=None):
        wlo = [x for f, x in zip(faelle, werte) if f[0] != 's']
        gegen = [f'gegen {n}: {bereich([a - b for a, b in zip(werte, w)])}' for n, w in (basis or {}).items()]
        print(f'{name}: alle {bereich(werte)}, WLO {bereich(wlo)}', *gegen, sep='; ')

    def modell(s):
        return lambda f: vorhersage(s[f], [*MERKMALE, 'ansatz'])

    print(len(faelle), 'Testfälle, passende Kette in % mit 95-%-Bereich')
    geistbert = mittel(modell)
    zeile('GeistBERT', geistbert)
    frueher('GeistBERT', geistbert, mittel, modell)
    for name, lesung in (('Haiku', lambda f: {k: [(v, 1)] for k, v in gold[f]['m'].items() if v}), ('Sonnet', lambda f: {**{k: [(sonnet[f]['m'][k][0], 1)] for k in MERKMALE}, **(sonnet_ansatz(ansaetze[f]) if f in ansaetze else {})})):
        allein = treffer(lesung)
        zeile(name, allein)
        frueher(name, allein, treffer, lesung)
        beide = lambda s: lambda f: halb(lesung(f), modell(s)(f))
        zusammen = mittel(beide)
        zeile(f'{name} und GeistBERT', zusammen, {name: allein, 'GeistBERT': geistbert})
        frueher(f'{name} und GeistBERT', zusammen, mittel, beide)


if __name__ == '__main__':
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    ordner, *dateien = [a for a in sys.argv[1:] if not a.startswith('--')] or sys.exit(__doc__)
    main(ordner, dateien, **schalter)
