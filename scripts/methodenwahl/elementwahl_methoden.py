"""Helfen die Merkmale der Elemente (data/elementmerkmale.json) bei der Methodenwahl? Messplan evaluation/elementwahl/PLAN.md.

    npx tsx scripts/methodenwahl/merkmale.mts /tmp/merkmale.json
    python3 scripts/methodenwahl/elementwahl_methoden.py <eingang> /tmp/merkmale.json <Ordner der Lesungen> <ergebnis.json> --sonnet=<GE-G1.jsonl>,…
    python3 scripts/methodenwahl/elementwahl_methoden.py <eingang> /tmp/merkmale.json <Ordner der Lesungen> data --befehl=schreiben --sonnet=…
    python3 scripts/methodenwahl/elementwahl_methoden.py <eingang> /tmp/merkmale.json <Ordner der Lesungen> <falten-ordner> --befehl=falten --sonnet=…

<eingang>: Ordner mit wlo-stellen.jsonl (Etiketten ohne Texte, nicht im Repo). Lesungen: N, P1–P3, M, merkmale-uebrige, merkmalskandidaten (Sonnet).
Fünf Falten nach Anbieter wie trainiere.py. Varianten: „heute“ (Tabelle der App), „Tabelle neu“ (dazu alle gelesenen Merkmale der Stunde,
unter den Namen und Werten der Elementangaben), je mit und ohne Elementteil (je Merkmal zwei gemeinsame Gewichte für Passung und Widerspruch,
Tabelle als fester Ausgangswert außerhalb der Falte).
„schreiben“ lernt „Tabelle neu und Elemente“ an allen WLO-Fällen (ohne Lesung nur die bisherigen Merkmale) und schreibt
<ziel>/methodenwerte.json und <ziel>/elementgewichte.json. „falten“ schreibt je Falte beides und die zurückgehaltenen Fälle für
scripts/methodenwahl/messen.mts (Messung im Plan der App).
"""
import collections
import json
import os
import sys

import numpy as np

import trainiere as T

WURZEL = T.WURZEL
sys.path.insert(0, os.path.join(WURZEL, 'scripts/kettenfix/vergleich'))
from elementwahl import NAME, WERT, lerne_elemente, passung  # noqa: E402

LESUNGEN = ('N', 'P1', 'P2', 'P3', 'M', 'merkmale-uebrige', 'merkmalskandidaten')


def lesungen(ordner, weitere=()):
    """{Fall: {Merkmal: [Werte]}} aus den Sonnet-Lesungen, ohne keine-angabe; Namen wie an den Elementen."""
    m = collections.defaultdict(dict)
    dateien = [os.path.join(ordner, f'{d}.jsonl') for d in LESUNGEN] + list(weitere)
    for pfad in dateien:
        if not os.path.exists(pfad):
            continue
        for z in T.zeilen(pfad):
            for k, x in z['m'].items():
                w = x[0] if x else None
                w = [y for y in (w if isinstance(w, list) else [w]) if y and y != 'keine-angabe']
                if w:
                    m[z['fall']][k] = w
    return m


class Mehr(T.Modell):
    """Wie trainiere.Modell, aber Stundenmerkmale dürfen mehrere Werte haben."""

    def stunde(self, m):
        out = []
        for p in self.felder:
            v = m.get(p)
            for w in (v if isinstance(v, list) else [v]):
                if w:
                    out.append(f'{p}={w}')
        return out


def elementtafel(faelle, methoden, profile, merkmale):
    """X: Fall × Methode × (Passung, Widerspruch je Merkmal), float32. Werte der Stunde je Merkmal mit Gewicht 1."""
    X = np.zeros((len(faelle), len(methoden), 2 * len(merkmale)), np.float32)
    prof = [profile.get(f'methode:{k}') or profile.get(f'grossmethode:{k}') or {} for k in methoden]
    for j, mk in enumerate(merkmale):
        speicher = {}
        for i, f in enumerate(faelle):
            werte = f['e'].get(mk)
            if not werte:
                continue
            t = tuple(sorted(werte))
            if t not in speicher:
                s = {w: 1.0 for w in t}
                speicher[t] = np.array([passung(s, p.get(mk)) for p in prof], np.float32)
            X[i, :, 2 * j:2 * j + 2] = speicher[t]
    return X


