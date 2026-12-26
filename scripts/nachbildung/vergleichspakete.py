"""Pakete für das Urteil „grob derselbe Unterricht?“: python scripts/nachbildung/vergleichspakete.py <pläne.jsonl> <ordner> [anzahl=100] [frühere-pläne.jsonl]

Drei Pläne je Fall in zufälliger Reihenfolge: App, App mit vorgegebener Kette, Plan eines fremden Falls. Mit früheren Plänen kommt deren App-Plan
als vierter dazu, damit derselbe Durchgang beide Stände beurteilt. Der Schlüssel liegt in schluessel.json.
"""
import json
import os
import random
import sys

from pakete import WURZEL, wlo_faelle

plaene, ziel = sys.argv[1:3]
anzahl = int(sys.argv[3]) if len(sys.argv) > 3 else 100
os.makedirs(ziel, exist_ok=True)
with open(os.path.join(WURZEL, 'dist-data/catalog.bundle.json'), encoding='utf8') as f:
    buendel = json.load(f)
methode = {b['kennung']: b for b in buendel['bausteine']}
schritt = {s['id']: s['label'] for k in buendel['ketten'] for s in k['schritte']}
with open(plaene, encoding='utf8') as f:
    plan = {d['fall']: d for d in map(json.loads, f)}
frueher = {}
if len(sys.argv) > 4:
    with open(sys.argv[4], encoding='utf8') as f:
        frueher = {d['fall']: d for d in map(json.loads, f)}
echt = wlo_faelle()
zufall = random.Random(42)
faelle = zufall.sample(sorted(f for f in plan if plan[f]['kette']['schritte']), anzahl)
fremd = zufall.sample(sorted(set(plan) - set(faelle)), anzahl)


def zeig(p):
    return [f"{schritt[s]} ({m} min): {methode[k]['name']} – {methode[k].get('kurzbeschreibung', '')[:160]}" for s, k, m, _ in p['schritte']]


zeilen, schluessel = [], {}
for f, g in zip(faelle, fremd):
    arten = {'app': plan[f]['app'], 'kette': plan[f]['kette'], 'fremd': plan[g]['app'], **({'app_alt': frueher[f]['app']} if frueher else {})}
    folge = list(arten)
    zufall.shuffle(folge)
    schluessel[f] = dict(zip('ABCD', folge))
    x = echt[f]
    zeilen.append({'fall': f, 'anfrage': {k: x['eingabe'].get(k) for k in ('fach', 'stufe', 'thema', 'ziele') if x['eingabe'].get(k)},
                   'echt': [' | '.join(str(p[k]) + (' min' if k == 'minuten' else '') for k in ('name', 'minuten', 'sozialform', 'methode', 'lernhandlung') if p.get(k)) for p in x['referenz']['phasen']],
                   **{b: zeig(arten[a]) for b, a in schluessel[f].items()}})
for i in range(5):
    with open(os.path.join(ziel, f'vergleich-{i + 1}.jsonl'), 'w', encoding='utf8') as f:
        f.writelines(json.dumps(z, ensure_ascii=False) + '\n' for z in zeilen[i::5])
with open(os.path.join(ziel, 'schluessel.json'), 'w', encoding='utf8') as f:
    json.dump(schluessel, f)
