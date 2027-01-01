"""Stufe S1.5X-eng gegen S1.5X: baut gepaarte Dateien aus zwei Läufen (gleiche Fälle, deterministische Wahl).

  python mischen_eng.py plaene <eng.jsonl> <S1.5X.jsonl> <aus.jsonl>   -> v: ohne = S1.5X, eng = S1.5X-eng
  python mischen_eng.py leser <eng-leser.jsonl> <S1.5X-leser.jsonl> <aus.jsonl>   -> art: ohne = S1.5X (mit), mit = eng (mit)
"""
import json, sys
art, eng, voll, aus = sys.argv[1:]
o = open(aus, 'w', encoding='utf8')
if art == 'plaene':
    for p, alt, neu in ((voll, 'S1.5X', 'ohne'), (eng, 'S1.5X', 'eng')):
        for z in open(p, encoding='utf8'):
            d = json.loads(z)
            if d['v'] == alt: d['v'] = neu; o.write(json.dumps(d, ensure_ascii=False) + '\n')
else:
    for p, neu in ((voll, 'ohne'), (eng, 'mit')):
        for z in open(p, encoding='utf8'):
            d = json.loads(z)
            if d['art'] == 'mit': d['art'] = neu; o.write(json.dumps(d, ensure_ascii=False) + '\n')
