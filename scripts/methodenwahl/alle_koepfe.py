"""Methodenwahl mit allen Köpfen: Tabelle und Elementteil wie heute (Lesungen GE-G1 bis G3), gegen dieselben Fälle mit allen
übrigen Köpfen, also dazu die vier seltenen Merkmale der Binnendifferenzierung (Sonnet-Lesung GD-E) und das Fach.

    python3 scripts/methodenwahl/alle_koepfe.py <eingang> <katalog.json> <Ordner der Lesungen> <fach.jsonl> <ergebnis.json> \
        --heute=<GE-G1.jsonl>,… --dazu=<GD-E.jsonl> [--kopie=1] [--befehl=schreiben|falten, dann ist <ergebnis.json> ein Ordner]

Gemessen an denselben WLO-Fällen (die mit Lesung von heute), fünf Falten nach Anbieter wie elementwahl_methoden.py, je Variante
„Tabelle neu und Elemente“. Je Fall der Anteil der verwendeten Methoden unter den ersten 5 (Einzelmethoden) bzw. Großformen unter
den ersten 3, gepaart, Bereich über Anbieter gezogen. Dazu lückenfest: dieselben Tabellen, aber die Prüffälle nennen nur die
bisherigen Felder. --kopie=1: die Variante mit allen Köpfen lernt jeden Fall zusätzlich nur mit den bisherigen Feldern. Das Fach ist kein Merkmal der Elemente; es geht nur in die Tabelle, wie es der Stundenleser liefert (OEH-Name).
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trainiere as T  # noqa: E402
from elementwahl_methoden import (WURZEL, bereich, elementtafel, faelle_laden, lerne_elemente, lerne_teil, mit_e,  # noqa: E402
                                  neu_bauen, oof_werte, raenge)


def fach_je_fall(pfad):
    """{Fall: [OEH-Namen]} wie merkmale_ergaenzen.faecher, ohne die Zusammenlegung seltener Fächer (die Tabelle zählt selbst)."""
    aus = {}
    for z in T.zeilen(pfad):
        namen = {z['oeh_label']} if z.get('oeh_label') else {f[1] for f in z.get('oeh_alle') or []}
        if namen:
            aus[z['fall']] = sorted(namen)
    return aus


def mit_fach(W, fach):
    for f in W:
        if f['fall'] in fach:
            f['e']['fach'] = fach[f['fall']]
    return W


def nur_kern(faelle, felder=T.FELDER):
    return [{**f, 'e': {k: v for k, v in f['e'].items() if k in felder}} for f in faelle]


def mit_kopie(faelle, felder=T.FELDER):
    """Lückenfest lernen: jeder Lernfall noch einmal, nur mit den bisherigen Feldern (wie die Kettentabelle)."""
    return list(faelle) + [{**f, 'fall': f['fall'] + '#kern'} for f in nur_kern(faelle, felder)]


def eine_falte(lern, pruef_saetze, katalog, profile, el_merkmale, gross, kopie=False):
    if kopie:
        lern = mit_kopie(lern)
    neu = sorted({k for f in lern for k in f['e']} - set(T.FELDER))
    bau = lambda t: neu_bauen(t, katalog, neu)
    m = bau(lern)
    methoden = m.methoden
    grund = oof_werte(bau, mit_e(lern), methoden)
    ix = {k: j for j, k in enumerate(methoden)}
    Y = np.zeros((len(lern), len(methoden)))
    for a, f in enumerate(lern):
        for k in f['methoden']:
            Y[a, ix[k]] = 1.0 / len(f['methoden'])
    u = lerne_elemente(elementtafel(lern, methoden, profile, el_merkmale), Y, grund.astype(float))
    aus = []
    for pruef in pruef_saetze:
        S = m.werte(mit_e(pruef)) + elementtafel(pruef, methoden, profile, el_merkmale) @ u.astype(np.float32)
        aus.append((raenge(S, pruef, methoden), raenge(S, pruef, methoden, gross)))
    return aus, len(neu)


def schreiben(eingang, katalog_pfad, ordner, fach_pfad, ziel, heute, dazu, befehl='schreiben'):
    """Auslieferung wie elementwahl_methoden.py schreiben: alle WLO-Fälle (ohne Lesung nur die bisherigen Felder), alle Köpfe, lückenfest."""
    katalog = json.load(open(katalog_pfad, encoding='utf8'))
    with open(os.path.join(WURZEL, 'data/elementmerkmale.json'), encoding='utf8') as f:
        ed = json.load(f)
    profile, el_merkmale = ed['elemente'], [m['id'] for m in ed['merkmale']]
    W = mit_fach(faelle_laden(eingang, ordner, heute + ',' + dazu, alle=True), fach_je_fall(fach_pfad))
    neu = sorted({k for f in W for k in f['e']} - set(T.FELDER))
    K = mit_kopie(W)
    print(len(W), 'WLO-Fälle,', len(neu), 'weitere Merkmale, mit Kopie', len(K), flush=True)
    P = T.phasen(eingang, katalog)
    if befehl == 'falten':
        # Je Falte Tabelle und Elementteil ohne ihre Fälle, für scripts/einfluss/alle_merkmale_app.mts (FALTEN=<ziel>).
        P.pop('beobachtet')
        os.makedirs(ziel, exist_ok=True)
        ort = T.falten(W)
        for i in range(5):
            t = [f for f, o in zip(W, ort) if o != i]
            m, g = lerne_teil(mit_kopie(t), katalog, neu, profile, el_merkmale)
            json.dump(m.tabelle(mit_e(mit_kopie(t)), katalog, P), open(os.path.join(ziel, f'werte-{i}.json'), 'w', encoding='utf8'),
                      ensure_ascii=False, separators=(',', ':'))
            json.dump(g, open(os.path.join(ziel, f'elementgewichte-{i}.json'), 'w', encoding='utf8'), ensure_ascii=False)
            with open(os.path.join(ziel, f'faelle-{i}.jsonl'), 'w', encoding='utf8') as f:
                for x, o in zip(W, ort):
                    if o == i:
                        zus = {k: v for k, v in x['e'].items() if k not in T.FELDER}
                        f.write(json.dumps({'fall': x['fall'], 'gruppe': x['gruppe'], 'methoden': sorted(x['methoden']),
                                            'm': {k: v for k, v in x['m'].items() if v}, 'merkmale': zus}, ensure_ascii=False) + '\n')
            print('Falte', i, flush=True)
        return
    m, g = lerne_teil(K, katalog, neu, profile, el_merkmale)
    t = m.tabelle(mit_e(K), katalog, P)
    t['faelle'] = len(W)
    t['hinweis'] = ('Erzeugt von scripts/methodenwahl/alle_koepfe.py --befehl=schreiben (Tabelle aus trainiere.py, alle Köpfe, jeder Fall '
                    'zusätzlich nur mit den bisherigen Feldern); nicht von Hand ändern.')
    os.makedirs(ziel, exist_ok=True)
    json.dump(t, open(os.path.join(ziel, 'methodenwerte.json'), 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(ziel, 'elementgewichte-methode.json'), 'w', encoding='utf8', newline='\n') as f:
        json.dump(g['arten']['methode'], f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(len(t['gewichte']), 'Einträge,', len(g['arten']['methode']), 'Elementgewichte', flush=True)


def main(eingang, katalog_pfad, ordner, fach_pfad, ziel, heute='', dazu='', kopie='', befehl='messen'):
    if befehl in ('schreiben', 'falten'):
        return schreiben(eingang, katalog_pfad, ordner, fach_pfad, ziel, heute, dazu, befehl)
    katalog = json.load(open(katalog_pfad, encoding='utf8'))
    gross = {k for k, v in katalog.items() if v['reichweite'] in T.GROSS}
    with open(os.path.join(WURZEL, 'data/elementmerkmale.json'), encoding='utf8') as f:
        ed = json.load(f)
    profile, el_merkmale = ed['elemente'], [m['id'] for m in ed['merkmale']]
    A = faelle_laden(eingang, ordner, heute)
    faelle = {f['fall'] for f in A}
    B = mit_fach([f for f in faelle_laden(eingang, ordner, heute + ',' + dazu) if f['fall'] in faelle], fach_je_fall(fach_pfad))
    B = sorted(B, key=lambda f: [x['fall'] for x in A].index(f['fall']))
    assert [f['fall'] for f in A] == [f['fall'] for f in B]
    gruppen = {f['fall']: f['gruppe'] for f in A}
    ort = T.falten(A)
    erg = {v: ({}, {}) for v in ('heute', 'alle Köpfe', 'heute, nur Kern', 'alle Köpfe, nur Kern')}
    spalten = {}
    for i in range(5):
        for name, W in (('heute', A), ('alle Köpfe', B)):
            lern, pruef = [f for f, o in zip(W, ort) if o != i], [f for f, o in zip(W, ort) if o == i]
            (voll, kern), spalten[name] = eine_falte(lern, [pruef, nur_kern(pruef)], katalog, profile, el_merkmale, gross,
                                                     kopie=bool(kopie) and name == 'alle Köpfe')
            for v, (e, g) in ((name, voll), (f'{name}, nur Kern', kern)):
                erg[v][0].update(e)
                erg[v][1].update(g)
            print('Falte', i, name, flush=True)
    aus = {'faelle': len(A), 'kopie': bool(kopie), 'weitere_merkmale': spalten, 'mit_fach': sum(1 for f in B if 'fach' in f['e']),
           'mit_bd': sum(1 for f in B if any(k in f['e'] for k in ('lernstandskenntnis', 'unterschied', 'zielstruktur', 'zuweisung'))),
           'varianten': {}, 'gegen_heute': {}}
    for v, (e, g) in erg.items():
        aus['varianten'][v] = {'einzelmethode unter 5': bereich(e, gruppen), 'grossmethode unter 3': bereich(g, gruppen)}
    for v, b in (('alle Köpfe', 'heute'), ('alle Köpfe, nur Kern', 'heute, nur Kern')):
        aus['gegen_heute'][v] = {
            'einzelmethode unter 5': bereich({f: erg[v][0][f] - erg[b][0][f] for f in erg[v][0]}, gruppen),
            'grossmethode unter 3': bereich({f: erg[v][1][f] - erg[b][1][f] for f in erg[v][1]}, gruppen)}
    print(json.dumps({k: aus[k] for k in ('faelle', 'mit_fach', 'mit_bd', 'varianten', 'gegen_heute')}, ensure_ascii=False, indent=1))
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    argv = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(argv) != 5:
        sys.exit(__doc__)
    main(*argv, **schalter)
