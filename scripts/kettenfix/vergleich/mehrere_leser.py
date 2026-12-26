"""Halten mehr Merkmale auch bei echten Lesungen? Neun, zwölf dazu oder alle, je Leser. Messplan evaluation/kettenfix/parameterlisten/MEHRERE-LESER.md.

  python scripts/kettenfix/vergleich/mehrere_leser.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <GeistBERT-Vorhersagen der dev-Fälle> <Kettentabelle ohne die dev-Fälle> <ergebnis.json> [Ordner der Ansatzlesungen]

Mit dem letzten Ordner ist der didaktische Ansatz das Ziel (A.jsonl) statt der Kette, auch zusammen mit der direkten Nennung (AH.jsonl, AS.jsonl), siehe evaluation/ansaetze/ERGEBNIS.md.

Gelernt wird an den Fällen ohne die 400 Entwicklungsfälle, geprüft an diesen. Liegen Haiku-Lesungen für Lernfälle vor (HN, HP1 bis HP3, HS6, HS7 mit mehr als
den Entwicklungsfällen), kommt die Lernart „Sonnet und Haiku“ dazu.
"""
import json
import os
import random
import sys

from ansatz_messen import ansatzfaelle, treffer_unter, wahlen
from merkmale_messen import FELDER, lies
from parameter_messen import SECHS, SIEBEN, bereich, gewinn, lade, werte, zeile
from parameterlisten import katalog
from rahmen_messen import BESTAETIGT, NOCHMAL
from verlust import rangfolge
from voller_satz import C

HAIKU = ['D2', 'HN', 'HP1', 'HP2', 'HP3', 'HS6', 'HS7']


def aus_geistbert(v, felder):
    return {f'{k}={w}': p for k in felder if k in v for w, p in v[k]['top3']}


def aus_llm(m, felder):
    o = {}
    for k in felder:
        w = (m.get(k) or [[]])[0]
        o.update({f'{k}={x}': 1.0 for x in (w if isinstance(w, list) else [w]) if x != 'keine-angabe'})
    return o


def gemeinsam(a, b):
    """Lesen beide ein Merkmal, zählt jeder zur Hälfte, sonst der eine ganz."""
    in_a, in_b = ({x.split('=', 1)[0] for x in z} for z in (a, b))
    o = {}
    for z, andere in ((a, in_b), (b, in_a)):
        for x, p in z.items():
            o[x] = o.get(x, 0) + p * (0.5 if x.split('=', 1)[0] in andere else 1.0)
    return o


def lerne(lern, c, lesbar=None):
    """lern: [(Zeile, Kette)]. Mit lesbar steht jeder Fall ein zweites Mal nur mit diesen Merkmalen da, beide mit halbem Gewicht."""
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    gewicht = [1.0] * len(lern)
    if lesbar is not None:
        lern = [*lern, *(({x: p for x, p in z.items() if x.split('=', 1)[0] in lesbar}, k) for z, k in lern)]
        gewicht = [0.5] * len(lern)
    dv = DictVectorizer()
    m = LogisticRegression(C=c, max_iter=600, tol=1e-3).fit(dv.fit_transform([z for z, _ in lern]), [k for _, k in lern], sample_weight=gewicht)
    return lambda zeilen: [dict(zip(m.classes_, p)) for p in m.predict_proba(dv.transform(zeilen))]


def staerke(faelle, felder):
    """Schrumpfung mit der höchsten Log-Wahrscheinlichkeit, fünffach nur an den Lernfällen."""
    ix = list(range(len(faelle)))
    random.Random(0).shuffle(ix)

    def guete(c):
        s = 0
        for i in range(5):
            weg = set(ix[i::5])
            p = lerne([(zeile(faelle[j], felder), faelle[j]['kette']) for j in ix if j not in weg], c)([zeile(faelle[j], felder) for j in ix[i::5]])
            s += sum(werte(faelle[j], q)[0] for j, q in zip(ix[i::5], p))
        return s
    return max(C, key=guete)


def mit_nennung(p, genannt):
    """Wie in der App: die Merkmale zur Hälfte, die genannten Ansätze teilen sich die andere."""
    return {w: p.get(w, 0) / 2 + (0.5 / len(genannt) if w in genannt else 0) for w in {**p, **dict.fromkeys(genannt)}} if genannt else p


