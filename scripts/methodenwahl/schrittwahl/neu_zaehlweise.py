"""Neue Zählweise (2027-01-01): Wiederkehr-Knoten außerhalb des Budgets sind kein Planschritt. Ersetzt in Ausgaben von messen.mts
und messen_leser.mts (mit --leit bzw. leit:) die Felder plan, schritte, im_plan, im_ablauf, beurteilt, gut durch die Werte unter
„neu“, damit dieselben Auswertungen (auswerten_leit.py, auswerten_leser.py) beide Zählweisen rechnen.

  python neu_zaehlweise.py <ein.jsonl> <aus.jsonl>
"""
import json
import sys

ein, aus = sys.argv[1:3]
n = 0
with open(aus, 'w', encoding='utf8', newline='\n') as f:
    for z in open(ein, encoding='utf8'):
        if not z.strip():
            continue
        d = json.loads(z)
        neu = d.pop('neu', None)
        if neu:
            d.update(neu)
            n += 1
        f.write(json.dumps(d, ensure_ascii=False) + '\n')
print('umgestellt', n)
