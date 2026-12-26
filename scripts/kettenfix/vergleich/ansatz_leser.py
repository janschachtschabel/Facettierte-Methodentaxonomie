"""Wer erkennt den didaktischen Ansatz einer Eingabe? GeistBERT, Haiku, Sonnet und die Mischung an 400 WLO-Fällen, Maßstab Opus.

  python scripts/kettenfix/vergleich/ansatz_leser.py <Ordner der Kettenlesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <Ordner der Ansatzlesungen> <GeistBERT-Vorhersagen der dev-Fälle> <Kettentabelle ohne die dev-Fälle> <ergebnis.json>

Messplan docs/superpowers/plans/2026-12-26-didaktische-ansaetze.md. Zwei Teile: das zwölfwertige Ansatzfeld (Maßstab FO.jsonl) und die Ansatzfamilie (Maßstab
A.jsonl), direkt gelesen oder über Merkmale gewählt. Die Gewichte dafür lernt eine logistische Regression an den übrigen Fällen. „voll“ heißt: alle fünfzehn
planungsnahen Merkmale, die GeistBERT liest, und die Kette, die die Tabelle der App aus denselben Lesungen wählt.
"""
import json
import os
import sys

from ansatz_messen import ansatzfaelle, kettenfaelle, stimmt, treffer_unter, wahlen
from merkmale_messen import FELDER, lies
from parameter_messen import SECHS, bereich, lade, zeile
from verlust import rangfolge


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


def main(ordner, sechs, sieben, ansatzordner, geistbert, tabelle, ziel):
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
    feldwert('immer leer', lambda f: [])

    for n, d in direkt.items():
        ok = [set(wahlen(a[f])) for f in dev]
        erg['familie_direkt'][n] = {'passend': [100 * x for x in bereich([float(wahlen(d[f])[0] in o) for f, o in zip(dev, ok)])],
                                    'eine_von_zwei': [100 * x for x in bereich([float(bool(set(wahlen(d[f])) & o)) for f, o in zip(dev, ok)])]}

    faelle = ansatzfaelle(lade(ordner, sechs, sieben), a)
    lern = [d for d in faelle if d['fall'] not in set(dev)]
    neun, opus, haiku = lies(ordner, 'N.jsonl'), lies(ordner, 'D1.jsonl'), lies(ordner, 'D2.jsonl')
    with open(tabelle, encoding='utf8') as f:
        T = json.load(f)
    beide = lambda x, y: {'m': {**x['m'], **y['m']}}
    alle = [*FELDER, *SECHS]
    lesungen = {'Opus (Merkmale bekannt)': lambda f: merkmalszeile(beide(opus[f], fo[f]), alle), 'GeistBERT': lambda f: merkmalszeile(gb[f], alle),
                'Sonnet': lambda f: merkmalszeile(beide(neun[f], sonnet6[f]), alle), 'Haiku': lambda f: merkmalszeile(beide(haiku[f], fh[f]), alle)}
    for n in ('Sonnet', 'Haiku'):
        lesungen[f'{n} und GeistBERT'] = lambda f, x=lesungen[n]: haelftig(x(f), merkmalszeile(gb[f], alle))

    def kette(z):
        return rangfolge(T, {k: [(x.split('=', 1)[1], p) for x, p in z.items() if x.startswith(f'{k}=')] for k in FELDER})[0][0]
    for satz, felder in (('neun und Ansatzfeld', [*FELDER, 'ansatz']), ('voll', [*alle, 'ablaufkette'])):
        dv = DictVectorizer()
        m = LogisticRegression(max_iter=400, tol=1e-3).fit(dv.fit_transform([zeile(d, felder) for d in lern]), [d['kette'] for d in lern])
        for n, lies_fall in lesungen.items():
            zeilen = [lies_fall(f) for f in dev]
            zeilen = [{**{x: p for x, p in z.items() if x.split('=', 1)[0] in felder}, **({f'ablaufkette={kette(z)}': 1.0} if 'ablaufkette' in felder else {})} for z in zeilen]
            p = [dict(zip(m.classes_, q)) for q in m.predict_proba(dv.transform(zeilen))]
            varianten = {n: p}
            for llm in direkt:
                if n in (llm, f'{llm} und GeistBERT'):
                    varianten[f'{n}, dazu {llm} direkt'] = [haelftig(q, {w: 1 / len(wahlen(direkt[llm][f])) for w in wahlen(direkt[llm][f])}) for q, f in zip(p, dev)]
            if satz == 'voll' and n.startswith(('Opus', 'Haiku')):
                continue  # Diese Leser haben die übrigen fünf Merkmale nicht gelesen, der Vergleich wäre schief.
            for v, ps in varianten.items():
                erg['familie_ueber_merkmale'][f'{satz}: {v}'] = {f'unter_{k}': [100 * x for x in bereich([treffer_unter(q, set(wahlen(a[f])), k) for q, f in zip(ps, dev)])] for k in (1, 2, 3)}
    # Hilft die direkt gelesene Familie der Kettenwahl? Gewichte an den übrigen Fällen, Maßstab ist die eigene Kettenlesung von Opus.
    roh = lade(ordner, sechs, sieben)
    lernk, okk = [d for d in kettenfaelle(roh, a) if d['fall'] not in set(dev)], {d['fall']: d['ok'] for d in roh}
    familie = lambda d: {f'familie={w}': 1.0 for w in wahlen(d) if w != 'keiner'}
    erg['kette'] = {}
    for satz, felder in (('neun', FELDER), ('neun und Familie', [*FELDER, 'familie'])):
        dv = DictVectorizer()
        m = LogisticRegression(max_iter=400, tol=1e-3).fit(dv.fit_transform([zeile(d, felder) for d in lernk]), [d['kette'] for d in lernk])
        for n, llm in (('Haiku und GeistBERT', direkt['Haiku']), ('Sonnet und GeistBERT', direkt['Sonnet'])):
            zeilen = [{**{x: p for x, p in lesungen[n](f).items() if x.split('=', 1)[0] in FELDER}, **(familie(llm[f]) if 'familie' in felder else {})} for f in dev]
            erg['kette'][f'{satz}: {n}'] = [float(m.classes_[q.argmax()] in okk[f]) for q, f in zip(m.predict_proba(dv.transform(zeilen)), dev)]
    for n in ('Haiku und GeistBERT', 'Sonnet und GeistBERT'):
        ohne, mit = erg['kette'][f'neun: {n}'], erg['kette'][f'neun und Familie: {n}']
        erg['kette'][f'Gewinn: {n}'] = [y - x for x, y in zip(ohne, mit)]
    erg['kette'] = {n: {'passend': [100 * x for x in bereich(w)]} for n, w in erg['kette'].items()}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(len(dev), 'Fälle')
    for teil in ('ansatzfeld', 'familie_direkt', 'familie_ueber_merkmale', 'kette'):
        for n, x in erg[teil].items():
            print(f'{teil:24} {n:60}', '; '.join(f'{k} %.1f (%.1f bis %.1f)' % tuple(v) for k, v in x.items()))


if __name__ == '__main__':
    if len(sys.argv) != 8:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
