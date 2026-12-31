"""Einfluss der Merkmale nach der Nachbewertung (Messplan docs/superpowers/plans/2026-12-31-einfluss-nachbewertung.md).

  python einfluss_nb.py faelle <ausgabe-ordner>
      schreibt wlo-einzel-passt.jsonl, wlo-einzel-verwendet.jsonl, wlo-gross-passt.jsonl, abl-einzel-passt.jsonl und
      wlo-phase-{lf,sf,af,ma}.jsonl (Eingang für scripts/einfluss/alle_merkmale.py; nicht ins Repo: Etiketten je Fall)
  python einfluss_nb.py phasen <ziel lf|sf|af|ma> <ausgabe.json> [--ohne-phase] [--reihenfolgen=100] [--ziehungen=50] [--kerne=2]
      dieselben Maße je Phase der künstlichen Trainingsabläufe (274.623 Phasen, Falten je Ablauf); baut die Wertespalten je Ablauf
      einmal und wiederholt sie je Phase, statt eine Zeile je Phase zu schreiben.
  python einfluss_nb.py falten <ordner>
      je Falte der Messung (T.falten wie messen_nb.py) die Tabelle abl+wlo ohne die Fälle der Falte samt Elementteil:
      werte-i.json, elementgewichte-i.json, faelle-i.jsonl (Eingang FALTEN= für scripts/einfluss/alle_merkmale_app.mts)
  python einfluss_nb.py app <ausgabe-ordner>
      app-passt.jsonl und app-verwendet.jsonl: die 1.675 WLO-Fälle als Methodenfälle für alle_merkmale_app.mts, dazu grossformen.json

Merkmale: WLO wie in messen_nb.py (Lesungen, Kernfelder, Fach, fehlende Köpfe aus dem Trainingspaket), unter den Namen der Lesungen;
Abläufe: Etiketten des Trainingspakets (85 Köpfe samt Kette und Fach). Zielgrößen aus den Urteilen der Nachbewertung.
"""
import hashlib
import json
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import messen_nb as M  # noqa: E402

sys.path.insert(0, os.path.join(M.W, 'scripts', 'einfluss'))
import alle_merkmale as AM  # noqa: E402
import shapley as sh  # noqa: E402

AK, EM, T, np = M.AK, M.EM, M.T, M.np
FELDER_PHASE = ('lf', 'sf', 'af', 'ma')
NAME = {'lf': 'lernfunktion', 'sf': 'sozialform', 'af': 'arbeitsform', 'ma': 'materialart'}


def liste(v):
    return [w for w in (v if isinstance(v, list) else [v]) if w not in (None, '', 'keine-angabe')]


def schreibe(pfad, faelle):
    with open(pfad, 'w', encoding='utf8', newline='\n') as f:
        f.writelines(json.dumps(d, ensure_ascii=False, sort_keys=True) + '\n' for d in faelle)
    print(os.path.basename(pfad), len(faelle))


def wlo_faelle():
    """Die 1.675 WLO-Lernfälle der Messung mit Merkmalen unter den Namen der Lesungen."""
    A = EM.faelle_laden(M.E, M.ORDNER, M.HEUTE)
    fa = {f['fall'] for f in A}
    B = [f for f in EM.faelle_laden(M.E, M.ORDNER, M.HEUTE + ',' + M.DAZU) if f['fall'] in fa]
    fach = AK.fach_je_fall(os.path.join(M.E, 'fach.jsonl'))
    lab = {d['fall']: d['labels'] for d in M.zeilen(M.NM6 + 'daten.jsonl') if d['fall'].startswith('x-')}
    aus = []
    for f in B:
        m = {k: liste(v) for k, v in f['m2'].items() if liste(v)}
        for k, v in (lab.get(f['fall']) or {}).items():
            if k not in m and liste(v):
                m[k] = liste(v)
        if f['fall'] in fach:
            m['fach'] = sorted(fach[f['fall']])
        aus.append({'fall': f['fall'], 'gruppe': f['gruppe'], 'm': m, 'methoden': sorted(f['methoden'])})
    return aus


