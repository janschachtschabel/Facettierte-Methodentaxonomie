"""Lesen Sonnet und Haiku dasselbe? Übereinstimmung aller Merkmale zwischen zwei Sonnet-Lesungen und zwischen Sonnet und Haiku. Bericht evaluation/kettenfix/parameterlisten/UEBEREINSTIMMUNG.md.

  python scripts/kettenfix/vergleich/uebereinstimmung.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <ergebnis.json>

Ein nicht gesetztes Merkmal zählt bei Kappa als eigener Wert. Alles ohne Texte.
"""
import json
import os
import sys
from collections import Counter

from merkmale_messen import lies

# Sonnet, zweite Sonnet-Lesung (200 Fälle) oder None, Haiku (400 Entwicklungsfälle)
SAETZE = [('N.jsonl', None, 'D2.jsonl'), ('P1.jsonl', 'SP1.jsonl', 'HP1.jsonl'), ('P2.jsonl', 'SP2.jsonl', 'HP2.jsonl'), ('P3.jsonl', 'SP3.jsonl', 'HP3.jsonl'),
          ('sechs', None, 'HS6.jsonl'), ('sieben', None, 'HS7.jsonl'), ('M.jsonl', 'SM.jsonl', 'HM.jsonl')]


def wert(m, k):
    w = (m.get(k) or [None])[0]
    if isinstance(w, list):
        w = ' + '.join(sorted(w))
    return None if w in (None, '', 'keine-angabe') else w


def kappa(paare):
    """Cohens Kappa, None wenn beide Lesungen nur einen einzigen Wert kennen."""
    n, a, b = len(paare), Counter(x for x, _ in paare), Counter(y for _, y in paare)
    zufall = sum(a[x] * b[x] for x in a) / n ** 2
    return None if zufall == 1 else (sum(x == y for x, y in paare) / n - zufall) / (1 - zufall)


def vergleich(a, b, k):
    paare = [(wert(a[f]['m'], k), wert(b[f]['m'], k)) for f in sorted(set(a) & set(b))]
    beide = [x == y for x, y in paare if x is not None and y is not None]
    return {'faelle': len(paare), 'gesetzt_a': 100 * sum(x is not None for x, _ in paare) / len(paare), 'gesetzt_b': 100 * sum(y is not None for _, y in paare) / len(paare),
            'beide_gesetzt': len(beide), 'gleich_wenn_beide': 100 * sum(beide) / len(beide) if beide else None, 'kappa': kappa(paare)}


def main(ordner, sechs, sieben, ziel):
    pfade = {'sechs': (sechs,), 'sieben': (sieben,)}
    erg = {}
    for sonnet, zweite, haiku in SAETZE:
        s, h = lies(*pfade.get(sonnet, (ordner, sonnet))), lies(ordner, haiku)
        z = lies(ordner, zweite) if zweite else None
        for k in sorted({k for d in s.values() for k in d['m']}):
            erg[k] = {'sonnet_haiku': vergleich(s, h, k), **({'sonnet_sonnet': vergleich(s, z, k)} if z else {})}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    zahl = lambda x, n: '–' if x is None else f'{x:.{n}f}'.replace('.', ',')
    for k, x in sorted(erg.items(), key=lambda x: -(x[1]['sonnet_haiku']['kappa'] or 0)):
        h, s = x['sonnet_haiku'], x.get('sonnet_sonnet', {})
        print(f"| {k} | {zahl(s.get('kappa'), 2)} | {zahl(h['kappa'], 2)} | {zahl(h['gesetzt_a'], 0)} | {zahl(h['gesetzt_b'], 0)} | {zahl(h['gleich_wenn_beide'], 0)} |")


if __name__ == '__main__':
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
