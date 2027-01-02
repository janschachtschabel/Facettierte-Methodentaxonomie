"""H1 b: Standardzeit je Bildungsbereich gegen 45 Minuten überall, nur Fälle ohne genannte Zeit, je Bereich.

  python h1_auswerten.py <aus.json> --wlo=<heute.jsonl>,<neu.jsonl> --falten=<falten-a2> \
      [--train=<heute.jsonl>,<neu.jsonl> --faelle=<faelle.jsonl>] [--urteile-wlo=<a.jsonl,…>] [--urteile-train=<a.jsonl,…>]

Eingaben: messen.mts-Ausgaben (eine Variante je Datei, gleiche Fälle), etwa 45 überall auf c1461cbf und Standardzeit je Bereich
auf 7bcbf3ea. Gezählt werden nur Fälle, in denen die App in beiden Läufen eine Zeit angenommen hat (zeitAnnahme), die Zeit also
weder mitgegeben noch aus dem Text gelesen war. Bereich: Bildungsstufe des Falls (WLO: Etikett, Trainingsabläufe: Kennung).
Je Bereich und gesamt, beide Läufe und die gepaarte Differenz:
- Maß 1: verwendete Einzelmethoden im Plan / verwendete Einzelmethoden (WLO: einzel, im_plan; Abläufe: verwendet aus faelle.jsonl).
- Maß 1 je Planmethode: dieselben Treffer / Methoden im Plan (Abläufe: im_ablauf / schritte, wie Maß 4).
- passt gut: gut / beurteilt. Stummer Impuls: Anteil der Pläne mit „stummer-impuls“. Methoden je Plan. Vielfalt: verschiedene
  Methoden in allen Plänen des Bereichs. Angenommene Zeit je Lauf.
--urteile-wlo / --urteile-train: passt gut neu aus diesen Urteilen (zusammengeführt, je Methode das höchste Urteil; WLO nur die
erste Phase wie messen.mts, Abläufe alle Phasen), statt gut/beurteilt aus messen.mts; so zählen auch nachbeurteilte Paare.
Bereiche: 2.000 Ziehungen über Anbieter (WLO) bzw. Fälle (Abläufe), gepaart, Seed 42. Nur Zählungen in der Ausgabe.
"""
import collections
import glob
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dauer'))
from auswerten_dauer import anteil, differenz  # noqa: E402

argv = sys.argv[1:]
opt = dict(a[2:].split('=', 1) for a in argv if a.startswith('--'))
aus = [a for a in argv if not a.startswith('--')][0]
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
EINZEL = set()
for p in glob.glob(os.path.join(REPO, 'data', 'bausteine', '*.json')):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and b.get('eintragsart') != 'hilfe' and b.get('reichweite') not in ('r3', 'r4'):
        EINZEL.add(b['kennung'])
STUFE = {'B2': 'primar', 'B3': 'erwachsenenbildung', 'B4': 'berufsbildung', 'B5': 'sek2', 'B6': 'sek1', 'B7': 'hochschule'}
def urteile(pfade, erste):
    u = {}
    for p in pfade.split(','):
        for z in open(p, encoding='utf8'):
            if not z.strip():
                continue
            d = json.loads(z)
            e = u.setdefault(d['fall'], {})
            for ph in (d['phasen'][:1] if erste else d['phasen']):
                for k, x in ph['u'].items():
                    e[k] = max(e.get(k, 0), int(x))
    return u


lies = lambda p: {d['fall']: d for d in (json.loads(z) for z in open(p, encoding='utf8') if z.strip())}


def bereich_wlo():
    out = {}
    for i in range(5):
        for z in open(os.path.join(opt['falten'], f'faelle-{i}.jsonl'), encoding='utf8'):
            c = json.loads(z)
            out[c['fall']] = (c['m'].get('bildungsstufe') or ['ohne'])[0]
    return out


