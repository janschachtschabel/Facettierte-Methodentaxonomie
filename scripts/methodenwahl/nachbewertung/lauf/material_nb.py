"""Materialrollen aus der Nachbewertung (Messplan evaluation/methodenwahl/nachbewertung/MATERIAL.md).

  python material_nb.py <ausgabe-ordner> [<ausgelieferte Rollendatei>]
      -> messung-material.json und wlo-materialrollen-<variante>.json; mit der ausgelieferten Datei zusätzlich deren Messung

Lernen an den Trainingsabläufen (Materialart der Phasen, in denen eine Methode mit 2 beurteilt ist), Messen an den zurückgehaltenen
Abläufen und an den WLO-Beiträgen. Nur Zählungen.
"""
import collections
import copy
import json
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import messen_nb as M  # noqa: E402

EM, T = M.EM, M.T
MIN = 20
KEINS = 'keins'


def phasen_einheiten(faelle_datei, urteil_datei):
    """(fall, methode, materialarten) je Phase und verwendeter Methode mit Urteil 2."""
    F = {d['fall']: {p['nr']: p.get('verwendet') or [] for p in d['phasen']} for d in M.zeilen(os.path.join(M.D, faelle_datei))}
    aus = []
    for d in M.zeilen(os.path.join(M.D, urteil_datei)):
        for p in d['phasen']:
            ma = [w for w in (p.get('ma') or []) if w]
            if not ma:
                continue
            for k in F.get(d['fall'], {}).get(p['nr'], []):
                if int(p['u'].get(k, -1)) == 2:
                    aus.append((d['fall'], k, ma))
    return aus


def lernen():
    """Je Methode: Zahl der Phasen mit Urteil 2 und Anteil je Materialart (keins = Phase nur mit keins)."""
    U = {d['fall']: d for d in M.zeilen(os.path.join(M.D, 'urteile.jsonl'))}
    zahl, art = collections.Counter(), collections.defaultdict(collections.Counter)
    for d in U.values():
        for p in d['phasen']:
            ma = [w for w in (p.get('ma') or []) if w]
            if not ma:
                continue
            for k, u in p['u'].items():
                if int(u) == 2:
                    zahl[k] += 1
                    if ma == [KEINS]:
                        art[k][KEINS] += 1
                    for w in set(ma) - {KEINS}:
                        art[k][w] += 1
    return {k: {'n': n, 'anteil': {w: c / n for w, c in art[k].items()}} for k, n in zahl.items()}


def variante(heute, gelernt, art, ohne_ergaenzen=True, nur_vorhandene=False):
    d = copy.deepcopy(heute)
    rollen, ohne = d['methoden'], d['ohneVorschlag']
    for k, g in sorted(gelernt.items()):
        if g['n'] < MIN:
            continue
        haeufig = sorted(((w, a) for w, a in g['anteil'].items() if w != KEINS), key=lambda x: (-x[1], x[0]))
        keins = g['anteil'].get(KEINS, 0.0)
        if art == 'neu':
            r = [w for w, a in haeufig if a >= 0.10][:3]
            rollen.pop(k, None)
            if r:
                rollen[k] = r
            if keins >= 0.50:
                ohne[k] = f'Laut Nachbewertung meist ohne Lernmaterial („keins“ in {round(100 * keins)} % der Phasen mit Urteil 2).'
            else:
                ohne.pop(k, None)
        else:
            if nur_vorhandene and not heute['methoden'].get(k):
                continue
            r = list(rollen.get(k, []))
            for w, a in haeufig:
                if a >= 0.15 and w not in r and len(r) < 4:
                    r.append(w)
            if r:
                rollen[k] = r
            if ohne_ergaenzen and keins >= 0.60 and not heute['methoden'].get(k) and k not in ohne:
                ohne[k] = f'Laut Nachbewertung meist ohne Lernmaterial („keins“ in {round(100 * keins)} % der Phasen mit Urteil 2).'
    # Wie in der heutigen Datei: eine Methode ohne Vorschlag trägt keine Rollen (die Messung wertet sie ohnehin nicht).
    for k in ohne:
        rollen.pop(k, None)
    d['methoden'] = dict(sorted(rollen.items()))
    d['ohneVorschlag'] = dict(sorted(ohne.items()))
    return d


