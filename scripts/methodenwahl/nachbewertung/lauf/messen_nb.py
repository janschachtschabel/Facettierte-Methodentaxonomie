"""Messung der Nachbewertung (PLAN.md „Lernen und Messen“): Methodentabelle mit dem Ziel „passt“ gegen die heutige, gepaart.

  python messen_nb.py <ziel.json>

Varianten (alle mit 85 Köpfen, Fach, lückenfest mit Kopie, Elementteil wie alle_koepfe.py, Elementteil stets an den WLO-Lernfällen):
  heute        Tabelle an WLO, Ziel: verwendete Methoden (Passung ab 6), wie alle_koepfe.py
  wlo-passt    Tabelle an WLO, Ziel: Urteil 2 voll, Urteil 1 halb
  abl-passt    Tabelle an den 27.815 Trainingsabläufen, Ziel: je Methode höchstes Urteil über die Phasen (2 voll, 1 halb)
  abl+wlo      beides zusammen
Gemessen an WLO, fünf Falten nach Anbieter (Bereich über Anbieter gezogen), an der Teilmenge der D2-Prüffälle und an den 6.860
zurückgehaltenen Abläufen (nur Messung). Maße je Fall: Anteil der gesuchten Methoden unter den ersten 5 (Einzelmethoden) bzw.
Großformen unter den ersten 3; gesucht = verwendet (bisheriger Maßstab) oder „passt gut“ (Urteil 2, neuer Maßstab); jeweils mit allen
Köpfen und mit nur den Kernfeldern. Dazu der Phasenwert: Häufigkeit (verwendet) gegen Urteile, je Lernfunktion, an den zurückgehaltenen Phasen.
Kandidaten der Urteile kamen zum Teil aus der heutigen App (erste acht bzw. zehn); der neue Maßstab begünstigt deshalb eher „heute“.
"""
import collections
import json
import os
import sys
import time

import numpy as np
from scipy.optimize import minimize

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import orte  # noqa: E402
D = orte.daten()
W = orte.WURZEL
sys.path.insert(0, W + 'scripts/methodenwahl')
import alle_koepfe as AK  # noqa: E402
import elementwahl_methoden as EM  # noqa: E402
import trainiere as T  # noqa: E402

E = os.path.join(D, 'eingang')
LES = W + 'evaluation/merkmale-texte/lesungen/'
HEUTE = ','.join(LES + f'GE-G{i}.jsonl' for i in (1, 2, 3))
DAZU = LES + 'GD-E.jsonl'
ORDNER = W + 'evaluation/kettenfix/parameterlisten/lesungen'
NM6 = orte.ort('FMT_NB_PAKET')
LF9 = ['orientierung', 'erwerb', 'verstehen', 'anwendung', 'konsolidierung', 'problemloesen', 'metakognition', 'diagnose']


def log(*x):
    print(time.strftime('%H:%M:%S'), *x, flush=True)


