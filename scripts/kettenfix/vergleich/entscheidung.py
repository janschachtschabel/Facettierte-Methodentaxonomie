"""Vergleicht die Kettenwahl zweier Stundenleser nach der Entscheidungsregel des Messplans (nur Standardbibliothek).

  python scripts/kettenfix/vergleich/entscheidung.py <bezug-plaene.jsonl> <kandidat-plaene.jsonl>
      [--ziel=leichter|besser] [--marge=3,echt=5] [--herkunft=<faelle.jsonl>] [--gold=<datei>,<datei>]

Die Pläne kommen aus plaene.mts (FMT_STUNDENLESER_SIM=vorhersagen-<variante>.jsonl). Ausgewertet wird getrennt nach
echten Fällen (w, p, f: WLO), geschriebenen Fällen (q, s) und seltenen Fällen (s). Der 95-%-Bereich ist ein gepaarter
Bootstrap; mit --herkunft (Zeilen mit `fall` und `herkunft`) werden ganze Vorlagen gezogen statt einzelner Fälle.

--marge: erlaubter Rückstand in Prozentpunkten, zuerst für alle Gruppen, danach Ausnahmen je Gruppe.
leichter: Die untere Grenze muss in jeder Gruppe über minus Marge liegen. besser: Der Vorsprung insgesamt muss gesichert
sein, und keine Gruppe darf gesichert um mehr als die Marge zurückfallen.
"""
import json
import os
import random
import sys

GRUPPEN = {'echt': 'wpf', 'geschrieben': 'qs', 'selten': 's'}


def treffer(plaene, gold):
    """Fall → passende Kette gewählt; Fälle ohne Gold oder ohne passende Kette zählen nicht."""
    return {f: k == gold[f]['beste'] or k in gold[f]['auch_gut']
            for f, k in plaene.items() if f in gold and not gold[f].get('passt_keine')}


def abstand(kandidat, bezug, herkunft=None, laeufe=5000):
    """Unterschied in Prozentpunkten (Kandidat minus Bezug) mit gepaartem 95-%-Bereich."""
    if set(kandidat) != set(bezug):
        raise ValueError(f'verschiedene Fälle: {len(set(kandidat) ^ set(bezug))} nur auf einer Seite')
    bloecke = {}
    for f in sorted(kandidat):
        b = bloecke.setdefault((herkunft or {}).get(f, f), [0, 0])
        b[0] += int(kandidat[f]) - int(bezug[f])
        b[1] += 1
    bloecke = list(bloecke.values())
    prozent = lambda zug: 100 * sum(d for d, _ in zug) / sum(n for _, n in zug)
    zufall = random.Random(42)
    werte = sorted(prozent(zufall.choices(bloecke, k=len(bloecke))) for _ in range(laeufe))
    return prozent(bloecke), werte[int(0.025 * laeufe)], werte[int(0.975 * laeufe) - 1]


def gruppen(faelle):
    g = {'gesamt': list(faelle), **{n: [f for f in faelle if f[0] in s] for n, s in GRUPPEN.items()}}
    return {n: fs for n, fs in g.items() if fs}


def margen(text):
    allgemein, *ausnahmen = text.split(',')
    m = {'': float(allgemein), **{n: float(w) for n, w in (a.split('=') for a in ausnahmen)}}
    if unbekannt := set(m) - {'', 'gesamt', *GRUPPEN}:
        raise ValueError(f'unbekannte Gruppe: {", ".join(sorted(unbekannt))}')
    return m


def urteil(abstaende, marge, ziel='leichter'):
    grenze = {n: -marge.get(n, marge['']) for n in abstaende}
    zurueck = [n for n, (_, _, hoch) in abstaende.items() if hoch < grenze[n]]
    if zurueck:
        return f"gbert-large bleibt: {', '.join(zurueck)}"
    if ziel == 'besser':
        return 'besseres Modell übernehmen' if abstaende['gesamt'][1] > 0 else 'Vorsprung nicht gesichert'
    offen = [n for n, (_, tief, _) in abstaende.items() if tief < grenze[n]]
    return f"nicht entscheidbar: {', '.join(offen)}" if offen else 'leichteres Modell übernehmen'


def zeilen(datei):
    with open(datei, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def main(argv):
    opt = dict(a[2:].split('=', 1) for a in argv if a.startswith('--'))
    bezug, kandidat = [a for a in argv if not a.startswith('--')]
    ziel, marge = opt.get('ziel', 'leichter'), margen(opt.get('marge', '3'))
    if ziel not in ('leichter', 'besser'):
        raise SystemExit('--ziel: leichter oder besser')
    basis = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'evaluation', 'kettenfix')
    dateien = opt['gold'].split(',') if 'gold' in opt else [os.path.join(basis, p) for p in ('ketten-gold.jsonl', 'synth/ketten-gold.jsonl')]
    gold = {d['fall']: d for datei in dateien for d in zeilen(datei)}
    herkunft = {d['fall']: d['herkunft'] for d in zeilen(opt['herkunft'])} if 'herkunft' in opt else None
    b, k = (treffer({d['fall']: d['kette'] for d in zeilen(p)}, gold) for p in (bezug, kandidat))
    ergebnis = {}
    for name, faelle in gruppen(sorted(b)).items():
        kt, bt = {f: k[f] for f in faelle if f in k}, {f: b[f] for f in faelle}
        ergebnis[name] = d, tief, hoch = abstand(kt, bt, herkunft)
        print(f'{name:12} n = {len(bt):4}  Bezug {100 * sum(bt.values()) / len(bt):.1f} %  Kandidat {100 * sum(kt.values()) / len(kt):.1f} %'
              f'  Abstand {d:+.1f} ({tief:+.1f} bis {hoch:+.1f})')
    print(urteil(ergebnis, marge, ziel))


if __name__ == '__main__':
    main(sys.argv[1:])
