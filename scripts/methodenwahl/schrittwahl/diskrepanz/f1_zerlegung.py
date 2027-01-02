"""F1-Z: Woher kommt der Gewinn von F1? Koeffizienten je Falte (auf Standardabweichung normiert), Zerlegung nach Merkmalsgruppen,
Zusatz mit festen Summanden (Steigung 1, nur neue Merkmale gelernt, als Versatz), Dauerprüfung und Übertrag auf Trainingsabläufe.

  python f1_zerlegung.py <kand.jsonl> <paare.jsonl> <urteile,…> <repo> <falten> <aus.json> [--abl=<kand-T0.jsonl> --abl-faelle=<faelle.jsonl>]
Lernen wie f_modelle.py (gezielte Urteile, 5 Falten nach Anbieter, Seed 42, Gewicht 1/p für zufällige). Bewertet wird je Schritt die Wahl
mit vorhandenem Urteil: „passt gut“ und verwendete Methode. Nur Maße.
"""
import collections, glob, json, os, random, sys
import numpy as np
from sklearn.linear_model import LogisticRegression
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
STM = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf']
NAMEN = ['grund', 'stundenwert', 'elementteil', 'phasenwert', 'schrittwert_grund', 'schrittwert_zeilen', 'sonstiges', 'hinweis'] + \
        ['kern_' + m for m in STM] + ['dauer_passt', 'lernfunktion_passt', 'rolle_rand', 'rolle_haupt', 'rolle_sicherung']
GRUPPEN = {'summanden': list(range(8)), '+dauer': list(range(8)) + [15], '+lernfunktion': list(range(8)) + [15, 16],
           '+kern': list(range(17))}
NEU = list(range(8, 17))


def lade(kand, urteile, repo, falten, faelle_filter=None, paare=None):
    U = collections.defaultdict(dict)
    for p in urteile.split(',') if urteile else []:
        for d in zeilen(p):
            U[d['fall']].update({k: int(v) for k, v in d['phasen'][0]['u'].items()})
    em = json.load(open(os.path.join(repo, 'data', 'elementmerkmale.json'), encoding='utf8'))['elemente']
    bs = {}
    for p in glob.glob(os.path.join(repo, 'data', 'bausteine', '*.json')):
        b = json.load(open(p, encoding='utf8'))
        if isinstance(b, dict) and 'kennung' in b:
            bs[b['kennung']] = b
    return U, em, bs


def merkmale(st, s, k, em, bs):
    a = s['k'][k]
    kern = lambda m: {v for v in (em.get('methode:' + k) or {}).get(m, []) if not v.startswith('+')}
    b = bs.get(k, {})
    x = [a[i] or 0.0 for i in range(7)] + [a[7]]
    x += [1.0 if kern(m) & set(st.get(m, [])) else 0.0 for m in STM]
    x += [1.0 if (b.get('dauerMin') or 0) <= (s.get('zeit') or 0) else 0.0, 1.0 if set(b.get('lernfunktion') or []) & set(s['f']) else 0.0]
    x += [1.0 if s['r'] == r else 0.0 for r in ('rand', 'haupt', 'sicherung')]
    return x


