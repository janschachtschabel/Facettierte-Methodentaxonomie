"""Eingriff in die App: Felder bauen, Läufe starten, auswerten (Gegenstück zu zusammenhang.py).

  python scripts/einfluss/eingriff.py <paket> <ausgabe.json> [--ablage=/tmp/einfluss-eingriff] [--tabellen=/tmp/faire-tabellen]

470 echte WLO-Pläne (w, p, f) mit allen bekannten Feldern: Zielart, Lernhandlung und Stundenmerkmale (Haiku), die übrigen aus dem
Parameter-Gold (Fable). Kettenmodell und Wertetabelle kennen die geprüften Fälle nicht (messen.py). Dazu die 40 Szenarien des
Methoden-Golds, für die Parameter vorliegen, mit fester Gold-Kette: ändert sich die Quote akzeptabler Methoden?
Die Zwischendateien enthalten Szenariotexte und bleiben außerhalb des Repos.
"""
import collections
import json
import os
import random
import subprocess
import sys

import daten

sys.path.insert(0, os.path.join(daten.WURZEL, 'scripts', 'kettenfix', 'vergleich'))
import messen  # noqa: E402

GELESEN = daten.GRUPPEN['ziel'] + daten.GRUPPEN['verlauf']
# Steuerfelder und Freitext sind keine Parameter; nachweis heißt im Planer anders und wirkt nur auf Hinweise.
OHNE = {'text', 'variante', 'bevorzugt', 'thema', 'einheit', 'modus', 'zieltyp', 'handlung2', 'nachweis'}
MIN_FAELLE, SEED = 20, 20261225


def felder(labels, gold):
    f = {k: v[0] for k, v in gold.items() if k not in OHNE and v and v[0] not in (None, [], '')}
    f.update({p: labels[p] for p in GELESEN if labels.get(p)})
    return f


def mit_tausch(faelle):
    """Ergänzt je Feld den Wert eines zufälligen anderen Falls, der sich vom eigenen unterscheidet."""
    zufall, vorrat = random.Random(SEED), collections.defaultdict(list)
    for d in faelle:
        for k, v in d['felder'].items():
            vorrat[k].append(v)
    for d in faelle:
        d['tausch'] = {k: zufall.choice(andere) for k, v in d['felder'].items() if (andere := [w for w in vorrat[k] if w != v])}
    return faelle


def geaendert(alt, neu):
    """Anteil der Schritte des Ausgangsplans, die jetzt eine andere oder keine Methode haben."""
    return sum(neu.get(s) != m for s, m in alt.items()) / len(alt) if alt else 0.0


def bereich(werte, laeufe=2000):
    zufall = random.Random(SEED)
    m = sorted(sum(zufall.choices(werte, k=len(werte))) / len(werte) for _ in range(laeufe))
    return {'wert': round(sum(werte) / len(werte), 4), 'tief': round(m[int(0.025 * laeufe)], 4), 'hoch': round(m[int(0.975 * laeufe) - 1], 4)}


def auswerten(laeufe, ok):
    """Feld → Art → Kennzahlen; ok: Fall → passende Ketten."""
    start = {d['fall']: d for d in laeufe if d['feld'] is None}
    gruppe = collections.defaultdict(list)
    for d in laeufe:
        if d['feld']:
            gruppe[d['feld'], d['art']].append(d)
    aus = {}
    for (feld, art), ds in sorted(gruppe.items()):
        if len(ds) < MIN_FAELLE:
            continue
        s = [start[d['fall']] for d in ds]
        aus.setdefault(feld, {'faelle': len(ds)})[art] = {
            'andere_kette': bereich([float(d['kette'] != a['kette']) for d, a in zip(ds, s)]),
            'andere_methoden': bereich([geaendert(a['methoden'], d['methoden']) if d['kette'] == a['kette'] else 1.0 for d, a in zip(ds, s)]),
            'andere_methoden_feste_kette': bereich([geaendert(a['methoden'], d['methodenFest']) for d, a in zip(ds, s)]),
            'passende_kette_differenz': bereich([float(d['kette'] in ok[d['fall']]) - float(a['kette'] in ok[d['fall']]) for d, a in zip(ds, s)]),
        }
    return aus