def faelle(ordner):
    os.makedirs(ordner, exist_ok=True)
    katalog = json.load(open(os.path.join(M.E, 'katalog.json'), encoding='utf8'))
    gross = {k for k, v in katalog.items() if v['reichweite'] in T.GROSS}
    W = wlo_faelle()
    uw = {d['fall']: d['phasen'][0] for d in M.zeilen(os.path.join(M.D, 'urteile-wlo.jsonl'))}
    passt = {f['fall']: sorted(k for k, u in uw[f['fall']]['u'].items() if int(u) == 2) for f in W if f['fall'] in uw}
    zeile = lambda f, ziel: {'fall': f['fall'], 'gruppe': f['gruppe'], 'm': f['m'], 'ziel': ziel}
    schreibe(os.path.join(ordner, 'wlo-einzel-passt.jsonl'), [zeile(f, z) for f in W if (z := [k for k in passt.get(f['fall'], []) if k not in gross])])
    schreibe(os.path.join(ordner, 'wlo-einzel-verwendet.jsonl'), [zeile(f, z) for f in W if (z := [k for k in f['methoden'] if k not in gross])])
    schreibe(os.path.join(ordner, 'wlo-gross-passt.jsonl'), [zeile(f, z) for f in W if (z := [k for k in passt.get(f['fall'], []) if k in gross])])
    for p in FELDER_PHASE:
        schreibe(os.path.join(ordner, f'wlo-phase-{p}.jsonl'), [zeile(f, z) for f in W if f['fall'] in uw and (z := liste(uw[f['fall']].get(p)))])
    U = {d['fall']: d for d in M.zeilen(os.path.join(M.D, 'urteile.jsonl'))}
    ab = []
    for d in M.zeilen(M.NM6 + 'daten.jsonl'):
        if d['fall'] not in U:
            continue
        best = {}
        for ph in U[d['fall']]['phasen']:
            for k, u in ph['u'].items():
                best[k] = max(best.get(k, 0), int(u))
        z = sorted(k for k, u in best.items() if u == 2 and k not in gross)
        if z:
            ab.append({'fall': d['fall'], 'm': {k: liste(v) for k, v in d['labels'].items() if liste(v)}, 'ziel': z})
    schreibe(os.path.join(ordner, 'abl-einzel-passt.jsonl'), ab)


def stelle(nr, alle):
    return 'erste' if nr == min(alle) else 'letzte' if nr == max(alle) else 'mittlere'


