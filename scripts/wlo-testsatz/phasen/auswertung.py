"""Auswertung des Phasenurteils: Anteile je Schrittrolle und Satz.

Aufruf: python3 auswertung.py <ordner mit paket-*.jsonl und ergebnis-*.jsonl> [<ordner2> …]
Mehrere Ordner (je ein Planstand) erscheinen nebeneinander.
"""
import collections, glob, json, os, sys
HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HIER, '..', '..', '..')
ROLLE = {}
for k in json.load(open(os.path.join(ROOT, 'data', 'ketten.json'))):
    for s in k['schritte']:
        ROLLE.setdefault(s['label'], s.get('rolle', 'rand'))
def lies(ordner):
    pak = {}
    for f in glob.glob(os.path.join(ordner, 'paket-*.jsonl')):
        for l in open(f):
            if l.strip():
                x = json.loads(l); pak[x['fall']] = x
    z = collections.defaultdict(collections.Counter); noten = []; folge = collections.Counter(); zeit = collections.Counter()
    for f in glob.glob(os.path.join(ordner, 'ergebnis-*.jsonl')):
        for l in open(f):
            if not l.strip():
                continue
            r = json.loads(l); p = pak.get(r['fall'])
            if not p:
                continue
            noten.append(r.get('note', 0)); folge[r.get('schritte_passen')] += 1
            schritt = {ph['nr']: ph['schritt'] for ph in p['phasen']}
            for ph in r['phasen']:
                rolle = ROLLE.get(schritt.get(ph['nr']), 'einzelphase')
                for g in (rolle, 'alle', 'satz-' + r['fall'][0]):
                    z[g][ph['passt']] += 1
                zeit[ph.get('zeit')] += 1
    return z, noten, folge, zeit
for ordner in sys.argv[1:]:
    z, noten, folge, zeit = lies(ordner)
    print(f'== {os.path.basename(ordner.rstrip("/"))}: {len(noten)} Pläne, Note {sum(noten) / max(1, len(noten)):.2f}, Schrittfolge {dict(folge)}, Zeit {dict(zeit)}')
    for g in ['alle', 'haupt', 'sicherung', 'rand', 'einzelphase', 'satz-w', 'satz-p', 'satz-f']:
        c = z.get(g)
        if c:
            n = sum(c.values())
            print(f'  {g:12} n={n:4}  ja {c["ja"] / n:5.1%}  teilweise {c["teilweise"] / n:5.1%}  nein {c["nein"] / n:5.1%}')
