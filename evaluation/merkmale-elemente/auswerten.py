"""Prüft Lesungen der Elemente und zählt, was die Merkmale leisten.

Aufruf: python3 auswerten.py pruefen BLOCK DATEI [ELEMENTLISTE]
        python3 auswerten.py merkmale DATEI ... [--zweit DATEI ...]
Antwortformat je Zeile: {"fall": Element, "m": {Merkmal: [Wert | "+Wert" | "-Wert", ...]}}
"""
import collections, json, math, sys
from pathlib import Path

HIER = Path(__file__).parent
FOLGEN = {'handlungsfolge'}  # Reihenfolgen: ein Schritt darf wiederkehren
STUFE = {'+': .5, '-': -.5}


def zeilen(pfad):
    return [json.loads(z) for z in Path(pfad).read_text().split('\n') if z.strip()]


def fehler(zeile, erlaubt):
    """Verstöße einer Zeile gegen Merkmale und Werte des Auftrags."""
    aus = [f'fehlt: {k}' for k in erlaubt if k not in zeile['m']]
    for k, werte in zeile['m'].items():
        if k not in erlaubt:
            aus.append(f'unbekanntes Merkmal: {k}')
        elif not isinstance(werte, list):
            aus.append(f'{k}: keine Liste')
        else:
            blank = [w.lstrip('+-') for w in werte]
            aus += [f'{k}: unbekannter Wert {w}' for w in blank if w not in erlaubt[k]]
            if k not in FOLGEN and len(set(blank)) < len(blank):
                aus.append(f'{k}: Wert doppelt')
    return aus


def kern(werte):
    return frozenset(w for w in werte if w[0] not in '+-')


def kappa(a, b):
    """Cohens Kappa über die Kernmengen, eine leere Menge zählt als eigene Antwort."""
    if not a:
        return None
    gleich = sum(x == y for x, y in zip(a, b)) / len(a)
    ha, hb = collections.Counter(a), collections.Counter(b)
    zufall = sum(ha[x] * hb[x] for x in ha) / len(a) ** 2
    return 1.0 if zufall == 1 else (gleich - zufall) / (1 - zufall)


def stufen(antwort, werte):
    """Je Wert 1 für Kern, 0,5 für möglich, 0 für nicht genannt, -0,5 für unpassend."""
    zahl = {w.lstrip('+-'): STUFE.get(w[0], 1.) for w in antwort}
    return [zahl.get(w, 0.) for w in werte]


def wertmass(paare, werte):
    """Übereinstimmung je Wert mit Abstufung, um den Zufall bereinigt (1 = gleich, 0 = wie zufällig zugeordnet).

    Strenge Kappa-Werte zählen ein zusätzliches Nebenkreuz als ganzen Fehler. Für den Vergleich von Elementen zählt der Abstand."""
    a = [stufen(x, werte) for x, _ in paare]
    b = [stufen(y, werte) for _, y in paare]
    n = len(paare)
    ist = sum((x - y) ** 2 for za, zb in zip(a, b) for x, y in zip(za, zb)) / n
    zufall = sum((za[i] - zb[i]) ** 2 for i in range(len(werte)) for za in a for zb in b) / n ** 2
    return None if zufall == 0 else 1 - ist / zufall


def trennschaerfe(mengen):
    """Entropie der Kernmengen in Bit: 0 heißt, alle Elemente sind gleich."""
    n = len(mengen)
    return -sum(c / n * math.log2(c / n) for c in collections.Counter(mengen).values())


def lies(pfade):
    aus = collections.defaultdict(dict)
    for p in pfade:
        for z in zeilen(p):
            aus[z['fall']].update(z['m'])
    return aus


def merkmale(erste, zweite):
    katalog = json.loads((HIER / 'katalog.json').read_text())['merkmale']
    print('| Merkmal | Elemente | legt sich fest | Trennschärfe (Bit) | häufigster Kern | Kappa | Werte gleich |\n|---|---:|---:|---:|---|---:|---:|')
    for m in katalog:
        ids = [e for e in erste if m['id'] in erste[e]]
        if not ids:
            continue
        mengen = [kern(erste[e][m['id']]) for e in ids]
        fest = [x for x in mengen if x]
        haeufig = collections.Counter(w for x in fest for w in x).most_common(1)
        roh = [(erste[e][m['id']], zweite[e][m['id']]) for e in ids if m['id'] in zweite.get(e, {})]
        w = wertmass(roh, sorted({x.lstrip('+-') for p in roh for y in p for x in y})) if roh else None
        paare = [(kern(erste[e][m['id']]), kern(zweite[e][m['id']])) for e in ids if m['id'] in zweite.get(e, {})]
        k = kappa([a for a, _ in paare], [b for _, b in paare])
        print(f"| {m['id']} | {len(ids)} | {100 * len(fest) / len(ids):.0f} % | {trennschaerfe(mengen):.2f} | "
              f"{haeufig[0][0] + ' ' + format(100 * haeufig[0][1] / len(ids), '.0f') + ' %' if haeufig else '–'} | {'–' if k is None else format(k, '.2f')} | {'–' if w is None else format(w, '.2f')} |")


def pruefen(block, datei, liste=None):
    erlaubt = json.loads((HIER / f'{block}-erlaubt.json').read_text())
    gelesen = zeilen(datei)
    schlecht = {z['fall']: f for z in gelesen if (f := fehler(z, erlaubt))}
    for fall, f in list(schlecht.items())[:20]:
        print(fall, '; '.join(f[:5]))
    if liste:
        soll = {z['id'] for z in zeilen(liste)}
        print('fehlende Elemente:', sorted(soll - {z['fall'] for z in gelesen})[:20])
    print(len(gelesen), 'Zeilen,', len(schlecht), 'mit Verstößen')


if __name__ == '__main__':
    if sys.argv[1] == 'pruefen':
        pruefen(*sys.argv[2:])
    else:
        rest = sys.argv[2:]
        trenner = rest.index('--zweit') if '--zweit' in rest else len(rest)
        merkmale(lies(rest[:trenner]), lies(rest[trenner + 1:]))
