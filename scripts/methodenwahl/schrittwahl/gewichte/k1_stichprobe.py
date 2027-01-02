"""Gezielte Urteile über nicht gewählte Kandidaten: Stichprobe der Paare aus dem Kandidaten-Dump (lokaler Messpatch, FMT_G1_DATEI).

  python k1_stichprobe.py <kand.jsonl> <plaene.jsonl> <falten-a2> <urteile,…> <aus-ordner> [--beitraege=400] [--seed=42]

Nur WLO-Training. Beiträge: zufällig mit Seed, je Anbieter im Verhältnis seiner Beiträge. Je Beitrag alle Einstiegs-, Haupt- und
Sicherungsschritte des zurückgegebenen Plans (letzter Planungsversuch je Schritt). Freie Kandidaten sind die nach Wert geordneten
(ohne feste). Je Schritt:
- rang2 bis rang4: die drei freien mit dem höchsten Wert hinter dem Sieger (Ziehungswahrscheinlichkeit 1);
- verwendet: jede verwendete Methode des Beitrags, die dort frei ist und nicht gewinnt (1);
- zufaellig: eine gleichverteilt gezogene freie Methode aus den übrigen hinter den ersten vier (1 / Anzahl der übrigen).
Geschrieben werden (privat, in <aus-ordner>): paare.jsonl je Schritt und Kandidat (fall, i, rolle, methode, herkunft, p, rang, wert,
wertSieger), diff.jsonl je Beitrag die Methoden ohne vorhandenes Urteil (für urteil_neu_wlo.py) und zaehlung.json.
"""
import collections
import glob
import json
import os
import random
import sys


def main(kand, plaene, falten, urteile, aus, n_beitraege=400, seed=42):
    gruppe, methoden = {}, {}
    for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
        for z in open(p, encoding='utf8'):
            d = json.loads(z)
            gruppe[d['fall']], methoden[d['fall']] = d['gruppe'], set(d['methoden'])
    P = {json.loads(z)['fall']: json.loads(z) for z in open(plaene, encoding='utf8') if z.strip()}
    U = collections.defaultdict(dict)
    for p in urteile.split(','):
        for z in open(p, encoding='utf8'):
            if z.strip():
                d = json.loads(z)
                U[d['fall']].update(d['phasen'][0]['u'])
    # Stichprobe je Anbieter im Verhältnis
    je = collections.defaultdict(list)
    for f in sorted(P):
        je[gruppe[f]].append(f)
    r = random.Random(seed)
    anteil = n_beitraege / len(P)
    wahl, rest = [], []
    for g in sorted(je):
        fs = je[g][:]
        r.shuffle(fs)
        k = int(len(fs) * anteil)
        wahl += fs[:k]
        rest += fs[k:]
    r.shuffle(rest)
    wahl += rest[: n_beitraege - len(wahl)]
    wahl = set(wahl)
    # letzter Planungsversuch je Schritt; Sieger aus der Wahl-Datei
    S, W = {}, {}
    for z in open(kand, encoding='utf8'):
        s = json.loads(z)
        if s['fall'] in wahl:
            S[(s['fall'], s['i'])] = s
    for z in open(kand + '.wahl', encoding='utf8'):
        d = json.loads(z)
        if d['fall'] in wahl:
            W[(d['fall'], d['i'])] = d
    paare, zahl = [], collections.Counter()
    for (f, i), s in sorted(S.items()):
        ro = s.get('r')
        if not (ro in ('haupt', 'sicherung') or (ro == 'rand' and i == 0)):
            continue
        w = W.get((f, i), {}).get('w')
        if not w or w not in P[f]['plan']:
            continue
        fest = {k for k, _ in s['fest']}
        frei = sorted(((k, v[8]) for k, v in s['k'].items() if k not in fest and k != w), key=lambda x: -x[1])
        wert_w = s['k'].get(w, [None] * 9)[8]
        zahl['schritte'] += 1
        rang = {k: j + 2 for j, (k, _) in enumerate(frei)}
        gezogen = {}
        for k, v in frei[:3]:
            gezogen[k] = ('rang%d' % rang[k], 1.0)
        for k, v in frei:
            if k in methoden[f] and k not in gezogen:
                gezogen[k] = ('verwendet', 1.0)
        uebrig = [k for k, _ in frei[3:] if k not in gezogen]
        if uebrig:
            k = uebrig[r.randrange(len(uebrig))]
            gezogen[k] = ('zufaellig', 1.0 / len(uebrig))
        for k, (h, p) in gezogen.items():
            paare.append({'fall': f, 'i': i, 'rolle': ro, 'methode': k, 'herkunft': h, 'p': p, 'rang': rang[k],
                          'wert': s['k'][k][8], 'wertSieger': wert_w, 'gruppe': gruppe[f]})
            zahl[h] += 1
    os.makedirs(aus, exist_ok=True)
    with open(os.path.join(aus, 'paare.jsonl'), 'w', encoding='utf8', newline='\n') as o:
        for x in paare:
            o.write(json.dumps(x, ensure_ascii=False) + '\n')
    neu = collections.defaultdict(set)
    for x in paare:
        if x['methode'] not in U[x['fall']]:
            neu[x['fall']].add(x['methode'])
    with open(os.path.join(aus, 'diff.jsonl'), 'w', encoding='utf8', newline='\n') as o:
        for f in sorted(neu):
            o.write(json.dumps({'fall': f, 'plan': sorted(neu[f])}) + '\n')
    zahl['beitraege'] = len(wahl)
    zahl['paare_fall_methode'] = len({(x['fall'], x['methode']) for x in paare})
    zahl['neu_zu_beurteilen'] = sum(len(v) for v in neu.values())
    json.dump(dict(zahl), open(os.path.join(aus, 'zaehlung.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(dict(zahl))


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    o = dict(x[2:].split('=') for x in sys.argv[1:] if x.startswith('--'))
    main(*a, n_beitraege=int(o.get('beitraege', 400)), seed=int(o.get('seed', 42)))