def am_element(m):
    """Merkmale der Stunde unter den Namen der Elementangaben."""
    o = {}
    for k, v in m.items():
        k2 = NAME.get(k, k)
        o[k2] = [WERT.get(k2, {}).get(w, w) for w in (v if isinstance(v, list) else [v])]
    return o


def raenge(S, faelle, methoden, nur=None):
    """Je Fall Anteil der verwendeten Methoden unter den ersten 5 (nur: Rang unter diesen Methoden, dann unter den ersten 3)."""
    ix = {k: i for i, k in enumerate(methoden)}
    S = S.copy()
    if nur is not None:
        S[:, [i for k, i in ix.items() if k not in nur]] = -1e9
    n = 5 if nur is None else 3
    aus = {}
    for z, f in zip(S, faelle):
        gesucht = [k for k in f['methoden'] if k in ix and (nur is None or k in nur)]
        if gesucht:
            aus[f['fall']] = float(np.mean([int((z > z[ix[k]]).sum()) < n for k in gesucht]))
    return aus


def bereich(d, gruppen):
    faelle = sorted(d)
    D = np.array([d[f] for f in faelle])
    _, inv = np.unique([gruppen[f] for f in faelle], return_inverse=True)
    n, S = np.bincount(inv).astype(float), np.bincount(inv, D)
    zug = np.random.default_rng(42).integers(0, len(n), (2000, len(n)))
    lo, hi = np.percentile(S[zug].sum(1) / n[zug].sum(1), [2.5, 97.5])
    return [round(100 * float(D.mean()), 1), round(100 * float(lo), 1), round(100 * float(hi), 1)]


def oof_werte(bau, faelle, methoden, falten=3):
    """Werte der Tabelle an den Lernfällen in den Spalten `methoden`, je Falte ohne den Fall gelernt (fehlende Methode: kleinster Wert)."""
    ort = T.falten(faelle, falten)
    S = np.zeros((len(faelle), len(methoden)), np.float32)
    for i in range(falten):
        m = bau([f for f, o in zip(faelle, ort) if o != i])
        w = m.werte([f for f, o in zip(faelle, ort) if o == i])
        ix = {k: j for j, k in enumerate(m.methoden)}
        S[ort == i] = np.stack([w[:, ix[k]] if k in ix else w.min(1) for k in methoden], 1)
    return S


def mit_e(faelle):
    """Fälle mit allen Merkmalen der Stunde unter den Namen der Elemente als 'm' (für „Tabelle neu“)."""
    return [{**f, 'm': f['e']} for f in faelle]


def neu_bauen(faelle, katalog, neu):
    return Mehr(mit_e(faelle), katalog, T.FELDER + neu)


def faelle_laden(eingang, ordner, sonnet, alle=False):
    """WLO-Fälle; f['e'] alle Merkmale unter den Namen der Elemente. alle: auch Fälle ohne Lesung (nur die bisherigen Merkmale).

    Weitere Merkmale nur, wenn es sie an den Elementen gibt, und nur deren Werte: Nur die kann eine Anfrage (Feld merkmale) nennen."""
    L = lesungen(ordner, [p for p in sonnet.split(',') if p])
    with open(os.path.join(WURZEL, 'data/elementmerkmale.json'), encoding='utf8') as f:
        vokabular = {m['id']: set(m['werte']) for m in json.load(f)['merkmale']}
    W = [f for f in T.wlo(eingang) if alle or f['fall'] in L]
    for f in W:
        f['m2'] = {**L.get(f['fall'], {}), **{k: v for k, v in f['m'].items() if v}}
        e = am_element(f['m2'])
        f['e'] = {k: v for k, v in ((k, v if k in T.FELDER else [w for w in v if w in vokabular.get(k, ())]) for k, v in e.items()) if v}
    return W


