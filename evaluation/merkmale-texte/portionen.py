"""Reihenfolge, in der die Abläufe beschriftet werden: jede Portion deckt Bildungsstufen und Ketten ab, seltene Verbindungen kommen zuerst.

  python3 portionen.py <daten.jsonl> [<ziel.txt>]

Jede Portion enthält gleich viele Fälle aus jedem Paket (Bildungsstufe, B1 bis B7), solange es reicht. Eine Zelle ist ein Paket mit einer Kette. Die Hälfte der
Fälle einer Stufe verteilt sich gleichmäßig auf alle ihre Zellen, die noch Fälle haben, die andere Hälfte wird aus ihren übrigen Fällen gelost. Innerhalb einer
Zelle entscheidet nur das Los (Startwert 42). Bricht die Beschriftung vorher ab, stellt gewichte() die wahren Häufigkeiten wieder her: Fälle der Zelle geteilt
durch beschriftete Fälle der Zelle. Die Zieldatei enthält je Zeile „Portion<Tab>Fall“.
"""
import collections
import itertools
import json
import random
import sys

JE_PORTION = 2000


def portionen(faelle, je=JE_PORTION, seed=42):
    """faelle: [(Kennung, Zelle)]. Liste der Portionen, jede eine Liste von Kennungen."""
    rng = random.Random(seed)
    rest = collections.defaultdict(list)
    for fall, zelle in sorted(faelle):
        rest[zelle].append(fall)
    for liste in rest.values():
        rng.shuffle(liste)
    ergebnis = []
    while rest:
        portion = []
        while rest and len(portion) < je // 2:
            zellen = sorted(rest)
            rng.shuffle(zellen)
            for z in zellen[:je // 2 - len(portion)]:
                portion.append(rest[z].pop())
                if not rest[z]:
                    del rest[z]
        lose = [z for z in sorted(rest) for _ in rest[z]]
        for z in rng.sample(lose, min(je - len(portion), len(lose))):
            portion.append(rest[z].pop())
            if not rest[z]:
                del rest[z]
        rng.shuffle(portion)
        ergebnis.append(portion)
    return ergebnis


def je_stufe(faelle, je=JE_PORTION, seed=42):
    """Portionen mit gleich vielen Fällen je Bildungsstufe; die Zelle beginnt mit der Stufe."""
    stufen = collections.defaultdict(list)
    for fall, zelle in faelle:
        stufen[zelle.split()[0]].append((fall, zelle))
    teile = [portionen(stufen[s], round(je / len(stufen)), seed) for s in sorted(stufen)]
    ergebnis = [sum(p, []) for p in itertools.zip_longest(*teile, fillvalue=[])]
    if len(ergebnis) > 1 and len(ergebnis[-1]) < je / 10:  # kein eigener Lauf für ein paar Fälle
        rest = ergebnis.pop()
        ergebnis[-1] += rest
    return ergebnis


def gewichte(faelle, beschriftet):
    """Gewicht je beschriftetem Fall, mit dem die Zellen wieder so häufig zählen wie im ganzen Bestand."""
    zelle = dict(faelle)
    alle = collections.Counter(zelle.values())
    da = collections.Counter(zelle[x] for p in beschriftet for x in p)
    return {x: alle[zelle[x]] / da[zelle[x]] for p in beschriftet for x in p}


if __name__ == '__main__':
    with open(sys.argv[1], encoding='utf8') as f:
        daten = [d for d in map(json.loads, f) if d['fall'].startswith('u-')]
    faelle = [(d['fall'], f'{d["fall"][2:4]} {d["labels"].get("kette")}') for d in daten]
    ps, zelle = je_stufe(faelle), dict(faelle)
    zahl, bisher = collections.Counter(zelle.values()), collections.Counter()
    for i, p in enumerate(ps, 1):
        bisher.update(zelle[x] for x in p)
        fertig = sum(bisher[z] == n for z, n in zahl.items())
        stufe = collections.Counter(zelle[x].split()[0] for x in p)
        print(f'Portion {i}: {len(p)} Fälle, je Stufe {min(stufe.values())} bis {max(stufe.values())}, '
              f'{len(bisher)} von {len(zahl)} Zellen berührt, {fertig} vollständig, '
              f'{sum(bisher[z] >= min(n, 20) for z, n in zahl.items())} mit mindestens 20 oder allen Fällen')
    if len(sys.argv) > 2:
        with open(sys.argv[2], 'w', encoding='utf8', newline='\n') as f:
            f.writelines(f'{i}\t{x}\n' for i, p in enumerate(ps, 1) for x in p)
