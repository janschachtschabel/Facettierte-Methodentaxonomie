"""Helfen die Merkmale der Elemente (data/elementmerkmale.json) bei der Wahl von Kette und Ansatz? Messplan evaluation/elementwahl/PLAN.md.

  python scripts/kettenfix/vergleich/elementwahl.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <Ordner der Ansatzlesungen>
      <ergebnis.json> --erlaubt=<G1-erlaubt.json>,… --sonnet=<GE-G1.jsonl>,… --haiku=<GH-G1.jsonl>,… [--geistbert=<Vorhersagen der Prüffälle>]

Varianten je Ziel: „heute“ (Tabelle mit den neun Merkmalen), „Tabelle neu“ (neun und alle neuen, lückenfest an beiden Lesern) und „Tabelle und Elemente“
(Tabelle neu plus je Merkmal zwei gemeinsame Gewichte für Passung und Widerspruch zum Element). Gelernt nur an Lernfällen, geprüft an den Prüffällen (D2).
"""
import json
import math
import os
import random
import sys

import numpy as np

from ansatz_messen import ansatzfaelle, treffer_unter
from mehrere_leser import aus_geistbert, aus_llm, gemeinsam, lerne, staerke
from merkmale_messen import FELDER, lies
from neue_merkmale_kette import ergaenze, lernzeilen, zusammen
from parameter_messen import bereich, gewinn, lade, werte, zeile

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
# Name eines Merkmals an den Elementen, wenn er an den Stunden anders lautet (wie evaluation/merkmale-elemente/nutzen.py).
NAME = {'interaktion': 'wer-mit-wem', 'affektives-ziel': 'begleitziel', 'differenzierung': 'differenzierungsart'}
WERT = {'selbststaendigkeit': {'mittel': 'geuebt', 'hoch': 'geuebt'}, 'gruppenbildung': {'leistung-tempo': 'nach-stand', 'interesse': 'nach-interesse'},
        'differenzierungsart': {'individuell': 'lernweg', 'keine': 'nichts'}}
VORSILBE = {'kette': 'kette:', 'ansatz': 'ansatz:'}


def passung(werte_stunde, element):
    """(Passung, Widerspruch) eines Merkmals: werte_stunde {Wert: Gewicht}, element die Liste der Elementangaben (Kern ohne Zeichen, + möglich, - eher nicht).

    Passung: Kern 1, möglich 0,5; Widerspruch: das Element legt sich fest (Kern) oder schließt den Wert aus. Gewichte zählen anteilig, zusammen höchstens 1."""
    if not werte_stunde or not element:
        return 0.0, 0.0
    kern = {w for w in element if w[0] not in '+-'}
    moeglich = {w[1:] for w in element if w[0] == '+'}
    gegen = {w[1:] for w in element if w[0] == '-'}
    summe = sum(werte_stunde.values())
    teiler = max(summe, 1.0)
    p = w = 0.0
    for wert, g in werte_stunde.items():
        if wert in kern:
            p += g
        elif wert in moeglich:
            p += 0.5 * g
        elif kern or wert in gegen:
            w += g
    return p / teiler, w / teiler


def stundenwerte(lesung):
    """{Merkmal am Element: {Wert: Gewicht}} aus einer Tabellenzeile {„feld=wert“: Gewicht}."""
    o = {}
    for x, g in lesung.items():
        feld, wert = x.split('=', 1)
        if '|' in wert or wert == 'keine-angabe':
            continue
        feld = NAME.get(feld, feld)
        wert = WERT.get(feld, {}).get(wert, wert)
        o.setdefault(feld, {})
        o[feld][wert] = o[feld].get(wert, 0.0) + g
    return o


def tafel(lesungen, kandidaten, profile, merkmale):
    """X: Fall × Kandidat × (Passung, Widerspruch je Merkmal). Kandidaten ohne Profil (etwa „keiner“) bleiben bei null."""
    X = np.zeros((len(lesungen), len(kandidaten), 2 * len(merkmale)))
    for i, z in enumerate(lesungen):
        s = stundenwerte(z)
        for e, k in enumerate(kandidaten):
            prof = profile.get(k)
            if prof is None:
                continue
            for j, m in enumerate(merkmale):
                X[i, e, 2 * j:2 * j + 2] = passung(s.get(m), prof.get(m))
    return X


