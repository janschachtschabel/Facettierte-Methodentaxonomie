"""Hilft der vom Sprachmodell genannte Ansatz, wenn zwei Ketten fast gleichauf liegen? 400 WLO-Fälle, Maßstab ist die Kettenlesung von Opus.

  python scripts/kettenfix/vergleich/ansatz_knapp.py <Ordner der Kettenlesungen> <Ordner der Ansatzlesungen> <GeistBERT-Vorhersagen der dev-Fälle> <Kettentabelle ohne die dev-Fälle> <ergebnis.json>

Vor dem Rechnen festgelegt: Knapp heißt wie in der App ein Vorsprung unter 1 (KNAPPER_VORSPRUNG). Nur dann entscheidet eine Stichwahl zwischen der ersten und zweiten Kette:
Vorsprung + g * log(P(Ansatz | erste) / P(Ansatz | zweite)). Die Häufigkeiten stammen aus den 2.118 übrigen Fällen (plus 1 je Ansatz), g wird dort an den knappen Fällen gelernt,
mit den Ansätzen aus der Lesung von Opus. Weil ein gelesener Ansatz unsicherer ist, zählt zum Vergleich auch g/2. Übernommen wird die Stichwahl nur, wenn sie an allen 400 Fällen
bei beiden Sprachmodellen gesichert gewinnt (95-%-Bereich über 0).
"""
import json
import math
import os
import sys
from collections import Counter, defaultdict

from ansatz_messen import wahlen
from merkmale_messen import FELDER, lies
from verlust import bereich, rangfolge

KNAPP = 1
ANSAETZE = 45  # 44 Familien und „keiner“


def fest(d):
    return {k: [(d['m'][k][0], 1.0)] for k in FELDER if d['m'].get(k)}


def geistbert(d):
    return {k: [(w, p) for w, p in d[k]['top3'] if w != 'keine-angabe'] for k in FELDER if k in d}


def haelftig(a, b):
    """Wie in der App: beide Lesungen je zur Hälfte; fehlt ein Merkmal in einer, zählt die andere ganz."""
    return {k: [(w, p * (0.5 if k in a and k in b else 1)) for x in (a, b) for w, p in x.get(k, [])] for k in {**a, **b}}


def naehe(zahlen, kette, ansaetze):
    """log P(Ansatz | Kette), über die genannten Ansätze gemittelt."""
    z = zahlen[kette]
    return sum(math.log((z[a] + 1) / (sum(z.values()) + ANSAETZE)) for a in ansaetze) / len(ansaetze)


def gewicht_lernen(paare):
    """g aus (Vorsprung, Nähe-Unterschied, erste ist richtig) mit größter Wahrscheinlichkeit, Raster 0 bis 3."""
    verlust = lambda g: sum(math.log1p(math.exp(-(1 if y else -1) * (v + g * n))) for v, n, y in paare)
    return min((i / 20 for i in range(61)), key=verlust)


def main(ordner, ansatzordner, vorhersagen, tabelle, ziel):
    K, N, A = lies(ordner, 'K.jsonl'), lies(ordner, 'N.jsonl'), lies(ansatzordner, 'A.jsonl')
    gb, haiku = lies(vorhersagen), lies(ordner, 'D2.jsonl')
    direkt = {'Haiku': lies(ansatzordner, 'AH.jsonl'), 'Sonnet': lies(ansatzordner, 'AS.jsonl')}
    with open(tabelle, encoding='utf8') as f:
        T = json.load(f)
    dev = sorted(set(direkt['Haiku']) & set(direkt['Sonnet']) & set(gb) & set(haiku) & set(K) & set(A))
    lern = [f for f in K if f in A and f in N and f not in set(dev)]
    ok = lambda f: {K[f]['kette'], K[f].get('zweite')} - {'', None}
    zahlen = defaultdict(Counter)
    for f in lern:
        zahlen[K[f]['kette']][wahlen(A[f])[0]] += 1
    paare = []
    for f in lern:
        rang, v = rangfolge(T, fest(N[f]))
        if v < KNAPP and K[f]['kette'] in rang[:2]:
            # Der Fall selbst zählt bei den Häufigkeiten nicht mit.
            zahlen[K[f]['kette']][wahlen(A[f])[0]] -= 1
            n = naehe(zahlen, rang[0], wahlen(A[f])[:1]) - naehe(zahlen, rang[1], wahlen(A[f])[:1])
            zahlen[K[f]['kette']][wahlen(A[f])[0]] += 1
            paare.append((v, n, rang[0] == K[f]['kette']))
    g = gewicht_lernen(paare)
    erg = {'faelle': len(dev), 'lernfaelle': len(lern), 'knappe_lernfaelle': len(paare), 'g': g, 'leser': {}}
    leser = {'GeistBERT': (lambda f: geistbert(gb[f]), None), 'Haiku und GeistBERT': (lambda f: haelftig(fest(haiku[f]), geistbert(gb[f])), 'Haiku'),
             'Sonnet und GeistBERT': (lambda f: haelftig(fest(N[f]), geistbert(gb[f])), 'Sonnet')}
    for name, (lese, llm) in leser.items():
        quellen = {'Ansatz bekannt (Opus)': A, **({f'Ansatz von {llm} genannt': direkt[llm]} if llm else {})}
        r = {f: rangfolge(T, lese(f)) for f in dev}
        knapp = [f for f in dev if r[f][1] < KNAPP]
        ohne = {f: int(r[f][0][0] in ok(f)) for f in dev}
        x = {'passend': bereich(list(ohne.values())), 'knapp': len(knapp), 'knapp_passend': bereich([ohne[f] for f in knapp]),
             'knapp_eine_von_zwei': bereich([int(bool(set(r[f][0][:2]) & ok(f))) for f in knapp]), 'stichwahl': {}}
        for q, d in quellen.items():
            for teil, gg in (('g', g), ('g/2', g / 2)):
                neu, wechsel = dict(ohne), 0
                for f in knapp:
                    (a, b), v = r[f][0][:2], r[f][1]
                    if v + gg * (naehe(zahlen, a, wahlen(d[f])) - naehe(zahlen, b, wahlen(d[f]))) < 0:
                        neu[f], wechsel = int(b in ok(f)), wechsel + 1
                x['stichwahl'][f'{q}, {teil}'] = {'gewechselt': wechsel, 'passend': bereich(list(neu.values()))[0], 'gewinn_alle': bereich([neu[f] - ohne[f] for f in dev]),
                                                 'gewinn_knapp': bereich([neu[f] - ohne[f] for f in knapp])}
        erg['leser'][name] = x
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(json.dumps(erg, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    main(*map(os.path.abspath, sys.argv[1:]))
