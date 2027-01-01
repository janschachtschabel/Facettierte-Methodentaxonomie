"""M2 (Verlust) und M3 (Obergrenze der Leitmethode) aus verlust.mts mit --dauer.

  python auswerten_verlust_dauer.py <verlust.jsonl> [<verlust.jsonl> …] <aus.json>

M2 je Satz und Variante: Stand jedes Ziels (verwendete Methode) wie auswerten_verlust.py, Gründe der Zurückstellung mit
Mehrfachnennung und allein, beim Grund „zurueckgestellt“ (Kontext) die Regeln des Kontextmalus (mehrfach und allein) und
fremdVorab. M3: bester Rang jedes Ziels über die Hauptschritte nach dem Wert, unter den Kandidaten ohne andere
Zurückstellung als die Schrittzeit und im ganzen Katalog (ohne r3/r4); Anteile Platz 1, bis 3, bis 5, dazu im Plan.
Varianten: ohne (alle Fälle), ohne_bekannt und dauer (nur Fälle mit bekannter Dauer, gepaart).
"""
import collections
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from auswerten_verlust import STAENDE, stand  # noqa: E402


def m2(F):
    st, gm, ga, rm, ra, fv = (collections.Counter() for _ in range(6))
    ziele = zur = 0
    for d in F:
        plan = set(d['plan'])
        for z in d['ziele']:
            s, g = stand(z, d['schritte'], plan)
            st[s] += 1
            ziele += 1
            if s != 'danach_zurueckgestellt':
                continue
            for x in g:
                gm[x] += 1
            if len(g) == 1:
                ga[g[0]] += 1
            if 'zurueckgestellt' in g:
                zur += 1
                # der Schritt mit dem besten Stand: der erste mit diesem Ziel als zurückgestellt
                m = next((s2['ziele'][z].get('malus') for s2 in d['schritte'] if z in s2['ziele'] and s2['ziele'][z]['g'] == g and s2['ziele'][z].get('malus')), None)
                if m:
                    regeln = sorted({r.split('-')[0] + ('-' + '-'.join(r.split('-')[1:3]) if r.startswith(('anlass', 'einsatzposition')) else '') for r in m['regeln']})
                    for r in regeln:
                        rm[r] += 1
                    if m['fremdVorab']:
                        fv['fremdVorab'] += 1
                    if m['w'] < 3.0:
                        fv['malus_unter_3'] += 1
                    art = (['fremdVorab'] if m['fremdVorab'] else []) + (regeln if m['w'] >= 3.0 else [])
                    if len(art) == 1:
                        ra[art[0]] += 1
    p = lambda c, n: {k: [v, round(100 * v / max(n, 1), 1)] for k, v in c.most_common()}
    nz = st['danach_zurueckgestellt']
    return {'faelle': len(F), 'ziele': ziele, 'stand': {k: [st[k], round(100 * st[k] / max(ziele, 1), 1)] for k in STAENDE},
            'gruende_mehrfach': p(gm, nz), 'gruende_allein': p(ga, nz),
            'kontext': {'ziele': zur, 'regeln_mehrfach': p(rm, zur), 'allein': p(ra, zur), 'fremdVorab_und_malus': p(fv, zur)}}


def m3(F):
    n = 0
    c = collections.Counter()
    for d in F:
        plan = set(d['plan'])
        haupt = [s['m3'] for s in d['schritte'] if s.get('m3')]
        if not haupt:
            c['faelle_ohne_werte_im_hauptschritt'] += 1
            continue
        for z in d['ziele']:
            kat = [h['z'][z][1] for h in haupt if h['z'].get(z) and h['z'][z][1] is not None]
            if not kat:
                c['ziel_nicht_im_katalog'] += 1
                continue
            n += 1
            rk = [h['z'][z][0] for h in haupt if h['z'][z][0] is not None]
            r, k = (min(rk) if rk else None), min(kat)
            c['im_plan'] += z in plan
            c['kandidat'] += r is not None
            for g in (1, 3, 5, 10):
                c[f'kandidaten_bis_{g}'] += r is not None and r <= g
                c[f'katalog_bis_{g}'] += k <= g
                # Obergrenze der Leitmethode mit K Vorschlägen: schon im Plan oder nur wegen der Schrittzeit zurück und unter den ersten g
                c[f'plan_oder_kandidaten_bis_{g}'] += z in plan or (r is not None and r <= g)
    return {'ziele': n, **{k: [v, round(100 * v / max(n, 1), 1)] for k, v in c.items() if not k.startswith(('faelle', 'ziel_'))},
            'faelle_ohne_werte_im_hauptschritt': c['faelle_ohne_werte_im_hauptschritt'], 'ziele_nicht_im_katalog': c['ziel_nicht_im_katalog']}


def main(*arg):
    ein, aus = arg[:-1], arg[-1]
    R = collections.defaultdict(lambda: collections.defaultdict(dict))
    for p in ein:
        for z in open(p, encoding='utf8'):
            d = json.loads(z)
            R[d['satz']][d['fall']][d['v']] = d
            if d['satz'] == 'wlo' and d.get('d2'):
                R['wlo_d2'][d['fall']][d['v']] = d
    erg = {'quellen': [p.replace('\\', '/').split('/')[-1] for p in ein], 'saetze': {}}
    for satz, faelle in R.items():
        alle = [v['ohne'] for v in faelle.values()]
        bek = [v for v in faelle.values() if 'dauer' in v]
        x = {'ohne': {'m2': m2(alle), 'm3': m3(alle)}}
        if bek:
            x['ohne_bekannt'] = {'m2': m2([v['ohne'] for v in bek]), 'm3': m3([v['ohne'] for v in bek])}
            x['dauer'] = {'m2': m2([v['dauer'] for v in bek]), 'm3': m3([v['dauer'] for v in bek])}
        erg['saetze'][satz] = x
    with open(aus, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main(*sys.argv[1:])
