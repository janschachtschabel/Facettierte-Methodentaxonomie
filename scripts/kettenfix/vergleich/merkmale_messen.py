"""Wie gut liest ein Stundenleser die neun Planungsmerkmale, und was heißt das für die Kettenwahl nur aus Merkmalen?

  python scripts/kettenfix/vergleich/merkmale_messen.py <vorhersagen.jsonl> [<weitere Seeds> …] [--ablaeufe=<Ordner>]

Maßstab je Merkmal: der gemeinsame Wert zweier unabhängiger Sonnet-Lesungen (llm/neun-merkmale-sonnet-zweifach.jsonl), nach
Grundlage getrennt (2 = im Text genannt, 1 = erschlossen, 0 = nur vermutet; bei zwei Lesungen zählt die kleinere).
Kettenwahl: Gewichtstabelle ohne die geprüfte Gruppe gelernt, gegen das Gold-Etikett der Kette (`beste` oder `auch_gut`).
--ablaeufe nennt den Ordner mit ablaeufe-stellen.jsonl und wlo-stellen.jsonl (Etiketten ohne Texte, nicht im Repo); dann wird
auch die daran mitgelernte Tabelle gemessen. Mehrere Vorhersagen sind Seeds eines Modells und werden gemittelt.
"""
import json
import os
import sys

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
E = os.path.join(WURZEL, 'evaluation', 'kettenfix')
FELDER = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf', 'zielart', 'handlung']
KURZ = {'stundenprodukt': 'produkt', 'stundenfunktion': 'funktion', 'sozialform': 'organisation'}
# Gewicht je Fall: blind beurteilte Gold-Fälle, echte WLO-Fälle, synthetische Abläufe.
GEWICHT = {'gold': 20.0, 'wlo': 3.0, 'ablauf': 1.0}


def lies(*pfad):
    with open(os.path.join(*pfad), encoding='utf8') as f:
        return {d['fall']: d for d in map(json.loads, f)}


def hart(merkmale):
    """Feste Werte: {feld: wert} zu Tabellenmerkmalen."""
    return {f'{k}={v}': 1.0 for k, v in merkmale.items() if k in FELDER and v}


def weich(vorhersage):
    """Alle genannten Werte je Merkmal mit ihrer Wahrscheinlichkeit (wie werteKette mit merkmalsverteilung)."""
    return {f'{k}={w}': p for k in FELDER for w, p in vorhersage[k]['top3']}


def zusammen(m, m2):
    """Zwei Lesungen zählen je zur Hälfte."""
    o = {}
    for lesung in (m, m2):
        for k in FELDER:
            o[f'{k}={lesung[k][0]}'] = o.get(f'{k}={lesung[k][0]}', 0) + 0.5
    return o


def treffer_je_grundlage(lesungen, vorhersagen, feld, faelle):
    """{grundlage oder 'alle': (Anteil gleich, Fälle)} über Fälle, in denen beide Lesungen denselben Wert nennen."""
    zahl = {}
    for f in faelle:
        (a, ga), (b, gb) = lesungen[f]['m'][feld], lesungen[f]['m2'][feld]
        if a != b:
            continue
        gleich = sum(v[f][feld]['wert'] == a for v in vorhersagen) / len(vorhersagen)
        for g in ('alle', min(ga, gb)):
            s, n = zahl.get(g, (0, 0))
            zahl[g] = (s + gleich, n + 1)
    return {g: (s / n, n) for g, (s, n) in zahl.items()}


def gruppe(fall):
    return 's' if fall[0] == 's' else 'w' if fall[0] == 'w' else 'pf'


def lerne(faelle):
    # Erst hier: Die Tests und die Auswertung je Merkmal laufen auch ohne scikit-learn (CI).
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    dv = DictVectorizer()
    x = dv.fit_transform([hart(d['m']) for d in faelle])
    return dv, LogisticRegression(C=1, max_iter=1000, tol=1e-3).fit(x, [d['kette'] for d in faelle], sample_weight=[d['gewicht'] for d in faelle])