def zeilen(p):
    with open(p, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


class Gewichtet(EM.Mehr):
    """Wie Mehr (trainiere.Modell), aber Ziel je Fall und Methode mit Gewicht f['gewicht'][k] (sonst 1)."""

    def __init__(self, faelle, katalog, felder, lam=T.LAMBDA, runden=150):
        self.felder = felder
        self.methoden = sorted(set(katalog) | {k for f in faelle for k in f['methoden']})
        ix = {k: i for i, k in enumerate(self.methoden)}
        n = collections.Counter(x for k in katalog.values() for x in k['merkmale'])
        self.mm = sorted(x for x, c in n.items() if c >= T.MIN_METHODEN)
        self.V = np.array([[x in katalog.get(k, {'merkmale': ()})['merkmale'] for x in self.mm] for k in self.methoden], np.float32)
        self.sm = sorted({x for f in faelle for x in self.stunde(f['m'])})
        self.six = {x: i for i, x in enumerate(self.sm)}
        X, Y = self.matrix(faelle), np.zeros((len(faelle), len(ix)), np.float32)
        for i, f in enumerate(faelle):
            g = f.get('gewicht') or {}
            z = f.get('zeilengewicht', 1.0)
            for k in f['methoden']:
                Y[i, ix[k]] = z * g.get(k, 1.0)
        N, K, form = Y.sum(1, keepdims=True), len(ix), (len(self.sm), len(self.mm))

        def ziel(t):
            t = t.astype(np.float32)
            b, Wt = t[:K], t[K:].reshape(form)
            p = self.logsoftmax(b + (X @ Wt) @ self.V.T)
            G = np.exp(p) * N - Y
            wert = -(Y * p).sum() + T.LAMBDA_GRUND / 2 * (b @ b) + lam / 2 * (Wt ** 2).sum()
            return float(wert), np.concatenate([G.sum(0) + T.LAMBDA_GRUND * b, (X.T @ (G @ self.V) + lam * Wt).ravel()]).astype(np.float64)

        t = minimize(ziel, np.zeros(K + form[0] * form[1]), jac=True, method='L-BFGS-B', options={'maxiter': runden, 'maxcor': 8}).x
        self.b, self.W = t[:K].astype(np.float32), t[K:].reshape(form).astype(np.float32)


# 400 statt 150 Runden: Mit den 27.815 Abläufen kamen die Köpfe, die nur WLO kennt, nach 150 Runden noch nicht über die Schwelle der
# Tabelle (Gewicht unter 0,05; geprüft 31.12.2026). Für alle Varianten gleich, damit der Vergleich gepaart bleibt.
RUNDEN = 400


def bau(faelle, katalog, neu):
    return Gewichtet(EM.mit_e(faelle), katalog, T.FELDER + neu, runden=RUNDEN)


def ziel_setzen(faelle, art):
    """art 'verwendet': f['methoden'] wie geladen; 'passt': Urteile (2 voll, 1 halb) aus f['urteil']."""
    aus = []
    for f in faelle:
        if art == 'verwendet':
            aus.append({**f, 'gewicht': None})
            continue
        g = {k: (1.0 if u == 2 else 0.5) for k, u in (f.get('urteil') or {}).items() if u >= 1}
        if g:
            aus.append({**f, 'methoden': set(g), 'gewicht': g})
    return aus


def elementteil(lern, tab_lern, methoden, profile, el_merkmale, oof_grund):
    """Elementgewichte an den WLO-Lernfällen; Ziel wie in der Tabelle gewichtet, je Fall auf 1 normiert."""
    ix = {k: j for j, k in enumerate(methoden)}
    Y = np.zeros((len(lern), len(methoden)))
    for a, f in enumerate(tab_lern):
        g = f.get('gewicht') or {k: 1.0 for k in f['methoden']}
        s = sum(g[k] for k in g if k in ix)
        for k, w in g.items():
            if k in ix:
                Y[a, ix[k]] = w / s
    keep = Y.sum(1) > 0
    X = EM.elementtafel([f for f, k in zip(lern, keep) if k], methoden, profile, el_merkmale)
    return EM.lerne_elemente(X, Y[keep], oof_grund[keep].astype(float))


def werte_stueckweise(m, u, faelle, methoden, profile, el_merkmale, stueck=500):
    S = []
    for i in range(0, len(faelle), stueck):
        t = faelle[i:i + stueck]
        S.append(m.werte(EM.mit_e(t)) + EM.elementtafel(t, methoden, profile, el_merkmale) @ u.astype(np.float32))
    return np.concatenate(S) if S else np.zeros((0, len(methoden)))


def raenge_ziel(S, faelle, methoden, gesucht_von, nur=None):
    return EM.raenge(S, [{**f, 'methoden': gesucht_von(f)} for f in faelle], methoden, nur)


def e_aus_etiketten(lab, vokabular):
    """Merkmale der Stunde unter den Namen der Elemente aus den Etiketten des Pakets (ohne keine-angabe), wie faelle_laden."""
    m2 = {}
    for k, v in lab.items():
        w = [y for y in (v if isinstance(v, list) else [v]) if y and y != 'keine-angabe']
        if w:
            m2[k] = w if (isinstance(v, list) or k not in T.FELDER) else w[0]
    e = EM.am_element(m2)
    e = {k: v for k, v in ((k, v if k in T.FELDER else [w for w in v if w in vokabular.get(k, ())]) for k, v in e.items()) if v}
    if lab.get('fach'):
        e['fach'] = sorted(lab['fach'])
    return e


def vokabular_laden():
    with open(os.path.join(W, 'data/elementmerkmale.json'), encoding='utf8') as f:
        return {m['id']: set(m['werte']) for m in json.load(f)['merkmale']}


def mit_paket(faelle):
    """WLO-Fälle um die Köpfe des Trainingspakets ergänzen, die weder Lesungen noch Kernfelder liefern (etwa die sechs Merkmale
    lernzielniveau, weltbezug, repraesentation, vorwissen, ansatz, anleitung). Vorhandene Werte bleiben."""
    voc = vokabular_laden()
    lab = {d['fall']: d['labels'] for d in zeilen(NM6 + 'daten.jsonl') if d['fall'].startswith('x-')}
    n = 0
    for f in faelle:
        if f['fall'] in lab:
            zu = {k: v for k, v in e_aus_etiketten(lab[f['fall']], voc).items() if k not in f['e']}
            f['e'].update(zu)
            n += bool(zu)
    return n


def ablaeufe_laden(datei, faelle_datei, urteil_datei):
    """Abläufe wie WLO-Fälle: 'e' aus den Etiketten des Pakets (85 Köpfe, ohne keine-angabe), 'urteil' je Methode (höchstes über die Phasen),
    'methoden' = verwendet (Vereinigung über die Phasen)."""
    vokabular = vokabular_laden()
    U = {d['fall']: d for d in zeilen(os.path.join(D, urteil_datei))}
    F = {d['fall']: d for d in zeilen(os.path.join(D, faelle_datei))}
    aus = []
    for d in zeilen(datei):
        if d['fall'] not in U:
            continue
        e = e_aus_etiketten(d['labels'], vokabular)
        urteil = collections.defaultdict(int)
        for p in U[d['fall']]['phasen']:
            for k, u in p['u'].items():
                urteil[k] = max(urteil[k], int(u))
        f0 = F[d['fall']]
        verw = set(f0.get('verwendet') or []) | {k for p in f0['phasen'] for k in (p.get('verwendet') or [])}
        aus.append({'fall': d['fall'], 'gruppe': d['fall'], 'e': e, 'm': {}, 'methoden': verw, 'urteil': dict(urteil)})
    return aus


def passt(f):
    return {k for k, u in (f.get('urteil') or {}).items() if u == 2}


def phasenwerte(faelle_datei, urteil_datei, art):
    """P(Lernfunktion | Methode) wie trainiere.phasen (ALPHA = 20 zur Katalogvorgabe gezogen), gezählt an Phasen der Trainingsabläufe:
    art 'haeufigkeit': verwendete Methoden je Phase (Phasenfunktion des Datensatzes); 'urteil': Urteil 2 voll, 1 halb (Lernfunktion des Datensatzes)."""
    zahl, basis = collections.defaultdict(collections.Counter), collections.Counter()
    U = {d['fall']: d for d in zeilen(os.path.join(D, urteil_datei))}
    for f in zeilen(os.path.join(D, faelle_datei)):
        if f['fall'] not in U:
            continue
        up = {p['nr']: p for p in U[f['fall']]['phasen']}
        for p in f['phasen']:
            x = p.get('funktion')
            if x not in LF9:
                continue
            basis[x] += 1
            if art == 'haeufigkeit':
                for k in p.get('verwendet') or []:
                    zahl[k][x] += 1
            elif p['nr'] in up:
                for k, u in up[p['nr']]['u'].items():
                    if int(u) >= 1:
                        zahl[k][x] += 1.0 if int(u) == 2 else 0.5
    return zahl, basis


def phasen_tabelle(zahl, basis, katalog):
    lf = {k: [m.split('=')[1] for m in v['merkmale'] if m.startswith('lernfunktion=')] for k, v in katalog.items()}
    platz = lambda k, x: min(lf.get(k, []).index(x), 2) if x in lf.get(k, []) else 3
    summe, n = np.zeros(4), np.zeros(4)
    for k, c in zahl.items():
        g = sum(c.values())
        if g >= T.ALPHA and k in lf:
            for x in LF9:
                summe[platz(k, x)] += c[x] / g
                n[platz(k, x)] += 1
    anteil = summe / np.maximum(n, 1)
    aus = {}
    for k in katalog:
        vor = np.array([anteil[platz(k, x)] for x in LF9])
        c = np.array([zahl[k][x] for x in LF9])
        p = (c + T.ALPHA * vor / vor.sum()) / (c.sum() + T.ALPHA)
        aus[k] = dict(zip(LF9, p))
    g = sum(basis.values())
    return {'basis': {x: basis[x] / g for x in LF9}, 'methoden': aus}


def phasen_messen(tab, faelle_datei, urteil_datei, kand_datei):
    """Je zurückgehaltener Phase mit Lernfunktion: Rang der Kandidaten allein nach dem Phasenwert (ohne Kontrolle);
    Anteil der mit 2 beurteilten unter den ersten 3."""
    U = {d['fall']: d for d in zeilen(os.path.join(D, urteil_datei))}
    K = {d['fall']: d['kontrolle'] for d in zeilen(os.path.join(D, kand_datei))}
    aus = {}
    for f in zeilen(os.path.join(D, faelle_datei)):
        if f['fall'] not in U:
            continue
        fx = {p['nr']: p.get('funktion') for p in f['phasen']}
        for p in U[f['fall']]['phasen']:
            x = fx.get(p['nr'])
            if x not in LF9:
                continue
            kand = [k for k in p['u'] if k != K[f['fall']].get(str(p['nr']))]
            gut = {k for k in kand if int(p['u'][k]) == 2}
            if not gut or len(kand) <= 3:
                continue
            w = {k: np.log(max(tab['methoden'].get(k, {}).get(x, 0.0), 0.01) / tab['basis'][x]) for k in kand}
            ord_ = sorted(kand, key=lambda k: (-w[k], k))[:3]
            aus[f"{f['fall']}#{p['nr']}"] = len(gut & set(ord_)) / min(3, len(gut))
    return aus


def main(ziel):
    katalog = json.load(open(os.path.join(E, 'katalog.json'), encoding='utf8'))
    gross = {k for k, v in katalog.items() if v['reichweite'] in T.GROSS}
    ed = json.load(open(os.path.join(W, 'data/elementmerkmale.json'), encoding='utf8'))
    profile, el_merkmale = ed['elemente'], [m['id'] for m in ed['merkmale']]
    A = EM.faelle_laden(E, ORDNER, HEUTE)
    fa = {f['fall'] for f in A}
    B = AK.mit_fach([f for f in EM.faelle_laden(E, ORDNER, HEUTE + ',' + DAZU) if f['fall'] in fa], AK.fach_je_fall(os.path.join(E, 'fach.jsonl')))
    ordnung = {f['fall']: i for i, f in enumerate(A)}
    B.sort(key=lambda f: ordnung[f['fall']])
    log('Köpfe aus dem Paket ergänzt bei', mit_paket(B), 'WLO-Fällen')
    uw = {d['fall']: {k: int(v) for k, v in d['phasen'][0]['u'].items()} for d in zeilen(os.path.join(D, 'urteile-wlo.jsonl'))}
    d2 = {d['fall'] for d in zeilen(os.path.join(D, 'faelle-wlo.jsonl')) if d.get('d2')}
    for f in B:
        f['urteil'] = uw.get(f['fall'])
    log(len(B), 'WLO-Fälle, mit Urteil', sum(1 for f in B if f['urteil']), 'D2', sum(1 for f in B if f['fall'] in d2))
    gruppen = {f['fall']: f['gruppe'] for f in B}
    ort = T.falten(B)
    log('Abläufe laden')
    AB = ablaeufe_laden(NM6 + 'daten.jsonl', 'faelle.jsonl', 'urteile.jsonl')
    ZU = ablaeufe_laden(NM6 + 'daten-zurueckgehalten.jsonl', 'faelle-zurueck.jsonl', 'urteile-zurueck.jsonl')
    log(len(AB), 'Trainingsabläufe,', len(ZU), 'zurückgehaltene')
    AB_ziel = AK.mit_kopie(ziel_setzen(AB, 'passt'))
    neu_alle = sorted(({k for f in B for k in f['e']} | {k for f in AB for k in f['e']}) - set(T.FELDER))
    varianten = ('heute', 'wlo-passt', 'abl-passt', 'abl+wlo')
    ziele = {'verwendet': lambda f: f['methoden'], 'passt': passt}
    erg = {(v, z, s, g): {} for v in varianten for z in ziele for s in ('voll', 'kern') for g in ('einzel', 'gross')}
    abl_tab = None
    for i in range(5):
        lern, pruef = [f for f, o in zip(B, ort) if o != i], [f for f, o in zip(B, ort) if o == i]
        for v in varianten:
            art = 'verwendet' if v == 'heute' else 'passt'
            wl = AK.mit_kopie(ziel_setzen(lern, art))
            if v in ('heute', 'wlo-passt'):
                tab_lern, neu = wl, sorted({k for f in wl for k in f['e']} - set(T.FELDER))
                m = bau(tab_lern, katalog, neu)
                grund = EM.oof_werte(lambda t: bau(t, katalog, neu), EM.mit_e(wl), m.methoden)
            elif v == 'abl-passt':
                if abl_tab is None:
                    log('Tabelle an den Abläufen')
                    abl_tab = bau(AB_ziel, katalog, neu_alle)
                m = abl_tab
                grund = m.werte(EM.mit_e(wl))
            else:
                m = bau(AB_ziel + wl, katalog, neu_alle)
                ortw = T.falten(wl, 3)
                grund = np.zeros((len(wl), len(m.methoden)), np.float32)
                for j in range(3):
                    mj = bau(AB_ziel + [f for f, o in zip(wl, ortw) if o != j], katalog, neu_alle)
                    w = mj.werte(EM.mit_e([f for f, o in zip(wl, ortw) if o == j]))
                    ixj = {k: c for c, k in enumerate(mj.methoden)}
                    grund[ortw == j] = np.stack([w[:, ixj[k]] if k in ixj else w.min(1) for k in m.methoden], 1)
            u = elementteil(wl, wl, m.methoden, profile, el_merkmale, grund)
            for s, P in (('voll', pruef), ('kern', AK.nur_kern(pruef))):
                S = werte_stueckweise(m, u, P, m.methoden, profile, el_merkmale)
                for z, gv in ziele.items():
                    erg[(v, z, s, 'einzel')].update(raenge_ziel(S, P, m.methoden, gv))
                    erg[(v, z, s, 'gross')].update(raenge_ziel(S, P, m.methoden, gv, gross))
            log('Falte', i, v)
    aus = {'faelle_wlo': len(B), 'd2_unter_wlo': sum(1 for f in B if f['fall'] in d2), 'abl_training': len(AB), 'zurueckgehalten': len(ZU),
           'hinweis': __doc__.strip().split('\n')[0], 'wlo': {}, 'wlo_gegen_heute': {}, 'd2': {}, 'd2_gegen_heute': {}}
    for (v, z, s, g), e in erg.items():
        key = f'{v} | {z} | {s} | {"einzelmethode unter 5" if g == "einzel" else "grossmethode unter 3"}'
        aus['wlo'][key] = [len(e)] + EM.bereich(e, gruppen)
        e2 = {f: x for f, x in e.items() if f in d2}
        if e2:
            aus['d2'][key] = [len(e2)] + EM.bereich(e2, gruppen)
        if v != 'heute':
            b = erg[('heute', z, s, g)]
            dd = {f: e[f] - b[f] for f in e if f in b}
            aus['wlo_gegen_heute'][key] = [len(dd)] + EM.bereich(dd, gruppen)
            dd2 = {f: x for f, x in dd.items() if f in d2}
            if dd2:
                aus['d2_gegen_heute'][key] = [len(dd2)] + EM.bereich(dd2, gruppen)
    log('Zurückgehaltene Abläufe')
    aus['zurueckgehalten_messung'], aus['zurueckgehalten_gegen_heute'] = {}, {}
    Wall = AK.mit_kopie(ziel_setzen(B, 'verwendet'))
    Wp = AK.mit_kopie(ziel_setzen(B, 'passt'))
    gz = {f['fall']: f['fall'] for f in ZU}
    endtab = {}
    for v in varianten:
        if v == 'heute':
            neu = sorted({k for f in Wall for k in f['e']} - set(T.FELDER))
            m = bau(Wall, katalog, neu)
            grund, wl = EM.oof_werte(lambda t: bau(t, katalog, neu), EM.mit_e(Wall), m.methoden), Wall
        elif v == 'wlo-passt':
            neu = sorted({k for f in Wp for k in f['e']} - set(T.FELDER))
            m = bau(Wp, katalog, neu)
            grund, wl = EM.oof_werte(lambda t: bau(t, katalog, neu), EM.mit_e(Wp), m.methoden), Wp
        elif v == 'abl-passt':
            m, wl = abl_tab, Wp
            grund = m.werte(EM.mit_e(Wp))
        else:
            m, wl = bau(AB_ziel + Wp, katalog, neu_alle), Wp
            ortw = T.falten(Wp, 3)
            grund = np.zeros((len(Wp), len(m.methoden)), np.float32)
            for j in range(3):
                mj = bau(AB_ziel + [f for f, o in zip(Wp, ortw) if o != j], katalog, neu_alle)
                w = mj.werte(EM.mit_e([f for f, o in zip(Wp, ortw) if o == j]))
                ixj = {k: c for c, k in enumerate(mj.methoden)}
                grund[ortw == j] = np.stack([w[:, ixj[k]] if k in ixj else w.min(1) for k in m.methoden], 1)
        u = elementteil(wl, wl, m.methoden, profile, el_merkmale, grund)
        endtab[v] = (m, u)
        for s, P in (('voll', ZU), ('kern', AK.nur_kern(ZU))):
            S = werte_stueckweise(m, u, P, m.methoden, profile, el_merkmale)
            for z, gv in ziele.items():
                for g, nur in (('einzel', None), ('gross', gross)):
                    endtab[(v, z, s, g)] = raenge_ziel(S, P, m.methoden, gv, nur)
        log('zurückgehalten', v)
    for v in varianten:
        for z in ziele:
            for s in ('voll', 'kern'):
                for g in ('einzel', 'gross'):
                    key = f'{v} | {z} | {s} | {"einzelmethode unter 5" if g == "einzel" else "grossmethode unter 3"}'
                    e = endtab[(v, z, s, g)]
                    aus['zurueckgehalten_messung'][key] = [len(e)] + EM.bereich(e, gz)
                    if v != 'heute':
                        b = endtab[('heute', z, s, g)]
                        dd = {f: e[f] - b[f] for f in e if f in b}
                        aus['zurueckgehalten_gegen_heute'][key] = [len(dd)] + EM.bereich(dd, gz)
    log('Phasenwert')
    tabs = {a: phasen_tabelle(*phasenwerte('faelle.jsonl', 'urteile.jsonl', a), katalog) for a in ('haeufigkeit', 'urteil')}
    pm = {a: phasen_messen(t, 'faelle-zurueck.jsonl', 'urteile-zurueck.jsonl', 'kandidaten-zurueck.jsonl') for a, t in tabs.items()}
    gp = {k: k.split('#')[0] for k in pm['haeufigkeit']}
    aus['phasenwert_zurueckgehalten'] = {a: [len(e)] + EM.bereich(e, gp) for a, e in pm.items()}
    dd = {k: pm['urteil'][k] - pm['haeufigkeit'][k] for k in pm['urteil'] if k in pm['haeufigkeit']}
    aus['phasenwert_urteil_gegen_haeufigkeit'] = [len(dd)] + EM.bereich(dd, gp)
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(json.dumps({k: v for k, v in aus.items()}, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main(sys.argv[1])
