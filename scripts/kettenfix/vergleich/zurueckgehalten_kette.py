"""Kette an den zurückgehaltenen Abläufen ohne Sprachmodell: ausgelieferte gegen neue Tabelle (evaluation/elementwahl/PLAN.md, Regel 2).

  python scripts/kettenfix/vergleich/zurueckgehalten_kette.py <vorhersagen.jsonl> <etiketten.jsonl> <alt.json> <neu.jsonl|neu.json> <ergebnis.json>

vorhersagen.jsonl: je Fall {"fall", <Kopf>: {"wert", "p", "top3": [[wert, p], …]}, …} vom Stundenleser (alle Köpfe, wie der Server sie
weitergibt). etiketten.jsonl: je Fall {"fall", "labels": {"kette": …}} oder {"fall", "kette": …}, wahlweise "kette_ok" (Liste). alt.json
und neu.json sind Tabellen im Format von data/kettenwerte.json. Gerechnet wird wie rangNachWerten in packages/fmt-core/src/kettenwerte.ts:
Achse plus Gewicht je „kopf=wert“ mal Wahrscheinlichkeit, ab drei gelesenen Stundenmerkmalen. Geschrieben werden nur Zahlen.
Nur Standardbibliothek.
"""
import json
import random
import sys

STUNDENMERKMALE = ('ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf')


def zeilen(pfad):
    with open(pfad, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def merkmale(v):
    return {f'{k}={w}': p for k, x in v.items() if isinstance(x, dict) and 'top3' in x for w, p in x['top3']}


def wahl(tab, m):
    z = list(tab['achsen'])
    for name, p in m.items():
        g = tab['gewichte'].get(name)
        if g:
            z = [a + p * b for a, b in zip(z, g)]
    return tab['ketten'][max(range(len(z)), key=z.__getitem__)]


def bereich(d, runden=4000):
    r = random.Random(42)
    b = sorted(sum(r.choice(d) for _ in d) / len(d) for _ in range(runden))
    return [round(100 * sum(d) / len(d), 2), round(100 * b[int(0.025 * runden)], 2), round(100 * b[int(0.975 * runden)], 2)]


def main(vorhersagen, etiketten, alt, neu, ziel):
    tab = {n: json.load(open(p, encoding='utf8')) for n, p in (('heute', alt), ('neu', neu))}
    gold = {}
    for d in zeilen(etiketten):
        k = (d.get('labels') or {}).get('kette') or d.get('kette')
        if k:
            gold[d['fall']] = set(d.get('kette_ok') or [k])
    treffer = {'heute': [], 'neu': []}
    zu_wenig = 0
    for v in zeilen(vorhersagen):
        if v['fall'] not in gold:
            continue
        if sum(k in v for k in STUNDENMERKMALE) < 3:
            zu_wenig += 1
            continue
        m = merkmale(v)
        for n in treffer:
            treffer[n].append(int(wahl(tab[n], m) in gold[v['fall']]))
    d = [a - b for a, b in zip(treffer['neu'], treffer['heute'])]
    erg = {'faelle': len(d), 'zu_wenig_merkmale': zu_wenig, 'heute': bereich(treffer['heute']), 'neu': bereich(treffer['neu']),
           'neu_gegen_heute': bereich(d), 'anders': sum(1 for x in d if x)}
    print(json.dumps(erg, ensure_ascii=False))
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    main(*sys.argv[1:])
