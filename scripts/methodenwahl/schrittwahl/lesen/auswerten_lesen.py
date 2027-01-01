"""Bekannt gegen gelesen an D2 (evaluation/methodenwahl/schrittwahl/lesen-gegen-bekannt/PLAN.md): Auswertung von lesen_probe.mts.

  python auswerten_lesen.py <aus.json> <urteile.jsonl,…> <probe.jsonl>[=<präfix>] […] [--guete=<probe-guete.json>]

urteile: urteile-wlo.jsonl und die Nachurteile neuer Paare (spätere Dateien ersetzen frühere je Methode). Mehrere Probedateien
(etwa zwei Kernstände) werden mit Präfix vor den Variantennamen zusammengelegt, etwa probe-41dae0db.jsonl=alt.
Nur Fälle, die in allen Varianten vorliegen. Maß 1 = verwendete Einzelmethoden im Plan / verwendete Einzelmethoden; „passt gut“ =
Urteil 2 / beurteilte Methoden im Plan. Bereiche: 2.000 Ziehungen über Anbieter, gepaart, Seed 42. Nur Zählungen in der Ausgabe.
"""
import collections
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dauer'))
from auswerten_dauer import anteil, differenz  # noqa: E402

arg = [x for x in sys.argv[1:] if not x.startswith('--')]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
aus, urteile_p, *proben = arg
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
U = collections.defaultdict(dict)
for p in urteile_p.split(','):
    for d in zeilen(p):
        U[d['fall']].update({k: int(v) for k, v in d['phasen'][0]['u'].items()})
R = collections.defaultdict(dict)
for pr in proben:
    p, _, vor = pr.partition('=')
    for d in zeilen(p):
        R[d['fall']][(vor + ':' if vor else '') + d['v']] = d
VAR = sorted({v for r in R.values() for v in r})
F = [f for f in R if all(v in R[f] for v in VAR)]
gr = [R[f][VAR[0]]['gruppe'] for f in F]


def arr(v, k):
    return np.array([R[f][v][k] for f in F], float)


def urteil(v):
    b, g = [], []
    for f in F:
        u = U.get(f, {})
        pl = [k for k in R[f][v]['plan'] if k in u]
        b.append(len(pl))
        g.append(sum(u[k] == 2 for k in pl))
    return np.array(g, float), np.array(b, float)


def deckung(v):
    # Anteil der Einzelmethoden im Plan mit Urteil (Plan enthält auch Großformen; die zählen nicht, weil sie nie beurteilt wurden).
    n = sum(len(R[f][v]['plan']) for f in F)
    return round(100 * float(urteil(v)[1].sum()) / max(n, 1), 1)


def kette_gleich(v):
    ii = [i for i, f in enumerate(F) if R[f][v]['kette_fall']]
    x = np.array([float(R[F[i]][v]['kette'] == R[F[i]][v]['kette_fall']) for i in ii])
    return ii, x


out = {'faelle': len(F), 'anbieter': len(set(gr)), 'varianten': {}, 'vergleiche': {}}
for v in VAR:
    g, b = urteil(v)
    y = {'mass1': anteil(arr(v, 'im_plan'), arr(v, 'einzel'), gr), 'passt_gut': anteil(g, b, gr), 'deckung_urteile': deckung(v),
         'schritte_je_plan': round(float(arr(v, 'schritte').mean()), 2), 'leere_plaene': int((arr(v, 'schritte') == 0).sum()),
         'felder_gesetzt_mittel': round(float(arr(v, 'felder').mean()), 2),
         'stummer_impuls_plaene': round(100 * float(np.mean([('stummer-impuls' in R[f][v]['plan']) for f in F])), 1),
         'verschiedene_methoden': len({k for f in F for k in R[f][v]['plan']})}
    ii, x = kette_gleich(v)
    if ii and v.split(':')[-1] in ('B', 'B1', 'D', 'WB', 'WB+h0'):  # ohne vorgegebene Kette: wählt die App dieselbe?
        gl = [i for i in ii if x[ii.index(i)] == 1]
        an = [i for i in ii if x[ii.index(i)] == 0]
        y['kette_gleich'] = anteil(x, np.ones(len(x)), [gr[i] for i in ii])
        y['kette_gleich_faelle'] = [len(gl), len(an)]
        for name, jj in (('mass1_kette_richtig', gl), ('mass1_kette_andere', an)):
            if jj:
                y[name] = anteil(np.array([R[F[i]][v]['im_plan'] for i in jj], float), np.array([R[F[i]][v]['einzel'] for i in jj], float), [gr[i] for i in jj])
    out['varianten'][v] = y