def lerne_elemente(X, Y, grund, strafe=5.0, runden=15):
    """Bedingtes Logit mit gemeinsamen Gewichten je Spalte und festem Ausgangswert grund (Fall × Kandidat), Newton-Schritte."""
    w = np.zeros(X.shape[2])
    ziel = np.einsum('fe,fem->m', Y, X)
    for _ in range(runden):
        s = X @ w + grund
        s = s - s.max(1, keepdims=True)
        q = np.exp(s)
        q /= q.sum(1, keepdims=True)
        mitte = np.einsum('fe,fem->fm', q, X)
        A = (X * np.sqrt(q)[:, :, None]).reshape(-1, X.shape[2])
        H = A.T @ A - mitte.T @ mitte + strafe * np.eye(len(w))
        schritt = np.linalg.solve(H, ziel - mitte.sum(0) - strafe * w)
        w = w + schritt
        if abs(schritt).max() < 1e-4:
            break
    return w


def logp(verteilungen, kandidaten, boden=1e-4):
    return np.log(np.array([[max(p.get(k, 0.0), boden) for k in kandidaten] for p in verteilungen]))


def mit_elementen(grund, X, w, kandidaten):
    s = grund + X @ w
    s = s - s.max(1, keepdims=True)
    q = np.exp(s)
    q /= q.sum(1, keepdims=True)
    return [dict(zip(kandidaten, z)) for z in q]


def ausser_falte(lern, felder, c, lesbar, haiku_lern, falten=5):
    """Wahrscheinlichkeiten der Tabelle an den Lernfällen, je Falte ohne den Fall gelernt (sonst lernt der Elementteil gegen eine zu sichere Tabelle)."""
    ix = list(range(len(lern)))
    random.Random(1).shuffle(ix)
    aus = [None] * len(lern)
    for f in range(falten):
        weg = set(ix[f::falten])
        von = lambda x: [(zeile(d, felder), d['kette']) for d in x]
        rest = [lern[i] for i in ix if i not in weg]
        h = [d for d in haiku_lern if d['fall'] not in {lern[i]['fall'] for i in weg}]
        modell = lerne(lernzeilen(von(rest), von(h)), c, lesbar)
        for i, p in zip(sorted(weg), modell([zeile(lern[i], felder) for i in sorted(weg)])):
            aus[i] = p
    return aus


def profile_laden(art):
    with open(os.path.join(WURZEL, 'data/elementmerkmale.json'), encoding='utf8') as f:
        d = json.load(f)
    v = VORSILBE[art]
    return {k[len(v):]: p for k, p in d['elemente'].items() if k.startswith(v)}, [m['id'] for m in d['merkmale']]