def braucht(datei, auszeichnung, k):
    """Wie brauchtThemenmaterial in packages/fmt-core/src/phasenmaterial.ts (Kennungen hier schon aktuell)."""
    if k in datei['ohneVorschlag']:
        return False
    m = auszeichnung.get(k)
    if not m or m.get('bedarf') not in ('vorzubereiten', 'speziell'):
        return False
    return 'thema' in (m.get('herkunft') or []) or k in datei['methoden']


def messen(datei, einheiten, auszeichnung):
    """Je Fall: a1, a2 (Mittel über Einheiten mit Material), b und b_app (über alle Einheiten)."""
    rollen, ohne = datei['methoden'], datei['ohneVorschlag']
    je = collections.defaultdict(lambda: {'a1': [], 'a2': [], 'b': [], 'b_app': []})
    for fall, k, ma in einheiten:
        r = [] if k in ohne else rollen.get(k, [])
        hat = ma != [KEINS]
        je[fall]['b'].append(float((k in ohne) == (not hat)))
        je[fall]['b_app'].append(float(braucht(datei, auszeichnung, k) == hat))
        if hat:
            je[fall]['a1'].append(float(any(w in ma for w in r)))
            je[fall]['a2'].append(float(bool(r) and r[0] in ma))
    return {m: {f: sum(v[m]) / len(v[m]) for f, v in je.items() if v[m]} for m in ('a1', 'a2', 'b', 'b_app')}


