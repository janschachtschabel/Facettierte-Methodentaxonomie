"""Verlustanalyse (PLAN.md, „Ideen testen“, Punkte 1 und 2): Auswertung von verlust.mts.

  python auswerten_verlust.py <verlust.jsonl> <aus.json>

Je Ziel (verwendete Methode) der beste Stand über alle Schritte, je Schritt ob ein Ziel unter den ersten 15 der
Versuchsfolge steht; Gründe der Zurückstellung; Reichweite der Methodenwerte und Maß 1 getrennt danach.
"""
import collections
import glob
import json
import os
import sys

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', '..')
LF = {}
for p in glob.glob(os.path.join(ROOT, 'data', 'bausteine', '*.json')):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b:
        LF[b['kennung']] = set(b.get('lernfunktion') or [])
STAENDE = ['gewaehlt', 'vor_der_gewaehlten_verworfen', 'danach_frei_2_5', 'danach_frei_6_15', 'danach_frei_ab_16',
           'danach_zurueckgestellt', 'kein_kandidat_lernfunktion_passt', 'kein_kandidat_lernfunktion_passt_nicht', 'kein_kandidat_unbekannt']


def stand(z, schritte, plan):
    if z in plan:
        return 'gewaehlt', []
    best, gr = None, []
    for s in schritte:
        x = s['ziele'].get(z)
        if not x:
            continue
        if x['j'] < s['platz']:
            st = 'vor_der_gewaehlten_verworfen'
        elif x['g']:
            st = 'danach_zurueckgestellt'
        else:
            nach = x['j'] - s['platz'] + 1  # Platz, wenn die gewählte Platz 1 ist
            st = 'danach_frei_2_5' if nach <= 5 else 'danach_frei_6_15' if nach <= 15 else 'danach_frei_ab_16'
        if best is None or STAENDE.index(st) < STAENDE.index(best):
            best, gr = st, (x['g'] if st == 'danach_zurueckgestellt' else [x['v']] if st == 'vor_der_gewaehlten_verworfen' else [])
    if best:
        return best, gr
    if z not in LF:
        return 'kein_kandidat_unbekannt', []
    fs = {f for s in schritte for f in s['f']}
    return ('kein_kandidat_lernfunktion_passt' if LF[z] & fs else 'kein_kandidat_lernfunktion_passt_nicht'), []


def main(ein, aus):
    erg = {}
    R = collections.defaultdict(list)
    for z in open(ein, encoding='utf8'):
        d = json.loads(z)
        R[d['satz']].append(d)
        if d['satz'] == 'wlo' and d.get('d2'):
            R['wlo_d2'].append(d)
    for satz, F in R.items():
        st, gr, vg = collections.Counter(), collections.Counter(), collections.Counter()
        ziele = schritte = top15 = top1 = 0
        reich = collections.Counter()
        m1 = collections.defaultdict(lambda: [0, 0])
        for d in F:
            plan = set(d['plan'])
            for z in d['ziele']:
                s, g = stand(z, d['schritte'], plan)
                st[s] += 1
                ziele += 1
                if s == 'danach_zurueckgestellt':
                    for x in g:
                        gr[x] += 1
                if s == 'vor_der_gewaehlten_verworfen':
                    vg[(g[0] or 'ohne Angabe')[:60]] += 1
            for s in d['schritte']:
                schritte += 1
                js = [x['j'] for x in s['ziele'].values()]
                top15 += any(j < 15 for j in js)
                top1 += any(j == s['platz'] for j in js)
            r = any(s['w'] for s in d['schritte'])
            reich[r] += 1
            m1[r][0] += sum(z in plan for z in d['ziele'])
            m1[r][1] += len(d['ziele'])
        erg[satz] = {
            'faelle': len(F), 'ziele': ziele,
            'stand_der_ziele': {k: [st[k], round(100 * st[k] / max(ziele, 1), 1)] for k in STAENDE},
            'gruende_zurueckgestellt': {k: [v, round(100 * v / max(st['danach_zurueckgestellt'], 1), 1)] for k, v in gr.most_common()},
            'gruende_verworfen': dict(vg.most_common(10)),
            'schritte': schritte,
            'schritte_mit_ziel_unter_ersten_15': round(100 * top15 / max(schritte, 1), 1),
            'schritte_ziel_gewaehlt': round(100 * top1 / max(schritte, 1), 1),
            'reichweite_methodenwerte': round(100 * reich[True] / len(F), 1),
            'mass1_erreicht': round(100 * m1[True][0] / max(m1[True][1], 1), 1), 'mass1_nicht_erreicht': round(100 * m1[False][0] / max(m1[False][1], 1), 1) if m1[False][1] else None,
            'faelle_nicht_erreicht': reich[False]}
        print(satz, json.dumps(erg[satz], ensure_ascii=False, indent=1))
    json.dump(erg, open(aus, 'w', encoding='utf8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
