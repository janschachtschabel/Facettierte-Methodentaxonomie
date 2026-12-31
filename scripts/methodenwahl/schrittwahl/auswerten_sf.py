"""Auswertung von messen_sf.mts (PLAN.md, Abschnitt „Sozialform je Schritt“).

  python auswerten_sf.py <sf.jsonl> <aus.json>

Je Satz (zurueck, wlo) und Variante (quelle × phasenteil),
gepaart gegen keine/aus an denselben Schritten: (a) passt gut unter den beurteilten Schritten, (b) Methode in der Phase verwendet.
Bereich: 2.000 Ziehungen über Abläufe bzw. Anbieter. Nur Anteile und Zählungen.
"""
import collections
import json
import sys

import numpy as np


def bereich(werte, gruppen, n=2000, seed=42):
    """Mittel und 95-%-Bereich über Gruppen gezogen."""
    werte = np.asarray(werte, float)
    g = np.unique(np.asarray(gruppen), return_inverse=True)[1]
    k = g.max() + 1 if len(g) else 0
    if not k:
        return [None, None, None]
    s = np.bincount(g, werte, k)
    c = np.bincount(g, None, k)
    r = np.random.default_rng(seed)
    z = r.integers(0, k, (n, k))
    m = s[z].sum(1) / np.maximum(c[z].sum(1), 1)
    return [round(100 * werte.mean(), 1), round(100 * np.percentile(m, 2.5), 1), round(100 * np.percentile(m, 97.5), 1)]


def main(ein, aus):
    R = collections.defaultdict(dict)
    for z in open(ein, encoding='utf8'):
        d = json.loads(z)
        R[(d['satz'], d['fall'])][(d['quelle'], d['phasenteil'])] = d
    erg = {'stand': '2026-12-31', 'messplan': 'evaluation/methodenwahl/schrittwahl/PLAN.md (Sozialform je Schritt)', 'saetze': {}}
    for satz in ('zurueck', 'wlo'):
        F = [v for (s, _), v in R.items() if s == satz and ('keine', False) in v]
        x = {'faelle': len(F), 'varianten': {}}
        for var in [('keine', True), ('urteil', False), ('urteil', True), ('regel', False), ('regel', True)]:
            gut_d, gut_g, ver_d, ver_g, ver_b, ver_v, gut_b, gut_v = [], [], [], [], [], [], [], []
            schritte = gesetzt = 0
            for f in F:
                if var not in f:
                    continue
                b, v = f[('keine', False)]['schritte'], f[var]['schritte']
                if len(b) != len(v):
                    continue
                gr = f[var]['gruppe']
                # Schritte mit gesetzter Form (bei „keine“: alle)
                ix = [i for i, s in enumerate(v) if (s['sf'] if var[0] != 'keine' else True)]
                schritte += len(v)
                gesetzt += len(ix)
                if not ix:
                    continue
                vb = np.mean([b[i]['verwendet'] for i in ix])
                vv = np.mean([v[i]['verwendet'] for i in ix])
                ver_d.append(vv - vb); ver_g.append(gr); ver_b.append(vb); ver_v.append(vv)
                jb = [b[i]['u'] for i in ix if b[i]['u'] is not None]
                jv = [v[i]['u'] for i in ix if v[i]['u'] is not None]
                if jb and jv:
                    gb, gv = np.mean([u == 2 for u in jb]), np.mean([u == 2 for u in jv])
                    gut_d.append(gv - gb); gut_g.append(gr); gut_b.append(gb); gut_v.append(gv)
            x['varianten'][f'{var[0]}, phasenteil {"an" if var[1] else "aus"}'] = {
                'faelle': len(ver_d), 'schritte': schritte, 'schritte_mit_form': gesetzt,
                'anteil_schritte_mit_form': round(100 * gesetzt / schritte, 1) if schritte else None,
                'verwendet_ohne_wahl': bereich(ver_b, ver_g), 'verwendet': bereich(ver_v, ver_g), 'verwendet_gegen_ohne_wahl': bereich(ver_d, ver_g),
                'passt_gut_ohne_wahl': bereich(gut_b, gut_g), 'passt_gut': bereich(gut_v, gut_g), 'passt_gut_gegen_ohne_wahl': bereich(gut_d, gut_g),
                'faelle_passt_gepaart': len(gut_d)}
        erg['saetze'][satz] = x
    json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    print(json.dumps(erg, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main(sys.argv[1], sys.argv[2])