def lerne_teil(faelle, katalog, neu, profile, el_merkmale, falten=5):
    """Tabelle neu an `faelle` und Elementgewichte mit der Tabelle außerhalb der Falte als Ausgangswert."""
    m = neu_bauen(faelle, katalog, neu)
    grund = oof_werte(lambda t: neu_bauen(t, katalog, neu), faelle, m.methoden, falten)
    X = elementtafel(faelle, m.methoden, profile, el_merkmale)
    ix = {k: j for j, k in enumerate(m.methoden)}
    Y = np.zeros((len(faelle), len(m.methoden)))
    for a, f in enumerate(faelle):
        for k in f['methoden']:
            Y[a, ix[k]] = 1.0 / len(f['methoden'])
    u = lerne_elemente(X, Y, grund.astype(float))
    gew = {mk: [round(float(u[2 * j]), 3), round(float(u[2 * j + 1]), 3)] for j, mk in enumerate(el_merkmale)
           if abs(u[2 * j]) >= 1e-3 or abs(u[2 * j + 1]) >= 1e-3}
    return m, {'version': 1, 'hinweis': 'Erzeugt von scripts/methodenwahl/elementwahl_methoden.py; nicht von Hand ändern. Je Merkmal am Element: [Passung, Widerspruch].',
               'faelle': len(faelle), 'arten': {'methode': gew}}


