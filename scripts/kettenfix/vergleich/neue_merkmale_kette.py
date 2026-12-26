"""Helfen die 59 neuen Merkmale bei Kette und Ansatz, wenn ein Sprachmodell sie liest? Messplan evaluation/merkmale-texte/KETTE-UND-ANSATZ.md.

  python scripts/kettenfix/vergleich/neue_merkmale_kette.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <GeistBERT-Vorhersagen der dev-Fälle> <Ordner der Ansatzlesungen> <ergebnis.json> --erlaubt=<G1-erlaubt.json>,… --sonnet=<GE-G1.jsonl>,… --haiku=<GH-G1.jsonl>,… --verlaesslich=<neue_merkmale_messen.json>
"""
import json
import os
import sys

from ansatz_messen import ansatzfaelle, treffer_unter
from mehrere_leser import aus_geistbert, aus_llm, gemeinsam, lerne, staerke
from merkmale_ergaenzen import lies as zeilen_lesen
from merkmale_messen import FELDER, lies
from parameter_messen import bereich, gewinn, lade, werte, zeile


def ergaenze(faelle, neu, namen=()):
    """Die Fälle mit neuer Lesung, ihre bekannten Merkmale und die neuen; gleichnamige alte Angaben (namen) entfallen."""
    o = []
    for d in faelle:
        if d['fall'] in neu:
            m = {k: v for k, v in d['m'].items() if k not in namen}
            for k, v in neu[d['fall']].items():
                if v:
                    m[k] = v[0] if isinstance(v[0], list) else [v[0]]
            o.append({**d, 'm': m})
    return o


def lernzeilen(sonnet, haiku=()):
    return [*sonnet, *haiku]


def zusammen(dateien):
    o = {}
    for d in dateien.split(','):
        for z in zeilen_lesen(d):
            o.setdefault(z['fall'], {}).update(z['m'])
    return o


def main(ordner, sechs, sieben, geistbert, ansatzordner, ziel, erlaubt, sonnet, haiku, verlaesslich):
    neu = [m['id'] for d in erlaubt.split(',') for m in json.load(open(d, encoding='utf8'))]
    with open(verlaesslich, encoding='utf8') as f:
        sicher = next(iter(json.load(f)['leser'].values()))['verlaesslich_genug']
    gb, S, H, D2 = lies(geistbert), zusammen(sonnet), zusammen(haiku), lies(ordner, 'D2.jsonl')
    alt = lade(ordner, sechs, sieben)
    erg = {}
    for aufgabe, basis in (('kette', alt), ('ansatz', ansatzfaelle(alt, lies(ansatzordner, 'A.jsonl')))):
        faelle = ergaenze(basis, S, neu)
        lern, dev = [d for d in faelle if d['fall'] not in gb], [d for d in faelle if d['fall'] in gb and d['fall'] in H and d['fall'] in D2]
        auch_haiku = ergaenze([d for d in lern if d['fall'] in H], H, neu)
        saetze = {'neun': FELDER, 'neun und verlässliche': [*FELDER, *sicher], 'neun und alle neuen': [*FELDER, *neu]}
        e = erg[aufgabe] = {'lernfaelle': len(lern), 'davon_auch_haiku': len(auch_haiku), 'faelle': len(dev), 'C': {}, 'saetze': {}, 'gegen_neun': {}}
        r = {}
        for s, felder in saetze.items():
            c = e['C'][s] = staerke(lern, felder)
            von = lambda x: [(zeile(d, felder), d['kette']) for d in x]
            modelle = {'an Sonnet': lerne(von(lern), c), 'an Sonnet lückenfest': lerne(von(lern), c, FELDER), 'an beiden lückenfest': lerne(lernzeilen(von(lern), von(auch_haiku)), c, FELDER)}
            leser = {'Haiku und GeistBERT': lambda d: gemeinsam(aus_geistbert(gb[d['fall']], FELDER), aus_llm({**D2[d['fall']]['m'], **H[d['fall']]}, felder)),
                     'Sonnet und GeistBERT': lambda d: gemeinsam(aus_geistbert(gb[d['fall']], FELDER), zeile(d, felder))}
            for a, modell in modelle.items():
                for n, lies_fall in leser.items():
                    ps = modell([lies_fall(d) for d in dev])
                    r[s, a, n] = [werte(d, p) if aufgabe == 'kette' else (werte(d, p)[0], treffer_unter(p, d['ok'], 2)) for d, p in zip(dev, ps)]
        for (s, a, n), w in r.items():
            e['saetze'][f'{n} | {a} | {s}'] = {'passend': [100 * x for x in bereich([float(y[1]) for y in w])], 'log2': bereich([y[0] for y in w])}
            if s != 'neun':
                e['gegen_neun'][f'{n} | {a} | {s}'] = gewinn(w, r['neun', a, n])
        print(aufgabe, len(lern), 'Lernfälle, davon auch Haiku', len(auch_haiku), ';', len(dev), 'Prüffälle; C', e['C'])
        for n, x in e['saetze'].items():
            g = e['gegen_neun'].get(n)
            print(f'{n:75} %.1f (%.1f bis %.1f) log2 %.3f' % (*x['passend'], x['log2'][0]), '' if not g else '| gegen neun %+.1f (%+.1f bis %+.1f)' % tuple(g['passend']))
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    argv = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(argv) != 6 or set(schalter) != {'erlaubt', 'sonnet', 'haiku', 'verlaesslich'}:
        sys.exit(__doc__)
    main(*map(os.path.abspath, argv), **schalter)
