"""R0, Gegenprobe zum Summandenvergleich der Leiter: Vorsprung der App-Methode vor der Vergleichsmethode je Summand in drei Gruppen.

  python r0_summanden.py <leiter-ordner> <falten> <aus.json>
A: S1 passt gut, App nicht (Vergleich S1-Methode). B: App passt gut, S1 nicht (Vergleich S1-Methode). C: App traf eine im Beitrag
verwendete Methode (Vergleich nächster freier Kandidat nach Wert). Dazu die Rang-1-Fälle: S1-Methode lag vorn und wurde nicht genommen.
"""
import collections, glob, json, os, sys
import numpy as np
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
TEILE = ['grund', 'stundenwert', 'elementteil', 'phasenwert', 'schrittwert_grund', 'schrittwert_zeilen', 'sonstiges', 'hinweis']


def main(o, falten, aus):
    F = zeilen(os.path.join(o, 'faelle.jsonl'))
    U = {}
    for p in ('urteile-probe.jsonl', 'urteile.jsonl'):
        for d in zeilen(os.path.join(o, p)):
            for x in d['schritte']:
                for k, w in x['u'].items():
                    U[(d['fall'], x['nr'], k)] = w[0]
    S1 = {(d['fall'], x['nr']): x['k'] for d in zeilen(os.path.join(o, 'S1.jsonl')) for x in d['schritte']}
    K = {(s['fall'], s['s']): s for s in zeilen(os.path.join(o, 'kand-S0.jsonl'))}
    ver = {}
    for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
        for d in zeilen(p):
            ver[d['fall']] = set(d['methoden'])
    gr = collections.defaultdict(list)
    rang1 = collections.Counter()
    for d in F:
        plan = [x['S0'] for x in d['schritte']]
        for x in d['schritte']:
            s = K.get((d['fall'], x['schritt']))
            k0, k1 = x['S0'], S1.get((d['fall'], x['nr']))
            if not s or k0 not in s['k']:
                continue
            frei = sorted(s['k'], key=lambda a: -s['k'][a][8])
            ab = lambda a, b: [(s['k'][a][i] or 0) - (s['k'][b][i] or 0) for i in range(8)] + [s['k'][a][8] - s['k'][b][8]]
            u0, u1 = U.get((d['fall'], x['nr'], k0)), U.get((d['fall'], x['nr'], k1))
            if k1 and k1 != k0 and k1 in s['k'] and u0 is not None and u1 is not None:
                if u1 == 2 and u0 < 2:
                    gr['A_s1_gut_app_nicht'].append(ab(k0, k1))
                    if frei.index(k1) == 0:
                        grund = 'im Plan an anderem Schritt' if k1 in plan else ('nicht vorn nach Zeit oder Regel' if frei[0] != k0 else 'sonst')
                        rang1[grund] += 1
                elif u0 == 2 and u1 < 2:
                    gr['B_app_gut_s1_nicht'].append(ab(k0, k1))
            if k0 in ver.get(d['fall'], ()):
                andere = [a for a in frei if a != k0]
                if andere:
                    gr['C_app_traf_verwendete'].append(ab(k0, andere[0]))
    out = {'hinweis': 'Vorsprung der App-Methode je Summand (App minus Vergleich), Mittel und Median, und wie oft jeder Summand der größte ist. '
                      'Werte aus dem lokalen Dump am Stand A0. Nur Zählungen und Maße.', 'gruppen': {}}
    for g, L in gr.items():
        M = np.array(L)
        out['gruppen'][g] = {'schritte': len(L),
                             'mittel': {t: round(float(M[:, i].mean()), 3) for i, t in enumerate(TEILE + ['wert'])},
                             'median': {t: round(float(np.median(M[:, i])), 3) for i, t in enumerate(TEILE + ['wert'])},
                             'groesster': dict(collections.Counter(TEILE[int(np.argmax(r[:8]))] for r in M)),
                             'anteil_stundenwert_groesser_als_abstand': round(100 * float(np.mean(M[:, 1] > M[:, 8])), 1)}
    out['rang1_nicht_genommen'] = dict(rang1)
    json.dump(out, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    for g, v in out['gruppen'].items():
        print(g, v['schritte'], 'Mittel', {t: v['mittel'][t] for t in ('stundenwert', 'phasenwert', 'schrittwert_zeilen', 'grund', 'wert')}, 'Median SW', v['median']['stundenwert'], v['groesster'])
    print('Rang 1', dict(rang1))


if __name__ == '__main__':
    main(*sys.argv[1:4])
