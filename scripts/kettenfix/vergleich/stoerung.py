"""Fangen mehr Merkmale Lesefehler auf? Merkmale absichtlich falsch setzen und die Kettenwahl vergleichen.

  python scripts/kettenfix/vergleich/stoerung.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <ergebnis.json>

Zwei Arten bei gleichem mittlerem Anteil falscher Werte:
  einzeln    jedes Merkmal irrt für sich, der falsche Wert kommt aus einer zufälligen anderen Stunde
  gemeinsam  Fehler häufen sich in denselben Stunden (Fehlerquote je Stunde aus einer Beta-Verteilung), und alle falschen Werte einer Stunde stammen aus
             derselben fremden Stunde, als hätte der Leser sie verwechselt
Gelernt wird an unveränderten Lesungen (rein) und an ebenso gestörten (gestört). Fünffach geprüft, C je Satz wie in voller_satz.py gewählt.
Dazu: jedes der neun heutigen Merkmale allein in jeder Stunde falsch.
"""
import json
import os
import random
import sys

from merkmale_messen import FELDER
from parameter_messen import SECHS, SIEBEN, bereich, gewinn, lade
from parameterlisten import katalog
from rahmen_messen import BESTAETIGT, NOCHMAL
from voller_satz import pruefe

ANTEILE = [0, 0.1, 0.2, 0.3, 0.4]
WIEDERHOLUNGEN = 3
C = {'neun': 1.0, 'zwölf gesetzte dazu': 1.0, 'alle': 0.5}
HAEUFUNG = 1.0  # Summe der Beta-Parameter: bei 1 sind die meisten Stunden fast fehlerfrei oder fast ganz verlesen


def anderer(faelle, i, felder, zufall):
    """Fremde Stunde, die in mindestens einem der Merkmale abweicht."""
    for _ in range(50):
        d = faelle[zufall.randrange(len(faelle))]
        if d is not faelle[i] and any(d['m'].get(k, faelle[i]['m'].get(k)) != faelle[i]['m'].get(k) for k in felder):
            return d
    return faelle[i]


def stoere(faelle, felder, anteil, art, zufall):
    """Kopie der Fälle, in der je Merkmal mit Wahrscheinlichkeit anteil ein anderer Wert steht. Was fehlt, bleibt fehlend."""
    aus = []
    for i, d in enumerate(faelle):
        q = zufall.betavariate(anteil * HAEUFUNG, (1 - anteil) * HAEUFUNG) if art == 'gemeinsam' and 0 < anteil < 1 else anteil
        falsch = [k for k in felder if k in d['m'] and zufall.random() < q]
        m = dict(d['m'])
        if art == 'gemeinsam':
            fremd = anderer(faelle, i, falsch, zufall) if falsch else None
            m.update({k: fremd['m'][k] for k in falsch if k in fremd['m']})
        else:
            for k in falsch:
                m[k] = anderer(faelle, i, [k], zufall)['m'].get(k, m[k])
        aus.append({**d, 'm': m})
    return aus


def lauf(faelle, satz, felder, anteil, art, gelernt):
    """Je Fall (log2, passend), gemittelt über die Wiederholungen. Gleiche Teilung für alle Sätze, damit die Vergleiche gepaart sind."""
    summe = [[0.0, 0.0] for _ in faelle]
    for seed in range(WIEDERHOLUNGEN):
        ix = list(range(len(faelle)))
        random.Random(seed).shuffle(ix)
        neu = stoere(faelle, felder, anteil, art, random.Random(f'{seed}{art}{anteil}'))
        lern = neu if gelernt == 'gestört' else faelle
        for i in range(5):
            halt = ix[i::5]
            weg = set(halt)
            for j, r in zip(halt, pruefe([lern[j] for j in ix if j not in weg], [neu[j] for j in halt], felder, C[satz])):
                summe[j][0] += r[0] / WIEDERHOLUNGEN
                summe[j][1] += r[1] / WIEDERHOLUNGEN
    return [tuple(s) for s in summe]


