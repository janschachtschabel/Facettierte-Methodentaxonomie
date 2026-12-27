"""Vergleicht zwei Trainingsvarianten an den schon vorhandenen Merkmalen, gepaart nach Fällen (Maß 1 in evaluation/kettenfix/setfit/AUFTRAG-GPU-ALLES.md).

  python scripts/kettenfix/vergleich/alte_merkmale.py <ziel.json> --daten=<daten.jsonl mit Etiketten> --merkmale=a,b <bezug-s42.jsonl>,<neu-s42.jsonl> [<bezug-s7.jsonl>,<neu-s7.jsonl> …]

Je Merkmal zählt die Trefferquote (bei mehreren Werten genau dieselbe Menge) über die Fälle mit Etikett, das Mittel gewichtet alle Merkmale gleich. Der 95-%-Bereich ist ein
Bootstrap über die Fälle, die Seeds werden gemittelt.
"""
import json
import random
import sys

from merkmale_ergaenzen import lies


def tabelle(gold, gelesen, merkmale):
    """Fall -> je Merkmal 1, 0 oder None (kein Etikett)."""
    def treffer(soll, ist):
        return None if soll is None else int(set(soll) == set(ist['werte']) if isinstance(soll, list) else soll == ist['wert'])
    return {f: [treffer(g.get(k), gelesen[f][k]) for k in merkmale] for f, g in gold.items()}


def vergleiche(gold, paare, merkmale, laeufe=2000):
    if not gold:
        raise ValueError('keine Etiketten zu den vorhergesagten Fällen')
    for seite in (s for p in paare for s in p):
        if fehlt := set(gold) - set(seite):
            raise ValueError(f'ohne Vorhersage: {sorted(fehlt)[:5]}')
    tafeln = [[tabelle(gold, s, merkmale) for s in p] for p in paare]
    faelle, n = sorted(gold), len(merkmale)
    # Je Fall und Merkmal: Etikett vorhanden, Treffer des Bezugs und der neuen Variante, über die Seeds gemittelt.
    zeilen = [[(0, 0, 0) if tafeln[0][0][f][k] is None else (1, *(sum(t[i][f][k] for t in tafeln) / len(tafeln) for i in (0, 1))) for k in range(n)] for f in faelle]

    def quoten(zug):
        aus = []
        for k in range(n):
            zahl = sum(z[k][0] for z in zug)
            aus.append([100 * sum(z[k][i] for z in zug) / zahl if zahl else 0 for i in (1, 2)])
        return aus

    def mittel(x):
        return sum(x) / len(x)
    zufall = random.Random(42)
    zuege = [quoten(zufall.choices(zeilen, k=len(zeilen))) for _ in range(laeufe)]

    def angabe(wert):
        q, b = quoten(zeilen), sorted(wert(z, 1) - wert(z, 0) for z in zuege)
        return {'bezug': round(wert(q, 0), 2), 'neu': round(wert(q, 1), 2),
                'abstand': [round(x, 2) for x in (wert(q, 1) - wert(q, 0), b[int(.025 * laeufe)], b[int(.975 * laeufe) - 1])]}
    return {'faelle': len(faelle), 'mittel': angabe(lambda q, i: mittel([x[i] for x in q])),
            'je_merkmal': {k: angabe(lambda q, i, j=j: q[j][i]) for j, k in enumerate(merkmale)}}


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    argv = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(argv) < 2 or set(schalter) != {'daten', 'merkmale'}:
        sys.exit(__doc__)
    laeufe = [[{z['fall']: z for z in lies(d)} for d in p.split(',')] for p in argv[1:]]
    etiketten = {z['fall']: z['labels'] for z in lies(schalter['daten']) if z['fall'] in laeufe[0][0]}
    ergebnis = vergleiche(etiketten, laeufe, schalter['merkmale'].split(','))
    with open(argv[0], 'w', encoding='utf8') as f:
        json.dump(ergebnis, f, ensure_ascii=False, indent=1)
    print('Mittel', ergebnis['mittel'])
    for k, x in sorted(ergebnis['je_merkmal'].items(), key=lambda t: t[1]['abstand'][0]):
        print(f'{k:20}', x)
