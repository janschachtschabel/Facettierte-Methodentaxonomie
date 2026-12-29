"""Kette an den zurückgehaltenen Abläufen ohne Sprachmodell: ausgelieferte gegen neue Tabelle (evaluation/elementwahl/PLAN.md, Regel 2).

  python scripts/kettenfix/vergleich/zurueckgehalten_kette.py <vorhersagen.jsonl> <etiketten.jsonl> <alt.json> <neu.jsonl|neu.json> <ergebnis.json>
      [--elemente-alt=<gewichte.json>] [--elemente-neu=<gewichte.json>] [--profile=<elementmerkmale.json>] [--koepfe=kern]

vorhersagen.jsonl: je Fall {"fall", <Kopf>: {"wert", "p", "top3": [[wert, p], …]}, …} vom Stundenleser (alle Köpfe, wie der Server sie
weitergibt). etiketten.jsonl: je Fall {"fall", "labels": {"kette": …}} oder {"fall", "kette": …}, wahlweise "kette_ok" (Liste). alt.json
und neu.json sind Tabellen im Format von data/kettenwerte.json. Gerechnet wird wie rangNachWerten in packages/fmt-core/src/kettenwerte.ts:
Achse plus Gewicht je „kopf=wert“ mal Wahrscheinlichkeit, ab drei gelesenen Stundenmerkmalen. Geschrieben werden nur Zahlen.
Nur Standardbibliothek.

--elemente-alt/--elemente-neu: Elementteil zur jeweiligen Tabelle ({merkmal: [Passung, Widerspruch]} oder data/elementgewichte.json mit
arten.kette), gerechnet wie elementteil in packages/fmt-core/src/elementgewichte.ts und zur Summe der Tabelle addiert (wie Zusatz in
rangNachWerten). Profile der Ketten aus data/elementmerkmale.json (kette:<id>). --koepfe=kern: nur die neun Kernköpfe lesen (lückenfest).
"""
import json
import os
import random
import sys

STUNDENMERKMALE = ('ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf')
KERN = (*STUNDENMERKMALE, 'zielart', 'handlung')
WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
# Wie NAME, WERT und OHNE in packages/fmt-core/src/elementgewichte.ts.
NAME = {'interaktion': 'wer-mit-wem', 'affektives-ziel': 'begleitziel', 'differenzierung': 'differenzierungsart'}
WERT = {'selbststaendigkeit': {'mittel': 'geuebt', 'hoch': 'geuebt'}, 'gruppenbildung': {'leistung-tempo': 'nach-stand', 'interesse': 'nach-interesse'},
        'differenzierungsart': {'individuell': 'lernweg', 'keine': 'nichts'}}
OHNE = 'keine-angabe'


def zeilen(pfad):
    with open(pfad, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def merkmale(v, koepfe=None):
    return {f'{k}={w}': p for k, x in v.items() if isinstance(x, dict) and 'top3' in x and (koepfe is None or k in koepfe) for w, p in x['top3']}


def stundenwerte(m):
    """{Merkmal am Element: {Wert: Gewicht}} aus {„kopf=wert“: p}, wie stundenwerte in elementgewichte.ts."""
    o = {}
    for x, g in m.items():
        feld, wert = x.split('=', 1)
        if not wert or wert == OHNE or g <= 0:
            continue
        name = NAME.get(feld, feld)
        wert = WERT.get(name, {}).get(wert, wert)
        o.setdefault(name, {})
        o[name][wert] = o[name].get(wert, 0.0) + g
    return o


def passung(werte, element):
    """(Passung, Widerspruch) wie passung in elementgewichte.ts: Kern 1, möglich 0,5; Widerspruch, wo das Element sich festlegt oder den Wert ausschließt."""
    kern = {w for w in element if w[0] not in '+-'}
    moeglich = {w[1:] for w in element if w[0] == '+'}
    gegen = {w[1:] for w in element if w[0] == '-'}
    teiler = max(1.0, sum(werte.values()))
    p = w = 0.0
    for wert, g in werte.items():
        if wert in kern:
            p += g
        elif wert in moeglich:
            p += 0.5 * g
        elif kern or wert in gegen:
            w += g
    return p / teiler, w / teiler


def elementteil(gewichte, profil, stunde):
    if not profil:
        return 0.0
    s = 0.0
    for merkmal, (gp, gw) in gewichte.items():
        am, werte = profil.get(merkmal), stunde.get(merkmal)
        if am and werte:
            p, w = passung(werte, am)
            s += gp * p + gw * w
    return s


def wahl(tab, m, elemente=None, profile=None):
    z = list(tab['achsen'])
    for name, p in m.items():
        g = tab['gewichte'].get(name)
        if g:
            z = [a + p * b for a, b in zip(z, g)]
    if elemente:
        sw = stundenwerte(m)
        z = [a + elementteil(elemente, (profile or {}).get(k), sw) for a, k in zip(z, tab['ketten'])]
    return tab['ketten'][max(range(len(z)), key=z.__getitem__)]


def elementgewichte(pfad):
    with open(pfad, encoding='utf8') as f:
        d = json.load(f)
    return d['arten']['kette'] if 'arten' in d else d


def kettenprofile(pfad):
    with open(pfad, encoding='utf8') as f:
        d = json.load(f)
    return {k.removeprefix('kette:'): p for k, p in d['elemente'].items() if k.startswith('kette:')}


def bereich(d, runden=4000):
    r = random.Random(42)
    b = sorted(sum(r.choice(d) for _ in d) / len(d) for _ in range(runden))
    return [round(100 * sum(d) / len(d), 2), round(100 * b[int(0.025 * runden)], 2), round(100 * b[int(0.975 * runden)], 2)]


def main(vorhersagen, etiketten, alt, neu, ziel, elemente_alt=None, elemente_neu=None, profile=None, koepfe=None):
    tab = {n: json.load(open(p, encoding='utf8')) for n, p in (('heute', alt), ('neu', neu))}
    el = {'heute': elementgewichte(elemente_alt) if elemente_alt else None, 'neu': elementgewichte(elemente_neu) if elemente_neu else None}
    prof = kettenprofile(profile or os.path.join(WURZEL, 'data', 'elementmerkmale.json')) if any(el.values()) else {}
    nur = KERN if koepfe == 'kern' else None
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
        m = merkmale(v, nur)
        for n in treffer:
            treffer[n].append(int(wahl(tab[n], m, el[n], prof) in gold[v['fall']]))
    d = [a - b for a, b in zip(treffer['neu'], treffer['heute'])]
    erg = {'faelle': len(d), 'koepfe': 'kern' if nur else 'alle', 'elementteil': {n: bool(x) for n, x in el.items()}, 'zu_wenig_merkmale': zu_wenig, 'heute': bereich(treffer['heute']), 'neu': bereich(treffer['neu']),
           'neu_gegen_heute': bereich(d), 'anders': sum(1 for x in d if x)}
    print(json.dumps(erg, ensure_ascii=False))
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    schalter = {a[2:].split('=', 1)[0].replace('-', '_'): a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--')}
    argv = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(argv) != 5 or not set(schalter) <= {'elemente_alt', 'elemente_neu', 'profile', 'koepfe'}:
        sys.exit(__doc__)
    main(*argv, **schalter)
