"""Neue Merkmale als Aufsatz auf die ausgelieferten Tabellen der Ketten- und Ansatzwahl (evaluation/elementwahl/PLAN.md, ERGEBNIS.md).

  python scripts/kettenfix/vergleich/aufsatz.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <Ordner der Ansatzlesungen>
      <ergebnis.json> --erlaubt=… --sonnet=… --haiku=… --geistbert=<Vorhersagen der Prüffälle> [--schreiben=<Ordner>] [--basis=<Ordner der Ausgangstabellen>]

Die ausgelieferte Tabelle (data/kettenwerte.json, data/ansatzwerte.json) bleibt, wie sie ist. Gelernt werden nur Gewichte für die Merkmale, die sie nicht
kennt („Tabelle neu“, je Wert eine Spalte je Kandidat, L2-Strafe fünffach an den Lernfällen gewählt), und wahlweise der Elementteil (je Merkmal zwei
gemeinsame Gewichte, wie elementwahl.py). Nennt eine Anfrage keins der neuen Merkmale, wählt die App wie bisher. Gelernt an den WLO-Stunden mit
Sonnet-Lesung ohne die 400 Prüffälle (D2), dazu dieselben Fälle mit Haikus Lesung; geprüft an D2 mit den Lesern Sonnet, Haiku, Haiku und GeistBERT,
GeistBERT. Mit --schreiben wird danach an allen Lernfällen samt D2 gelernt und <Ordner>/kettenwerte.json, ansatzwerte.json und
elementgewichte-<art>.json geschrieben.
"""
import json
import os
import random
import sys

import numpy as np
from scipy.optimize import minimize

from ansatz_messen import ansatzfaelle, treffer_unter
from elementwahl import VORSILBE, WURZEL, lerne_elemente, profile_laden, tafel
from mehrere_leser import aus_geistbert, aus_llm, gemeinsam
from merkmale_messen import FELDER, lies
from neue_merkmale_kette import ergaenze, zusammen
from parameter_messen import bereich, gewinn, lade, zeile

STRAFEN = (0.3, 1.0, 3.0, 10.0, 30.0)


class Tabelle:
    """Eine Tabelle im Format der App: Achsen und Gewichte „feld=wert“ → je Kandidat; Kandidaten unter den Namen der Lesungen."""

    def __init__(self, daten, art):
        self.daten = daten
        if art == 'kette':
            self.kandidaten = list(daten['ketten'])
        else:
            self.kandidaten = [a['id'].removeprefix('approach.') for a in daten['ansaetze']]
        self.achsen = np.array(daten['achsen'], float)
        self.gewichte = {k: np.array(v, float) for k, v in daten['gewichte'].items()}

    def z(self, zeile):
        """Summe wie rangNachWerten in kettenwerte.ts: Achse plus Gewicht je Wert mal Wahrscheinlichkeit; unbekannte Werte zählen nicht."""
        s = self.achsen.copy()
        for x, p in zeile.items():
            g = self.gewichte.get(x)
            if g is not None:
                s += p * g
        return s


def softmax(Z):
    Z = Z - Z.max(1, keepdims=True)
    P = np.exp(Z)
    return P / P.sum(1, keepdims=True)


def spalten(zeilen, bekannt):
    return sorted({x for z in zeilen for x in z if x not in bekannt})


def matrix(zeilen, namen):
    ix = {n: i for i, n in enumerate(namen)}
    A = np.zeros((len(zeilen), len(namen)))
    for i, z in enumerate(zeilen):
        for x, p in z.items():
            if x in ix:
                A[i, ix[x]] += p
    return A


def lerne_aufsatz(B, A, t, strafe, gewicht=None):
    """Gewichte V (Spalte × Kandidat) auf festem Ausgangswert B (Fall × Kandidat); t: Index des Ziels."""
    k = B.shape[1]
    g = np.ones(len(t)) if gewicht is None else gewicht
    nr = np.arange(len(t))

    def verlust(v):
        V = v.reshape(A.shape[1], k)
        P = softmax(B + A @ V)
        l = -(g * np.log(P[nr, t] + 1e-300)).sum() + strafe / 2 * (v @ v)
        P[nr, t] -= 1
        return l, (A.T @ (g[:, None] * P)).ravel() + strafe * v

    return minimize(verlust, np.zeros(A.shape[1] * k), jac=True, method='L-BFGS-B', options={'maxiter': 500}).x.reshape(A.shape[1], k)


def strafe_waehlen(B, A, t, gewicht, faelle_ix):
    """Fünffach an den Lernfällen; Zeilen desselben Falls (Sonnet und Haiku) bleiben in derselben Falte."""
    eindeutig = sorted(set(faelle_ix))
    random.Random(0).shuffle(eindeutig)
    falte = {f: i % 5 for i, f in enumerate(eindeutig)}
    ort = np.array([falte[f] for f in faelle_ix])
    beste = None
    for s in STRAFEN:
        ll = 0.0
        for i in range(5):
            a, b = ort != i, ort == i
            V = lerne_aufsatz(B[a], A[a], t[a], s, gewicht[a])
            P = softmax(B[b] + A[b] @ V)
            ll += np.log(P[np.arange(b.sum()), t[b]] + 1e-300).sum()
        if beste is None or ll > beste[0]:
            beste = (ll, s)
    return beste[1]


