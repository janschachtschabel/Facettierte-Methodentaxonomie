"""Auswertung der Fehleranalyse zur Kettenwahl (evaluation/kettenfix/fehleranalyse, Auftrag dort).

  python scripts/kettenfix/vergleich/fehleranalyse.py urteile
  python scripts/kettenfix/vergleich/fehleranalyse.py phasen
  python scripts/kettenfix/vergleich/fehleranalyse.py merkmale <tabelle.json> <vorhersagen.jsonl> <wlo-stellen.jsonl> <kette-getrennt.jsonl>

urteile: Blindurteil über die Kette der Tabelle und die direkt gelesene. merkmale: Was bringt eine zweite, von der Kette getrennte Lesung der neun
Merkmale, und was geschieht, wenn nicht genannte Merkmale wegfallen? Eingaben wie bei verlust.py. phasen: Ändert sich die gelesene Kette, wenn
dieselbe Stunde in weniger Phasen steht (z), öfter als bei einer zweiten Lesung (u)?
"""
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

from verlust import MERKMALE, bereich, rangfolge

ORDNER = Path(__file__).resolve().parents[3] / 'evaluation/kettenfix/fehleranalyse'


def lies(pfad):
    with open(pfad, encoding='utf8') as f:
        return [json.loads(z) for z in f]


def seiten(urteil, paar, schluessel):
    """Urteil über A und B zurück auf die direkt gelesene Kette und die der Tabelle."""
    direkt, tabelle = ('A', 'B') if paar['A'] == schluessel['direkt'] else ('B', 'A')
    besser = {direkt: 'direkt', tabelle: 'tabelle'}.get(urteil['besser'], 'gleich')
    return {'direkt': urteil[direkt], 'tabelle': urteil[tabelle], 'besser': besser, 'grund': urteil['grund']}


def urteile():
    paare = {d['fall']: d for d in lies(ORDNER / 'paare.jsonl')}
    schluessel = {d['fall']: d for d in lies(ORDNER / 'schluessel.jsonl')}
    je_fall = defaultdict(list)
    for u in lies(ORDNER / 'urteile-teil.jsonl'):
        je_fall[u['fall']].append(seiten(u, paare[u['fall']], schluessel[u['fall']]))
    doppelt = [v for v in je_fall.values() if len(v) == 2]
    print('zweimal beurteilt:', len(doppelt), 'gleiche Wahl:', sum(a['besser'] == b['besser'] for a, b in doppelt))
    for gruppe in sorted({s['gruppe'] for s in schluessel.values()}):
        f = [v for k, v in je_fall.items() if schluessel[k]['gruppe'] == gruppe]
        alle = [u for v in f for u in v]
        print(f'{gruppe}: {len(f)} Fälle; in jeder Lesung mindestens vertretbar: direkt', sum(all(u['direkt'] for u in v) for v in f), 'Tabelle',
              sum(all(u['tabelle'] for u in v) for v in f), '; besser:', dict(Counter(u['besser'] for u in alle)), '; Grund:', Counter(u['grund'] for u in alle).most_common(3))


def phasen():
    faelle = lies(ORDNER / 'phasen.jsonl')

    def gleich(paare):
        return bereich([sum(d[a]['kette'] == d[b]['kette'] for a, b in paare) / len(paare) for d in faelle])

    print(len(faelle), 'Abläufe, Phasen vorher und nachher:', *(round(sum(d[k] for d in faelle) / len(faelle), 1) for k in ('phasen_vorher', 'phasen_nachher')))
    print('gleiche Kette, zweimal alle Phasen:', gleich([('u1', 'u2')]))
    print('gleiche Kette, zweimal zusammengefasst:', gleich([('z1', 'z2')]))
    print('gleiche Kette, alle Phasen gegen zusammengefasst:', gleich([(u, z) for u in ('u1', 'u2') for z in ('z1', 'z2')]))
    fest = [d for d in faelle if d['u1']['kette'] == d['u2']['kette'] and d['z1']['kette'] == d['z2']['kette']]
    print('in beiden Fassungen stabil gelesen:', len(fest), 'davon andere Kette:', sum(d['u1']['kette'] != d['z1']['kette'] for d in fest))


def merkmale(tabelle, vorhersagen, stellen, getrennt):
    with open(tabelle, encoding='utf8') as f:
        T = json.load(f)
    V, W, S = ({d['fall']: d for d in lies(p)} for p in (vorhersagen, stellen, getrennt))
    G = {d['fall']: d['m'] for d in lies(ORDNER / 'grundlage-entwicklung-teil.jsonl')}
    faelle = [f for f in V if f in G and f in W and W[f]['merkmale'].get('kette')]
    ok = {f: {W[f]['merkmale']['kette'], *W[f]['kette_ok']} for f in faelle}

    def treffer(lesung):
        return [rangfolge(T, lesung(f))[0][0] in ok[f] for f in faelle]

    def differenz(a, b):
        return bereich([int(x) - int(y) for x, y in zip(a, b)])

    geistbert = treffer(lambda f: {k: V[f][k]['top3'] for k in MERKMALE})
    neu = treffer(lambda f: {k: [(G[f][k][0], 1)] for k in MERKMALE})
    direkt = [S[f]['kette'] in ok[f] for f in faelle]
    print(len(faelle), 'Fälle, passende Kette in % mit 95-%-Bereich')
    print('GeistBERT:', bereich(geistbert))
    print('Sonnet, mit der Kette zusammen gelesen:', bereich(treffer(lambda f: {k: [(W[f]['merkmale'][k], 1)] for k in MERKMALE if W[f]['merkmale'].get(k)})))
    print('Sonnet, getrennt gelesen:', bereich(neu), 'minus GeistBERT', differenz(neu, geistbert))
    print('Kette direkt gelesen:', bereich(direkt), 'minus getrennte Merkmale', differenz(direkt, neu))
    ohne = treffer(lambda f: {k: V[f][k]['top3'] for k in MERKMALE if not (k == 'sozialform' and G[f][k][1] == 0)})
    print('GeistBERT ohne nicht genannte Sozialform, Änderung:', differenz(ohne, geistbert))
    ohne = treffer(lambda f: {k: V[f][k]['top3'] for k in MERKMALE if G[f][k][1] != 0})
    print('GeistBERT ohne alle nicht genannten Merkmale, Änderung:', differenz(ohne, geistbert))
    print('Merkmal: Anteil genannt / erschlossen / nicht genannt; Übereinstimmung GeistBERT mit Sonnet in derselben Reihenfolge')
    for k in MERKMALE:
        teile = [[f for f in faelle if G[f][k][1] == g] for g in (2, 1, 0)]
        print(k, *(round(100 * len(t) / len(faelle)) for t in teile), '|', *(round(100 * sum(V[f][k]['wert'] == G[f][k][0] for f in t) / len(t)) if t else '-' for t in teile))


if __name__ == '__main__':
    if sys.argv[1:] == ['urteile']:
        urteile()
    elif sys.argv[1:] == ['phasen']:
        phasen()
    elif len(sys.argv) == 6 and sys.argv[1] == 'merkmale':
        merkmale(*sys.argv[2:])
    else:
        sys.exit(__doc__)