def main(ordner, sechs, sieben, ansatzordner, ziel, erlaubt, sonnet, haiku, geistbert=None):
    neu = [m['id'] for d in erlaubt.split(',') for m in json.load(open(d, encoding='utf8'))]
    S, H, D2 = zusammen(sonnet), zusammen(haiku), lies(ordner, 'D2.jsonl')
    gb = lies(geistbert) if geistbert else {}
    alt = lade(ordner, sechs, sieben)
    erg = {}
    for aufgabe, basis in (('kette', alt), ('ansatz', ansatzfaelle(alt, lies(ansatzordner, 'A.jsonl')))):
        faelle = ergaenze(basis, S, neu)
        pruef = {f for f in D2 if f in H and (not gb or f in gb)}
        lern, dev = [d for d in faelle if d['fall'] not in D2], [d for d in faelle if d['fall'] in pruef]
        auch_haiku = ergaenze([d for d in lern if d['fall'] in H], H, neu)
        profile, el_merkmale = profile_laden(aufgabe)
        alle = [*FELDER, *neu]
        c9, c = staerke(lern, FELDER), staerke(lern, alle)
        von = lambda x, felder: [(zeile(d, felder), d['kette']) for d in x]
        heute = lerne(von(lern, FELDER), c9)
        tabelle = lerne(lernzeilen(von(lern, alle), von(auch_haiku, alle)), c, FELDER)
        kandidaten = sorted({d['kette'] for d in lern} | {k for d in lern for k in d['ok']})
        # Elementteil: an den Lernfällen mit den Wahrscheinlichkeiten der Tabelle außerhalb der Falte als Ausgangswert.
        oof = ausser_falte(lern, alle, c, FELDER, auch_haiku)
        Xl = tafel([zeile(d, alle) for d in lern], kandidaten, profile, el_merkmale)
        Yl = np.array([[1.0 if k == d['kette'] else 0.0 for k in kandidaten] for d in lern])
        w = lerne_elemente(Xl, Yl, logp(oof, kandidaten))
        leser = {'Sonnet': lambda d, f: zeile(d, f), 'Haiku': lambda d, f: aus_llm({**D2[d['fall']]['m'], **H[d['fall']]}, f)}
        if gb:
            leser['Haiku und GeistBERT'] = lambda d, f: gemeinsam(aus_geistbert(gb[d['fall']], f), aus_llm({**D2[d['fall']]['m'], **H[d['fall']]}, f))
            leser['GeistBERT'] = lambda d, f: aus_geistbert(gb[d['fall']], f)
        e = erg[aufgabe] = {'lernfaelle': len(lern), 'davon_auch_haiku': len(auch_haiku), 'faelle': len(dev), 'kandidaten': len(kandidaten),
                            'C': {'neun': c9, 'alle': c}, 'saetze': {}, 'gegen_heute': {}, 'gewichte': {}}
        for j, m in enumerate(el_merkmale):
            if abs(w[2 * j]) > 1e-3 or abs(w[2 * j + 1]) > 1e-3:
                e['gewichte'][m] = [round(float(w[2 * j]), 3), round(float(w[2 * j + 1]), 3)]
        for n, lies_fall in leser.items():
            z9, za = [lies_fall(d, FELDER) for d in dev], [lies_fall(d, alle) for d in dev]
            p_t = tabelle(za)
            varianten = {'heute': heute(z9), 'Tabelle neu': p_t,
                         'Tabelle und Elemente': mit_elementen(logp(p_t, kandidaten), tafel(za, kandidaten, profile, el_merkmale), w, kandidaten)}
            r = {v: [werte(d, p) if aufgabe == 'kette' else (werte(d, p)[0], treffer_unter(p, d['ok'], 2)) for d, p in zip(dev, ps)] for v, ps in varianten.items()}
            for v, x in r.items():
                e['saetze'][f'{n} | {v}'] = {'passend': [100 * y for y in bereich([float(t[1]) for t in x])], 'log2': bereich([t[0] for t in x])}
                if v != 'heute':
                    e['gegen_heute'][f'{n} | {v}'] = gewinn(x, r['heute'])
            e['gegen_heute'][f'{n} | Elemente gegen Tabelle neu'] = gewinn(r['Tabelle und Elemente'], r['Tabelle neu'])
        print(aufgabe, len(lern), 'Lernfälle,', len(dev), 'Prüffälle,', len(kandidaten), 'Kandidaten')
        for n, x in e['saetze'].items():
            g = e['gegen_heute'].get(n)
            print(f'  {n:40} %.1f (%.1f bis %.1f)' % tuple(x['passend']), '' if not g else '| gegen heute %+.1f (%+.1f bis %+.1f)' % tuple(g['passend']))
        for n, g in e['gegen_heute'].items():
            if 'Elemente gegen' in n:
                print(f'  {n:40} %+.1f (%+.1f bis %+.1f)' % tuple(g['passend']))
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    argv = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(argv) != 5 or not {'erlaubt', 'sonnet', 'haiku'} <= set(schalter) <= {'erlaubt', 'sonnet', 'haiku', 'geistbert'}:
        sys.exit(__doc__)
    main(*map(os.path.abspath, argv), **schalter)