def main(kand, paare, urteile, repo, falten, aus, abl=None, abl_faelle=None):
    U, em, bs = lade(kand, urteile, repo, falten)
    fa = {}
    for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
        for d in zeilen(p):
            fa[d['fall']] = d
    P = zeilen(paare)
    faelle = {x['fall'] for x in P}
    gew = {(x['fall'], x['i'], x['methode']): (1.0 / x['p'] if x['herkunft'] == 'zufaellig' else 1.0) for x in P}
    S, W = {}, {}
    for s in zeilen(kand):
        if s['fall'] in faelle:
            S[(s['fall'], s['i'])] = s
    for d in zeilen(kand + '.wahl'):
        W[(d['fall'], d['i'])] = d['w']
    rows = []
    for (f, i) in sorted({(x['fall'], x['i']) for x in P}):
        s = S.get((f, i))
        if not s:
            continue
        fest = {a for a, _ in s['fest']}
        for k in s['k']:
            if k not in fest:
                rows.append((f, i, k, merkmale(fa[f]['merkmale'], s, k, em, bs), U[f].get(k), gew.get((f, i, k), 1.0 if k == W.get((f, i)) else 0.0),
                             bs.get(k, {}).get('dauerMin') or 0))
    X = np.array([r[3] for r in rows]); y = np.array([-1 if r[4] is None else r[4] for r in rows]); w = np.array([r[5] for r in rows])
    gr = sorted({fa[r[0]]['gruppe'] for r in rows}); rr = random.Random(42); g2 = gr[:]; rr.shuffle(g2); falte = {g: j % 5 for j, g in enumerate(g2)}
    fo = np.array([falte[fa[r[0]]['gruppe']] for r in rows])
    sd = X.std(0); sd[sd == 0] = 1
    wert = X[:, 0:8].sum(1)  # heutiger Wert ohne Hinweisgewicht ≈ Summe der Summanden
    wert = np.array([S[(r[0], r[1])]['k'][r[2]][8] for r in rows])
    out = {'hinweis': __doc__.split('\n')[0], 'paare': len(rows), 'beurteilt': int((y >= 0).sum())}

    def waehle(score):
        best = {}
        for r, v in zip(rows, score):
            key = (r[0], r[1])
            if key not in best or v > best[key][1]:
                best[key] = (r[2], v, r[6])
        return best

    Wfall = collections.defaultdict(dict)
    for (f, i), k in W.items():
        Wfall[f][i] = k

    def waehle_seq(score):
        je = collections.defaultdict(list)
        for r, v in zip(rows, score):
            je[(r[0], r[1])].append((r[2], v, r[6]))
        best = {}
        for f in sorted({a for a, _ in je}):
            schritte = sorted(i for (a, i) in je if a == f)
            used = {k for i, k in Wfall[f].items() if i not in schritte}
            for i in schritte:
                c = [x for x in je[(f, i)] if x[0] not in used]
                if not c:
                    continue
                b = max(c, key=lambda x: x[1]); best[(f, i)] = b; used.add(b[0])
        return best

    def wiederholt(best):
        n = w_ = 0
        for f in {a for a, _ in best}:
            ks = [best[(a, i)][0] for (a, i) in best if a == f]
            andere = [k for i, k in Wfall[f].items() if (f, i) not in best]
            n += len(ks); w_ += len(ks) - len(set(ks)) + sum(1 for k in set(ks) if k in andere)
        return round(100 * w_ / max(1, n), 1)

    def bewerte(best, nur_dauer=None):
        a, b, v0, v1, n = [], [], [], [], 0
        for (f, i), (k, _, dm) in best.items():
            k0 = W.get((f, i))
            u1, u0 = U[f].get(k), U[f].get(k0)
            if u1 is None or u0 is None:
                continue
            if nur_dauer is not None:
                d0 = bs.get(k0, {}).get('dauerMin') or 0
                if not nur_dauer(d0, dm):
                    continue
            a.append(u1 == 2); b.append(u0 == 2); v1.append(k in fa[f]['methoden']); v0.append(k0 in fa[f]['methoden'])
        return {'schritte': len(a), 'passt_gut_app': round(100 * np.mean(b), 1), 'passt_gut': round(100 * np.mean(a), 1),
                'gegen_app': round(100 * (np.mean(a) - np.mean(b)), 1), 'verwendet_app': round(100 * np.mean(v0), 1), 'verwendet': round(100 * np.mean(v1), 1),
                'ohne_urteil': len(best) - len(a)}

    def lerne(spalten, versatz=None):
        sc = np.zeros(len(rows)); koef = []
        for j in range(5):
            tr = (fo != j) & (y >= 0) & (w > 0)
            m = LogisticRegression(C=1.0, max_iter=3000)
            Xs = X[:, spalten] / sd[spalten]
            if versatz is None:
                m.fit(Xs[tr], (y[tr] == 2).astype(int), sample_weight=w[tr])
                sc[fo == j] = m.decision_function(Xs[fo == j])
            else:
                # feste Steigung 1 auf den heutigen Wert: Versatz über eine Spalte mit festem Gewicht ist in sklearn nicht möglich;
                # daher heutiger Wert als Spalte, danach Skalierung so, dass sein Gewicht 1 (in Wert-Einheiten) entspricht.
                Xv = np.column_stack([versatz / versatz.std(), Xs])
                m.fit(Xv[tr], (y[tr] == 2).astype(int), sample_weight=w[tr])
                c = m.coef_[0]; faktor = c[0] / versatz.std()
                sc[fo == j] = versatz[fo == j] + (Xs[fo == j] @ c[1:]) / faktor
                koef.append(list(c[1:] / faktor))
                continue
            koef.append(list(m.coef_[0]))
        return sc, np.array(koef)
    sc, K = lerne(list(range(17)) + [17, 18, 19])
    nm = NAMEN[:17] + NAMEN[17:]
    out['koeffizienten_normiert'] = {nm[j]: [round(float(K[:, j].mean()), 3), round(float(K[:, j].min()), 3), round(float(K[:, j].max()), 3)] for j in range(K.shape[1])}
    best = waehle(sc)
    out['F1_voll'] = bewerte(best)
    out['F1_voll']['wiederholte_schritte_ohne_sperre'] = wiederholt(best)
    out['F1_voll']['ohne_wiederholung'] = bewerte(waehle_seq(sc))
    out['zerlegung'] = {}
    for g, sp in GRUPPEN.items():
        s_, _ = lerne(sp + [17, 18, 19])
        b_ = waehle(s_)
        out['zerlegung'][g] = bewerte(b_)
        out['zerlegung'][g]['wiederholte_schritte_ohne_sperre'] = wiederholt(b_)
        out['zerlegung'][g]['ohne_wiederholung'] = bewerte(waehle_seq(s_))
        out['zerlegung'][g]['gleiche_mindestdauer'] = bewerte(b_, lambda d0, d1: d0 == d1)
        out['zerlegung'][g]['kuerzer_als_app'] = bewerte(b_, lambda d0, d1: d1 < d0)
        out['zerlegung'][g]['laenger_als_app'] = bewerte(b_, lambda d0, d1: d1 > d0)
    s_, Kz = lerne(NEU + [17, 18, 19], versatz=wert)
    bz = waehle(s_)
    out['zusatz_feste_summanden'] = bewerte(bz)
    out['zusatz_koeffizienten_in_werteinheiten'] = {nm[j]: [round(float(Kz[:, c].mean()), 3), round(float(Kz[:, c].min()), 3), round(float(Kz[:, c].max()), 3)]
                                                  for c, j in enumerate(NEU + [17, 18, 19])}
    out['dauerpruefung'] = {
        'F1_gleiche_mindestdauer': bewerte(best, lambda d0, d1: d0 == d1),
        'F1_laengere_oder_gleiche': bewerte(best, lambda d0, d1: d1 >= d0),
        'F1_kuerzer_als_app': bewerte(best, lambda d0, d1: d1 < d0),
        'zusatz_gleiche_mindestdauer': bewerte(bz, lambda d0, d1: d0 == d1),
        'zusatz_kuerzer_als_app': bewerte(bz, lambda d0, d1: d1 < d0)}
    # Summanden allein, an allen Urteilen gelernt: Gewichte in Werteinheiten (Steigung je Summand) für Bericht und Übertrag
    sp = list(range(8)) + [17, 18, 19]
    ok = (y >= 0) & (w > 0)
    m = LogisticRegression(C=1.0, max_iter=3000).fit(X[ok][:, sp] / sd[sp], (y[ok] == 2).astype(int), sample_weight=w[ok])
    roh = m.coef_[0] / sd[sp]
    bezug = roh[1] if roh[1] else 1.0
    out['summanden_gewichte_relativ_zum_stundenwert'] = {NAMEN[c]: round(float(v / bezug), 3) for c, v in zip(sp, roh)}
    if abl:
        # Übertrag auf die Trainingsabläufe: je Schritt mit freier App-Wahl die freie Methode mit dem höchsten Summanden-Wert
        # (an WLO gelernt); Maß 4 je Schritt = Methode kommt im Ablauf vor. Nur Summanden: Stundenmerkmale der Abläufe liegen hier nicht vor.
        ver = {}
        for d in zeilen(abl_faelle):
            ver[d['fall']] = {k for ph in d.get('phasen', []) for k in ph.get('verwendet', [])}
        wa = {(d['fall'], d['i']): d['w'] for d in zeilen(abl + '.wahl')}
        t = collections.Counter()
        alle = collections.defaultdict(list)
        for s_ in zeilen(abl):
            alle[s_['fall']].append(s_)
        def folge():
            for f_, L_ in alle.items():
                used_neu = set(); L_.sort(key=lambda q: q['i'])
                for q in L_:
                    yield q, used_neu
        wdh = 0
        for s_, used_neu in folge():
            f = s_['fall']; k0 = wa.get((f, s_['i']))
            if f not in ver or s_['r'] not in ('rand', 'haupt', 'sicherung') or not k0:
                if k0:
                    used_neu.add(k0)
                continue
            fest = {a for a, _ in s_['fest']}
            ks = [k for k in s_['k'] if k not in fest]
            if k0 not in ks:
                t['app_fest'] += 1
                used_neu.add(k0)
                continue
            rolle = [1.0 if s_['r'] == r else 0.0 for r in ('rand', 'haupt', 'sicherung')]
            sc2 = [float(np.dot(roh, [s_['k'][k][c] or 0.0 for c in range(8)] + rolle)) for k in ks]
            k1f = ks[int(np.argmax(sc2))]
            wdh += k1f in used_neu
            frei = [j for j, k in enumerate(ks) if k not in used_neu]
            k1 = ks[max(frei, key=lambda j: sc2[j])] if frei else k0
            used_neu.add(k1)
            t['n'] += 1; t['app'] += k0 in ver[f]; t['neu'] += k1 in ver[f]; t['gleich'] += k0 == k1
            t['n_' + s_['r']] += 1; t['app_' + s_['r']] += k0 in ver[f]; t['neu_' + s_['r']] += k1 in ver[f]
        e = {'sperre': 'schon gewählte Methoden des Plans gesperrt (wie die App)', 'wiederholungen_ohne_sperre': round(100 * wdh / t['n'], 1), 'schritte_freie_wahl': t['n'], 'schritte_app_fest': t['app_fest'], 'gleich_wie_app': round(100 * t['gleich'] / t['n'], 1),
             'methode_im_ablauf_app': round(100 * t['app'] / t['n'], 1), 'methode_im_ablauf_summanden_f1': round(100 * t['neu'] / t['n'], 1)}
        for r in ('rand', 'haupt', 'sicherung'):
            e[r] = [t['n_' + r], round(100 * t['app_' + r] / max(1, t['n_' + r]), 1), round(100 * t['neu_' + r] / max(1, t['n_' + r]), 1)]
        out['uebertrag_ablaeufe_summanden'] = e
    json.dump(out, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in out.items() if k != 'koeffizienten_normiert'}, ensure_ascii=False))
    print(json.dumps(out['koeffizienten_normiert'], ensure_ascii=False))


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    s = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
    main(*a[:6], abl=s.get('abl'), abl_faelle=s.get('abl-faelle'))