def gold_faelle():
    gold = {**lies(E, 'ketten-gold.jsonl'), **lies(E, 'synth', 'ketten-gold.jsonl')}
    ziel = {**lies(E, 'llm', 'zielart-handlung-haiku.jsonl'), **lies(E, 'synth', 'zielart-handlung-haiku.jsonl')}
    werte = lies(E, 'llm', 'neue-merkmale-v2-haiku.jsonl')
    gegenstand = lies(WURZEL, 'evaluation', 'arbeitsgegenstand-v3', 'szenarien-haiku.jsonl')
    out = {}
    for f, g in sorted(gold.items()):
        if g['passt_keine'] or f not in werte:
            continue
        m = {k: werte[f].get(KURZ.get(k, k)) for k in FELDER[:7]}
        m['arbeitsgegenstand'] = gegenstand.get(f, m)['arbeitsgegenstand']
        z = ziel.get(f, {})
        m['zielart'], m['handlung'] = z.get('zielart'), next(iter(z.get('handlung') or []), None)
        out[f] = {'m': m, 'kette': g['beste'], 'ok': {g['beste'], *g['auch_gut']}, 'gewicht': GEWICHT['gold']}
    return out


def ablauf_faelle(ordner):
    out = []
    for datei, art in (('ablaeufe-stellen.jsonl', 'ablauf'), ('wlo-stellen.jsonl', 'wlo')):
        for d in lies(ordner, datei).values():
            if d['merkmale'].get('kette') and d.get('im_training', True):
                out.append({'m': d['merkmale'], 'kette': d['merkmale']['kette'], 'gewicht': GEWICHT[art]})
    return out


def prozent(t):
    teil = lambda x: f'{100 * sum(x) / len(x):.1f}'
    return ' / '.join((teil([v for f, v in t.items() if f[0] != 's']), teil([v for f, v in t.items() if f[0] == 's']), teil(list(t.values()))))


def main():
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    vorhersagen = [lies(a) for a in sys.argv[1:] if not a.startswith('--')]
    lesungen = lies(E, 'llm', 'neun-merkmale-sonnet-zweifach.jsonl')
    print('Gleicher Wert wie beide Sonnet-Lesungen in % (Fälle), nach Grundlage 2 / 1 / 0')
    for name, drin in (('WLO', lambda f: f[0] != 's'), ('geschrieben', lambda f: f[0] == 's')):
        for k in FELDER:
            t = treffer_je_grundlage(lesungen, vorhersagen, k, [f for f in lesungen if drin(f)])
            print(f'  {name:12}{k:18}' + '  '.join(f'{g}: {100 * t[g][0]:.0f} ({t[g][1]})' for g in ('alle', 2, 1, 0) if g in t))
    gold = gold_faelle()
    test = [f for f in gold if f in lesungen]
    tabellen = {'nur Gold-Fälle (heutige Tabelle)': []}
    if 'ablaeufe' in schalter:
        tabellen['dazu Abläufe und WLO'] = ablauf_faelle(schalter['ablaeufe'])
    print('Passende Kette nur aus Merkmalen in % (WLO / geschrieben / alle)')
    for name, dazu in tabellen.items():
        t = {}
        for g in ('pf', 'w', 's'):
            faelle = [f for f in test if gruppe(f) == g]
            aus = set(faelle) if g == 's' else {f for f in gold if gruppe(f) == g}
            # Allein zählt jeder Gold-Fall einfach (wie trainiere_werte.py); neben den vielen Abläufen wiegt er mehr.
            dv, m = lerne([{**d, 'gewicht': d['gewicht'] if dazu else 1.0} for f, d in gold.items() if f not in aus] + dazu)
            leser = {
                'Haiku': [hart(gold[f]['m']) for f in faelle],
                'Sonnet, erste Lesung': [hart({k: lesungen[f]['m'][k][0] for k in FELDER}) for f in faelle],
                'Sonnet, beide Lesungen': [zusammen(lesungen[f]['m'], lesungen[f]['m2']) for f in faelle],
                **{f'Modell {i}': [weich(v[f]) for f in faelle] for i, v in enumerate(vorhersagen)},
            }
            for wer, x in leser.items():
                for f, k in zip(faelle, m.predict(dv.transform(x))):
                    ziel = t.setdefault('Modell' if wer.startswith('Modell') else wer, {})
                    ziel[f] = ziel.get(f, 0) + (k in gold[f]['ok']) / (len(vorhersagen) if wer.startswith('Modell') else 1)
        print(f'  {name}')
        for wer, x in t.items():
            print(f'    {wer:26}{prozent(x)}')


if __name__ == '__main__':
    main()
