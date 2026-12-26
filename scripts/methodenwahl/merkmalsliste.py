"""Merkmalsliste für Methoden: Nutzen bei bekannten Werten und Übereinstimmung der Leser als eine Tabelle.

    python3 scripts/methodenwahl/merkmalsliste.py <kandidaten> <sechs> <lesungen> > tabelle.md

<lesungen>: Ordner mit M, SM, HM, D2, HP1 bis HP3, HS6, HS7 (evaluation/kettenfix/parameterlisten/lesungen, sobald alle in main sind).
Kappa: Ein fehlender Wert zählt als eigener Wert. Bei Listen zählt der erste Wert.
"""
import collections
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from trainiere import WURZEL, zeilen  # noqa: E402
from weitere_merkmale import NEUN, RAHMEN, ZWOELF, LESUNGEN, leser_laden  # noqa: E402

ORDNER = os.path.join(WURZEL, 'evaluation/methodenwahl/merkmale')
GEISTBERT = os.path.join(WURZEL, 'evaluation/kettenfix/setfit/vorhersagen-v5-geistbert-base-dev-basis-s42.jsonl')


def kappa(paare):
    n = len(paare)
    gleich = sum(a == b for a, b in paare) / n
    a, b = (collections.Counter(p[i] for p in paare) for i in (0, 1))
    zufall = sum(a[k] * b[k] for k in a) / n ** 2
    return None if zufall == 1 else (gleich - zufall) / (1 - zufall)


def vergleich(A, B):
    aus = {}
    for p in {q for m in A.values() for q in m['felder']} & {q for m in B.values() for q in m['felder']}:
        eins = lambda L, f: sorted(L[f]['m'].get(p, ['-']))[0]
        paare = [(eins(A, f), eins(B, f)) for f in A if f in B]
        aus[p] = kappa(paare) if paare else None
    return aus


def zahl(x, vorzeichen=False, stellen=1):
    if x is None:
        return '–'
    t = f'{abs(x):.{stellen}f}'.replace('.', ',')
    return ('−' if round(x, stellen) < 0 else '+' if vorzeichen and round(x, stellen) > 0 else '') + t


def hauptprogramm():
    kandidaten, sechs, les = sys.argv[1:4]
    d = lambda *n: [os.path.join(les if os.path.exists(os.path.join(les, x + '.jsonl')) else LESUNGEN, x + '.jsonl') for x in n]
    sonnet = leser_laden(d('N', 'P1', 'P2', 'P3', 'M') + [os.path.join(kandidaten, 'merkmalskandidaten.jsonl'), os.path.join(sechs, 'merkmale-uebrige.jsonl')])
    haiku = vergleich(leser_laden(d('D2', 'HP1', 'HP2', 'HP3', 'HS6', 'HS7', 'HM')), sonnet)
    zweite = vergleich(leser_laden(d('SP1', 'SP2', 'SP3', 'SM')), sonnet)
    geist = vergleich(leser_laden([GEISTBERT]), sonnet)
    e = json.load(open(os.path.join(ORDNER, 'bekannte-werte.json'), encoding='utf8'))
    k, g = e['klein']['werte'], e['gross']['werte']
    neu = [x['id'] for x in json.load(open(os.path.join(ORDNER, 'katalog-M.json'), encoding='utf8'))]

    def unterschied(w, name, spalte):
        x = w.get(name)
        if not x:
            return '–'
        m, lo, _ = x['unterschied'][spalte]
        return f'**{zahl(m, True)}**' if lo > 0 else zahl(m, True)

    print('| Merkmal | Stand | mit Angabe | Einzelmethode: allein | dazu | Großform: allein | dazu | zwei Sonnet-Lesungen | Sonnet und Haiku | Sonnet und GeistBERT |')
    print('|---|---|---:|---:|---:|---:|---:|---:|---:|---:|')
    for p in sorted(e['mit_angabe_prozent'], key=lambda p: -k['allein ' + p]['wert']['unter5'][0]):
        stand = 'Kette' if p in NEUN else 'Rahmen' if p in RAHMEN else 'gesetzt' if p in ZWOELF else 'neu' if p in neu else 'Katalog'
        print(f"| {p} | {stand} | {e['mit_angabe_prozent'][p]:.0f} % | {zahl(k['allein ' + p]['wert']['unter5'][0])} | {unterschied(k, 'dazu ' + p, 'unter5')} | "
              f"{zahl(g['allein ' + p]['wert']['unter3'][0])} | {unterschied(g, 'dazu ' + p, 'unter3')} | {zahl(zweite.get(p), stellen=2)} | {zahl(haiku.get(p), stellen=2)} | {zahl(geist.get(p), stellen=2)} |")


if __name__ == '__main__':
    hauptprogramm()
