"""L7, Familie „Mischung“: der Wert von heute plus ein Teil der gelernten Zeilen (lehrdaten/PLAN.md, Abschnitt Mischung).

  python l7_mischung.py <lehrdaten.jsonl,…> <lehrlisten.jsonl> <methodenmerkmale.json> <tabelle.json> <ordner-aus>
         [--mu=0.1,0.2,0.35,0.5,0.7,1.0] [--nu=0,0.5] [--ausgleich=0.5] [--runden=3]

Wert(m, s) = Stundenwert + Phasenwert + μ·c·(R(m, s) + ν·grund[m]) + a[m]
  R: Summe der gelernten Zeilen der Tabelle (T1: Schrittzeilen; T2: dazu S:/E:-Zeilen), ohne beta, gamma und grund.
  c: ein gemeinsamer Faktor, der die Streuung von R unter den freien Kandidaten eines Schritts auf die Streuung des heutigen
     Werts bringt: c = Wurzel(Mittel der Varianz heute je Schritt) / Wurzel(Mittel der Varianz von R je Schritt).
  a: 0; mit --ausgleich=κ der Häufigkeitsausgleich: nach jeder Runde a[m] −= κ·σ·max(0, log(Anteil von m unter den ersten
     Plätzen / Anteil von m in den gewichteten Lehrlisten)), σ = Wurzel(Mittel der Varianz heute je Schritt); --runden Runden.
     --ziel=heute: Bezug ist statt der Lehrlisten der Anteil von m unter den ersten Plätzen heute (Fassungen mit „-h“).
Nur Trainingsfälle (die 3.000 Lehrfälle). Treffer 1 (erster freier Kandidat in der Lehrliste) ist hier in der Stichprobe
gerechnet: die Tabelle ist aus allen 3.000 Fällen gelernt; die Falten des Lernens (lernen_lehrlisten.py) bleiben die Zahl
ohne Vorteil der Stichprobe. Schreibt je Fassung eine Tabelle für den Kern (beta = gamma = 1, Zeilen · μc, grund · μcν + a)
und uebersicht.json (Faktor c, Treffer 1, Anteil stummer Impuls unter den ersten Plätzen, Zahl verschiedener erster Plätze).
"""
import json
import math
import os
import sys
from collections import Counter

arg = [x for x in sys.argv[1:] if not x.startswith('--')]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
lehrdaten, listen_p, mm_p, tab_p, aus = arg
MU = [float(x) for x in opt.get('mu', '0.1,0.2,0.35,0.5,0.7,1.0').split(',')]
NU = [float(x) for x in opt.get('nu', '0,0.5').split(',')]
KAPPA = float(opt['ausgleich']) if 'ausgleich' in opt else None
ZIEL_HEUTE = opt.get('ziel') == 'heute'
RUNDEN = int(opt.get('runden', 3))
MM = json.load(open(mm_p, encoding='utf8'))
TAB = json.load(open(tab_p, encoding='utf8'))
V = TAB['variante']
BAND = lambda z: 'unbekannt' if z is None else next((f'bis{g}' for g in (5, 10, 20, 45) if z <= g), 'lang')
stelle = lambda i, n: 'erste' if i == 0 else 'letzte' if i == n - 1 else 'mitte'


def zeilen(le):
    z = [(f'funktion={f}', 1.0) for f in le['funktion']] + [(f'{k}={le[k]}', 1.0) for k in ('ziel', 'rolle', 'kette') if le[k] is not None]
    z += [(f'stelle={stelle(*le["stelle"])}', 1.0), (f'dauer={BAND(le["zeitSchritt"])}', 1.0)]
    z += [(f'aufgabentyp={x}', 1.0) for x in le['aufgabentyp']] + [(f'wissensart={x}', 1.0) for x in le['wissensart']]
    if V != 'T1':
        z += [('S:' + x, 1.0) if isinstance(x, str) else ('S:' + x[0], float(x[1])) for x in (le['stunde'] or [])]
        z += [(f'E:{feld}={w}', float(g)) for feld, ws in (le['elemente'] or {}).items() for w, g in ws.items()]
    return z


# Zeile × Methode vorab: Summe der Gewichte über die Merkmale der Methode
F = {k: set(v['m'] + v['el']) for k, v in MM.items()}
ZM = {x: {k: sum(w for f, w in r.items() if f in fk) for k, fk in F.items()} for x, r in TAB['gewichte'].items()}
LISTEN = {}
for z in open(listen_p, encoding='utf8'):
    d = json.loads(z)
    LISTEN[d['fall']] = {s['nr']: s['k'] for s in d['schritte'] if s.get('k')}