def ausser_falte(B, A, t, gewicht, faelle_ix, strafe, nur):
    """Werte von Tabelle und Aufsatz an den Zeilen `nur`, je Falte ohne den Fall gelernt (Ausgangswert des Elementteils)."""
    eindeutig = sorted(set(faelle_ix))
    random.Random(1).shuffle(eindeutig)
    falte = {f: i % 5 for i, f in enumerate(eindeutig)}
    ort = np.array([falte[f] for f in faelle_ix])
    Z = np.zeros_like(B)
    for i in range(5):
        a, b = ort != i, ort == i
        V = lerne_aufsatz(B[a], A[a], t[a], strafe, gewicht[a])
        Z[b] = B[b] + A[b] @ V
    return Z[nur]


def stundenzeilen(lern, auch_haiku, alle):
    zeilen = [zeile(d, alle) for d in lern] + [zeile(d, alle) for d in auch_haiku]
    faelle = [d['fall'] for d in lern] + [d['fall'] for d in auch_haiku]
    gewicht = np.array([1.0] * len(lern) + [1.0] * len(auch_haiku))
    return zeilen, faelle, gewicht


def lernen(tab, lern, auch_haiku, alle, profile, el_merkmale):
    """Aufsatz und Elementteil an den Lernfällen; nur Lernfälle, deren Ziel ein Kandidat der Tabelle ist."""
    ix = {k: i for i, k in enumerate(tab.kandidaten)}
    lern = [d for d in lern if d['kette'] in ix]
    auch_haiku = [d for d in auch_haiku if d['kette'] in ix]
    zeilen, faelle, gewicht = stundenzeilen(lern, auch_haiku, alle)
    namen = spalten(zeilen, tab.gewichte)
    B, A = np.array([tab.z(z) for z in zeilen]), matrix(zeilen, namen)
    t = np.array([ix[d['kette']] for d in lern + auch_haiku])
    strafe = strafe_waehlen(B, A, t, gewicht, faelle)
    V = lerne_aufsatz(B, A, t, strafe, gewicht)
    # Elementteil nur an den Sonnet-Zeilen, mit Tabelle und Aufsatz außerhalb der Falte als Ausgangswert.
    nur = np.arange(len(lern))
    grund = ausser_falte(B, A, t, gewicht, faelle, strafe, nur)
    X = tafel(zeilen[:len(lern)], tab.kandidaten, profile, el_merkmale)
    Y = np.eye(len(tab.kandidaten))[t[:len(lern)]]
    w = lerne_elemente(X, Y, grund - grund.max(1, keepdims=True))
    return {'namen': namen, 'V': V, 'strafe': strafe, 'w': w, 'lernfaelle': len(lern), 'auch_haiku': len(auch_haiku)}


def bewerte(tab, a, zeilen, profile, el_merkmale, mit_elementen):
    B = np.array([tab.z(z) for z in zeilen])
    Z = B + matrix(zeilen, a['namen']) @ a['V']
    if mit_elementen:
        Z = Z + tafel(zeilen, tab.kandidaten, profile, el_merkmale) @ a['w']
    return [dict(zip(tab.kandidaten, p)) for p in softmax(Z)], [dict(zip(tab.kandidaten, p)) for p in softmax(B)]


def treffer(aufgabe, d, p):
    return treffer_unter(p, d['ok'], 1 if aufgabe == 'kette' else 2)


def tabelle_schreiben(tab, a, ziel):
    """Die ausgelieferte Tabelle mit den Gewichten der neuen Merkmale (gerundet, sehr kleine weggelassen)."""
    out = json.loads(json.dumps(tab.daten))
    for n, zeile in zip(a['namen'], a['V']):
        if np.abs(zeile).max() >= 0.005:
            out['gewichte'][n] = [round(float(x), 3) for x in zeile]
    out['aufsatz'] = {'hinweis': 'Gewichte der neuen Merkmale von scripts/kettenfix/vergleich/aufsatz.py, auf der Tabelle gelernt; die übrigen unverändert.',
                      'merkmale': sorted({n.split('=', 1)[0] for n in a['namen']}), 'faelle': a['lernfaelle'], 'strafe': a['strafe']}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')


