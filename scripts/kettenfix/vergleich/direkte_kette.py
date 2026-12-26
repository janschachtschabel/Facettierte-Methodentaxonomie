"""Kette aus den Merkmalen, direkt vom Sprachmodell genannt oder beides je zur Hälfte. Messplan evaluation/kettenfix/parameterlisten/DIREKTE-KETTE.md.

  python scripts/kettenfix/vergleich/direkte_kette.py <Ordner der Lesungen> <GeistBERT-Vorhersagen der dev-Fälle> <Kettentabelle ohne die dev-Fälle> <wlo-stellen.jsonl> <ergebnis.json>

Der Ordner enthält K (Opus, Maßstab), HK und SKD (Haiku und Sonnet nennen die Kette direkt), D2 (Merkmale von Haiku) und N (Merkmale von Sonnet).
"""
import json
import math
import os
import sys

from mehrere_leser import aus_geistbert, aus_llm, gemeinsam, mit_nennung
from merkmale_messen import FELDER, lies
from parameter_messen import bereich

LESER = {'Haiku': ('D2', 'HK'), 'Sonnet': ('N', 'SKD')}
WEGE = ['Merkmale', 'direkt', 'gemischt', 'gemischt, nur erste genannte']


def aus_tabelle(tabelle, zeile):
    s = list(tabelle['achsen'])
    for x, p in zeile.items():
        for i, g in enumerate(tabelle['gewichte'].get(x, [])):
            s[i] += p * g
    e = [math.exp(x - max(s)) for x in s]
    return {k: x / sum(e) for k, x in zip(tabelle['ketten'], e)}


def genannt(d):
    return list(dict.fromkeys(k for k in (d.get('kette'), d.get('zweite')) if k))


def wege(p, ketten):
    """Je Weg die Ketten in ihrer Reihenfolge."""
    rang = lambda q: sorted(q, key=lambda k: -q[k])
    return dict(zip(WEGE, (rang(p), ketten, rang(mit_nennung(p, ketten)), rang(mit_nennung(p, ketten[:1])))))


def einigkeit(faelle):
    o = dict.fromkeys(('einig', 'einig_passend', 'uneins', 'nur_merkmale', 'nur_direkt', 'beide', 'keiner'), 0)
    for w, ok in faelle:
        m, d = (w[x][:1] for x in ('Merkmale', 'direkt'))
        a, b = (bool(ok & set(x)) for x in (m, d))
        if m == d:
            o['einig'] += 1
            o['einig_passend'] += a
        else:
            o['uneins'] += 1
            o['beide' if a and b else 'nur_merkmale' if a else 'nur_direkt' if b else 'keiner'] += 1
    return o


def main(ordner, geistbert, tabelle, stellen, ziel):
    gb, opus, frueher = lies(geistbert), lies(ordner, 'K.jsonl'), lies(stellen)
    with open(tabelle, encoding='utf8') as f:
        T = json.load(f)
    massstab = {'Opus': {f: set(genannt(d)) for f, d in opus.items()},
                'Sonnet, frühere Lesung': {f: {d['merkmale']['kette'], *d['kette_ok']} for f, d in frueher.items() if d['merkmale'].get('kette')}}
    prozent = lambda d: [round(100 * x, 1) for x in bereich([float(x) for x in d])]
    erg = {}
    for leser, (merkmale, kette) in LESER.items():
        m, k = lies(ordner, f'{merkmale}.jsonl'), lies(ordner, f'{kette}.jsonl')
        w = {f: wege(aus_tabelle(T, gemeinsam(aus_geistbert(gb[f], FELDER), aus_llm(m[f]['m'], FELDER))), genannt(k[f])) for f in sorted(gb) if f in m and f in k}
        for name, ok in massstab.items():
            faelle = [(x, ok[f]) for f, x in w.items() if f in ok]
            passt = {(weg, n): [bool(o & set(x[weg][:n])) for x, o in faelle] for weg in WEGE for n in (1, 2)}
            erg[f'{leser} | Maßstab {name}'] = {
                'faelle': len(faelle),
                'erste_passt': {weg: prozent(passt[weg, 1]) for weg in WEGE},
                'eine_von_zweien_passt': {weg: prozent(passt[weg, 2]) for weg in WEGE},
                'gegen_merkmale': {weg: prozent([a - b for a, b in zip(passt[weg, 1], passt['Merkmale', 1])]) for weg in WEGE[1:]},
                'gemischt_gegen_direkt': prozent([a - b for a, b in zip(passt['gemischt', 1], passt['direkt', 1])]),
                'einigkeit': einigkeit(faelle)}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    for n, x in erg.items():
        print(n, x['faelle'], 'Fälle')
        for weg in WEGE:
            print(f'  {weg:30} erste {x["erste_passt"][weg]} eine von zweien {x["eine_von_zweien_passt"][weg]} gegen Merkmale {x["gegen_merkmale"].get(weg, "")}')
        print('  gemischt gegen direkt', x['gemischt_gegen_direkt'], x['einigkeit'])


if __name__ == '__main__':
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
