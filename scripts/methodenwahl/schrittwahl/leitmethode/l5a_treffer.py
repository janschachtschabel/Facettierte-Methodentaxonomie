"""L5a, Gegenprobe ohne Urteil: Trifft der Vergleichsplan (Opus) die im Ablauf bzw. Beitrag verwendete Methode öfter als die
App? An den 300 Fällen von L3, gepaart gegen „aus“, je Quelle (aus, var, opus, zufall) nur die Methoden der Schritte
(Zusatzschritte und Wiederkehr der App zählen nicht, damit alle Quellen dieselben Plätze haben).

  python l5a_treffer.py <quellen.jsonl> <falten-a2> <daten> <gruppen.json> <aus.json>
WLO: Maß 1 = Anteil der verwendeten Einzelmethoden (ohne r3/r4), die im Plan stehen. Zurückgehalten: Maß 4 = Anteil der
Schritte, deren Methode im Ablauf verwendet wurde. Bereiche: 2.000 Ziehungen über Anbieter bzw. Abläufe, Seed 42.
"""
import glob
import json
import os
import sys

import numpy as np

qd, ordner, daten, gd, aus = sys.argv[1:6]
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')) + '/'
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
gross = set()
for p in glob.glob(REPO + 'data/bausteine/*.json'):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and b.get('reichweite') in ('r3', 'r4') and b.get('eintragsart') != 'hilfe':
        gross.add(b['kennung'])
Q = zeilen(qd)
G = json.load(open(gd, encoding='utf8'))
wlo = {c['fall']: [k for k in c['methoden'] if k not in gross] for f in range(5) for c in zeilen(f'{ordner}/faelle-{f}.jsonl')}
faelle = {q['fall'] for q in Q}
zur = {d['fall']: set(d.get('verwendet') or []) for d in zeilen(daten + '/faelle-zurueck.jsonl') if d['fall'] in faelle}
QUELLEN = ['aus', 'var', 'opus', 'zufall']


def ziehe(z, n, gr, seed=42, reps=2000):
    g = sorted(set(gr))
    ix = {k: i for i, k in enumerate(g)}
    Z, N = np.zeros(len(g)), np.zeros(len(g))
    for a, b, k in zip(z, n, gr):
        Z[ix[k]] += a
        N[ix[k]] += b
    r = np.random.default_rng(seed)
    w = []
    for _ in range(reps):
        j = r.integers(0, len(g), len(g))
        w.append(Z[j].sum() / max(N[j].sum(), 1e-9))
    return [round(100 * Z.sum() / N.sum(), 1), round(100 * float(np.percentile(w, 2.5)), 1), round(100 * float(np.percentile(w, 97.5)), 1)]


def diff(za, zb, n, gr, seed=42, reps=2000):
    """Unterschied zweier Anteile mit gleichem Nenner, gepaart."""
    return ziehe(np.array(za) - np.array(zb), n, gr, seed, reps)


erg = {'lesart': '[Wert, 2,5 %, 97,5 %] in Prozent bzw. Prozentpunkten', 'saetze': {}}
for satz in ('wlo', 'zurueck'):
    F = [q for q in Q if q['satz'] == satz]
    gr = [G.get(q['fall'], q['fall']) for q in F]
    z, n = {}, {}
    for quelle in QUELLEN:
        z[quelle], n[quelle] = [], []
        for q in F:
            plan = [s[quelle] for s in q['schritte'] if s.get(quelle)]
            if satz == 'wlo':
                ms = wlo[q['fall']]
                z[quelle].append(sum(k in plan for k in ms))
                n[quelle].append(len(ms))
            else:
                v = zur[q['fall']]
                z[quelle].append(sum(k in v for k in plan))
                n[quelle].append(len(plan))
    x = {'faelle': len(F), 'mass': 'mass1' if satz == 'wlo' else 'mass4'}
    for quelle in QUELLEN:
        x[quelle] = {'wert': ziehe(z[quelle], n[quelle], gr)}
        if quelle != 'aus':
            if satz == 'wlo':
                x[quelle]['gegen_aus'] = diff(z[quelle], z['aus'], n['aus'], gr)
            else:  # gleiche Schrittzahl je Fall: alle Quellen füllen dieselben Schritte
                x[quelle]['gegen_aus'] = diff(z[quelle], z['aus'], n['aus'], gr) if n[quelle] == n['aus'] else None
    # wo Opus trifft und die App nicht (und umgekehrt), je Fall gezählt
    if satz == 'wlo':
        x['nur_opus_trifft'] = int(sum(max(0, a - b) for a, b in zip(z['opus'], z['aus'])))
        x['nur_app_trifft'] = int(sum(max(0, b - a) for a, b in zip(z['opus'], z['aus'])))
    erg['saetze'][satz] = x
json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps(erg, ensure_ascii=False, indent=1))
