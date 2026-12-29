"""Eine neu gelernte Ketten- oder Ansatztabelle gegen die ausgelieferte an den 400 Prüffällen (D2), mit den Lesern der App.

  python scripts/kettenfix/vergleich/kandidat_messen.py <kette|ansatz> <kandidat.json> <ergebnis.json> --heute=<ausgelieferte Tabelle>
      --lesungen=<Ordner der Lesungen> --sechs=<merkmale-uebrige.jsonl> --sieben=<merkmalskandidaten.jsonl> --haiku=<GH-…,…>
      --geistbert=<Vorhersagen der Prüffälle, Dev-Modell> [--ansaetze=<Ordner der Ansatzlesungen>]

Leser: Haiku (neun Merkmale aus D2.jsonl und die neuen aus den GH-Lesungen), Haiku und GeistBERT (je zur Hälfte, wo beide lesen),
GeistBERT (alle Köpfe des Dev-Modells) und GeistBERT nur mit den neun Merkmalen und dem Ansatz (lückenfest: fehlen die übrigen,
darf der Kandidat nicht schlechter wählen). Treffer: Kette die erste Wahl, Ansatz eine der ersten zwei. Gepaart je Fall gegen heute.

Beim Ansatz dürfen --sechs und --sieben fehlen: Dann sind die Prüffälle die Fälle von D2.jsonl mit Ansatzlesung (A.jsonl), Haiku- und
GeistBERT-Lesung; passend sind erste und zweite Wahl der Ansatzlesung, wie in ansatzfaelle.

--elemente-heute / --elemente-kandidat: Elementteil zur jeweiligen Tabelle ({merkmal: [Passung, Widerspruch]} oder data/elementgewichte.json
mit arten.<aufgabe>), wie elementteil in packages/fmt-core/src/elementgewichte.ts zur Summe addiert; Profile kette:/ansatz:<id> aus
data/elementmerkmale.json.
"""
import json
import os
import sys

import numpy as np

from ansatz_messen import ansatzfaelle, treffer_unter, wahlen
from aufsatz import Tabelle, softmax
from mehrere_leser import aus_geistbert, aus_llm, gemeinsam
from merkmale_messen import FELDER, lies
from neue_merkmale_kette import zusammen
from parameter_messen import bereich, gewinn, lade
from zurueckgehalten_kette import WURZEL, elementteil, stundenwerte


def wahl(tab, zeile, elemente=None, profile=None):
    z = tab.z(zeile)
    if elemente:
        sw = stundenwerte(zeile)
        z = z + np.array([elementteil(elemente, (profile or {}).get(k), sw) for k in tab.kandidaten])
    return dict(zip(tab.kandidaten, softmax(z[None, :])[0]))


def elementdatei(pfad, aufgabe):
    with open(pfad, encoding='utf8') as f:
        d = json.load(f)
    return d['arten'][aufgabe] if 'arten' in d else d


def elementprofile(aufgabe, pfad=None):
    with open(pfad or os.path.join(WURZEL, 'data', 'elementmerkmale.json'), encoding='utf8') as f:
        d = json.load(f)
    v = f'{aufgabe}:'
    return {k[len(v):]: p for k, p in d['elemente'].items() if k.startswith(v)}


def vergleiche(heute, kandidat, faelle, leser, aufgabe, elemente=(None, None), profile=None):
    """Je Leser: Treffer heute und mit dem Kandidaten [Wert, 2,5 %, 97,5 %] und der gepaarte Unterschied in Prozentpunkten."""
    t_heute, t_neu = Tabelle(heute, aufgabe), Tabelle(kandidat, aufgabe)
    k = 1 if aufgabe == 'kette' else 2
    out = {}
    for name, lies_fall in leser.items():
        r = {}
        for v, tab, el in (('heute', t_heute, elemente[0]), ('Kandidat', t_neu, elemente[1])):
            r[v] = [(0.0, treffer_unter(wahl(tab, lies_fall(d['fall']), el, profile), d['ok'], k)) for d in faelle]
        out[name] = {v: [round(100 * y, 1) for y in bereich([t[1] for t in x])] for v, x in r.items()}
        out[name]['gegen heute'] = [round(y, 1) for y in gewinn(r['Kandidat'], r['heute'])['passend']]
    return out


def ansatz_pruefaelle(faelle, A):
    """Prüffälle des Ansatzes ohne die Merkmalsdateien: je Fall mit Ansatzlesung erste und zweite Wahl."""
    return [{'fall': f, 'ok': set(wahlen(A[f]))} for f in faelle if f in A and wahlen(A[f])]


def main(aufgabe, kandidat, ziel, heute, lesungen, haiku, geistbert, sechs=None, sieben=None, ansaetze=None, elemente_heute=None,
         elemente_kandidat=None):
    D2, H, gb = lies(lesungen, 'D2.jsonl'), zusammen(haiku), lies(geistbert)
    if aufgabe == 'ansatz' and not (sechs and sieben):
        faelle = ansatz_pruefaelle(sorted(D2), lies(ansaetze, 'A.jsonl'))
    else:
        faelle = lade(lesungen, sechs, sieben)
        if aufgabe == 'ansatz':
            faelle = ansatzfaelle(faelle, lies(ansaetze, 'A.jsonl'))
    pruef = [d for d in faelle if d['fall'] in D2 and d['fall'] in H and d['fall'] in gb]
    koepfe = sorted({k for v in gb.values() for k in v if k != 'fall'})
    kern = [*FELDER, 'ansatz']
    llm = lambda f: aus_llm({**D2[f]['m'], **H[f]}, koepfe)
    leser = {
        'Haiku': llm,
        'Haiku und GeistBERT': lambda f: gemeinsam(aus_geistbert(gb[f], koepfe), llm(f)),
        'GeistBERT': lambda f: aus_geistbert(gb[f], koepfe),
        'GeistBERT, nur neun Merkmale und Ansatz': lambda f: aus_geistbert(gb[f], kern),
    }
    with open(heute, encoding='utf8') as f:
        t_heute = json.load(f)
    with open(kandidat, encoding='utf8') as f:
        t_neu = json.load(f)
    el = tuple(elementdatei(p, aufgabe) if p else None for p in (elemente_heute, elemente_kandidat))
    profile = elementprofile(aufgabe) if any(el) else None
    e = {'aufgabe': aufgabe, 'faelle': len(pruef), 'koepfe': len(koepfe), 'elementteil': {'heute': bool(el[0]), 'Kandidat': bool(el[1])},
         'leser': vergleiche(t_heute, t_neu, pruef, leser, aufgabe, el, profile)}
    for n, x in e['leser'].items():
        print(f'{n:40}', 'heute %.1f (%.1f bis %.1f)' % tuple(x['heute']), '| Kandidat %.1f (%.1f bis %.1f)' % tuple(x['Kandidat']),
              '| %+.1f (%+.1f bis %+.1f)' % tuple(x['gegen heute']), flush=True)
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(e, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    argv = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(argv) != 3 or argv[0] not in ('kette', 'ansatz'):
        sys.exit(__doc__)
    main(*argv, **{k.replace('-', '_'): v for k, v in schalter.items()})
