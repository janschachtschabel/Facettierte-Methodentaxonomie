"""Wie viel sagt ein einzelnes Merkmal über die Kette, allein und zusätzlich zu den neun, je nachdem ob der Text es nennt?

  python scripts/kettenfix/vergleich/einzelbeitrag.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <merkmal> <ergebnis.json>

Dateien wie bei parameter_messen.py. Die Tabelle lernt an allen Fällen gemeinsam (fünffach geprüft, drei Mischungen), nur die Auswertung ist
nach der Grundlage der Lesung getrennt: genannt (2), erschlossen (1) oder ohne Angabe. Beschreibend; über die Aufnahme entscheidet allein parameter_messen.py.
Zum Vergleich steht jedes der neun Merkmale allein und sein Verlust beim Weglassen dabei. Braucht scikit-learn und numpy.
"""
import json
import os
import statistics
import sys

from merkmale_messen import FELDER, lies
from parameter_messen import gewinn, kreuz, lade


def grundlage(v):
    if not v or v[0] in ('keine-angabe', []):
        return 'ohne Angabe'
    return 'genannt' if v[1] == 2 else 'erschlossen'


def mittel(r):
    return {'log2': statistics.fmean(x[0] for x in r), 'passend': 100 * statistics.fmean(x[1] for x in r)}


def beitrag(faelle, merkmal, neun, rechne=map):
    haeufigkeit, allein, ohne, mit = rechne(kreuz, [faelle] * 4, [[], [merkmal], neun, [*neun, merkmal]])
    erg = {}
    for g in ('alle', 'genannt', 'erschlossen', 'ohne Angabe'):
        ix = [i for i, d in enumerate(faelle) if g in ('alle', d['grundlage'])]
        if len(ix) < 2:
            continue
        h, a, o, m = ([r[i] for i in ix] for r in (haeufigkeit, allein, ohne, mit))
        erg[g] = {'faelle': len(ix), 'haeufigkeit': mittel(h), 'allein': {**mittel(a), 'gewinn': gewinn(a, h)}, 'neun': mittel(o), 'mit': mittel(m), 'zusatz': gewinn(m, o)}
    return erg


def main(ordner, sechs, sieben, merkmal, ziel):
    from concurrent.futures import ProcessPoolExecutor
    faelle = lade(ordner, sechs, sieben)
    quellen = [lies(p) for p in (sechs, sieben)]
    for d in faelle:
        d['grundlage'] = grundlage(next((q[d['fall']]['m'][merkmal] for q in quellen if merkmal in q[d['fall']]['m']), None))
    with ProcessPoolExecutor() as pool:
        erg = {'merkmal': merkmal, **beitrag(faelle, merkmal, FELDER, pool.map)}
        saetze = [[], FELDER, *([f] for f in FELDER), *([x for x in FELDER if x != f] for f in FELDER)]
        r = list(pool.map(kreuz, [faelle] * len(saetze), saetze))
        n = len(FELDER)
        erg['neun_einzeln'] = {f: {'allein': {**mittel(r[2 + i]), 'gewinn': gewinn(r[2 + i], r[0])}, 'zusatz_zu_den_uebrigen_acht': gewinn(r[1], r[2 + n + i])} for i, f in enumerate(FELDER)}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    b = lambda x: '%+.3f (%+.3f bis %+.3f)' % tuple(x['log2']) + ', passend %+.1f (%+.1f bis %+.1f)' % tuple(x['passend'])
    for g, x in erg.items():
        if isinstance(x, dict) and 'faelle' in x:
            print(f"{g:12} {x['faelle']:5} Fälle | häufigste {x['haeufigkeit']['passend']:.1f} | allein {x['allein']['passend']:.1f}, {b(x['allein']['gewinn'])} | neun {x['neun']['passend']:.1f} | zusätzlich {b(x['zusatz'])}")
    for f, x in sorted(erg['neun_einzeln'].items(), key=lambda y: -y[1]['allein']['gewinn']['log2'][0]):
        print(f"{f:18} allein {x['allein']['passend']:.1f}, {b(x['allein']['gewinn'])} | zu den übrigen acht {b(x['zusatz_zu_den_uebrigen_acht'])}")


if __name__ == '__main__':
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    a = sys.argv[1:]
    main(*map(os.path.abspath, a[:3]), a[3], os.path.abspath(a[4]))
