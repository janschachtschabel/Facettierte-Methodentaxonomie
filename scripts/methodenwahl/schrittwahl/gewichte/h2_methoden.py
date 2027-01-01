"""H2: Je Methode, die in den WLO-Trainingsbeiträgen mindestens --min-mal verwendet und nie in den Plan übernommen wird, die
Ausschlussgründe (Zählung wie h2_gruende.py) und die Klassen A–D der selbst gelesenen Fälle dieser Methode.

  python h2_methoden.py <aus.json> <verbleib.jsonl> [--einordnung=<h2-einordnung.jsonl>] [--min=3] [--stichprobe=<liste.jsonl>] [--n=3]

--stichprobe schreibt je Methode bis zu --n noch nicht gelesene Fälle (Seed 42) als Leseliste (fall, methode, regeln); privat.
Ausgabe nur Zählungen und Kennungen.
"""
import collections
import json
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from g0_verbleib import endstand  # noqa: E402
from h2_gruende import regeln_von  # noqa: E402

argv = sys.argv[1:]
opt = dict(a[2:].split('=', 1) for a in argv if a.startswith('--'))
aus, ein = [a for a in argv if not a.startswith('--')]
MIN, N = int(opt.get('min', 3)), int(opt.get('n', 3))

verw, implan = collections.Counter(), collections.Counter()
gruende = collections.defaultdict(collections.Counter)
faelle = collections.defaultdict(list)
for z in open(ein, encoding='utf8'):
    if not z.strip():
        continue
    d = json.loads(z)
    v = d.get('verbleib')
    if not v:
        continue
    je = endstand(v)
    for k in v['ziele']:
        verw[k] += 1
        st, rs = regeln_von(k, d['plan'], je)
        if st == 'im_plan':
            implan[k] += 1
            continue
        g = sorted({r for r, *_ in rs}) or [st]
        gruende[k].update(g)
        faelle[k].append((d['fall'], g))
nie = [k for k, n in verw.most_common() if n >= MIN and implan[k] == 0]
gelesen = collections.defaultdict(list)
if 'einordnung' in opt:
    for z in open(opt['einordnung'], encoding='utf8'):
        if z.strip():
            e = json.loads(z)
            gelesen[e['methode']].append((e['fall'], e['k']))
erg = {'hinweis': f'H2: Methoden mit mindestens {MIN} Verwendungen in den WLO-Trainingsbeiträgen, nie im Plan; Gründe je Methode '
                  '(eine Verwendung kann mehrere haben) und Klassen der gelesenen Fälle. Rechnung '
                  'scripts/methodenwahl/schrittwahl/gewichte/h2_methoden.py.',
       'methoden_mind': sum(1 for n in verw.values() if n >= MIN), 'nie_im_plan': len(nie), 'je_methode': {}}
for k in nie:
    gl = {}
    for f, c in gelesen[k]:
        gl.setdefault(f, c)
    erg['je_methode'][k] = {'verwendet': verw[k], 'gruende': dict(gruende[k].most_common(6)),
                            'gelesen': len(gl), 'klassen': dict(sorted(collections.Counter(gl.values()).items()))}
json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(erg['methoden_mind'], erg['nie_im_plan'])
for k, x in erg['je_methode'].items():
    print(f"{k:28s} {x['verwendet']:3d} gel={x['gelesen']:2d} {x['klassen']}  {list(x['gruende'].items())[:4]}")
if 'stichprobe' in opt:
    rng = random.Random(42)
    with open(opt['stichprobe'], 'w', encoding='utf8', newline='\n') as w:
        for k in nie:
            schon = {f for f, _ in gelesen[k]}
            rest = [x for x in faelle[k] if x[0] not in schon]
            rng.shuffle(rest)
            need = max(0, N - len(schon))
            for f, g in rest[:need]:
                w.write(json.dumps({'fall': f, 'methode': k, 'regeln': g}, ensure_ascii=False) + '\n')