def vergleich(a, b):
    ga, ba = urteil(a)
    gb, bb = urteil(b)
    return {'mass1': differenz(arr(a, 'im_plan'), arr(a, 'einzel'), arr(b, 'im_plan'), arr(b, 'einzel'), gr),
            'passt_gut': differenz(ga, ba, gb, bb, gr),
            'plan_gleich': round(100 * float(np.mean([R[f][a]['plan'] == R[f][b]['plan'] for f in F])), 1)}


PAARE = [('A', 'C'), ('B', 'D'), ('A1', 'C'), ('B1', 'D'), ('A', 'A1'), ('B', 'B1'), ('A', 'B'), ('C', 'D'), ('A1', 'B1'),
         ('W', 'C'), ('WB', 'D'), ('W', 'W+h0'), ('WB', 'WB+h0'), ('W', 'WB'),
         # Zerlegung von A − A1 (Rückfrage 1.1.): nicht gelieferte Köpfe, nur erster Wert, Form; Varianten von C
         ('A', 'A0'), ('A0', 'A0e'), ('A0e', 'A1'), ('C1', 'C'), ('C1:0.2', 'C'), ('C1:0.4', 'C'), ('C2', 'C'), ('C3', 'C'), ('C4', 'C'), ('A', 'C3')]
PAARE += [('A', v) for v in sorted({v for r in R.values() for v in r}) if v.startswith('A-')]
vor = sorted({v.split(':')[0] for v in VAR if ':' in v})
for a, b in PAARE:
    if a in VAR and b in VAR:
        out['vergleiche'][f'{a} gegen {b}'] = vergleich(a, b)
for p in vor:
    for v in ('W', 'WB', 'C', 'D'):
        if f'{p}:{v}' in VAR and v in VAR:
            out['vergleiche'][f'{v} gegen {p}:{v}'] = vergleich(v, f'{p}:{v}')
        if f'{p}:{v}' in VAR and f'{v}+h0' in VAR:
            out['vergleiche'][f'{v}+h0 gegen {p}:{v}'] = vergleich(f'{v}+h0', f'{p}:{v}')
# Präfixe untereinander (etwa zwei neue Kernstände), je Variante.
for i, p in enumerate(vor):
    for q in vor[i + 1:]:
        for v in ('W', 'WB', 'C', 'D'):
            if f'{p}:{v}' in VAR and f'{q}:{v}' in VAR:
                out['vergleiche'][f'{p}:{v} gegen {q}:{v}'] = vergleich(f'{p}:{v}', f'{q}:{v}')
# Ersatz je Kopf: C mit einem Kopf bekannt statt gelesen gegen C.
G = json.load(open(opt['guete'], encoding='utf8')) if 'guete' in opt else {}
ers = []
for v in VAR:
    if v.startswith('C~'):
        k = v[2:]
        d = vergleich(v, 'C')
        m = d['mass1']
        q = G.get('guete', {}).get(k, {})
        ers.append({'kopf': k, 'abweichend': G.get('abweichend', {}).get(k), 'mass1_gegen_C': m, 'passt_gut_gegen_C': d['passt_gut'],
                    'plan_gleich': d['plan_gleich'], 'zu_wenige_faelle': bool(m and (m[2] - m[1]) / 2 > 2),
                    'lesung_richtig': round(100 * q['gleich'] / q['n'], 1) if q.get('n') else None,
                    'lesung_sicher': round(100 * q['sicher'] / q['n'], 1) if q.get('n') else None})
ers.sort(key=lambda x: -(x['mass1_gegen_C'] or [0])[0])
out['ersatz_je_kopf'] = ers
if G:
    out['lesung'] = {k: {'n': q['n'], 'richtig': round(100 * q['gleich'] / q['n'], 1), 'sicher': round(100 * q['sicher'] / q['n'], 1),
                         'richtig_wenn_sicher': round(100 * q['sicher_gleich'] / max(q['sicher'], 1), 1)} for k, q in sorted(G.get('guete', {}).items()) if q['n']}
    out['zahl'] = G.get('zahl')
json.dump(out, open(aus, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps({v: [out['varianten'][v]['mass1'], out['varianten'][v]['passt_gut'], out['varianten'][v].get('kette_gleich')] for v in VAR if not v.startswith('C~')}, ensure_ascii=False))
