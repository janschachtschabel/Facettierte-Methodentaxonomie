"""Neue Paare (WLO-Beitrag, Methode) für „passt gut“: Methoden in den Plänen, die urteile-wlo.jsonl und frühere Nachurteile nicht kennen.

  python urteil_neu_wlo.py <eingaben-wlo.jsonl> <urteile.jsonl,…> <plaene.jsonl,…> <aus-eingaben.jsonl> [--nur=<fall,…>|--d2=<faelle-wlo.jsonl>] [--allephasen]

eingaben-wlo.jsonl: die Eingaben der Nachbewertung (Kopf und Text je Beitrag). urteile: urteile-wlo.jsonl und schon vorhandene
Nachurteile. plaene: Ausgaben von messen.mts oder lesen_probe.mts (fall, plan). Schreibt je Beitrag eine Eingabe für urteile.py
(gleiche Anweisung, gleiche Form) mit nur den neuen Methoden als Kandidaten, in fester Reihenfolge gemischt (Seed 42). Alles privat.
Großformen (r3, r4) und Hilfen bleiben draußen, wie im Maß. --allephasen: für Trainingsabläufe (eingaben.jsonl, urteile.jsonl) alle
Phasen, je Phase dieselben neuen Kandidaten; bekannt ist eine Methode, wenn eine Phase sie beurteilt hat.
"""
import glob
import hashlib
import json
import os
import random
import sys

arg = [x for x in sys.argv[1:] if not x.startswith('--')]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
ein_p, urteile_p, plaene_p, aus = arg
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
kat = {}
for p in sorted(glob.glob(os.path.join(REPO, 'data', 'bausteine', '*.json'))):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b and b.get('eintragsart') != 'hilfe' and b.get('reichweite') not in ('r3', 'r4'):
        kat[b['kennung']] = f'{b["name"]} – {b.get("kurzbeschreibung") or ""}'[:200]
bekannt = {}
for p in urteile_p.split(','):
    for d in zeilen(p):
        for ph in (d['phasen'] if 'allephasen' in opt else d['phasen'][:1]):
            bekannt.setdefault(d['fall'], set()).update(ph['u'])
NUR = set(opt['nur'].split(',')) if 'nur' in opt else ({d['fall'] for d in zeilen(opt['d2']) if d.get('d2')} if 'd2' in opt else None)
neu = {}
for p in plaene_p.split(','):
    for d in zeilen(p):
        if NUR is not None and d['fall'] not in NUR:
            continue
        for k in d.get('plan') or []:
            if k in kat and k not in bekannt.get(d['fall'], set()):
                neu.setdefault(d['fall'], set()).add(k)
E = {d['fall']: d for d in zeilen(ein_p)}
fehlt = sorted(f for f in neu if f not in E)
saat = lambda *x: int(hashlib.sha256('|'.join(map(str, x)).encode()).hexdigest()[:12], 16)
out = []
for f in sorted(neu):
    if f not in E:
        continue
    ks = sorted(neu[f])
    random.Random(saat(42, f)).shuffle(ks)
    e = E[f]
    out.append({'fall': f, 'kopf': e['kopf'], 'kandidaten': {k: kat[k] for k in ks},
                'phasen': [{'nr': ph['nr'], 'text': ph['text'], 'k': ks} for ph in e['phasen']] if 'allephasen' in opt else
                [{'nr': 0, 'text': e['phasen'][0]['text'], 'k': ks}]})
random.Random(42).shuffle(out)
with open(aus, 'w', encoding='utf8') as g:
    for x in out:
        g.write(json.dumps(x, ensure_ascii=False) + '\n')
print(json.dumps({'beitraege': len(out), 'paare': sum(len(x['kandidaten']) for x in out), 'ohne_eingabe': len(fehlt)}, ensure_ascii=False))
