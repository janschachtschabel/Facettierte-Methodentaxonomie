"""Leiter auswerten: „passt gut“ je Stufe, Unterschiede mit 95-%-Bereich aus Ziehen nach Anbieter, Vielfalt, je Lernfunktion und
Bildungsstufe, und wo die S1-Methode in der Wertordnung der App stand (Rang, Abstand je Summand, fest nach Regelordnung).

  python leiter_auswerten.py <ordner> <aus.json> <repo> <falten> [--stufen=S0,S1,S2,S2m] [--urteile=urteile-probe.jsonl,urteile.jsonl]
Maß 1: Anteil der im Beitrag verwendeten Methoden, die im Plan der Stufe stehen. Hauptarbeit gedeckt: Anteil der Pläne, in denen eine
Methode eines Hauptschritts die gelesene Hauptarbeitsform der Stunde im Kern hat (Wert ohne „+“ in data/elementmerkmale.json); ebenso
Arbeitsgegenstand; für die verwendeten Methoden: irgendeine verwendete Methode.
Summanden wie im lokalen Dump (FMT_G1_DATEI): Grund, Stundenwert, Elementteil, Phasenwert, Schrittwert Grund, Schrittwert Zeilen,
Sonstiges (Häufigkeit in der Phase, Regeln), Hinweis; Wert = Summe. Nur Zählungen und Maße.
"""
import collections, json, os, random, re, sys
import numpy as np
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
TEILE = ['grund', 'stundenwert', 'elementteil', 'phasenwert', 'schrittwert_grund', 'schrittwert_zeilen', 'sonstiges']


