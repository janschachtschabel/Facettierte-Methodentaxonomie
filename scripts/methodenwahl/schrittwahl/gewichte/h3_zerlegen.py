"""H3: Wertanteile der Sieger (Messpunkt FMT_ZERL_DATEI aus gewichte/h3/messpatch.patch).

  python h3_zerlegen.py <zerl.jsonl> <urteile,…> [--methode=brainstorming]

Ohne --methode: Schritte, in denen die gewählte (freie) Methode mit 0 beurteilt ist und ein mit 2 beurteilter Kandidat frei war;
Mittel der Differenz je Wertanteil zwischen Sieger und bestem passendem Kandidaten. Mit --methode: Schritte, die diese Methode
gewinnt, gegen den besten anderen freien Kandidaten. Ausgabe als JSON auf stdout (nur Zählungen und Mittel).
"""
import collections
import json
import statistics as st
import sys


def main(zerl, quellen, methode=None):
    U = collections.defaultdict(dict)
    for p in quellen.split(','):
        for z in open(p, encoding='utf8'):
            if z.strip():
                d = json.loads(z)
                U[d['fall']].update({k: int(v) for k, v in d['phasen'][0]['u'].items()})
    R = [json.loads(z) for z in open(zerl, encoding='utf8')]
    diff, sieger, gegner = collections.defaultdict(list), collections.Counter(), collections.Counter()
    for r in R:
        if r['fest']:
            continue
        g, k = r['gew'], r['k']
        if methode:
            if g != methode:
                continue
            frei = [(n, v) for n, v in k.items() if n != g and not v['fest'] and v['v'] is None]
        else:
            u = U.get(r['fall'], {})
            if u.get(g) != 0:
                continue
            frei = [(n, v) for n, v in k.items() if n != g and not v['fest'] and v['v'] is None and u.get(n) == 2]
        if not frei:
            continue
        n, o = max(frei, key=lambda x: x[1]['w'])
        sieger[g] += 1
        gegner[n] += 1
        b = k[g]
        for t in set(b['t']) | set(o['t']):
            diff[t].append(b['t'].get(t, 0) - o['t'].get(t, 0))
        diff['gesamt'].append(b['w'] - o['w'])
    n = len(diff['gesamt'])
    teile = {t: {'mittel': round(st.mean(v), 3), 'dafuer': sum(x > 0 for x in v), 'faelle': len(v)}
             for t, v in sorted(diff.items(), key=lambda x: -abs(st.mean(x[1]))) if abs(st.mean(v)) >= 0.02}
    print(json.dumps({'schritte': n, 'sieger': dict(sieger.most_common(12)), 'gegner': dict(gegner.most_common(12)), 'anteile': teile},
                     ensure_ascii=False, indent=1))


if __name__ == '__main__':
    opt = {a.split('=')[0][2:]: a.split('=', 1)[1] for a in sys.argv[3:] if a.startswith('--')}
    main(sys.argv[1], sys.argv[2], opt.get('methode'))