S = []  # je Schritt: Kandidaten, heute, R, Regelrang, Ziel
for p in lehrdaten.split(','):
    for z in open(p, encoding='utf8'):
        d = json.loads(z)
        L = LISTEN.get(d['fall'])
        if not L:
            continue
        for s in d['schritte']:
            le = s['lehr']
            if not le or not le['werte'] or not le['frei_vor'] or s['nr'] not in L:
                continue
            w = {**le['w'], **le.get('wg', {})}
            zs = zeilen(le)
            kand = [k for k in le['frei_vor'] if k in w]
            heute = [w[k][0] + w[k][1] if w[k][0] is not None else w[k][2] for k in kand]
            R = [sum(g * ZM[x].get(k, 0.0) for x, g in zs if x in ZM) for k in kand]
            ziel = {}
            for r, k in enumerate(L[s['nr']]):
                ziel[k] = ziel.get(k, 0) + 1 / (r + 1)
            S.append((kand, heute, R, ziel))


def var(x):
    m = sum(x) / len(x)
    return sum((y - m) ** 2 for y in x) / len(x)


vh = [var(h) for _, h, _, _ in S if len(h) > 1]
vr = [var(r) for _, _, r, _ in S if len(r) > 1]
sig = math.sqrt(sum(vh) / len(vh))
c = sig / math.sqrt(sum(vr) / len(vr))
lehr_anteil = Counter()
for _, _, _, ziel in S:
    t = sum(ziel.values())
    for k, g in ziel.items():
        lehr_anteil[k] += g / t
n = len(S)
lehr_anteil = {k: v / n for k, v in lehr_anteil.items()}
G = TAB['grund']
BEZUG = lehr_anteil


def erste(mu, nu, a):
    """Erster freier Kandidat je Schritt (Gleichstand: Regelrang, wie im Kern); Methoden ohne grund: −1e6 wie im Kern."""
    out = []
    for kand, heute, R, _ in S:
        best, bw = None, None
        for i, k in enumerate(kand):
            v = heute[i] + mu * c * (R[i] + nu * G[k]) + a.get(k, 0.0) if k in G else -1e6 + heute[i]
            if bw is None or v > bw:
                best, bw = k, v
        out.append(best)
    return out


def kennzahlen(e):
    cnt = Counter(e)
    return {'treffer1': round(100 * sum(1 for k, (_, _, _, z) in zip(e, S) if k in z) / n, 2),
            'stummer_impuls_erste': round(100 * cnt['stummer-impuls'] / n, 2), 'verschiedene_erste': len(cnt)}


os.makedirs(aus, exist_ok=True)
if ZIEL_HEUTE:
    BEZUG = {k: z / n for k, z in Counter(erste(0.0, 0.0, {})).items()}
ueb = {'bezug_ausgleich': 'heute' if ZIEL_HEUTE else 'lehrlisten', 'variante': V, 'lambda': TAB['lambda'], 'schritte': n, 'c': round(c, 4), 'sigma_heute': round(sig, 4),
       'hinweis': 'Treffer 1 in der Stichprobe (Tabelle aus allen 3.000 Lehrfällen)', 'heute': kennzahlen(erste(0.0, 0.0, {})),
       'lehrlisten_stummer_impuls': round(100 * lehr_anteil.get('stummer-impuls', 0.0), 2), 'fassungen': {}}
for mu in MU:
    for nu in NU:
        a = {}
        namen = [(f'{V}-m{mu:g}-n{nu:g}', None)]
        if KAPPA is not None:
            namen.append((f'{V}-m{mu:g}-n{nu:g}-{"h" if ZIEL_HEUTE else "a"}', KAPPA))
        for name, kap in namen:
            a, verlauf = {}, []
            if kap is not None:
                for _ in range(RUNDEN):
                    e = erste(mu, nu, a)
                    cnt = Counter(e)
                    verlauf.append(kennzahlen(e))
                    for k, z in cnt.items():
                        r = (z / n) / max(BEZUG.get(k, 0.0), 1e-4)
                        if r > 1:
                            a[k] = a.get(k, 0.0) - kap * sig * math.log(r)
            k_ = kennzahlen(erste(mu, nu, a))
            ueb['fassungen'][name] = {'mu': mu, 'nu': nu, 'ausgleich': kap, **k_, **({'verlauf': verlauf, 'gesenkt': len(a)} if kap is not None else {})}
            tab = {'version': 1, 'variante': name, 'lambda': TAB['lambda'], 'faelle': TAB['faelle'], 'schritte': TAB['schritte'],
                   'beta': 1.0, 'gamma': 1.0,
                   'hinweis': f'Mischung aus {V}: heute + μ·c·(Zeilen + ν·grund) + Ausgleich; μ={mu:g}, ν={nu:g}, c={c:.4f}; l7_mischung.py',
                   'grund': {k: round(mu * c * nu * g + a.get(k, 0.0), 4) for k, g in G.items()},
                   'gewichte': {x: {f: round(mu * c * w, 4) for f, w in r.items() if round(mu * c * w, 4) != 0} for x, r in TAB['gewichte'].items()}}
            json.dump(tab, open(os.path.join(aus, name + '.json'), 'w', encoding='utf8', newline='\n'), ensure_ascii=False)
            print(name, json.dumps(ueb['fassungen'][name], ensure_ascii=False)[:200], flush=True)
json.dump(ueb, open(os.path.join(aus, 'uebersicht.json'), 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