def auswerten(satz, heute_p, neu_p, bereich, verwendet=None, U=None):
    H, N = lies(heute_p), lies(neu_p)
    if U is not None:
        for R in (H, N):
            for f, r in R.items():
                u = U.get(f, {})
                b = [k for k in r['plan'] if k in u]
                r['beurteilt'], r['gut'] = len(b), sum(u[k] == 2 for k in b)
    faelle = [f for f in H if f in N and H[f].get('zeitAnnahme') and N[f].get('zeitAnnahme')]
    ausgelassen = len(set(H) & set(N)) - len(faelle)
    erg = {'faelle_mit_annahme': len(faelle), 'ausgelassen_zeit_gelesen': ausgelassen, 'bereiche': {}}
    gruppen = collections.defaultdict(list)
    for f in faelle:
        gruppen[bereich.get(f, 'ohne')].append(f)
        gruppen['gesamt'].append(f)
    for b, fs in sorted(gruppen.items()):
        gr = np.array([H[f].get('gruppe') or f for f in fs]) if satz == 'wlo' else np.array(fs)

        def werte(R):
            if satz == 'wlo':
                tr = np.array([R[f]['im_plan'] for f in fs], float)
                n1 = np.array([R[f]['einzel'] for f in fs], float)
            else:
                v = [set(verwendet.get(f, [])) & EINZEL for f in fs]
                tr = np.array([len(set(R[f]['plan']) & vi) for f, vi in zip(fs, v)], float)
                n1 = np.array([len(vi) for vi in v], float)
            npl = np.array([len([k for k in R[f]['plan'] if k in EINZEL]) for f in fs], float)
            gut = np.array([R[f]['gut'] for f in fs], float)
            beu = np.array([R[f]['beurteilt'] for f in fs], float)
            sti = np.array([float('stummer-impuls' in R[f]['plan']) for f in fs])
            eins = np.ones(len(fs))
            return tr, n1, npl, gut, beu, sti, eins

        wh, wn = werte(H), werte(N)
        zeile = {}
        for name, R, w in (('heute', H, wh), ('je_bereich', N, wn)):
            tr, n1, npl, gut, beu, sti, eins = w
            zeile[name] = {'faelle': len(fs), 'mass1': anteil(tr, n1, gr), 'mass1_je_planmethode': anteil(tr, npl, gr),
                           'passt_gut': anteil(gut, beu, gr), 'stummer_impuls_plaene': anteil(sti, eins, gr),
                           'methoden_je_plan': round(float(npl.mean()), 2) if len(fs) else None,
                           'verschiedene_methoden': len({k for f in fs for k in R[f]['plan'] if k in EINZEL}),
                           'angenommen': dict(collections.Counter(R[f]['zeitAnnahme'][-25:] for f in fs))}
        zeile['differenz'] = {
            'mass1': differenz(wn[0], wn[1], wh[0], wh[1], gr), 'mass1_je_planmethode': differenz(wn[0], wn[2], wh[0], wh[2], gr),
            'passt_gut': differenz(wn[3], wn[4], wh[3], wh[4], gr), 'stummer_impuls_plaene': differenz(wn[5], wn[6], wh[5], wh[6], gr),
            'plan_gleich': round(100 * float(np.mean([H[f]['plan'] == N[f]['plan'] for f in fs])), 1)}
        erg['bereiche'][b] = zeile
    return erg


erg = {'hinweis': 'H1 b: ohne genannte Zeit 45 Minuten überall (c1461cbf) gegen Standardzeit je Bildungsbereich (7bcbf3ea: '
                  'primar, sek1, sek2 45, berufsbildung, hochschule, erwachsenenbildung 90, ohne Stufe 45); M1 mit Text. '
                  'Rechnung scripts/methodenwahl/schrittwahl/gewichte/h1_auswerten.py. differenz = je Bereich − heute.'}
if 'wlo' in opt:
    h, n = opt['wlo'].split(',')
    erg['wlo'] = auswerten('wlo', h, n, bereich_wlo(), U=urteile(opt['urteile-wlo'], True) if 'urteile-wlo' in opt else None)
if 'train' in opt:
    h, n = opt['train'].split(',')
    V = {d['fall']: eval(d['verwendet']) if isinstance(d['verwendet'], str) else d['verwendet']
         for d in (json.loads(z) for z in open(opt['faelle'], encoding='utf8'))}
    erg['abläufe'] = auswerten('train', h, n, {f: STUFE.get(f.split('-')[1], 'ohne') for f in V}, V,
                               U=urteile(opt['urteile-train'], False) if 'urteile-train' in opt else None)
json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
for s in ('wlo', 'abläufe'):
    if s not in erg:
        continue
    print(s, erg[s]['faelle_mit_annahme'], 'ausgelassen', erg[s]['ausgelassen_zeit_gelesen'])
    for b, z in erg[s]['bereiche'].items():
        print(f"  {b:20s} n={z['heute']['faelle']:4d} M1 {z['heute']['mass1']} -> {z['je_bereich']['mass1']}  d={z['differenz']['mass1']}  "
              f"jePM d={z['differenz']['mass1_je_planmethode']}  gut d={z['differenz']['passt_gut']}  stumm d={z['differenz']['stummer_impuls_plaene']}  "
              f"Meth/Plan {z['heute']['methoden_je_plan']}->{z['je_bereich']['methoden_je_plan']}  Vielfalt {z['heute']['verschiedene_methoden']}->{z['je_bereich']['verschiedene_methoden']}  gleich {z['differenz']['plan_gleich']}")