def main(ordner, ausgeliefert=None):
    os.makedirs(ordner, exist_ok=True)
    heute = json.load(open(os.path.join(M.W, 'data/crosswalk/wlo-materialrollen.json'), encoding='utf8'))
    g = lernen()
    V = {'heute': heute, 'neu': variante(heute, g, 'neu'), 'kombi': variante(heute, g, 'kombi')}
    # Nachträglich, nicht im Messplan: kombi nur mit den Rollen, ohneVorschlag wie heute (nachdem beide Varianten bei b an WLO gesichert
    # schlechter waren).
    V['kombi-rollen'] = variante(heute, g, 'kombi', ohne_ergaenzen=False)
    # Nachtrag (nach Sicht der Zahlen, Vorgabe der Koordination): nur Methoden mit heutigen Rollen bekommen Arten dazu.
    V['kombi-erweitern'] = variante(heute, g, 'kombi', ohne_ergaenzen=False, nur_vorhandene=True)
    auszeichnung = json.load(open(os.path.join(M.W, 'data/entwurf/materialauszeichnung.json'), encoding='utf8'))['methoden']
    if ausgeliefert:
        # Die in data/ eingebaute Fassung (Commit 68e42e74: kombi-rollen ohne Rollen für brainstorming, murmelgruppe, videoprojekt).
        V['ausgeliefert'] = json.load(open(ausgeliefert, encoding='utf8'))
    VARIANTEN = [v for v in V if v != 'heute']
    gruppe_wlo = {f['fall']: f['gruppe'] for f in T.wlo(M.E)}
    saetze = {'zurueckgehalten': (phasen_einheiten('faelle-zurueck.jsonl', 'urteile-zurueck.jsonl'), None),
              'wlo': (phasen_einheiten('faelle-wlo.jsonl', 'urteile-wlo.jsonl'), gruppe_wlo)}
    namen = {'a1': 'Rollentreffer (Materialart unter den Rollen)', 'a2': 'erste Rolle trifft', 'b': 'Material ja/nein stimmt (nur ohneVorschlag)',
             'b_app': 'Material ja/nein stimmt wie in der App (brauchtThemenmaterial)'}
    aus = {'stand': '2026-12-31', 'messplan': 'evaluation/methodenwahl/nachbewertung/MATERIAL.md', 'mindestzahl': MIN,
           'methoden_gelernt': sum(1 for x in g.values() if x['n'] >= MIN), 'methoden_unter_mindestzahl': sum(1 for x in g.values() if x['n'] < MIN),
           'maße': namen, 'saetze': {}, 'aenderungen': {}}
    for v in VARIANTEN:
        h, n = V['heute'], V[v]
        aus['aenderungen'][v] = {
            'rollen_geaendert': sum(1 for k in set(h['methoden']) | set(n['methoden']) if h['methoden'].get(k) != n['methoden'].get(k)),
            'rollen_neu': sum(1 for k in n['methoden'] if k not in h['methoden']),
            'rollen_entfallen': sum(1 for k in h['methoden'] if k not in n['methoden']),
            'ohneVorschlag_neu': sorted(set(n['ohneVorschlag']) - set(h['ohneVorschlag'])),
            'ohneVorschlag_entfallen': sorted(set(h['ohneVorschlag']) - set(n['ohneVorschlag'])),
            'methoden_mit_rollen': len(n['methoden'])}
    for s, (E, gr) in saetze.items():
        werte = {v: messen(d, E, auszeichnung) for v, d in V.items()}
        gruppen = {f: (gr[f] if gr else f) for f in {e[0] for e in E}}
        x = {'einheiten': len(E), 'faelle': len(gruppen), 'gruppen': len(set(gruppen.values())), 'werte': {}, 'gegen_heute': {}}
        for m in namen:
            for v in V:
                x['werte'][f'{v} | {m}'] = [len(werte[v][m])] + EM.bereich(werte[v][m], gruppen)
                if v != 'heute':
                    b = werte['heute'][m]
                    dd = {f: werte[v][m][f] - b[f] for f in werte[v][m] if f in b}
                    x['gegen_heute'][f'{v} | {m}'] = [len(dd)] + EM.bereich(dd, gruppen)
        aus['saetze'][s] = x
    schlechter = {v: [f'{s} | {k}' for s, x in aus['saetze'].items() for k, e in x['gegen_heute'].items() if k.startswith(v + ' |') and e[3] < 0]
                  for v in VARIANTEN}
    besser = {v: [f'{s} | {k}' for s, x in aus['saetze'].items() for k, e in x['gegen_heute'].items() if k.startswith(v + ' |') and e[2] > 0]
              for v in VARIANTEN}
    aus['nachtraeglich'] = {'kombi-rollen': 'nicht im Messplan: kombi mit ohneVorschlag wie heute',
                            'kombi-erweitern': 'nicht im Messplan: wie kombi-rollen, nur Methoden mit heutigen Rollen',
                            'b_app': 'nicht im Messplan: Material ja/nein wie brauchtThemenmaterial'}
    kipp = sorted(k for k in set(V['heute']['methoden']) | set(V['kombi-rollen']['methoden'])
                  if braucht(V['heute'], auszeichnung, k) != braucht(V['kombi-rollen'], auszeichnung, k))
    aus['kippen_kombi_rollen'] = {}
    for k in kipp:
        z = {'heute': braucht(V['heute'], auszeichnung, k), 'kombi-rollen': braucht(V['kombi-rollen'], auszeichnung, k)}
        for s, (E, _) in saetze.items():
            e = [x for x in E if x[1] == k]
            z[s] = [len(e), round(100 * sum(x[2] == [KEINS] for x in e) / len(e), 1) if e else None]
        z['lernen'] = [g[k]['n'], round(100 * g[k]['anteil'].get(KEINS, 0.0), 1)] if k in g else None
        aus['kippen_kombi_rollen'][k] = z
    aus['kippen_kombi_erweitern'] = sorted(k for k in set(V['heute']['methoden']) | set(V['kombi-erweitern']['methoden'])
                                           if braucht(V['heute'], auszeichnung, k) != braucht(V['kombi-erweitern'], auszeichnung, k))
    aus['regel'] = {'gesichert_schlechter': schlechter, 'gesichert_besser': besser}
    with open(os.path.join(ordner, 'messung-material.json'), 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')
    for v in VARIANTEN:
        if v == 'ausgeliefert':
            continue
        d = copy.deepcopy(V[v])
        d['stand'] = '2026-12-31'
        d['quelle'] = heute['quelle'] + (f' Ergänzt am 2026-12-31 aus der Nachbewertung je Phase (Variante {v}, '
                                         'evaluation/methodenwahl/nachbewertung/MATERIAL.md): Materialart der Phasen, in denen die Methode als gut passend '
                                         f'beurteilt ist, an 27.815 künstlichen Abläufen, ab {MIN} Phasen je Methode.')
        with open(os.path.join(ordner, f'wlo-materialrollen-{v}.json'), 'w', encoding='utf8', newline='\n') as f:
            json.dump(d, f, ensure_ascii=False, indent=2)
            f.write('\n')
    print(json.dumps({k: aus[k] for k in ('methoden_gelernt', 'aenderungen', 'regel')}, ensure_ascii=False, indent=1))
    for s, x in aus['saetze'].items():
        print(s, x['einheiten'], x['faelle'], x['gruppen'])
        for k, e in x['werte'].items():
            print(' ', k, e, 'gegen heute', x['gegen_heute'].get(k))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main(*sys.argv[1:3])
