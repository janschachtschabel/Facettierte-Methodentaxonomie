"""Welche Kombination von Merkmalen sagt die Kette bei bekannten Werten am besten voraus? Alle Teilmengen, je Größe die beste.

  python scripts/kettenfix/vergleich/kombinationen.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <ergebnis.json> [weitere Merkmale, mit Komma]

Dateien wie bei parameter_messen.py. Gesucht wird an zwei Dritteln der Fälle (fünffach geprüft, höhere mittlere Log-Wahrscheinlichkeit gewinnt),
bestätigt am festen übrigen Drittel gegen die neun Merkmale. Elf Merkmale (2.047 Teilmengen) brauchen auf vier Kernen rund zwei Minuten.
"""
import itertools
import json
import os
import statistics
import sys

from merkmale_messen import FELDER
from parameter_messen import gewinn, kreuz, lade, pruefe
from parameterlisten import bestaetigung


def teilmengen(merkmale):
    return [s for k in range(1, len(merkmale) + 1) for s in itertools.combinations(merkmale, k)]


def beste_je_groesse(r):
    """r: (Merkmale, mittlere log2-Wahrscheinlichkeit, Anteil passend)."""
    return [max((x for x in r if len(x[0]) == k), key=lambda x: x[1]) for k in sorted({len(x[0]) for x in r})]


def _eine(a):
    wahl, s = a
    r = kreuz(wahl, list(s), 1)
    return s, statistics.fmean(x[0] for x in r), statistics.fmean(x[1] for x in r)


def main(ordner, sechs, sieben, ziel, weitere=''):
    from concurrent.futures import ProcessPoolExecutor
    faelle = lade(ordner, sechs, sieben)
    wahl, rest = [d for d in faelle if not bestaetigung(d['fall'])], [d for d in faelle if bestaetigung(d['fall'])]
    merkmale = FELDER + [x for x in weitere.split(',') if x]
    with ProcessPoolExecutor() as pool:
        r = list(pool.map(_eine, ((wahl, s) for s in teilmengen(merkmale)), chunksize=8))
    neun = pruefe(wahl, rest, FELDER)
    erg = {'faelle': [len(wahl), len(rest)], 'neun_bestaetigung': 100 * statistics.fmean(x[1] for x in neun), 'je_groesse': []}
    for s, log2, passend in beste_je_groesse(r):
        f = pruefe(wahl, rest, list(s))
        erg['je_groesse'].append({'merkmale': s, 'auswahl': {'log2': log2, 'passend': 100 * passend}, 'bestaetigung_passend': 100 * statistics.fmean(x[1] for x in f), 'gegen_neun': gewinn(f, neun)})
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    for x in erg['je_groesse']:
        print(len(x['merkmale']), ', '.join(x['merkmale']), f"| Auswahl {x['auswahl']['passend']:.1f} | Bestätigung {x['bestaetigung_passend']:.1f}, gegen neun %+.1f (%+.1f bis %+.1f)" % tuple(x['gegen_neun']['passend']))


if __name__ == '__main__':
    if len(sys.argv) not in (5, 6):
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:5]), *sys.argv[5:])
