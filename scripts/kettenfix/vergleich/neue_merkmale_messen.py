"""Misst die neuen Textmerkmale: Wird erkannt, dass ein Merkmal genannt ist, und stimmt der Wert? Regeln: evaluation/kettenfix/setfit/AUFTRAG-GPU-ALLES.md

  python scripts/kettenfix/vergleich/neue_merkmale_messen.py <ziel.json> --gold=<G1.jsonl>,<G2.jsonl>,… --erlaubt=<G1-erlaubt.json>,… <vorhersagen oder lesungen.jsonl>[,…] …

Jedes weitere Argument ist ein Leser: eine Vorhersagedatei aus mehrkopf_lauf.py oder die Lesungen eines Sprachmodells (Dateien mit Komma verbunden).
Gemessen wird an den Fällen, die Gold und alle Leser kennen.
"""
import collections
import json
import os
import sys

from laufhilfen import f1
from merkmale_ergaenzen import lies

OHNE = 'keine-angabe'


def wahl(v):
    """(Angabe oder None, Wert ohne „keine-angabe“) aus der Vorhersage eines Kopfs."""
    if 'werte' in v:
        werte = sorted(w for w in v['werte'] if w != OHNE)
        p = {k: x for k, x in v['p'].items() if k != OHNE}
        return werte or None, werte or [max(p, key=p.get)]
    rest = [w for w, _ in v['top3'] if w != OHNE]
    return None if v['wert'] == OHNE else v['wert'], rest[0]


def aus_lesung(m, merkmal):
    w = m[merkmal][0] if m.get(merkmal) else None
    return w, w


def menge(w):
    return set() if w is None else set(w) if isinstance(w, list) else {w}


def messe(gold, lesung):
    """gold: Fall -> Wert oder None. lesung: Fall -> (Angabe oder None, bester Wert).

    wert: Übereinstimmung in den Fällen, in denen Gold etwas nennt (bei mehreren Werten Schnitt durch Vereinigung).
    verlaesslich: Anteil der behaupteten Werte, die Gold auch nennt."""
    genannt, angaben = [f for f in gold if gold[f] is not None], [f for f in gold if lesung[f][0] is not None]
    beide = len(set(genannt) & set(angaben))
    treffer = [len(menge(gold[f]) & menge(lesung[f][1])) / len(menge(gold[f]) | menge(lesung[f][1])) for f in genannt]
    behauptet = [w in menge(gold[f]) for f in angaben for w in menge(lesung[f][0])]
    return {'genannt': len(genannt), 'angaben': len(angaben), 'erkennen_f1': f1(beide, len(angaben) - beide, len(genannt) - beide),
            'wert': round(sum(treffer) / len(treffer), 4) if treffer else None,
            'verlaesslich': round(sum(behauptet) / len(behauptet), 4) if behauptet else None}


def main(ziel, golddateien, erlaubtdateien, leser):
    merkmale = []
    for d in erlaubtdateien:
        with open(d, encoding='utf8') as f:
            merkmale += [m['id'] for m in json.load(f)]

    def lade(dateien):
        faelle = collections.defaultdict(dict)
        for z in (z for d in dateien.split(',') for z in lies(d)):
            faelle[z['fall']].update(z['m'] if 'm' in z else z)
        return faelle
    gold, gelesen = lade(golddateien), {x: lade(x) for x in leser}
    faelle = sorted(set(gold).intersection(*gelesen.values()))
    ergebnis = {'faelle': len(faelle), 'leser': {}}
    for name, g in gelesen.items():
        kopf = any(isinstance(v, dict) for v in g[faelle[0]].values())
        je = {k: messe({f: aus_lesung(gold[f], k)[0] for f in faelle}, {f: wahl(g[f][k]) if kopf else aus_lesung(g[f], k) for f in faelle}) for k in merkmale}
        mittel = {x: round(sum(v) / len(v), 4) for x in ('erkennen_f1', 'wert', 'verlaesslich') if (v := [m[x] for m in je.values() if m[x] is not None and m['genannt'] >= 20])}
        ohne_llm = [k for k, m in je.items() if m['angaben'] >= 20 and m['verlaesslich'] >= .7]
        ergebnis['leser'][os.path.basename(name.split(',')[0])] = {'mittel_ab_20_genannten': mittel, 'verlaesslich_genug': ohne_llm, 'je_merkmal': je}
        print(name, mittel, len(ohne_llm), 'von', len(je), 'Merkmalen verlässlich genug')
    with open(ziel, 'w', encoding='utf8') as f:
        json.dump(ergebnis, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    argv = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(argv) < 2 or set(schalter) != {'gold', 'erlaubt'}:
        sys.exit(__doc__)
    main(argv[0], schalter['gold'], schalter['erlaubt'].split(','), argv[1:])
