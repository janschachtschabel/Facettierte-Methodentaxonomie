"""SetFit-/Klassifikator-Lesungen in die Kettenwahl einspeisen (Bericht 3.12).

    python3 scripts/kettenfix/setfit_auswerten.py lesung <vorhersagen.jsonl> <ausgabe.jsonl> [--schwelle=0.5] [--nur-merkmale]
    python3 scripts/kettenfix/setfit_auswerten.py werten name=plaene.jsonl ...   (erste Angabe = Bezug für McNemar)

Die Lesung geht als FMT_LESEN an scripts/kettenfix/plaene.mts; faire Tabellen (Kettenmodell --holdout, Kettenwerte nur
auf q+w+s) über FMT_KETTENMODELL und FMT_KETTENWERTE.
"""
import json, os, sys
from math import comb

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
NAMEN = {'stundenprodukt': 'produkt', 'stundenfunktion': 'funktion', 'sozialform': 'organisation'}


def lesung(src, dst, schwelle=0.0, nur_merkmale=False):
    with open(dst, 'w') as o:
        for z in open(src):
            d = json.loads(z)
            r = {'fall': d['fall']}
            for k, v in d.items():
                if k in ('fall', 'kette') or not v.get('wert') or v['p'] < schwelle:
                    continue
                if nur_merkmale and k in ('zielart', 'handlung'):
                    continue
                r['handlung' if k == 'handlung' else NAMEN.get(k, k)] = [v['wert']] if k == 'handlung' else v['wert']
            o.write(json.dumps(r) + '\n')


def werten(laeufe):
    gold = {d['fall']: d for d in map(json.loads, open(os.path.join(ROOT, 'evaluation/kettenfix/ketten-gold.jsonl')))}
    ok = lambda f, k: k == gold[f]['beste'] or k in gold[f]['auch_gut']
    P = {n: {d['fall']: d['kette'] for d in map(json.loads, open(p))} for n, p in laeufe}
    bezug = laeufe[0][0]
    F = [f for f in P[bezug] if f in gold and not gold[f]['passt_keine']]
    for n in P:
        a = sum(ok(f, P[n][f]) for f in F)
        e = sum(P[n][f] == gold[f]['beste'] for f in F)
        b = sum(ok(f, P[n][f]) and not ok(f, P[bezug][f]) for f in F)
        c = sum(ok(f, P[bezug][f]) and not ok(f, P[n][f]) for f in F)
        p = min(1, 2 * sum(comb(b + c, i) for i in range(min(b, c) + 1)) / 2 ** (b + c)) if b + c else 1
        print(f'{n:8} akzeptabel {a / len(F):.1%}  exakt {e / len(F):.1%}  gegen {bezug} {b}:{c} (p = {p:.3f})')


if __name__ == '__main__':
    if sys.argv[1] == 'lesung':
        opt = {a.split('=')[0]: a.split('=')[1] if '=' in a else True for a in sys.argv[4:]}
        lesung(sys.argv[2], sys.argv[3], float(opt.get('--schwelle', 0)), bool(opt.get('--nur-merkmale')))
    else:
        werten([a.split('=', 1) for a in sys.argv[2:]])
