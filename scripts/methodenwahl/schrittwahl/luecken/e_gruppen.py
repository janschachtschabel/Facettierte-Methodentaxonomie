"""E neu: Nennungen bei Ursache 3 (fehlendes Merkmal) und 4 (Werte zu grob) zu Gruppen zusammenfassen (ein Aufruf, ohne Werkzeuge).

  python e_gruppen.py <lauf-ordner> <gruppen.json> [--modell=claude-opus-5-6]
Liest nur die Nennungen (Merkmalsname, gewünschte Unterscheidung), keine Anfragen. Schreibt {"<Nennung>": "<Gruppe>"}.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

arg = [x for x in sys.argv[1:] if not x.startswith('--')]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
lauf, aus = arg[:2]
nenn = set()
for z in open(os.path.join(lauf, 'urteile.jsonl'), encoding='utf8'):
    for x in json.loads(z)['methoden']:
        if x['ursache'] in (3, 4):
            nenn.add(((x.get('merkmal') or '') + (' | ' + x['unterscheidung'] if x.get('unterscheidung') else '')).strip())
nenn = sorted(nenn)
text = ('Unten stehen Nennungen aus einer Lückenanalyse einer Methodentaxonomie für Unterricht: je Zeile ein Merkmal, das fehlt, '
        'oder ein vorhandenes Merkmal (feld) mit der gewünschten feineren Unterscheidung nach „|“. Fasse gleichbedeutende oder eng '
        'verwandte Nennungen zu Gruppen zusammen. Gruppenname: zwei bis fünf Wörter, deutsch, sachlich; bei zu groben Werten '
        'in der Form „feld: Unterscheidung“. Lieber wenige klare Gruppen als viele fast gleiche. Antworte nur mit einem JSON-Objekt '
        '{"<Nennung genau wie unten>": "<Gruppe>", …}, das jede Nennung genau einmal enthält.\n\n' + '\n'.join(nenn))
r = subprocess.run([shutil.which('claude'), '-p', '--model', opt.get('modell', 'claude-opus-5-6'), '--effort', 'low', '--safe-mode',
                    '--strict-mcp-config', '--tools', '', '--no-session-persistence', '--output-format', 'json'],
                   input=text, capture_output=True, text=True, encoding='utf8', cwd=tempfile.mkdtemp(), timeout=900)
ant = json.loads(r.stdout)['result']
g = json.loads(re.search(r'\{.*\}', ant, re.S).group(0))
fehlt = [x for x in nenn if x not in g]
json.dump(g, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(len(nenn), 'Nennungen,', len(set(g.values())), 'Gruppen, ohne Gruppe:', len(fehlt))