def phasen(ziel, ausgabe, opt):
    """Je Phase: Merkmale des Ablaufs (Zeilen der Ablauftafel wiederholt), dazu Funktion und Stelle der Phase (Gruppe „Phase“)."""
    U = {d['fall']: d for d in M.zeilen(os.path.join(M.D, 'urteile.jsonl'))}
    F = {d['fall']: d for d in M.zeilen(os.path.join(M.D, 'faelle.jsonl'))}
    plaene, zeilen_phase = [], []
    for d in M.zeilen(M.NM6 + 'daten.jsonl'):
        if d['fall'] not in U:
            continue
        funk = {p['nr']: p.get('funktion') for p in F[d['fall']]['phasen']}
        nrs = [p['nr'] for p in U[d['fall']]['phasen']]
        for ph in U[d['fall']]['phasen']:
            z = liste(ph.get(ziel))
            if z:
                zeilen_phase.append((len(plaene), ph['nr'], liste(funk.get(ph['nr'])), [stelle(ph['nr'], nrs)], z))
        plaene.append({'fall': d['fall'], 'm': {k: liste(v) for k, v in d['labels'].items() if liste(v)}})
    Xp, _, gp, info = AM.aufbau([{**p, 'ziel': ['x']} for p in plaene])
    idx = np.array([z[0] for z in zeilen_phase])
    merkmale, gruppen, teile = list(info['merkmale']), list(gp), [Xp[idx]]
    n = Xp.shape[1]
    if 'ohne-phase' not in opt:
        for name, spalte in (('phasenfunktion', 2), ('phasenstelle', 3)):
            m, _ = sh.einheitsspalten([z[spalte] for z in zeilen_phase])
            teile.append(m)
            gruppen.append(range(n, n + m.shape[1]))
            n += m.shape[1]
            merkmale.append(name)
    X = np.hstack(teile) if len(teile) > 1 else teile[0]
    del teile
    Y, _ = sh.einheitsspalten([z[4] for z in zeilen_phase])
    belegt = {k: round(float((X[:, list(g)].sum(1) > 0).mean()), 3) for k, g in zip(merkmale, gruppen)}
    pseudo = [{'fall': f'{plaene[z[0]]["fall"]}#{z[1]}', 'gruppe': plaene[z[0]]['fall']} for z in zeilen_phase]
    reihen, nz = int(opt.get('reihenfolgen', 100)), int(opt.get('ziehungen', 50))
    Mg = AM.mengen(merkmale, {'Merkmale der Stunde': [m for m in merkmale if m not in ('phasenfunktion', 'phasenstelle')]})
    AM.ARBEIT['daten'] = (X, Y, gruppen, AM.falten(pseudo), Mg, True)
    stuecke = max(1, reihen // AM.JE_TEIL)
    from concurrent.futures import ProcessPoolExecutor
    auftraege = [(None, reihen // stuecke, AM.SEED + c) for c in range(stuecke)] + [(z, 0, AM.SEED) for z in range(nz)]
    with ProcessPoolExecutor(int(opt.get('kerne', 2)), initializer=AM._bereit, initargs=(AM.ARBEIT['daten'],)) as pool:
        roh = list(pool.map(AM._eine, auftraege))
    punkt = roh[0][0]
    punkt['shapley'], rest = AM.teile_zusammen(roh[:stuecke])
    zuege = [z for z, _ in roh[stuecke:]]
    pruef = hashlib.sha256()
    for z in zeilen_phase:
        pruef.update(json.dumps([plaene[z[0]]['fall'], z[1], z[4]], ensure_ascii=False).encode())
    aus = {'stand': '2026-12-31', 'messplan': 'docs/superpowers/plans/2026-12-31-einfluss-nachbewertung.md', 'ziel': NAME[ziel],
           'merkmale': merkmale, 'belegt': belegt, 'faelle': len(zeilen_phase), 'ablaeufe': len(plaene), 'zielwerte': Y.shape[1],
           'gruppen': len(plaene), 'reihenfolgen': stuecke * (reihen // stuecke), 'ziehungen': nz, 'seed': AM.SEED, 'ridge': list(AM.RIDGES),
           'pruefsumme': pruef.hexdigest(), 'software': {'python': sys.version.split()[0], 'numpy': np.__version__},
           'anteil': AM.zusammenfassen(punkt, zuege, merkmale), 'mengen': {k: [merkmale[i] for i in v] for k, v in Mg.items()},
           'shapley_fehler': {m: round(100 * float(e), 3) for m, e in zip(merkmale, rest)}}
    with open(ausgabe, 'w', encoding='utf8', newline='\n') as d:
        json.dump(aus, d, ensure_ascii=False, indent=1)
        d.write('\n')
    print(ausgabe, len(zeilen_phase), 'Phasen', 'gesamt', aus['anteil']['gesamt'])


def falten_schreiben(ordner):
    """Wie die Faltenschleife in messen_nb.main für abl+wlo; Tabelle wie tabellen_nb.py (Phasenteil aus data/)."""
    import tabellen_nb as TB
    os.makedirs(ordner, exist_ok=True)
    katalog = json.load(open(os.path.join(M.E, 'katalog.json'), encoding='utf8'))
    ed = json.load(open(os.path.join(M.W, 'data/elementmerkmale.json'), encoding='utf8'))
    profile, el_merkmale = ed['elemente'], [m['id'] for m in ed['merkmale']]
    phasen_teil = json.load(open(os.path.join(M.W, 'data/methodenwerte.json'), encoding='utf8'))['phasen']
    A = EM.faelle_laden(M.E, M.ORDNER, M.HEUTE)
    fa = {f['fall'] for f in A}
    B = AK.mit_fach([f for f in EM.faelle_laden(M.E, M.ORDNER, M.HEUTE + ',' + M.DAZU) if f['fall'] in fa], AK.fach_je_fall(os.path.join(M.E, 'fach.jsonl')))
    ordnung = {f['fall']: i for i, f in enumerate(A)}
    B.sort(key=lambda f: ordnung[f['fall']])
    M.mit_paket(B)
    uw = {d['fall']: {k: int(v) for k, v in d['phasen'][0]['u'].items()} for d in M.zeilen(os.path.join(M.D, 'urteile-wlo.jsonl'))}
    for f in B:
        f['urteil'] = uw.get(f['fall'])
    ort = T.falten(B)
    AB = M.ablaeufe_laden(M.NM6 + 'daten.jsonl', 'faelle.jsonl', 'urteile.jsonl')
    AB_ziel = AK.mit_kopie(M.ziel_setzen(AB, 'passt'))
    neu = sorted(({k for f in B for k in f['e']} | {k for f in AB for k in f['e']}) - set(T.FELDER))
    for i in range(5):
        lern, pruef = [f for f, o in zip(B, ort) if o != i], [f for f, o in zip(B, ort) if o == i]
        wl = AK.mit_kopie(M.ziel_setzen(lern, 'passt'))
        m = M.bau(AB_ziel + wl, katalog, neu)
        ortw = T.falten(wl, 3)
        grund = np.zeros((len(wl), len(m.methoden)), np.float32)
        for j in range(3):
            mj = M.bau(AB_ziel + [f for f, o in zip(wl, ortw) if o != j], katalog, neu)
            w = mj.werte(EM.mit_e([f for f, o in zip(wl, ortw) if o == j]))
            ixj = {k: c for c, k in enumerate(mj.methoden)}
            grund[ortw == j] = np.stack([w[:, ixj[k]] if k in ixj else w.min(1) for k in m.methoden], 1)
        u = M.elementteil(wl, wl, m.methoden, profile, el_merkmale, grund)
        t = m.tabelle(EM.mit_e(AB_ziel + wl), katalog, phasen_teil)
        json.dump(t, open(os.path.join(ordner, f'werte-{i}.json'), 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
        json.dump({'arten': {'methode': TB.gewichte(u, el_merkmale)}}, open(os.path.join(ordner, f'elementgewichte-{i}.json'), 'w', encoding='utf8', newline='\n'),
                  ensure_ascii=False, indent=1)
        schreibe(os.path.join(ordner, f'faelle-{i}.jsonl'), [{'fall': f['fall']} for f in pruef])
        M.log('Falte', i, len(t['gewichte']), 'Einträge')


def app_faelle(ordner):
    os.makedirs(ordner, exist_ok=True)
    katalog = json.load(open(os.path.join(M.E, 'katalog.json'), encoding='utf8'))
    json.dump(sorted(k for k, v in katalog.items() if v['reichweite'] in T.GROSS), open(os.path.join(ordner, 'grossformen.json'), 'w', encoding='utf8'))
    W = wlo_faelle()
    uw = {d['fall']: d['phasen'][0] for d in M.zeilen(os.path.join(M.D, 'urteile-wlo.jsonl'))}
    zeile = lambda f, ok: {'fall': f['fall'], 'gruppe': f['gruppe'], 'art': 'methoden', 'm': f['m'], 'ok': ok}
    schreibe(os.path.join(ordner, 'app-passt.jsonl'), [zeile(f, sorted(k for k, u in uw[f['fall']]['u'].items() if int(u) == 2)) for f in W if f['fall'] in uw])
    schreibe(os.path.join(ordner, 'app-verwendet.jsonl'), [zeile(f, f['methoden']) for f in W])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    a = sys.argv[1:]
    opt = dict((x[2:].split('=', 1) + [''])[:2] for x in a if x.startswith('--'))
    a = [x for x in a if not x.startswith('--')]
    if a[0] == 'faelle':
        faelle(a[1])
    elif a[0] == 'falten':
        falten_schreiben(a[1])
    elif a[0] == 'app':
        app_faelle(a[1])
    else:
        phasen(a[1], a[2], opt)