def goldschritte(laeufe, gold):
    """Feld → Änderung der Quote akzeptabler Methoden je Szenario (Methoden-Gold)."""
    def quote(d):
        return sum(d['methoden'].get(s) in m for s, m in gold[d['fall']].items()) / len(gold[d['fall']])
    start = {d['fall']: quote(d) for d in laeufe if d['feld'] is None}
    gruppe = collections.defaultdict(list)
    for d in laeufe:
        if d['feld']:
            gruppe[d['feld'], d['art']].append(quote(d) - start[d['fall']])
    aus = {'ausgang': round(sum(start.values()) / len(start), 4), 'szenarien': len(start), 'felder': {}}
    for (feld, art), w in sorted(gruppe.items()):
        if len(w) >= MIN_FAELLE:
            aus['felder'].setdefault(feld, {'szenarien': len(w)})[art] = bereich(w)
    return aus


def main():
    opt = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    paket, ziel = [os.path.abspath(a) for a in sys.argv[1:] if not a.startswith('--')]
    ablage = opt.get('ablage', '/tmp/einfluss-eingriff')
    os.makedirs(ablage, exist_ok=True)
    ort = lambda n: os.path.join(ablage, n)

    def schreibe(name, zeilen):
        with open(ort(name), 'w', encoding='utf8') as f:
            f.writelines(json.dumps(z, ensure_ascii=False) + '\n' for z in zeilen)

    ev = os.path.join(daten.WURZEL, 'evaluation')
    labels = {d['fall']: d for d in daten.zeilen(paket, 'daten.jsonl')}
    gold = {d['fall']: d['p'] for d in daten.zeilen(ev, 'kettenfix', 'parameter-gold.jsonl')}
    messen.warte([messen.laufe(*messen.TSX, 'scripts/kettenfix/texte.mts', ort('texte.jsonl'))])
    echt = mit_tausch([{'fall': f, 'felder': felder(labels[f]['labels'], gold.get(f, {}))} for f in sorted(labels) if f[0] in 'wpf'])
    with open(os.path.join(ev, 'method-selection', 'gold', 'method-gold-60-v1.0.json'), encoding='utf8') as f:
        mg = {f"q-{int(c['scenarioId'][5:])}": c for c in json.load(f)['cases'] if c['scenarioId'].startswith('Q300-')}
    mg = {f: c for f, c in mg.items() if f in labels}
    mgold = mit_tausch([{'fall': f, 'kette': c['goldChain'], 'felder': felder(labels[f]['labels'], gold.get(f, {}))} for f, c in sorted(mg.items())])
    tab = messen.tabellen(opt.get('tabellen', '/tmp/faire-tabellen'))
    teile = [('pf1', 'pf', [d for d in echt if d['fall'][0] in 'pf'][::2]), ('pf2', 'pf', [d for d in echt if d['fall'][0] in 'pf'][1::2]),
             ('w', 'w', [d for d in echt if d['fall'][0] == 'w']), ('mg', 's2', mgold)]
    for n, _, ds in teile:
        schreibe(f'felder-{n}.jsonl', ds)
    aus = {'stand': '2026-12-25', 'seed': SEED, 'min_faelle': MIN_FAELLE, 'pruefsummen': daten.pruefsummen(os.path.join(paket, 'daten.jsonl')),
           'repo': subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=daten.WURZEL, capture_output=True, text=True).stdout.strip()}
    for text in ('mit', 'ohne'):
        messen.warte([messen.laufe(*messen.TSX, 'scripts/einfluss/eingriff.mts', ort(f'felder-{n}.jsonl'), ort('texte.jsonl'), ort(f'lauf-{n}-{text}.jsonl'), text,
                                   FMT_KETTENMODELL=tab[g][0], FMT_KETTENWERTE=tab[g][1]) for n, g, _ in teile])
        laeufe = [d for n, *_ in teile[:3] for d in daten.zeilen(ort(f'lauf-{n}-{text}.jsonl'))]
        ok = {f: set(labels[f]['kette_ok']) | {labels[f]['labels']['kette']} for f in {d['fall'] for d in laeufe}}
        start = [d for d in laeufe if d['feld'] is None]
        aus[f'{text}_text'] = {'faelle': len(start), 'passende_kette': round(sum(d['kette'] in ok[d['fall']] for d in start) / len(start), 4), 'felder': auswerten(laeufe, ok)}
        schritte = {f: {s['stepId']: {s['gold_primary_method'], *s['gold_acceptable_methods']} for s in c['steps']} for f, c in mg.items()}
        aus[f'{text}_text']['methoden_gold'] = goldschritte(daten.zeilen(ort(f'lauf-mg-{text}.jsonl')), schritte)
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main()
