"""Verbessern Fach, Fachbereich, Bildungsstufe, Schulform, Jahrgang und Zeit die Kettenwahl? Verfahren wie parameter_messen.py.

  python scripts/kettenfix/vergleich/rahmen_messen.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <fach.jsonl> <wlo-stellen.jsonl> <rahmen.jsonl> <ergebnis.json>

Fach und Fachbereich stammen aus den Metadaten der Quelle, die Bildungsstufe aus der Lesung der WLO-Fälle, Schulform, Jahrgang und Zeit aus festen Mustern im
Text (rahmen_lesen.py). Gemessen an allen Fällen, für die die Quelle das Merkmal führt: allein, zusätzlich zu den neun Merkmalen (Auswahlteil), bei Erfolg am
Bestätigungsteil. Dazu noch einmal Material, Problemstruktur und Aktivitätsmodus: am ganzen Bestand und mit allen anderen neuen Merkmalen.
"""
import json
import os
import statistics
import sys

from merkmale_messen import FELDER, lies
from parameter_messen import gewinn, kreuz, lade, p_einseitig, pruefe
from parameterlisten import bestaetigung, bh

NOCHMAL = ['material', 'problemstruktur', 'aktivitaet']
BESTAETIGT = ['ansatz', 'lernprozess', 'wissensart', 'kompetenzbereich', 'facharbeitsweise', 'strittigkeit', 'diskurs', 'praxis', 'verfahren']


def ergaenze(faelle, fach, wlo, rahmen):
    """Schreibt die Rahmenmerkmale in m; je Merkmal die Fälle, für die es eine Quelle gibt."""
    quelle = {'fach': set(), 'fachbereich': set(), 'bildungsstufe': set(), 'schulform': set(), 'jahrgang': set(), 'zeit': set()}
    for d in faelle:
        f = d['fall']
        # „Allgemein“ und zusammengefasste Fächer sagen nichts Eigenes.
        oeh = [x for x in (fach.get(f, {}).get('oeh_alle') or []) if x[1] not in ('Allgemein', 'Fachübergreifend')]
        werte = {'fach': sorted({x[1] for x in oeh}), 'fachbereich': sorted({x[2] for x in oeh if x[2]}), **rahmen.get(f, {}).get('m', {})}
        stufe = wlo.get(f, {}).get('weitere', {}).get('bildungsstufe')
        werte['bildungsstufe'] = [stufe] if stufe else []
        for k, w in werte.items():
            if w:
                d['m'][k] = w
        if oeh:
            quelle['fach'].add(f), quelle['fachbereich'].add(f)
        if f in wlo:
            quelle['bildungsstufe'].add(f)
        if f in rahmen:
            quelle['schulform'].add(f), quelle['jahrgang'].add(f), quelle['zeit'].add(f)
    return quelle


def messe(faelle, k, basis):
    wahl, rest = [d for d in faelle if not bestaetigung(d['fall'])], [d for d in faelle if bestaetigung(d['fall'])]
    ohne, mit, allein = kreuz(wahl, basis), kreuz(wahl, [*basis, k]), kreuz(wahl, [k])
    haeufigste = kreuz(wahl, [])
    return {'faelle': [len(wahl), len(rest)], 'mit_angabe': statistics.fmean(k in d['m'] for d in faelle), 'allein': 100 * statistics.fmean(x[1] for x in allein),
            'ohne_alles': 100 * statistics.fmean(x[1] for x in haeufigste), 'zusaetzlich': gewinn(mit, ohne), 'p': p_einseitig([a[0] - b[0] for a, b in zip(mit, ohne)]),
            'bestaetigung': gewinn(pruefe(wahl, rest, [*basis, k]), pruefe(wahl, rest, basis))}


def main(ordner, sechs, sieben, fach, wlo, rahmen, ziel):
    from concurrent.futures import ProcessPoolExecutor
    faelle = lade(ordner, sechs, sieben)
    quelle = ergaenze(faelle, lies(fach), lies(wlo), lies(rahmen))
    auftraege = {(k, 'neun'): ([d for d in faelle if d['fall'] in q], k, FELDER) for k, q in quelle.items() if q}
    auftraege |= {(k, 'neun'): (faelle, k, FELDER) for k in NOCHMAL}
    auftraege |= {(k, 'neun und bestätigte'): ([d for d in faelle if d['fall'] in quelle.get(k, {d['fall']})], k, [*FELDER, *BESTAETIGT]) for k in [*quelle, *NOCHMAL] if quelle.get(k, True)}
    with ProcessPoolExecutor() as pool:
        laeufe = {a: pool.submit(messe, *x) for a, x in auftraege.items()}
        erg = {f'{k} zu {b}': r.result() for (k, b), r in laeufe.items()}
    for b in ('neun', 'neun und bestätigte'):
        p = {n: x['p'] for n, x in erg.items() if n.endswith(f' zu {b}')}
        for n in p:
            erg[n]['gewaehlt'] = n in bh(p, 0.1)
    # Ohne Auswahl, nur zur Einordnung: über alle Fälle fünffach geprüft.
    satz = {'neun': FELDER, 'neun und bestätigte': [*FELDER, *BESTAETIGT]}
    gruppen = {'Fach': ['fach'], 'Material, Problemstruktur und Aktivitätsmodus': NOCHMAL}
    erg['alle Fälle'] = {}
    for g, ks in gruppen.items():
        x = [d for d in faelle if d['fall'] in quelle['fach']] if g == 'Fach' else faelle
        for b, felder in satz.items():
            erg['alle Fälle'][f'{g} zu {b}'] = {'faelle': len(x), **gewinn(kreuz(x, [*felder, *ks]), kreuz(x, felder))}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    spanne = lambda w, f: f'{w[0]:{f}} ({w[1]:{f}} bis {w[2]:{f}})'
    for n, x in erg.pop('alle Fälle').items():
        print(f"alle {x['faelle']} Fälle: {n:70} log2 {spanne(x['log2'], '+.3f')}, passend {spanne(x['passend'], '+.1f')}")
    for n, x in erg.items():
        z, b = x['zusaetzlich'], x['bestaetigung']
        print(f"{n:42} Angabe {x['mit_angabe']:.0%} allein {x['allein']:.1f} (ohne alles {x['ohne_alles']:.1f}) zusätzlich log2 {spanne(z['log2'], '+.3f')}, passend {spanne(z['passend'], '+.1f')}",
              '| gewählt' if x['gewaehlt'] else '|', f"Bestätigung log2 {spanne(b['log2'], '+.3f')}, passend {spanne(b['passend'], '+.1f')}")


if __name__ == '__main__':
    if len(sys.argv) != 8:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
