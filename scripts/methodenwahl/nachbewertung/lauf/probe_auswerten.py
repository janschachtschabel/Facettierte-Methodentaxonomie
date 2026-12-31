"""Zählt den Probelauf aus (ohne Texte).

  python probe_auswerten.py <eingaben> <urteile> <kandidaten> <faelle> [<log>]
"""
import collections
import json
import sys


def zeilen(p):
    with open(p, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


ein, urt, kand, fae = (zeilen(p) for p in sys.argv[1:5])
E = {d['fall']: d for d in ein}
U = {d['fall']: d for d in urt}
K = {d['fall']: d for d in kand}
F = {d['fall']: d for d in fae}
n = len(E)
gueltig = sum(f in U for f in E)
z = collections.defaultdict(collections.Counter)
lf_gleich = lf_n = 0
lf_paar = collections.Counter()
for f, a in U.items():
    fp = {p['nr']: p for p in F[f]['phasen']}
    for p in a['phasen']:
        nr = p['nr']
        ktr = K[f]['kontrolle'].get(str(nr))
        verw = set(fp[nr].get('verwendet') or F[f]['verwendet'])
        for k, w in p['u'].items():
            gruppe = 'kontrolle' if k == ktr else 'verwendet' if k in verw else 'app'
            z[gruppe][w] += 1
            z['alle'][w] += 1
        if fp[nr]['funktion']:
            lf_n += 1
            lf_gleich += p['lf'] == fp[nr]['funktion']
            lf_paar[(fp[nr]['funktion'], p['lf'])] += 1
        z['sf'][p['sf']] += 1
        z['af'][p['af']] += 1
        for x in p['ma']:
            z['ma'][x] += 1
        z['ma_anzahl'][len(p['ma'])] += 1
        z['lf'][p['lf']] += 1


def anteile(c):
    s = sum(c.values())
    return {k: f'{100 * v / s:.1f} % ({v})' for k, v in c.most_common()} if s else {}


aus = {'faelle': n, 'gueltig': gueltig, 'gueltig_prozent': round(100 * gueltig / n, 1),
       'phasen': sum(len(a['phasen']) for a in U.values()),
       'urteile': {g: anteile(z[g]) for g in ('kontrolle', 'verwendet', 'app', 'alle')},
       'lf_gleich_datensatz': f'{100 * lf_gleich / lf_n:.1f} % von {lf_n}' if lf_n else None,
       'lf_haeufigste_abweichungen': [f'{a}->{b}: {c}' for (a, b), c in lf_paar.most_common(40) if a != b][:12],
       **{k: anteile(z[k]) for k in ('lf', 'sf', 'af', 'ma', 'ma_anzahl')}}
print(json.dumps(aus, ensure_ascii=False, indent=1))
