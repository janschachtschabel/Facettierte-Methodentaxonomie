"""G5-Zeit b) und c) (gewichte/PLAN.md). Nur aggregierte Zahlen.

  python g5_zeit_bc.py <lehr.jsonl>[,<lehr.jsonl>…] <faelle.jsonl> <phasen-train.parquet> <aus.json> [--dauer=bekannt|unbekannt]
  … --regeln=monolith,…   dazu je Regel die vom Vorfilter zurückgestellten Kandidaten gegen freie im selben Wertzehntel (H2)
  … --wlo=<falten-a2> --urteile=<urteile-wlo.jsonl>   WLO-Lehrdaten; --dauer=bekannt|unbekannt wählt die Fälle mit bzw. ohne Zeitangabe

<lehr.jsonl> aus l7_lehrdaten.mts (Trainingsabläufe, mit lokalem Messpunkt: je Schritt „zeit“ = Kennung → [dauerMin,
passtSchritt, passtZeit, andere Sperre], dazu „teile“ mit Minuten des App-Plans).
b) Anteil der längsten echten Phase an der Stunde gegen den Anteil des längsten Hauptschritts im App-Plan.
c) Am selben Schritt: durch die Zeit gesperrte Kandidaten (nur Zeit, keine andere Sperre) gegen freie, im selben Zehntel des
   Werts am Schritt (Zehntel über alle Kandidaten). Zielgrößen: „verwendet“ (Methode im Ablauf, Lernfunktion passt zum
   Schritt) und „passt gut“ (Phasenurteil 2 in einer Phase mit dieser Lernfunktion, nur wo geurteilt). Unterschied gesperrt −
   frei, auf die Verteilung der gesperrten über die Zehntel gewichtet; Bereich aus 2.000 Ziehungen über Abläufe, Seed 42.
"""
import collections
import glob
import json
import os
import sys

import numpy as np
import pyarrow.parquet as pq

arg = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
lp, fp, php, aus = arg
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
LF = {}
LFALLE = ['verstehen', 'anwendung', 'konsolidierung', 'metakognition', 'orientierung', 'problemloesen', 'diagnose', 'erwerb']
for p in glob.glob(os.path.join(REPO, 'data', 'bausteine', '*.json')):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b:
        LF[b['kennung']] = set(b.get('lernfunktion') or [])

import re
LP = lp.split(',')


def L_lesen():
    """Fälle einzeln lesen (die Lehrdaten sind groß)."""
    for p in LP:
        for z in open(p, encoding='utf8'):
            if z.strip():
                yield json.loads(z)


faelle = set()
for p in LP:
    for z in open(p, encoding='utf8'):
        m = re.match(r'\{"fall":\s*"([^"]+)"', z)
        if m:
            faelle.add(m.group(1))
URT = collections.defaultdict(dict)   # fall -> (funktion, k) -> bestes Urteil
MIN = collections.defaultdict(list)   # fall -> Minuten der Phasen
if 'wlo' in opt:
    # WLO (--wlo=<falten-a2> --urteile=<urteile-wlo.jsonl>): verwendet = Methoden des Beitrags, „passt gut“ = Urteil 2 der Stunde
    # (ein Urteil je Methode, für jede Lernfunktion gleich); keine Phasenminuten, also kein b).
    VERW = {c['fall']: set(c['methoden']) for f in range(5) for c in zeilen(os.path.join(opt['wlo'], f'faelle-{f}.jsonl')) if c['fall'] in faelle}
    for d in zeilen(opt['urteile']):
        if d['fall'] in faelle:
            for k, x in d['phasen'][0]['u'].items():
                for lf in LFALLE:
                    URT[d['fall']][(lf, k)] = int(x)
else:
    VERW = {d['fall']: set(d.get('verwendet') or []) for d in zeilen(fp) if d['fall'] in faelle}
    t = pq.read_table(php, columns=['plan', 'nr', 'minuten', 'fmt_element', 'nb_methoden']).to_pydict()
    for p, nr, m, el, nb in zip(t['plan'], t['nr'], t['minuten'], t['fmt_element'], t['nb_methoden']):
        f = 'u-' + p
        if f not in faelle:
            continue
        if m is not None:
            MIN[f].append(float(m))
        for x in nb or []:
            if x.get('urteil') is None:
                continue
            key = (el, x['methode'])
            URT[f][key] = max(URT[f].get(key, -1), int(x['urteil']))

zeilen_c = []  # (fall, art, wert, verwendet, gut|None)
REGELN = set(opt['regeln'].split(',')) if opt.get('regeln') else set()


# c) gesperrt gegen frei: Zeilen je Kandidat
def c_zeilen(x):
    f = x['fall']
    if 'wlo' in opt and 'dauer' in opt and (opt['dauer'] == 'bekannt') != bool(x.get('zeit')):
        return
    for s in x['schritte']:
        le = s.get('lehr')
        if not le or not le.get('zeit'):
            continue
        fest = set(le['fest'])
        w = {**le.get('wg', {}), **le['w']}
        for k, (dm, ps, pz, andere) in le['zeit'].items():
            if k not in w or w[k][2] is None:
                continue
            if k not in fest:
                art = 'frei'
            elif andere:
                continue
            elif not pz:
                art = 'stunde'
            elif not ps:
                art = 'schritt'
            else:
                continue
            fn = set(le['funktion'] if isinstance(le['funktion'], list) else [le['funktion']])
            verw = k in VERW.get(f, ()) and bool(fn & LF.get(k, set()))
            us = [URT[f][(x, k)] for x in fn if (x, k) in URT[f]]
            u = max(us) if us else None
            zeilen_c.append((f, art, w[k][2], verw, None if u is None else u == 2))
        # H2 (--regeln=…): vom Vorfilter zurückgestellte Kandidaten je Regel ihres Malus (Lehrdaten mit „zr“, lokaler Messpatch)
        for k, regeln in (le.get('zr') or {}).items():
            if k not in w or w[k][2] is None:
                continue
            fn = set(le['funktion'] if isinstance(le['funktion'], list) else [le['funktion']])
            verw = k in VERW.get(f, ()) and bool(fn & LF.get(k, set()))
            us = [URT[f][(x, k)] for x in fn if (x, k) in URT[f]]
            u = max(us) if us else None
            for r in set(regeln) & REGELN:
                zeilen_c.append((f, 'zr:' + r, w[k][2], verw, None if u is None else u == 2))

