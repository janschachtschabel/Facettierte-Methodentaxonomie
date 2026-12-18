"""Plan-Lauf ohne Texte: je Fall nur Kette, Grund und Methoden (damit Läufe mit realen Texten ins Repo dürfen).

    python3 scripts/kettenfix/nur_ketten.py <plaene.jsonl> <ausgabe.jsonl>
"""
import json, sys
with open(sys.argv[2], 'w') as o:
    for z in open(sys.argv[1]):
        d = json.loads(z)
        o.write(json.dumps({k: d.get(k) for k in ('fall', 'kette', 'grund', 'modus', 'methoden')}, ensure_ascii=False) + '\n')
