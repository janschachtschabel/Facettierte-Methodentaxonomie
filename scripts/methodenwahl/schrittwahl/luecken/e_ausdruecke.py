"""E, Zulieferung: Ausdrücke für die Erkennung, allgemein und ohne Textzusammenhang (ein Aufruf, ohne Werkzeuge).

  python e_ausdruecke.py <lauf-ordner> <aus.json> [--modell=claude-opus-5-6]
Ursache 2: Methode -> der Ausdruck der Anfrage, der sie nennt (aus dem Hinweis des Urteils). Ursache 5 mit technik: Geräteausdruck.
Schreibt je Ausdruck Häufigkeit und Zahl der Anbieter; keine Sätze, keine Titel, keine Eigennamen, keine Kennung der Fälle.
"""
import collections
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
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
anb = {d['fall']: d['gruppe'] for d in zeilen(os.path.join(lauf, 'eingaben.jsonl'))}
namen = {m['k']: m['name'] for d in zeilen(os.path.join(lauf, 'eingaben.jsonl')) for m in d['methoden']}
posten = []
for u in zeilen(os.path.join(lauf, 'urteile.jsonl')):
    for x in u['methoden']:
        if x['ursache'] == 2 or (x['ursache'] == 5 and str(x.get('merkmal', '')).startswith('technik')):
            posten.append({'i': len(posten), 'art': 'methode' if x['ursache'] == 2 else 'technik', 'k': x['k'], 'name': namen.get(x['k'], ''),
                           'hinweis': x.get('hinweis') or '', 'anbieter': anb[u['fall']]})
text = ('Je Zeile: Nummer, Art, Methode (Kennung: Name) und ein kurzer Ausschnitt aus einer Unterrichtsanfrage. Gib je Zeile den '
        'Ausdruck aus dem Ausschnitt an, der bei Art „methode“ die Methode nennt (etwa „Erklärfilm“ für erklaervideo), bei Art '
        '„technik“ das genannte Gerät oder die Geräteausstattung (etwa „Tablet je Gruppe“). Ein bis drei Wörter, Grundform, klein '
        'geschrieben außer Nomen, ohne Eigennamen, Markennamen oder Titel (statt „iPad“: „Tablet“). Steht kein solcher Ausdruck da, '
        'gib "". Antworte nur mit einem JSON-Objekt {"<Nummer>": "<Ausdruck>", …}.\n\n' +
        '\n'.join(f'{p["i"]} | {p["art"]} | {p["k"]}: {p["name"]} | {p["hinweis"]}' for p in posten))
r = subprocess.run([shutil.which('claude'), '-p', '--model', opt.get('modell', 'claude-opus-5-6'), '--effort', 'low', '--safe-mode',
                    '--strict-mcp-config', '--tools', '', '--no-session-persistence', '--output-format', 'json'],
                   input=text, capture_output=True, text=True, encoding='utf8', cwd=tempfile.mkdtemp(), timeout=900)
g = json.loads(re.search(r'\{.*\}', json.loads(r.stdout)['result'], re.S).group(0))
je = collections.defaultdict(lambda: {'n': 0, 'anbieter': set()})
for p in posten:
    a = str(g.get(str(p['i']), '')).strip()
    key = (p['art'], p['k'] if p['art'] == 'methode' else 'technik', a or '(kein Ausdruck)')
    je[key]['n'] += 1
    je[key]['anbieter'].add(p['anbieter'])
out = {'hinweis': 'E, Ursache 2 (Methode genannt, nicht übernommen) und Ursache 5 bei technik: Ausdrücke der Anfragen, allgemein, '
                  'mit Häufigkeit und Zahl der Anbieter. 300 offene WLO-Trainingsbeiträge.',
       'methode': [{'methode': k, 'ausdruck': a, 'n': v['n'], 'anbieter': len(v['anbieter'])} for (art, k, a), v in
                   sorted(je.items(), key=lambda z: (-z[1]['n'], z[0])) if art == 'methode'],
       'technik': [{'ausdruck': a, 'n': v['n'], 'anbieter': len(v['anbieter'])} for (art, k, a), v in
                   sorted(je.items(), key=lambda z: (-z[1]['n'], z[0])) if art == 'technik']}
json.dump(out, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(len(posten), 'Posten')