# b) Zeitaufteilung
b_echt, b_app, b_diff = [], [], []
for x in L_lesen():
    c_zeilen(x)
    z = x.get('zeit')
    if not z or not MIN.get(x['fall']):
        continue
    rolle = {s['s']: (s['lehr'] or {}).get('rolle') for s in x['schritte']}
    haupt = [m for s, _, m in x.get('teile', []) if rolle.get(s) == 'haupt']
    if not haupt:
        continue
    e, a = max(MIN[x['fall']]) / z, max(haupt) / z
    b_echt.append(e); b_app.append(a); b_diff.append(e - a)
q = lambda v: [round(100 * float(np.percentile(v, p)), 1) for p in (25, 50, 75)] if v else None
erg = {'hinweis': 'G5-Zeit b) und c); Trainingsabläufe, App mit Schrittwerten M1 und Text der Anfrage. Rechnung: '
                  'scripts/methodenwahl/schrittwahl/gewichte/g5_zeit_bc.py', 'dauer': opt.get('dauer', 'bekannt'),
       'b': {'faelle': len(b_echt), 'laengste_phase_anteil_q25_50_75': q(b_echt), 'app_laengster_hauptschritt_anteil_q25_50_75': q(b_app),
             'unterschied_q25_50_75': q(b_diff), 'echte_laenger_anteil': round(100 * float(np.mean([d > 0 for d in b_diff])), 1) if b_diff else None}}

werte = np.array([z[2] for z in zeilen_c])
grenzen = np.percentile(werte, np.arange(10, 100, 10)) if len(werte) else []
zehntel = np.searchsorted(grenzen, werte, side='right') if len(werte) else []
FAELLE = sorted({z[0] for z in zeilen_c})
fix = {f: i for i, f in enumerate(FAELLE)}


def vergleich(art, ziel):
    """Summen je Fall, Art, Zehntel: (n, treffer) für gesperrt (art) und frei."""
    S = np.zeros((len(FAELLE), 2, 10, 2))
    for (f, a, _, verw, gut), d in zip(zeilen_c, zehntel):
        if a not in (art, 'frei'):
            continue
        y = verw if ziel == 'verwendet' else gut
        if y is None:
            continue
        S[fix[f], 0 if a == art else 1, d] += (1, float(y))
    return S


def unterschied(S):
    T = S.sum(0)
    n_g, n_f = T[0, :, 0], T[1, :, 0]
    ok = (n_g > 0) & (n_f > 0)
    if not ok.any():
        return None
    g = T[0, ok, 1] / n_g[ok]
    fr = T[1, ok, 1] / n_f[ok]
    gew = n_g[ok] / n_g[ok].sum()
    return float((gew * (g - fr)).sum()), float((gew * g).sum()), float((gew * fr).sum())


rng = np.random.default_rng(42)
erg['c'] = {}
for art in ('schritt', 'stunde', *sorted('zr:' + r for r in REGELN)):
    for ziel in ('verwendet', 'passt_gut'):
        S = vergleich(art, 'verwendet' if ziel == 'verwendet' else 'gut')
        u = unterschied(S)
        if u is None:
            erg['c'][f'{art}/{ziel}'] = None
            continue
        b = []
        for _ in range(2000):
            r = unterschied(S[rng.integers(0, len(FAELLE), len(FAELLE))])
            if r is not None:
                b.append(r[0])
        T = S.sum(0)
        erg['c'][f'{art}/{ziel}'] = {
            'gesperrt_n': int(T[0, :, 0].sum()), 'frei_n': int(T[1, :, 0].sum()),
            'gesperrt_anteil': round(100 * u[1], 2), 'frei_anteil_gleiches_zehntel': round(100 * u[2], 2),
            'unterschied': [round(100 * u[0], 2), round(100 * float(np.percentile(b, 2.5)), 2), round(100 * float(np.percentile(b, 97.5)), 2)],
            'je_zehntel': [[int(T[0, d, 0]), round(100 * T[0, d, 1] / T[0, d, 0], 1) if T[0, d, 0] else None, int(T[1, d, 0]),
                            round(100 * T[1, d, 1] / T[1, d, 0], 1) if T[1, d, 0] else None] for d in range(10)]}
erg['c_zaehlung'] = dict(collections.Counter(z[1] for z in zeilen_c))
json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps({'b': erg['b'], 'c': {k: (v and {q: v[q] for q in ('gesperrt_n', 'gesperrt_anteil', 'frei_anteil_gleiches_zehntel', 'unterschied')}) for k, v in erg['c'].items()},
                  'n': erg['c_zaehlung']}, ensure_ascii=False, indent=1))
