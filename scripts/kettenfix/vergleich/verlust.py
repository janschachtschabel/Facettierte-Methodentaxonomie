"""Wo geht bei der Kettenwahl Vorhersagekraft verloren? Entwicklungsfälle (WLO, nicht im Testsatz): Tabelle mit GeistBERTs und
mit Sonnets Merkmalen gegen die direkte Kettenlesung, dazu Trefferquote nach Vorsprung der ersten Kette.

  python scripts/kettenfix/vergleich/verlust.py <tabelle.json> <vorhersagen.jsonl> <wlo-stellen.jsonl> <kette-getrennt.jsonl>

Die Tabelle muss ohne die Entwicklungsfälle gelernt sein (trainiere_werte.py --ohne-faelle). Die beiden letzten Dateien
enthalten nur Kennungen und Etiketten und liegen nicht im Repo (setfit/PROTOKOLL.md nennt Prüfsummen).
"""
import json
import random
import sys

MERKMALE = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf', 'zielart', 'handlung']


def rangfolge(tabelle, verteilung):
    """Ketten nach Summe der Gewichte und der Vorsprung der ersten; verteilung: Merkmal -> [(Wert, Wahrscheinlichkeit)]."""
    summen = list(tabelle['achsen'])
    for feld, werte in verteilung.items():
        for wert, p in werte:
            for i, g in enumerate(tabelle['gewichte'].get(f'{feld}={wert}', [])):
                summen[i] += p * g
    rang = sorted(range(len(summen)), key=lambda i: -summen[i])
    return [tabelle['ketten'][i] for i in rang], summen[rang[0]] - summen[rang[1]]


def bereich(werte, n=2000):
    """Mittel und 95-%-Bereich (Bootstrap) in Prozent."""
    rnd = random.Random(1)
    z = sorted(sum(rnd.choices(werte, k=len(werte))) / len(werte) for _ in range(n))
    return tuple(round(100 * x, 1) for x in (sum(werte) / len(werte), z[int(n * .025)], z[int(n * .975)]))


def main(tabelle, vorhersagen, stellen, getrennt):
    def lies(p):
        with open(p, encoding='utf8') as f:
            return {d['fall']: d for d in map(json.loads, f)}
    with open(tabelle, encoding='utf8') as f:
        T = json.load(f)
    V, W, S = lies(vorhersagen), lies(stellen), lies(getrennt)
    faelle = [f for f in V if f in S and f in W and W[f]['merkmale'].get('kette')]
    zeilen = []
    for f in faelle:
        m = W[f]['merkmale']
        ok = {m['kette'], *W[f]['kette_ok']}
        gb, vorsprung = rangfolge(T, {k: V[f][k]['top3'] for k in MERKMALE})
        so, _ = rangfolge(T, {k: [(m[k], 1)] for k in MERKMALE if m.get(k)})
        zeilen.append((vorsprung, gb[0] in ok, bool(ok & set(gb[:2])), bool(ok & set(gb[:3])), so[0] in ok, S[f]['kette'] in ok))
    print(len(zeilen), 'Fälle; Mittel und 95-%-Bereich in %')
    for i, name in ((1, 'GeistBERT-Merkmale, erste Kette'), (2, 'erste oder zweite'), (3, 'eine der ersten drei'), (4, 'Sonnet-Merkmale, erste Kette'), (5, 'Kette direkt gelesen')):
        print(f'{name}:', *bereich([z[i] for z in zeilen]))
    for name, teil in (('knapp (Vorsprung unter 1)', [z for z in zeilen if z[0] < 1]), ('klar', [z for z in zeilen if z[0] >= 1])):
        print(f'{name}: {len(teil)} Fälle,', *(round(100 * sum(z[i] for z in teil) / max(1, len(teil))) for i in (1, 2, 3)), '% (erste, erste zwei, erste drei)')


if __name__ == '__main__':
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    main(*sys.argv[1:])