def main(ordner, sechs, sieben, ansatzordner, ziel, erlaubt, sonnet, haiku, geistbert, schreiben=None, basis=None):
    tabellen = basis or os.path.join(WURZEL, 'data')
    neu = [m['id'] for d in erlaubt.split(',') for m in json.load(open(d, encoding='utf8'))]
    S, H, D2, gb = zusammen(sonnet), zusammen(haiku), lies(ordner, 'D2.jsonl'), lies(geistbert)
    alt = lade(ordner, sechs, sieben)
    # Wie in der App (kettenwerte.ts, merkmale): Der Ansatz zählt als Merkmal mit, auch für die Ansatztabelle.
    alle = [*FELDER, 'ansatz', *[m for m in neu if m != 'ansatz']]
    erg = {}
    for aufgabe, basis, datei in (('kette', alt, 'kettenwerte.json'), ('ansatz', ansatzfaelle(alt, lies(ansatzordner, 'A.jsonl')), 'ansatzwerte.json')):
        # Ausgangstabelle: die ausgelieferte (--basis=<Ordner>, sonst data/); nach dem Einbau der neuen also den alten Stand angeben.
        with open(os.path.join(tabellen, datei), encoding='utf8') as f:
            tab = Tabelle(json.load(f), aufgabe)
        faelle = ergaenze(basis, S, neu)
        pruef = {f for f in D2 if f in H and f in gb}
        lern, dev = [d for d in faelle if d['fall'] not in D2], [d for d in faelle if d['fall'] in pruef]
        auch_haiku = ergaenze([d for d in lern if d['fall'] in H], H, neu)
        profile, el_merkmale = profile_laden(aufgabe)
        a = lernen(tab, lern, auch_haiku, alle, profile, el_merkmale)
        leser = {
            'Sonnet': lambda d: zeile(d, alle),
            'Haiku': lambda d: aus_llm({**D2[d['fall']]['m'], **H[d['fall']]}, alle),
            'Haiku und GeistBERT': lambda d: gemeinsam(aus_geistbert(gb[d['fall']], alle), aus_llm({**D2[d['fall']]['m'], **H[d['fall']]}, alle)),
            'GeistBERT': lambda d: aus_geistbert(gb[d['fall']], alle),
        }
        e = erg[aufgabe] = {'lernfaelle': a['lernfaelle'], 'davon_auch_haiku': a['auch_haiku'], 'faelle': len(dev), 'strafe': a['strafe'],
                            'neue_spalten': len(a['namen']), 'saetze': {}, 'gegen_heute': {}}
        print(aufgabe, a['lernfaelle'], 'Lernfälle,', len(dev), 'Prüffälle, Strafe', a['strafe'], flush=True)
        for n, lies_fall in leser.items():
            zeilen = [lies_fall(d) for d in dev]
            p_neu, p_heute = bewerte(tab, a, zeilen, profile, el_merkmale, False)
            p_el, _ = bewerte(tab, a, zeilen, profile, el_merkmale, True)
            r = {v: [(0.0, treffer(aufgabe, d, p)) for d, p in zip(dev, ps)] for v, ps in (('heute', p_heute), ('Tabelle neu', p_neu), ('Tabelle neu und Elemente', p_el))}
            for v, x in r.items():
                e['saetze'][f'{n} | {v}'] = [round(100 * y, 1) for y in bereich([t[1] for t in x])]
                if v != 'heute':
                    e['gegen_heute'][f'{n} | {v}'] = [round(y, 1) for y in gewinn(x, r['heute'])['passend']]
            e['gegen_heute'][f'{n} | Elemente gegen Tabelle neu'] = [round(y, 1) for y in gewinn(r['Tabelle neu und Elemente'], r['Tabelle neu'])['passend']]
            for v in r:
                g = e['gegen_heute'].get(f'{n} | {v}')
                print(f'  {n:20} | {v:26}', '%.1f (%.1f bis %.1f)' % tuple(e['saetze'][f'{n} | {v}']), '' if not g else '| gegen heute %+.1f (%+.1f bis %+.1f)' % tuple(g), flush=True)
        if schreiben:
            os.makedirs(schreiben, exist_ok=True)
            voll = lernen(tab, lern + dev, auch_haiku + ergaenze([d for d in dev if d['fall'] in H], H, neu), alle, profile, el_merkmale)
            tabelle_schreiben(tab, voll, os.path.join(schreiben, datei))
            gew = {m: [round(float(voll['w'][2 * j]), 3), round(float(voll['w'][2 * j + 1]), 3)] for j, m in enumerate(el_merkmale)
                   if abs(voll['w'][2 * j]) >= 1e-3 or abs(voll['w'][2 * j + 1]) >= 1e-3}
            with open(os.path.join(schreiben, f'elementgewichte-{aufgabe}.json'), 'w', encoding='utf8', newline='\n') as f:
                json.dump(gew, f, ensure_ascii=False, indent=1)
                f.write('\n')
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    argv = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(argv) != 5 or not {'erlaubt', 'sonnet', 'haiku', 'geistbert'} <= set(schalter) <= {'erlaubt', 'sonnet', 'haiku', 'geistbert', 'schreiben', 'basis'}:
        sys.exit(__doc__)
    main(*map(os.path.abspath, argv), **schalter)
