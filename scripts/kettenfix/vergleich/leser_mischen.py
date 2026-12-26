"""Je Merkmal: GeistBERT, Sprachmodell und Wortmuster einzeln und gemischt, gemessen an einer eigenen Lesung von Opus.

  python scripts/kettenfix/vergleich/leser_mischen.py <maßstab.jsonl> <tabelle.json> <kette.jsonl> <ergebnis.json> <name=lesung.jsonl> …

Maßstab und Lesungen eines Sprachmodells tragen je Fall m = {Merkmal: [Wert, Grundlage]}, Wortmuster m = {Merkmal: [[Wert, Wahrscheinlichkeit], …]},
GeistBERT je Merkmal top3 mit Wahrscheinlichkeiten. Die Tabelle (trainiere_werte.py) muss ohne diese Fälle gelernt sein; kette.jsonl nennt je Fall kette und zweite.
Mischgewichte in Schritten von 0,25 nach Log-Wahrscheinlichkeit, fünffach geprüft. Ein Boden von 2 % hält falsche feste Werte endlich.
"""
import itertools
import json
import math
import random
import sys

from merkmale_messen import FELDER, lies
from verlust import bereich, rangfolge

BODEN, WERTE = 0.02, 10


def raster(n, schritt=4):
    """Alle Gewichte in Schritten von 1/schritt, die zusammen eins ergeben."""
    return [tuple(x / schritt for x in g) for g in itertools.product(range(schritt + 1), repeat=n) if sum(g) == schritt]


def gemischt(lesungen, gewichte):
    out = {}
    for p, g in zip(lesungen, gewichte):
        for w, x in p.items():
            out[w] = out.get(w, 0) + g * x
    return out


def log2(p, wert):
    return math.log2((1 - BODEN) * p.get(wert, 0) + BODEN / WERTE)


def waehle(faelle, gitter):
    """Gewichte mit der höchsten Log-Wahrscheinlichkeit; bei Gleichstand die ausgewogensten. faelle: [(Lesungen, wahrer Wert)]."""
    return max(gitter, key=lambda g: (round(sum(log2(gemischt(l, g), w) for l, w in faelle), 6), -max(g)))


def verteilung(d, k):
    if 'm' in d:
        w = d['m'].get(k)
        return {} if not w else dict(w) if isinstance(w[0], list) else {w[0]: 1.0}
    return dict(d[k]['top3']) if k in d else {}


def main(massstab, tabelle, kette, ziel, *leser):
    O, K = lies(massstab), lies(kette)
    with open(tabelle, encoding='utf8') as f:
        T = json.load(f)
    namen = [x.split('=', 1)[0] for x in leser]
    L = [lies(x.split('=', 1)[1]) for x in leser]
    faelle = [f for f in sorted(O) if f in K and all(f in x for x in L)]
    random.Random(0).shuffle(faelle)
    teile = {n: s for r in range(1, len(namen) + 1) for s in itertools.combinations(range(len(namen)), r) for n in ['+'.join(namen[i] for i in s)]}
    gelesen = {n: {f: {} for f in faelle} for n in [*teile, *(f'{n} (gleich)' for n, s in teile.items() if len(s) > 1)]}
    erg = {'faelle': len(faelle), 'merkmale': {}, 'kette': {}}
    for k in FELDER:
        paare = {f: ([verteilung(x[f], k) for x in L], O[f]['m'][k][0]) for f in faelle}
        zeile = {}
        for n, s in teile.items():
            wahl = {f: ([paare[f][0][i] for i in s], paare[f][1]) for f in faelle}
            for i in range(5):
                halt = faelle[i::5]
                g = waehle([wahl[f] for f in faelle if f not in set(halt)], raster(len(s)))
                for f in halt:
                    gelesen[n][f][k] = gemischt(wahl[f][0], g)
            zeile[n] = {'gewichte': dict(zip((namen[i] for i in s), waehle(list(wahl.values()), raster(len(s)))))}
            if len(s) > 1:
                for f in faelle:
                    gelesen[f'{n} (gleich)'][f][k] = gemischt(wahl[f][0], [1 / len(s)] * len(s))
        for n, g in gelesen.items():
            treffer = [float(max(g[f][k], key=g[f][k].get, default=None) == paare[f][1]) for f in faelle]
            zeile.setdefault(n, {}).update(gleich=bereich(treffer), log2=sum(log2(g[f][k], paare[f][1]) for f in faelle) / len(faelle))
        erg['merkmale'][k] = zeile
    ok = {f: {K[f]['kette'], K[f].get('zweite')} for f in faelle}
    for n, g in [*gelesen.items(), ('Maßstab', {f: {k: verteilung(O[f], k) for k in FELDER} for f in faelle})]:
        erg['kette'][n] = bereich([float(rangfolge(T, {k: p.items() for k, p in g[f].items()})[0][0] in ok[f]) for f in faelle])
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(len(faelle), 'Fälle; gleich wie der Maßstab in %, Log-Wahrscheinlichkeit, Gewichte')
    for k, z in erg['merkmale'].items():
        for n, x in z.items():
            print(f"{k:18} {n:34} {x['gleich'][0]:5.1f}  {x['log2']:+.3f}  {x.get('gewichte', '')}")
    for n, x in erg['kette'].items():
        print('Kette', n, *x)


if __name__ == '__main__':
    if len(sys.argv) < 6:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*sys.argv[1:])
