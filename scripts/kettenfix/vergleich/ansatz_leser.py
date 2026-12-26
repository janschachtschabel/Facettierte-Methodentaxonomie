"""Wer erkennt den didaktischen Ansatz einer Eingabe? GeistBERT, Haiku, Sonnet und die Mischung an 400 WLO-Fällen, Maßstab Opus.

  python scripts/kettenfix/vergleich/ansatz_leser.py <Ordner der Kettenlesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <Ordner der Ansatzlesungen> <GeistBERT-Vorhersagen der dev-Fälle> <ergebnis.json>

Messplan docs/superpowers/plans/2026-12-26-didaktische-ansaetze.md. Zwei Teile: das zwölfwertige Ansatzfeld (Maßstab FO.jsonl) und die Ansatzfamilie (Maßstab
A.jsonl), direkt gelesen oder über die neun Merkmale und das Ansatzfeld gewählt. Die Gewichte dafür lernt eine logistische Regression an den übrigen Fällen.
"""
import json
import os
import sys

from ansatz_messen import ansatzfaelle, stimmt, treffer_unter, wahlen
from merkmale_messen import FELDER, lies
from parameter_messen import bereich, lade, zeile


def feld(d):
    """Werte des Ansatzfelds aus einer Lesung (m) oder einer GeistBERT-Vorhersage (werte ab 0,5)."""
    if 'm' in d:
        return list((d['m'].get('ansatz') or [[]])[0])
    return list(d['ansatz']['werte'])


def merkmalszeile(d, felder):
    """Tabellenmerkmale einer Lesung (feste Werte) oder einer Vorhersage (mit Wahrscheinlichkeit)."""
    if 'm' in d:
        return zeile({'m': {k: v[0] if isinstance(v[0], list) else [v[0]] for k, v in d['m'].items() if v}}, felder)
    return {f'{k}={w}': p for k in felder if k in d for w, p in d[k]['top3']}


def haelftig(a, b):
    return {k: (a.get(k, 0) + b.get(k, 0)) / 2 for k in {**a, **b}}


def main(ordner, sechs, sieben, ansatzordner, geistbert, ziel):
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    a, fo, fh = (lies(ansatzordner, f'{x}.jsonl') for x in ('A', 'FO', 'FH'))
    direkt = {'Sonnet': lies(ansatzordner, 'AS.jsonl'), 'Haiku': lies(ansatzordner, 'AH.jsonl')}
    gb, sonnet6 = lies(geistbert), lies(sechs)
    dev = sorted(set(fo) & set(fh) & set(a) & set(gb) & set(sonnet6))
    erg = {'faelle': len(dev), 'ansatzfeld': {}, 'familie_direkt': {}, 'familie_ueber_merkmale': {}}

    def feldwert(namen, wert):
        paare = [stimmt(wert(f), feld(fo[f])) for f in dev]
        erg['ansatzfeld'][namen] = {'gleich': [100 * x for x in bereich([p[0] for p in paare])], 'ein_wert_gemeinsam': [100 * x for x in bereich([p[1] for p in paare])]}
    for n, d in (('GeistBERT', gb), ('Sonnet', sonnet6), ('Haiku', fh)):
        feldwert(n, lambda f: feld(d[f]))
    # Mischung wie in der App: jeder genannte Wert des Sprachmodells zählt halb, GeistBERT halb; gewählt ab 0,5.
    for n, d in (('Sonnet und GeistBERT', sonnet6), ('Haiku und GeistBERT', fh)):
        feldwert(n, lambda f: [w for w, p in haelftig({x: 1.0 for x in feld(d[f])}, dict(gb[f]['ansatz']['top3'])).items() if p >= 0.5])
    feldwert('immer leer', lambda f: [])

    for n, d in direkt.items():
        ok = [set(wahlen(a[f])) for f in dev]
        erg['familie_direkt'][n] = {'passend': [100 * x for x in bereich([float(wahlen(d[f])[0] in o) for f, o in zip(dev, ok)])],
                                    'eine_von_zwei': [100 * x for x in bereich([float(bool(set(wahlen(d[f])) & o)) for f, o in zip(dev, ok)])]}

    felder = [*FELDER, 'ansatz']
    faelle = ansatzfaelle(lade(ordner, sechs, sieben), a)
    lern = [d for d in faelle if d['fall'] not in set(dev)]
    dv = DictVectorizer()
    m = LogisticRegression(max_iter=400, tol=1e-3).fit(dv.fit_transform([zeile(d, felder) for d in lern]), [d['kette'] for d in lern])
    neun, opus, haiku = lies(ordner, 'N.jsonl'), lies(ordner, 'D1.jsonl'), lies(ordner, 'D2.jsonl')
    beide = lambda x, y: {'m': {**x['m'], 'ansatz': y['m'].get('ansatz')}}
    lesungen = {'Opus (Merkmale bekannt)': lambda f: merkmalszeile(beide(opus[f], fo[f]), felder), 'GeistBERT': lambda f: merkmalszeile(gb[f], felder),
                'Sonnet': lambda f: merkmalszeile(beide(neun[f], sonnet6[f]), felder), 'Haiku': lambda f: merkmalszeile(beide(haiku[f], fh[f]), felder)}
    for n in ('Sonnet', 'Haiku'):
        lesungen[f'{n} und GeistBERT'] = lambda f, x=lesungen[n]: haelftig(x(f), merkmalszeile(gb[f], felder))
    for n, lies_fall in lesungen.items():
        p = [dict(zip(m.classes_, q)) for q in m.predict_proba(dv.transform([lies_fall(f) for f in dev]))]
        erg['familie_ueber_merkmale'][n] = {f'unter_{k}': [100 * x for x in bereich([treffer_unter(q, set(wahlen(a[f])), k) for q, f in zip(p, dev)])] for k in (1, 2, 3)}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(len(dev), 'Fälle')
    for teil in ('ansatzfeld', 'familie_direkt', 'familie_ueber_merkmale'):
        for n, x in erg[teil].items():
            print(f'{teil:24} {n:26}', '; '.join(f'{k} %.1f (%.1f bis %.1f)' % tuple(v) for k, v in x.items()))


if __name__ == '__main__':
    if len(sys.argv) != 7:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
