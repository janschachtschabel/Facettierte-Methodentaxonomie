"""Ergänzt ein Trainingspaket um Fach und sechs weitere Merkmale der Kurzanfragen; die Texte bleiben unverändert.

  python scripts/kettenfix/vergleich/merkmale_ergaenzen.py <paket> <neuer ordner> --merkmale=<a.jsonl>[,<b.jsonl>] --fach=<c.jsonl>[,<d.jsonl>]

Schreibt daten.jsonl, daten-zurueckgehalten.jsonl und bericht.json. Die Textdateien des alten Pakets gelten weiter.

Merkmale je Zeile: {"fall", "m": {Merkmal: [Wert oder Liste, Grundlage] | null}}, bei zweifach gelesenen Testfällen zusätzlich "m2".
Dort zählt ein Merkmal nur, wenn beide Lesungen gleich sind. null heißt bei vorwissen „keine-angabe“ und bei ansatz „keiner“ (leere
Liste), sonst unbekannt. Fach je Zeile: {"fall", "oeh_label"} oder bei mehreren Fächern "oeh_alle" ([[URI, Name, Bereich], …]); das
Etikett ist eine Liste. Fächer mit weniger als 30 Trainingsfällen und Abläufe ohne OEH-Zuordnung werden „anderes-fach“. Fälle ohne Angabe bekommen kein Etikett und zählen beim Training nicht.
"""
import collections
import json
import os
import sys

MERKMALE = ('lernzielniveau', 'weltbezug', 'repraesentation', 'vorwissen', 'ansatz', 'anleitung')
OHNE = {'vorwissen': 'keine-angabe', 'ansatz': []}
ANDERES = 'anderes-fach'
DATEIEN = ('daten.jsonl', 'daten-zurueckgehalten.jsonl')


def lies(datei):
    with open(datei, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def wert(lesung, merkmal):
    if lesung[merkmal] is None:
        return OHNE.get(merkmal)
    w = lesung[merkmal][0]
    return sorted(w) if isinstance(w, list) else w


def etiketten(m, m2=None):
    e = {k: wert(m, k) for k in MERKMALE}
    return e if m2 is None else {k: w if w == wert(m2, k) else None for k, w in e.items()}


def faecher(zeilen, train, mindestens=30):
    """Fächer je Fall als Liste. Ohne Eintrag: Fälle, deren Quelle kein Fach nennt (nur die Abläufe tragen „bereich“ und immer ein Fach)."""
    namen = {}
    for z in zeilen:
        alle = {z['oeh_label']} if z['oeh_label'] else {f[1] for f in z.get('oeh_alle') or []}
        if alle or z.get('bereich'):
            namen[z['fall']] = alle
    zahl = collections.Counter(n for fall in namen.keys() & train for n in namen[fall])
    return {fall: sorted({n if zahl[n] >= mindestens else ANDERES for n in alle}) or [ANDERES] for fall, alle in namen.items()}


def baue(paket, ziel, merkmaldateien, fachdateien, mindestens=30):
    faelle = {n: lies(os.path.join(paket, n)) for n in DATEIEN}
    bekannt = {d['fall'] for ds in faelle.values() for d in ds}

    def lade(dateien):
        zeilen = []
        for z in (z for p in dateien for z in lies(p)):
            fall = z['fall'] if z['fall'] in bekannt else 'u-' + z['fall']
            if fall not in bekannt:
                raise ValueError(f'Kennung nicht im Paket: {z["fall"]}')
            zeilen.append({**z, 'fall': fall})
        return zeilen

    neu = {z['fall']: etiketten(z['m'], z.get('m2')) for z in lade(merkmaldateien)}
    train = {d['fall'] for d in faelle[DATEIEN[0]] if d['split'] == 'train'}
    fach = faecher(lade(fachdateien), train, mindestens)
    os.makedirs(ziel, exist_ok=True)
    ohne = dict.fromkeys(('train', 'test', 'zurueckgehalten'), 0)
    werte = collections.defaultdict(collections.Counter)
    for name, ds in faelle.items():
        with open(os.path.join(ziel, name), 'w', encoding='utf8', newline='\n') as f:
            for d in ds:
                teil = d['split'] if name == DATEIEN[0] else 'zurueckgehalten'
                ohne[teil] += d['fall'] not in neu
                plus = {**neu.get(d['fall'], {}), **({'fach': fach[d['fall']]} if d['fall'] in fach else {})}
                f.write(json.dumps({**d, 'labels': {**d['labels'], **plus}}, ensure_ascii=False) + '\n')
                if teil == 'train':
                    for k, w in plus.items():
                        werte[k].update((w or ['keiner']) if isinstance(w, list) else [w] if w is not None else [])
    bericht = {'ohne_merkmale': ohne, 'werte': {k: dict(c.most_common()) for k, c in werte.items()}}
    with open(os.path.join(ziel, 'bericht.json'), 'w', encoding='utf8') as f:
        json.dump(bericht, f, ensure_ascii=False, indent=1)
    return bericht


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    alt, neuer = [a for a in sys.argv[1:] if not a.startswith('--')]
    print(json.dumps(baue(alt, neuer, *(schalter[k].split(',') if schalter.get(k) else [] for k in ('merkmale', 'fach'))), ensure_ascii=False, indent=1))