def main(ordner, sechs, sieben, geistbert, tabelle, ziel, ansatzordner=None):
    faelle, gb = lade(ordner, sechs, sieben), lies(geistbert)
    if ansatzordner:
        faelle = ansatzfaelle(faelle, lies(ansatzordner, 'A.jsonl'))
        nennung = {'Haiku': lies(ansatzordner, 'AH.jsonl'), 'Sonnet': lies(ansatzordner, 'AS.jsonl')}
    with open(tabelle, encoding='utf8') as f:
        T = json.load(f)
    haiku = {}
    for b in HAIKU:
        if os.path.exists(os.path.join(ordner, f'{b}.jsonl')):
            for f, d in lies(ordner, f'{b}.jsonl').items():
                haiku.setdefault(f, {}).update(d['m'])
    lern, dev = [d for d in faelle if d['fall'] not in gb], [d for d in faelle if d['fall'] in gb and d['fall'] in haiku]
    voll = {f for f, m in haiku.items() if len(set(m) & set(FELDER)) >= 7}
    auch_haiku = [d for d in lern if d['fall'] in voll]
    alle = [*FELDER, *SECHS, *SIEBEN, *(x['id'] for x in katalog()['kandidaten'])]
    saetze = {'neun': FELDER, 'neun und zwölf gesetzte': [*FELDER, *BESTAETIGT, *NOCHMAL], 'alle': alle}
    lesbar = [*FELDER, *SECHS]
    leser = {'GeistBERT': lambda d, s: aus_geistbert(gb[d['fall']], s),
             'Haiku und GeistBERT': lambda d, s: gemeinsam(aus_geistbert(gb[d['fall']], s), aus_llm(haiku[d['fall']], s)),
             'Sonnet und GeistBERT': lambda d, s: gemeinsam(aus_geistbert(gb[d['fall']], s), zeile(d, s)),
             'Sonnet allein (Werte bekannt)': zeile}
    erg = {'lernfaelle': len(lern), 'davon_auch_haiku': len(auch_haiku), 'faelle': len(dev), 'C': {}, 'tabelle_der_app': {}, 'saetze': {}, 'gegen_neun': {}}
    for n, lies_fall in leser.items() if not ansatzordner else ():
        erg['tabelle_der_app'][n] = [100 * x for x in bereich([float(rangfolge(T, {k: [(x.split('=', 1)[1], p) for x, p in lies_fall(d, FELDER).items() if x.startswith(f'{k}=')] for k in FELDER})[0][0] in d['ok']) for d in dev])]
    r = {}
    for s, felder in saetze.items():
        c = erg['C'][s] = staerke(lern, felder)
        sonnet = [(zeile(d, felder), d['kette']) for d in lern]
        modelle = {'Sonnet': lerne(sonnet, c), 'Sonnet, lückenfest': lerne(sonnet, c, lesbar)}
        if auch_haiku:
            modelle['Sonnet und Haiku'] = lerne([*sonnet, *((aus_llm(haiku[d['fall']], felder), d['kette']) for d in auch_haiku)], c)
        for a, modell in modelle.items():
            for n, lies_fall in leser.items():
                ps = modell([lies_fall(d, felder) for d in dev])
                r[s, a, n] = [werte(d, p) for d, p in zip(dev, ps)]
                if ansatzordner:
                    r[s, a, f'{n}, einer von zweien'] = [(0.0, treffer_unter(p, d['ok'], 2)) for d, p in zip(dev, ps)]
                    if n.endswith(' und GeistBERT'):
                        ps = [mit_nennung(p, wahlen(nennung[n.split()[0]][d['fall']])) for d, p in zip(dev, ps)]
                        r[s, a, f'{n}, direkt genannt'] = [werte(d, p) for d, p in zip(dev, ps)]
                        r[s, a, f'{n}, direkt genannt, einer von zweien'] = [(0.0, treffer_unter(p, d['ok'], 2)) for d, p in zip(dev, ps)]
    for (s, a, n), w in r.items():
        erg['saetze'][f'{n} | gelernt an {a} | {s}'] = {'passend': [100 * x for x in bereich([y[1] for y in w])], 'log2': bereich([y[0] for y in w])}
        if s != 'neun':
            erg['gegen_neun'][f'{n} | gelernt an {a} | {s}'] = gewinn(w, r['neun', a, n])
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(len(lern), 'Lernfälle, davon auch von Haiku gelesen', len(auch_haiku), ';', len(dev), 'Prüffälle; C', erg['C'])
    for n, x in erg['tabelle_der_app'].items():
        print(f'{n:32} Tabelle der App, neun: %.1f (%.1f bis %.1f)' % tuple(x))
    for n, x in erg['saetze'].items():
        g = erg['gegen_neun'].get(n)
        print(f'{n:90} %.1f (%.1f bis %.1f) log2 %.3f' % (*x['passend'], x['log2'][0]), '' if not g else '| gegen neun %+.1f (%+.1f bis %+.1f)' % tuple(g['passend']))


if __name__ == '__main__':
    if len(sys.argv) not in (7, 8):
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
