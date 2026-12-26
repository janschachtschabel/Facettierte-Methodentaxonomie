"""Helfen typische Merkmalswerte je Kette, die ein Sprachmodell ohne Kenntnis der Fälle nennt, bei der Kettenwahl?

  python scripts/kettenfix/vergleich/kettenprofile.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <ergebnis.json>

Zusätzlich zu parameter_messen.py liegen im Ordner KP1.jsonl und KP2.jsonl: je Zeile fall (Kette) und m = {Merkmal: [typisch, unpassend, Gewicht]}.
Gemessen wird das Profil allein, die gelernte Tabelle allein und beides zusammen. Der Anteil des Profils wird nur an der Auswahl bestimmt.
"""
import json
import math
import os
import random
import sys

from merkmale_messen import FELDER, lies
from parameter_messen import SECHS, SIEBEN, bereich, gewinn, lade, verteilung, werte
from parameterlisten import bestaetigung, katalog

ANTEILE = (0, 0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1)
SELTEN = 20


def punkte(profile, fall, felder):
    """Je Kette die Summe der Gewichte: typischer Wert dafür, unpassender dagegen."""
    out = {}
    for kette, m in profile.items():
        s = 0.0
        for k in felder:
            if k in m:
                typisch, unpassend, gewicht = m[k]
                s += sum(gewicht * ((w in typisch) - (w in unpassend)) for w in fall['m'].get(k, []))
        out[kette] = s
    return out


def vereint(durchgaenge, fall, felder):
    teile = [punkte(p, fall, felder) for p in durchgaenge]
    return {k: sum(t[k] for t in teile) / len(teile) for k in teile[0]}


def mische(p, s, anteil):
    """Verteilung mal exp(Anteil × Profilpunkte), auf eins normiert."""
    if not anteil:
        return dict(p)
    g = {k: math.log(max(p.get(k, 0.0), 1e-4)) + anteil * s.get(k, 0.0) for k in {*p, *s}}
    hoch = max(g.values())
    e = {k: math.exp(x - hoch) for k, x in g.items()}
    summe = sum(e.values())
    return {k: x / summe for k, x in e.items()}


def main(ordner, sechs, sieben, ziel):
    faelle = lade(ordner, sechs, sieben)
    profile = [{f: d['m'] for f, d in lies(ordner, n).items()} for n in ('KP1.jsonl', 'KP2.jsonl')]
    wahl, rest = [d for d in faelle if not bestaetigung(d['fall'])], [d for d in faelle if bestaetigung(d['fall'])]
    haeufig = {}
    for d in wahl:
        haeufig[d['kette']] = haeufig.get(d['kette'], 0) + 1
    gleich = {k: 1 / len(profile[0]) for k in profile[0]}
    erg = {}
    for satz, felder in (('neun', FELDER), ('alle', FELDER + SECHS + SIEBEN + [x['id'] for x in katalog()['kandidaten']])):
        s = {d['fall']: vereint(profile, d, felder) for d in faelle}
        ix = list(range(len(wahl)))
        random.Random(0).shuffle(ix)
        gelernt = {}
        for i in range(5):
            halt = ix[i::5]
            weg = set(halt)
            gelernt.update(zip((wahl[j]['fall'] for j in halt), verteilung([wahl[j] for j in ix if j not in weg], [wahl[j] for j in halt], FELDER)))

        def bester(basis):
            return max(ANTEILE, key=lambda a: sum(werte(d, mische(basis(d), s[d['fall']], a))[0] for d in wahl))
        allein, dazu = bester(lambda d: gleich), bester(lambda d: gelernt[d['fall']])
        tabelle = dict(zip((d['fall'] for d in rest), verteilung(wahl, rest, FELDER)))
        ohne = [werte(d, tabelle[d['fall']]) for d in rest]
        mit = [werte(d, mische(tabelle[d['fall']], s[d['fall']], dazu)) for d in rest]
        selten = [i for i, d in enumerate(rest) if haeufig.get(d['kette'], 0) < SELTEN]
        nur = [werte(d, mische(gleich, s[d['fall']], allein)) for d in rest]
        erg[satz] = {'anteil_allein': allein, 'anteil_dazu': dazu, 'profil_allein_passend': [100 * x for x in bereich([x[1] for x in nur])],
                     'tabelle_passend': [100 * x for x in bereich([x[1] for x in ohne])], 'zusammen_gegen_tabelle': gewinn(mit, ohne),
                     'seltene_ketten': {'faelle': len(selten), **gewinn([mit[i] for i in selten], [ohne[i] for i in selten])}}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(json.dumps(erg, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
