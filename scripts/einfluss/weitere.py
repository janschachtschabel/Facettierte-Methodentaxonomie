"""Sechs weitere Merkmale zu den zwölf Parametern (Messplan, Abschnitt „Ergänzung: sechs weitere Merkmale“).

  python scripts/einfluss/weitere.py <paket> <eingang> <sechs-merkmale.jsonl> <ausgabe.json> [--reihenfolgen=600] [--ziehungen=60]

synth: alle 18, Kette und Methoden. wlo-gold: Kette, ohne Anleitungsgrad (fünf Merkmale aus dem Parameter-Gold). Shapley über
gezogene Reihenfolgen, weil 2^18 Kombinationen zu viele sind. Nur Summenwerte in der Ausgabe.
"""
import zusammenhang as zs  # setzt vor numpy die Zahl der Rechenfäden

import json
import os
import platform
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

import daten
import shapley as sh

NEU = ['lernzielniveau', 'weltbezug', 'repraesentation', 'vorwissen', 'ansatz', 'anleitung']
JE_ZIEHUNG, SEED = 100, zs.SEED
ARBEIT = {}


def neue_merkmale(datei, gold):
    """Fall → {Merkmal: Wert, Liste oder None}; synth aus der Beschriftung, echte Pläne aus dem Parameter-Gold."""
    aus = {d['fall']: {p: v[0] if (v := d['m'].get(p)) else None for p in NEU} for d in daten.zeilen(datei)}
    aus.update({d['fall']: {p: v[0] if (v := d['p'].get(p)) else None for p in NEU[:-1]} for d in daten.zeilen(gold)})
    return aus


def lade(name, faelle, neu, ziel):
    X, Y, gruppen = zs.matrizen(faelle, ziel)
    parameter, n = [*zs.P, *neu], X.shape[1]
    for p in neu:
        m, namen = sh.einheitsspalten([f['neu'][p] for f in faelle])
        X, gruppen, n = np.hstack([X, m]), [*gruppen, range(n, n + len(namen))], n + len(namen)
    K = sh.einheitsspalten([f['kette'] for f in faelle])[0] if ziel == 'methoden' else np.zeros((len(faelle), 0), np.float32)
    ARBEIT[name] = (np.hstack([X, K]), Y, gruppen, range(n, n + K.shape[1]), zs.aufteilung(faelle), parameter)
    return {'faelle': len(faelle), 'parameter': parameter,
            'belegt': {p: round(sum(bool(f['neu'][p]) for f in faelle) / len(faelle), 3) for p in neu}}


def eine(auftrag):
    name, ziehung, reihenfolgen = auftrag
    X, Y, gruppen, kette, teile, parameter = ARBEIT[name]
    g = np.ones(len(X), np.float32)
    if ziehung is not None:
        g = np.bincount(np.random.default_rng([SEED, ziehung]).integers(0, len(X), len(X)), minlength=len(X)).astype(np.float32)
    vor = [sh.vorbereitet(sh.produkte(X[a], Y[a], g[a]), sh.produkte(X[b], Y[b], g[b])) for a, b in teile]
    fehler = lambda wahl, dazu=(): sum(sh.fehler(v, [*(s for i in sorted(wahl) for s in gruppen[i]), *dazu], 5.0) for v in vor)
    null = fehler([])
    v = lambda wahl, dazu=(): 1 - fehler(wahl, dazu) / null
    k, alt = len(gruppen), range(len(zs.P))
    neu = range(len(zs.P), k)
    werte, rest = sh.shapley_gezogen(v, k, reihenfolgen, SEED)
    basis, voll = v(alt), v(range(k))
    aus = {'shapley': werte, 'shapley_neu': werte[len(alt):].sum(), 'gesamt': voll, 'zwoelf': basis, 'zusatz_neu': voll - basis, 'nur_neu': v(neu),
           'allein': np.array([v([i]) for i in range(k)]), 'zuletzt': np.array([voll - v([j for j in range(k) if j != i]) for i in range(k)]),
           'zusatz_einzeln': np.array([v([*alt, i]) - basis for i in neu])}
    if kette:
        mit = v(alt, kette)
        aus |= {'kette_zwoelf': mit, 'kette_alle': v(range(k), kette), 'kette_zusatz_neu': v(range(k), kette) - mit,
                'kette_zusatz_einzeln': np.array([v([*alt, i], kette) - mit for i in neu])}
    return aus, rest


def main():
    opt = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    paket, eingang, sechs, ziel = [a for a in sys.argv[1:] if not a.startswith('--')]
    gold = os.path.join(daten.WURZEL, 'evaluation', 'kettenfix', 'parameter-gold.jsonl')
    merk, saetze, info = neue_merkmale(sechs, gold), daten.saetze(paket, eingang), {}
    for satz in ('synth', 'wlo-gold'):
        for f in saetze[satz]:
            f['neu'] = merk[f['fall']]
    info['synth|kette'] = lade('synth|kette', saetze['synth'], NEU, 'kette')
    info['synth|methoden'] = lade('synth|methoden', [f for f in saetze['synth'] if f['methoden']], NEU, 'methoden')
    info['wlo-gold|kette'] = lade('wlo-gold|kette', saetze['wlo-gold'], NEU[:-1], 'kette')
    n, reihen = int(opt.get('ziehungen', 60)), int(opt.get('reihenfolgen', 600))
    zahl = {name: n if name.startswith('synth') else n * 10 // 3 for name in info}
    auftraege = [(name, None, reihen) for name in info] + [(name, z, JE_ZIEHUNG) for name in info for z in range(zahl[name])]
    with ProcessPoolExecutor(int(opt.get('kerne', os.cpu_count()))) as pool:
        roh = dict(zip([a[:2] for a in auftraege], pool.map(eine, auftraege)))
    for name in info:
        punkt, rest = roh[name, None]
        zuege = [roh[name, z][0] for z in range(zahl[name])]
        info[name] |= {'ziehungen': zahl[name], 'fehler_reihenfolgen': np.round(rest, 5).tolist(),
                       'anteil': {m: zs.bereich(punkt[m], [z[m] for z in zuege]) for m in punkt}}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump({'stand': '2026-12-25', 'neu': NEU, 'reihenfolgen': reihen, 'reihenfolgen_je_ziehung': JE_ZIEHUNG, 'seed': SEED,
                   'software': {'python': platform.python_version(), 'numpy': np.__version__},
                   'pruefsummen': daten.pruefsummen(sechs, gold, os.path.join(paket, 'daten.jsonl'), os.path.join(paket, 'daten-zurueckgehalten.jsonl')),
                   'saetze': info}, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main()
