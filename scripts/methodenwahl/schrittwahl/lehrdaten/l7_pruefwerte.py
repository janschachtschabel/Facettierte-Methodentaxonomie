"""Prüfwerte für den Einbau der gelernten Schrittwerte in den Kern (RECHENWEISE.md).

  python l7_pruefwerte.py <kuenstlich.jsonl> <methodenmerkmale.json> <aus.json> <tabelle.json> [<tabelle2.json> …] [--n=30]

kuenstlich.jsonl: l7_lehrdaten.mts --kuenstlich (künstliche Anfragen, Werte aus data/methodenwerte.json, Seed 42).
Je Schritt: Anfrage, Schritt, Schrittzeilen (und Stundenzeilen), und je freiem Kandidaten Stundenwert, Phasenwert und der
neue Wert je Tabelle, gerechnet aus der gerundeten Tabelle wie der Kern. Stunden- und Phasenwert kommen gerundet auf vier
Stellen aus dem Messpunkt; Abweichungen bis 1e-3 sind Rundung.
"""
import json
import random
import sys

arg = [x for x in sys.argv[1:] if not x.startswith('--')]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
kp, mp, aus = arg[:3]
tabellen = [json.load(open(p, encoding='utf8')) for p in arg[3:]]
MM = json.load(open(mp, encoding='utf8'))
N = int(opt.get('n', 30))

BAND = lambda z: 'unbekannt' if z is None else next((f'bis{g}' for g in (5, 10, 20, 45) if z <= g), 'lang')


def stelle(i, n):
    return 'erste' if i == 0 else 'letzte' if i == n - 1 else 'mitte'


def zeilen_schritt(le):
    return [f'funktion={f}' for f in le['funktion']] + [f'{k}={le[k]}' for k in ('ziel', 'rolle', 'kette') if le[k] is not None] + \
        [f'stelle={stelle(*le["stelle"])}', f'dauer={BAND(le["zeitSchritt"])}'] + \
        [f'aufgabentyp={x}' for x in le['aufgabentyp']] + [f'wissensart={x}' for x in le['wissensart']]


def zeilen_stunde(le):
    z = [('S:' + x, 1.0) if isinstance(x, str) else ('S:' + x[0], float(x[1])) for x in (le['stunde'] or [])]
    return z + [(f'E:{feld}={w}', float(g)) for feld, ws in (le['elemente'] or {}).items() for w, g in ws.items()]


def wert(tab, zeilen, k, stw, pw):
    f = set(MM[k]['m'] + MM[k]['el']) if k in MM else set()
    s = tab['beta'] * (stw or 0.0) + tab['gamma'] * pw + tab['grund'].get(k, 0.0)
    for x, g in zeilen:
        r = tab['gewichte'].get(x)
        if r:
            s += g * sum(v for ff, v in r.items() if ff in f)
    return s


alle = []
for z in open(kp, encoding='utf8'):
    d = json.loads(z)
    for s in d['schritte']:
        if s['lehr'] and s['lehr']['werte'] and s['lehr']['frei_vor']:
            alle.append((d, s))
random.Random(42).shuffle(alle)
out = []
for d, s in sorted(alle[:N], key=lambda x: (x[0]['fall'], x[1]['nr'])):
    le = s['lehr']
    xs = zeilen_schritt(le)
    xh = zeilen_stunde(le)
    werte = {**le['w'], **le.get('wg', {})}
    kand = []
    for platz, k in enumerate(le['frei_vor']):
        stw, pw, heute = werte.get(k, [None, 0.0, None])
        e = {'kennung': k, 'regelrang': platz + 1, 'grossform': k not in le['w'], 'stundenwert': stw, 'phasenwert': pw, 'wert_heute': heute}
        for t in tabellen:
            zeilen = [(x, 1.0) for x in xs] + (xh if t['variante'] != 'T1' else [])
            e['wert_' + t['variante']] = round(wert(t, zeilen, k, stw, pw), 4)
        kand.append(e)
    ordnungen = {}
    for t in tabellen:
        v = 'wert_' + t['variante']
        ordnungen[t['variante']] = [e['kennung'] for e in sorted(kand, key=lambda e: (-e[v], e['regelrang']))]
    out.append({'fall': d['fall'], 'anfrage': d['anfrage'], 'schritt': s['s'], 'nr': s['nr'], 'kette': le['kette'],
                'schrittzeilen': xs, 'stundenzeilen': xh, 'fest': le['fest'], 'frei_nach_heute': le['frei_nach'],
                'frei_nach_neu': ordnungen, 'kandidaten': kand})
json.dump({'hinweis': 'Prüfwerte aus künstlichen Anfragen (Seed 42), gerechnet aus der gerundeten Tabelle; Rechenweise: '
                      'evaluation/methodenwahl/schrittwahl/lehrdaten/RECHENWEISE.md. Stunden- und Phasenwert gerundet auf vier Stellen.',
           'tabellen': [{'variante': t['variante'], 'lambda': t['lambda'], 'faelle': t['faelle'], 'beta': t['beta'], 'gamma': t['gamma']} for t in tabellen],
           'schritte': out}, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print('Schritte', len(out), 'Kandidaten', sum(len(o['kandidaten']) for o in out))