def schreiben(eingang, katalog_pfad, ordner, ziel, sonnet='', befehl='schreiben'):
    katalog = json.load(open(katalog_pfad, encoding='utf8'))
    with open(os.path.join(WURZEL, 'data/elementmerkmale.json'), encoding='utf8') as f:
        ed = json.load(f)
    profile, el_merkmale = ed['elemente'], [m['id'] for m in ed['merkmale']]
    W = faelle_laden(eingang, ordner, sonnet, alle=True)
    neu = sorted({k for f in W for k in f['e']} - set(T.FELDER))
    P = T.phasen(eingang, katalog)
    schreib = lambda t, p: json.dump(t, open(p, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
    os.makedirs(ziel, exist_ok=True)
    print(len(W), 'WLO-Fälle,', sum(1 for f in W if len(f['e']) > len(f['m'])), 'mit Lesung,', len(neu), 'weitere Merkmale', flush=True)
    if befehl == 'schreiben':
        m, g = lerne_teil(W, katalog, neu, profile, el_merkmale)
        schreib(m.tabelle(mit_e(W), katalog, P), os.path.join(ziel, 'methodenwerte.json'))
        pfad = os.path.join(ziel, 'elementgewichte.json')
        if os.path.exists(pfad):
            # Die Gewichte anderer Arten (ansatz, von scripts/kettenfix/vergleich/aufsatz.py) bleiben stehen.
            with open(pfad, encoding='utf8') as f:
                alt = json.load(f)
            g = {**alt, **{k: v for k, v in g.items() if k != 'arten'}, 'arten': {**alt.get('arten', {}), **g['arten']}}
        with open(pfad, 'w', encoding='utf8', newline='\n') as f:
            json.dump(g, f, ensure_ascii=False, indent=1)
            f.write('\n')
        return
    P.pop('beobachtet')
    ort = T.falten(W)
    for i in range(5):
        t = [f for f, o in zip(W, ort) if o != i]
        m, g = lerne_teil(t, katalog, neu, profile, el_merkmale)
        schreib(m.tabelle(mit_e(t), katalog, P), os.path.join(ziel, f'werte-{i}.json'))
        schreib(g, os.path.join(ziel, f'elementgewichte-{i}.json'))
        with open(os.path.join(ziel, f'faelle-{i}.jsonl'), 'w', encoding='utf8') as f:
            for x, o in zip(W, ort):
                if o == i:
                    zus = {k: v for k, v in x['e'].items() if k not in T.FELDER}
                    f.write(json.dumps({'fall': x['fall'], 'gruppe': x['gruppe'], 'methoden': sorted(x['methoden']),
                                        'm': {k: v for k, v in x['m'].items() if v}, 'merkmale': zus}, ensure_ascii=False) + '\n')
        print('Falte', i, flush=True)


def main(eingang, katalog_pfad, ordner, ziel, sonnet='', befehl='messen'):
    if befehl != 'messen':
        return schreiben(eingang, katalog_pfad, ordner, ziel, sonnet, befehl)
    katalog = json.load(open(katalog_pfad, encoding='utf8'))
    gross = {k for k, v in katalog.items() if v['reichweite'] in T.GROSS}
    with open(os.path.join(WURZEL, 'data/elementmerkmale.json'), encoding='utf8') as f:
        ed = json.load(f)
    profile, el_merkmale = ed['elemente'], [m['id'] for m in ed['merkmale']]
    W = faelle_laden(eingang, ordner, sonnet)
    neu = sorted({k for f in W for k in f['e']} - set(T.FELDER))
    gruppen = {f['fall']: f['gruppe'] for f in W}
    print(len(W), 'WLO-Fälle mit Lesung,', len(neu), 'weitere Merkmale', flush=True)
    varianten = {'heute': lambda t: T.Modell(t, katalog), 'Tabelle neu': lambda t: neu_bauen(t, katalog, neu)}
    ergebnis = {v: ({}, {}) for v in ['heute', 'heute und Elemente', 'Tabelle neu', 'Tabelle neu und Elemente']}
    gewichte = {}
    ort = T.falten(W)
    for i in range(5):
        lern, pruef = [f for f, o in zip(W, ort) if o != i], [f for f, o in zip(W, ort) if o == i]
        for name, bau in varianten.items():
            m = bau(lern)
            mit = mit_e if name == 'Tabelle neu' else (lambda x: x)
            S = m.werte(mit(pruef))
            alle, gr = ergebnis[name]
            alle.update(raenge(S, pruef, m.methoden))
            gr.update(raenge(S, pruef, m.methoden, gross))
            methoden = m.methoden
            grund = oof_werte(bau, mit(lern), methoden)
            Xl = elementtafel(lern, methoden, profile, el_merkmale)
            ix = {k: j for j, k in enumerate(methoden)}
            Y = np.zeros((len(lern), len(methoden)))
            for a, f in enumerate(lern):
                for k in f['methoden']:
                    Y[a, ix[k]] = 1.0 / len(f['methoden'])
            u = lerne_elemente(Xl, Y, grund.astype(float))
            del Xl
            Sp = S + elementtafel(pruef, methoden, profile, el_merkmale) @ u.astype(np.float32)
            alle, gr = ergebnis[f'{name} und Elemente']
            alle.update(raenge(Sp, pruef, methoden))
            gr.update(raenge(Sp, pruef, methoden, gross))
            gewichte.setdefault(name, []).append(u)
            print('Falte', i, name, flush=True)
    aus = {'faelle': len(W), 'weitere_merkmale': neu, 'varianten': {}, 'gegen_heute': {}, 'gewichte': {}}
    for v, (alle, gr) in ergebnis.items():
        aus['varianten'][v] = {'einzelmethode unter 5': bereich(alle, gruppen), 'grossmethode unter 3': bereich(gr, gruppen)}
        if v != 'heute':
            aus['gegen_heute'][v] = {
                'einzelmethode unter 5': bereich({f: alle[f] - ergebnis['heute'][0][f] for f in alle}, gruppen),
                'grossmethode unter 3': bereich({f: gr[f] - ergebnis['heute'][1][f] for f in gr}, gruppen)}
        print(v, aus['varianten'][v], aus['gegen_heute'].get(v, ''), flush=True)
    for name, us in gewichte.items():
        u = np.mean(us, 0)
        aus['gewichte'][name] = {mk: [round(float(u[2 * j]), 3), round(float(u[2 * j + 1]), 3)] for j, mk in enumerate(el_merkmale)
                                 if abs(u[2 * j]) > 1e-3 or abs(u[2 * j + 1]) > 1e-3}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    argv = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(argv) != 4:
        sys.exit(__doc__)
    main(*argv, **schalter)