def einzelfehler(faelle, satz, felder):
    """Je heutigem Merkmal: passend in %, wenn nur dieses Merkmal immer falsch ist."""
    treffer = {k: [0.0] * len(faelle) for k in FELDER}
    ix = list(range(len(faelle)))
    random.Random(0).shuffle(ix)
    neu = {k: stoere(faelle, [k], 1, 'einzeln', random.Random(k)) for k in FELDER}
    for i in range(5):
        halt = ix[i::5]
        weg = set(halt)
        r = pruefe([faelle[j] for j in ix if j not in weg], [neu[k][j] for k in FELDER for j in halt], felder, C[satz])
        for n, k in enumerate(FELDER):
            for j, x in zip(halt, r[n * len(halt):]):
                treffer[k][j] = x[1]
    return treffer


def main(ordner, sechs, sieben, ziel):
    from concurrent.futures import ProcessPoolExecutor
    faelle = lade(ordner, sechs, sieben)
    saetze = {'neun': FELDER, 'zwölf gesetzte dazu': [*FELDER, *BESTAETIGT, *NOCHMAL], 'alle': [*FELDER, *SECHS, *SIEBEN, *(x['id'] for x in katalog()['kandidaten'])]}
    laeufe = [(s, a, art, g) for s in saetze for a in ANTEILE for art in ('einzeln', 'gemeinsam') for g in ('rein', 'gestört') if a or (art, g) == ('einzeln', 'rein')]
    with ProcessPoolExecutor() as pool:
        r = dict(zip(laeufe, pool.map(lauf, [faelle] * len(laeufe), [x[0] for x in laeufe], [saetze[x[0]] for x in laeufe], *([x[i] for x in laeufe] for i in (1, 2, 3)))))
        e = dict(zip(saetze, pool.map(einzelfehler, [faelle] * 3, saetze, saetze.values())))
    pz = lambda w: [100 * x for x in w]
    erg = {'faelle': len(faelle), 'laeufe': [], 'ein_merkmal_falsch': {}}
    ohne = {s: r[(s, 0, 'einzeln', 'rein')] for s in saetze}
    for (s, a, art, g), w in r.items():
        x = {'satz': s, 'anteil': a, 'art': art, 'gelernt': g, 'passend': pz(bereich([y[1] for y in w]))}
        if a:
            x['verlust'] = gewinn(w, ohne[s])['passend']
        if s != 'neun':
            v = r[('neun', a, art, g)]
            x['gegen_neun'] = gewinn(w, v)
            if a:  # Verliert der größere Satz durch dieselben Fehler weniger als die neun?
                x['weniger_verlust_als_neun'] = pz(bereich([(b[1] - o[1]) - (n[1] - on[1]) for b, o, n, on in zip(w, ohne[s], v, ohne['neun'])]))
        erg['laeufe'].append(x)
    for k in FELDER:
        erg['ein_merkmal_falsch'][k] = {s: {'passend': pz(bereich(e[s][k])), 'verlust': pz(bereich([a - b[1] for a, b in zip(e[s][k], ohne[s])]))} for s in saetze}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    z = lambda w: f'{w[0]:+5.1f} ({w[1]:+.1f} bis {w[2]:+.1f})'
    for x in erg['laeufe']:
        print(f"{x['satz']:20} {x['anteil']:.0%} {x['art']:9} {x['gelernt']:8} passend {x['passend'][0]:.1f}", *(f"{n} {z(x[n] if n != 'gegen_neun' else x[n]['passend'])}" for n in ('verlust', 'gegen_neun', 'weniger_verlust_als_neun') if n in x))
    for k, x in erg['ein_merkmal_falsch'].items():
        print(f'{k:18}', *(f"{s} {y['passend'][0]:.1f} {z(y['verlust'])};" for s, y in x.items()))


if __name__ == '__main__':
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
