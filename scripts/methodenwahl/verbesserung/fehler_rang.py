"""A1 des Messplans evaluation/methodenwahl/verbesserung/PLAN.md: Platz und Ursache je verwendeter Einzelmethode (WLO, Faltentabellen).

  python fehler_rang.py <werte.jsonl aus werte_je_fall.mts falten:…> <app-verwendet.jsonl> <grossformen.json> <ausgabe.json>
"""
import collections
import json
import os
import sys

D = os.environ.get('FMT_NB_DATEN', 'C:/Users/jan/github/fmt-nachbewertung-daten')
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]


def main(werte, faelle, grossd, aus):
    gross = set(json.load(open(grossd, encoding='utf8')))
    F = {d['fall']: d for d in zeilen(faelle)}
    d2 = {d['fall'] for d in zeilen(os.path.join(D, 'faelle-wlo.jsonl')) if d.get('d2')}
    uw = {d['fall']: {k: int(v) for k, v in d['phasen'][0]['u'].items()} for d in zeilen(os.path.join(D, 'urteile-wlo.jsonl'))}
    lern = collections.Counter()
    for d in zeilen(os.path.join(D, 'urteile.jsonl')):
        lern.update({k for p in d['phasen'] for k, u in p['u'].items() if int(u) == 2})
    for f in F.values():
        lern.update(set(f['ok']))
    STUFEN = [(1, '1'), (5, '2-5'), (10, '6-10'), (20, '11-20'), (50, '21-50'), (10 ** 9, 'später')]
    erg = {}
    for satz in ('wlo', 'd2'):
        platz, ursache, z = collections.Counter(), collections.Counter(), collections.Counter()
        unter = {1: [], 5: [], 10: []}
        for d in zeilen(werte):
            if not d['w'] or (satz == 'd2' and d['fall'] not in d2):
                continue
            ohne = set(d.get('ohne_grund') or [])
            rang = sorted((k for k in d['w'] if k not in gross), key=lambda k: (-d['w'][k], k))
            pos = {k: i + 1 for i, k in enumerate(rang)}
            ok = F[d['fall']]['ok']
            gesucht = [k for k in ok if k not in gross and k in pos]
            z['fehlt_im_katalog_oder_hilfe'] += sum(1 for k in ok if k not in gross and k not in pos)
            z['grossform_verwendet'] += sum(1 for k in ok if k in gross)
            if not gesucht:
                continue
            z['faelle'] += 1
            for n in unter:
                unter[n].append(sum(pos[k] <= n for k in gesucht) / len(gesucht))
            oben = rang[:5]
            gut_oben = any(uw.get(d['fall'], {}).get(k) == 2 for k in oben)
            for k in gesucht:
                p = pos[k]
                platz[next(s for g, s in STUFEN if p <= g)] += 1
                if p <= 5:
                    continue
                z['nichttreffer'] += 1
                z['nichttreffer_mit_passt_gut_oben'] += gut_oben
                if k in ohne:
                    ursache['kein eigener Grundwert'] += 1
                elif lern[k] < 20:
                    ursache['selten (unter 20 Lernfälle)'] += 1
                else:
                    ursache['Platz ' + next(s for g, s in STUFEN if p <= g)] += 1
        erg[satz] = {'faelle': z['faelle'], 'treffer_anteil_je_fall': {f'unter {n}': round(100 * sum(v) / len(v), 1) for n, v in unter.items()},
                     'platz_der_verwendeten': dict(platz), 'nichttreffer': z['nichttreffer'], 'ursache': dict(ursache.most_common()),
                     'nichttreffer_mit_passt_gut_unter_5': z['nichttreffer_mit_passt_gut_oben'],
                     'verwendet_nicht_gewertet': {'grossform': z['grossform_verwendet'], 'nicht_unter_den_methoden': z['fehlt_im_katalog_oder_hilfe']}}
    with open(aus, 'w', encoding='utf8', newline='\n') as f:
        json.dump({'stand': '2026-12-31', 'messplan': 'evaluation/methodenwahl/verbesserung/PLAN.md (A1)', **erg}, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(json.dumps(erg, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main(*sys.argv[1:5])
