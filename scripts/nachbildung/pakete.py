"""Pakete für die Einordnung der WLO-Phasen: python scripts/nachbildung/pakete.py <ordner> (braucht dist-data)."""
import json
import os
import random
import sys

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SAETZE = {'w': 'faelle', 'p': 'pruefsatz', 'f': 'frischsatz'}


def wlo_faelle():
    faelle = {}
    for k, name in SAETZE.items():
        with open(os.path.join(WURZEL, 'apps/server/test/wlo-real', f'{name}.json'), encoding='utf8') as f:
            for x in json.load(f):
                if x['verlaufsplan']:
                    faelle[f"{k}-{x['wlo_id'][:8]}"] = x
    return faelle


def main():
    ziel = sys.argv[1]
    os.makedirs(ziel, exist_ok=True)
    with open(os.path.join(WURZEL, 'dist-data/catalog.bundle.json'), encoding='utf8') as f:
        bausteine = json.load(f)['bausteine']
    with open(os.path.join(ziel, 'methoden.txt'), 'w', encoding='utf8') as f:
        f.writelines(f"{b['kennung']}: {b['name']}\n" for b in bausteine)
    zeilen = []
    for fall, x in wlo_faelle().items():
        phasen = [{'nr': i, **{k: p.get(k) for k in ('name', 'minuten', 'sozialform', 'methode', 'lernhandlung', 'material') if p.get(k)}}
                  for i, p in enumerate(x['referenz']['phasen'], 1)]
        zeilen.append({'fall': fall, 'fach': x['eingabe'].get('fach'), 'thema': x['eingabe'].get('thema'), 'phasen': phasen})
    zufall = random.Random(42)
    zufall.shuffle(zeilen)
    pakete = [zeilen[i::8] for i in range(8)] + [zufall.sample(zeilen, 60)]
    for i, paket in enumerate(pakete, 1):
        name = f'paket-{i}.jsonl' if i < 9 else 'paket-zweit.jsonl'
        with open(os.path.join(ziel, name), 'w', encoding='utf8') as f:
            f.writelines(json.dumps(z, ensure_ascii=False) + '\n' for z in paket)
        print(name, len(paket), 'Fälle')


if __name__ == '__main__':
    main()
