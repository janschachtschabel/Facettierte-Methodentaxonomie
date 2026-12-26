"""Wie sicher sind die neuen Merkmale aus Texten zu lesen, und genügt die Kurzform der Antwort? Messplan evaluation/merkmale-texte/LIESMICH.md.

  python scripts/kettenfix/vergleich/textprobe.py <Ordner evaluation/merkmale-texte> <unlesbare Angaben der Kurzform in %> <ergebnis.json>

Lesungen je Block: S1 und S2 (Sonnet, lange Antwort), SK (Sonnet, Kurzform, nicht für jeden Block), H1 (Haiku).
"""
import glob
import json
import os
import statistics
import sys

from merkmale_messen import lies
from uebereinstimmung import vergleich, wert


def nur_genannt(lesung):
    return {f: {'m': {k: v for k, v in d['m'].items() if v and v[-1] == 2}} for f, d in lesung.items()}


def gesetzt(lesung, k, quelle=''):
    z = [wert(d['m'], k) is not None for f, d in lesung.items() if f.startswith(quelle)]
    return 100 * sum(z) / len(z)


def gleich(a, b, k):
    z = [wert(a[f]['m'], k) == wert(b[f]['m'], k) for f in set(a) & set(b)]
    return 100 * sum(z) / len(z)


def kurzform_genuegt(gleich_lang, gleich_kurz, gesetzt_lang, gesetzt_kurz, unlesbar):
    return gleich_kurz >= gleich_lang - 2 and abs(gesetzt_kurz - gesetzt_lang) <= 2 and unlesbar <= 1


def main(ordner, unlesbar, ziel):
    merkmale = {}
    for p in sorted(glob.glob(os.path.join(ordner, 'T*-erlaubt.json'))):
        t = os.path.basename(p).split('-')[0]
        reihe = [n for n in ('S1', 'S2', 'SK', 'H1') if os.path.exists(os.path.join(ordner, 'lesungen', f'{t}-{n}.jsonl'))]
        l = {n: lies(ordner, 'lesungen', f'{t}-{n}.jsonl') for n in reihe}
        with open(p, encoding='utf8') as f:
            felder = [m['id'] for m in json.load(f)]
        genannt = {n: nur_genannt(x) for n, x in l.items()}
        for k in felder:
            merkmale[k] = {'gesetzt_ablaeufe': gesetzt(l['S1'], k, 'u-'), 'gesetzt_wlo': gesetzt(l['S1'], k, 'x-'),
                           'gesetzt': {n: gesetzt(l[n], k) for n in reihe}, 'gleich_mit_S1': {n: gleich(l['S1'], l[n], k) for n in reihe[1:]},
                           'sonnet_sonnet': vergleich(l['S1'], l['S2'], k), 'sonnet_haiku': vergleich(l['S1'], l['H1'], k),
                           'sonnet_haiku_nur_genannt': vergleich(genannt['S1'], genannt['H1'], k)}
    mittel = lambda f: statistics.fmean(f(x) for x in merkmale.values() if 'SK' in x['gesetzt'])
    form = {'gleich_lang': mittel(lambda x: x['gleich_mit_S1']['S2']), 'gleich_kurz': mittel(lambda x: x['gleich_mit_S1']['SK']),
            'gesetzt_lang': mittel(lambda x: x['gesetzt']['S1']), 'gesetzt_kurz': mittel(lambda x: x['gesetzt']['SK']), 'unlesbar': float(unlesbar)}
    erg = {'kurzform': {**form, 'genuegt': kurzform_genuegt(**form)}, 'merkmale': merkmale}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(erg['kurzform'])
    zahl = lambda x, n: '–' if x is None else f'{x:.{n}f}'.replace('.', ',')
    print('| Merkmal | Angabe in Abläufen % | in WLO % | Kappa Sonnet/Sonnet | Kappa Sonnet/Haiku | nur genannt | gleich, wenn beide setzen % |\n|---|---:|---:|---:|---:|---:|---:|')
    for k, x in sorted(merkmale.items(), key=lambda x: -(x[1]['sonnet_haiku']['kappa'] or 0)):
        s, h, g = x['sonnet_sonnet'], x['sonnet_haiku'], x['sonnet_haiku_nur_genannt']
        print(f"| {k} | {zahl(x['gesetzt_ablaeufe'], 0)} | {zahl(x['gesetzt_wlo'], 0)} | {zahl(s['kappa'], 2)} | {zahl(h['kappa'], 2)} | {zahl(g['kappa'], 2)} | {zahl(h['gleich_wenn_beide'], 0)} |")


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(os.path.abspath(sys.argv[1]), sys.argv[2], os.path.abspath(sys.argv[3]))