def main(o, aus, repo, falten, stufen, urteile):
    F = zeilen(os.path.join(o, 'faelle.jsonl'))
    U = {}
    for p in urteile:
        for d in zeilen(os.path.join(o, p)):
            for x in d['schritte']:
                for k, w in x['u'].items():
                    U[(d['fall'], x['nr'], k)] = w[0]
    W = {st: {(d['fall'], x['nr']): x['k'] for d in zeilen(os.path.join(o, st + '.jsonl')) for x in d['schritte']} for st in stufen if st != 'S0'}
    K = {}
    for s in zeilen(os.path.join(o, 'kand-S0.jsonl')):
        K[(s['fall'], s['s'])] = s
    R = []  # je Schritt: gruppe, stufe, lf, stufe der Stunde, urteil, methode
    rang = []
    for d in F:
        bs = re.search(r'Bildungsstufe: ([^;]*);', d['kopf']).group(1)
        for x in d['schritte']:
            wahl = {'S0': x['S0'], **{st: W[st].get((d['fall'], x['nr'])) for st in W}}
            if any(v is None or (d['fall'], x['nr'], v) not in U for v in wahl.values()):
                continue
            for st, k in wahl.items():
                R.append((d['gruppe'], st, (x['funktion'] or ['-'])[0], bs, x['rolle'], U[(d['fall'], x['nr'], k)], k, d['fall']))
            st1 = K.get((d['fall'], x['schritt']))
            if st1 and wahl['S1'] != x['S0']:
                fest = {a for a, _ in st1['fest']}
                k1, k0 = wahl['S1'], x['S0']
                if k1 in fest:
                    rang.append({'fest': True, 'u1': U[(d['fall'], x['nr'], k1)], 'u0': U[(d['fall'], x['nr'], k0)]})
                elif k1 in st1['k'] and k0 in st1['k']:
                    frei = sorted(st1['k'], key=lambda a: -st1['k'][a][8])
                    a1, a0 = st1['k'][k1], st1['k'][k0]
                    rang.append({'fest': False, 'rang': frei.index(k1) + 1, 'u1': U[(d['fall'], x['nr'], k1)], 'u0': U[(d['fall'], x['nr'], k0)],
                                 'abstand': {t: (a0[i] or 0) - (a1[i] or 0) for i, t in enumerate(TEILE)} | {'hinweis': a0[7] - a1[7], 'wert': a0[8] - a1[8]}})
    gruppen = sorted({r[0] for r in R})
    r_ = random.Random(42)
    ziehungen = [[r_.choice(gruppen) for _ in gruppen] for _ in range(2000)]

    def mass(filt, f=lambda u: u == 2):
        je = collections.defaultdict(lambda: collections.defaultdict(list))
        for r in R:
            if filt(r):
                je[r[1]][r[0]].append(f(r[5]))
        erg = {}
        for st in stufen:
            ges = [v for g in je[st].values() for v in g]
            if not ges:
                continue
            erg[st] = {'schritte': len(ges), 'anteil': round(100 * np.mean(ges), 1)}
            if st != 'S0':
                diffs = []
                for z in ziehungen:
                    a = [v for g in z for v in je[st].get(g, [])]
                    b = [v for g in z for v in je['S0'].get(g, [])]
                    if a and b:
                        diffs.append(100 * (np.mean(a) - np.mean(b)))
                erg[st]['gegen_S0'] = [round(100 * (np.mean(ges) - np.mean([v for g in je['S0'].values() for v in g])), 1),
                                       round(float(np.percentile(diffs, 2.5)), 1), round(float(np.percentile(diffs, 97.5)), 1)]
        return erg
    out = {'hinweis': 'Leiter S0 bis S2m an WLO-Trainingsbeiträgen; Auswahl claude-opus-5-6, Urteil claude-sonnet-5-5 blind, je Schritt gemischt. '
                      'Anteile in Prozent der Schritte, 95-%-Bereich aus 2.000 Ziehungen nach Anbieter (Seed 42).',
           'beitraege': len({r[7] for r in R}), 'anbieter': len(gruppen),
           'passt_gut': mass(lambda r: True), 'gut_oder_anpassung': mass(lambda r: True, lambda u: u >= 1)}
    out['vielfalt'] = {}
    for st in stufen:
        c = collections.Counter(r[6] for r in R if r[1] == st)
        out['vielfalt'][st] = {'verschiedene': len(c), 'anteil_top10': round(100 * sum(v for _, v in c.most_common(10)) / sum(c.values()), 1)}
    out['je_lernfunktion'] = {lf: mass(lambda r, lf=lf: r[2] == lf) for lf in sorted({r[2] for r in R})}
    out['je_bildungsstufe'] = {bs: mass(lambda r, bs=bs: r[3] == bs) for bs in sorted({r[3] for r in R})}
    out['je_rolle'] = {ro: mass(lambda r, ro=ro: r[4] == ro) for ro in sorted({str(r[4]) for r in R})}
    besser = [x for x in rang if x['u1'] == 2 and x['u0'] < 2]
    frei = [x for x in besser if not x['fest']]
    out['s1_in_der_wertordnung'] = {
        'schritte_s1_anders': len(rang), 's1_gut_s0_nicht': len(besser), 'davon_fest_nach_regelordnung': sum(x['fest'] for x in besser),
        'rang_median': float(np.median([x['rang'] for x in frei])) if frei else None,
        'rang_verteilung': dict(collections.Counter(min(x['rang'], 11) for x in frei)),
        'mittlerer_abstand_je_summand': {t: round(float(np.mean([x['abstand'][t] for x in frei])), 3) for t in TEILE + ['hinweis', 'wert']} if frei else {},
        'groesster_summand_zaehlung': dict(collections.Counter(max(TEILE + ['hinweis'], key=lambda t: x['abstand'][t]) for x in frei))}
    import glob
    em = json.load(open(os.path.join(repo, 'data', 'elementmerkmale.json'), encoding='utf8'))['elemente']
    kern = lambda k, m: {v for v in (em.get('methode:' + k) or {}).get(m, []) if not v.startswith('+')}
    fa = {}
    for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
        for d in zeilen(p):
            fa[d['fall']] = d
    faelle = sorted({r[7] for r in R})
    plan = collections.defaultdict(dict)
    for d in F:
        if d['fall'] not in faelle:
            continue
        for st in stufen:
            plan[st][d['fall']] = [(x['rolle'], x['S0'] if st == 'S0' else W[st][(d['fall'], x['nr'])]) for x in d['schritte']]
    out['mass1'] = {}
    for st in stufen:
        tr = sum(len(fa[f]['methoden'] & {k for _, k in plan[st][f]}) if isinstance(fa[f]['methoden'], set) else len(set(fa[f]['methoden']) & {k for _, k in plan[st][f]}) for f in faelle)
        out['mass1'][st] = round(100 * tr / sum(len(set(fa[f]['methoden'])) for f in faelle), 1)
    out['gedeckt'] = {}
    for m in ('hauptarbeitsform', 'arbeitsgegenstand'):
        mit = [f for f in faelle if set(fa[f]['merkmale'].get(m, [])) - {'keine-angabe'}]
        e = {'faelle_mit_merkmal': len(mit)}
        for st in stufen:
            e[st] = round(100 * np.mean([any(ro == 'haupt' and kern(k, m) & set(fa[f]['merkmale'][m]) for ro, k in plan[st][f]) for f in mit]), 1)
        e['verwendet'] = round(100 * np.mean([any(kern(k, m) & set(fa[f]['merkmale'][m]) for k in fa[f]['methoden']) for f in mit]), 1)
        out['gedeckt'][m] = e
    json.dump(out, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    print(json.dumps({k: out[k] for k in ('mass1', 'gedeckt', 'je_lernfunktion', 'je_bildungsstufe', 'je_rolle')}, ensure_ascii=False))


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    s = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
    main(a[0], a[1], a[2], a[3], s.get('stufen', 'S0,S1,S2,S2m').split(','), s.get('urteile', 'urteile-probe.jsonl,urteile.jsonl').split(','))
