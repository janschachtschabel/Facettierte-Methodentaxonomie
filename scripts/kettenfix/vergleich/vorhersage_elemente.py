"""Wie gut sagen die Merkmale einer Stunde Kette und Ansatz vorher: mit den Etiketten (korrekte Parameter) und mit den Lesern der App.

  python scripts/kettenfix/vergleich/vorhersage_elemente.py <ergebnis.json> --paket=<Paketordner alles> --v4=<Vorhersagen 6.863>
      --d2-ketten=<jsonl> --geistbert=<Vorhersagen D2, Dev-Modell> --lesungen=<Ordner mit D2.jsonl> --haiku=<GH-…,…>
      --ansaetze=<Ordner mit A.jsonl> [--kette=<kettenwerte.json>] [--kette-elemente=<json>] [--ansatz=<ansatzwerte.json>]
      [--ansatz-elemente=<json>]

Gerechnet wie in der App: Summe der Tabelle (rangNachWerten, kettenwerte.ts) plus Elementteil (elementgewichte.ts), Profile aus
data/elementmerkmale.json. Leser: Etiketten (alle Köpfe des Pakets, je Wert 1, wie die Lernfälle gebaut sind), GeistBERT (alle Köpfe,
Wahrscheinlichkeiten der ersten drei Werte), Haiku (D2.jsonl und GH-Lesungen), Haiku und GeistBERT (je zur Hälfte, wo beide lesen).
Kette: an den 6.863 zurückgehaltenen Abläufen (passend: kette_ok) und an D2 (passend: Kette und zweite Kette). Ansatz: an D2 (passend: erste
und zweite Wahl der Ansatzlesung). Je Leser Treffer unter den ersten k, 95-%-Bereich (4.000 Ziehungen, Seed 42), gepaart gegen die
Etiketten mit Vorzeichentest (zweiseitig, exakt) und Holm-Korrektur über alle diese Vergleiche. Dazu Treffer je Element und die
Erkennung je Kopf. Geschrieben werden nur Zahlen.
"""
import json
import math
import os
import sys

import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HIER, '..', '..', 'kettenmodell'))
import trainiere_alle_ansatzwerte as TA  # noqa: E402
import trainiere_alle_werte as TK  # noqa: E402
from aufsatz import Tabelle  # noqa: E402
from kandidat_messen import elementdatei, elementprofile  # noqa: E402
from mehrere_leser import aus_geistbert, aus_llm, gemeinsam  # noqa: E402
from merkmale_messen import lies  # noqa: E402
from neue_merkmale_kette import zusammen  # noqa: E402
from zurueckgehalten_kette import KERN, STUNDENMERKMALE, WURZEL, elementteil, stundenwerte, zeilen  # noqa: E402

OHNE = {None, '', 'keine-angabe'}


def bereich(x, runden=4000):
    x = np.asarray(x, float)
    r = np.random.default_rng(42)
    m = np.concatenate([x[r.integers(0, len(x), (200, len(x)))].mean(1) for _ in range(runden // 200)])
    return [round(100 * float(x.mean()), 2), round(100 * float(np.quantile(m, 0.025)), 2), round(100 * float(np.quantile(m, 0.975)), 2)]


def vorzeichen(a, b):
    """Zweiseitiger exakter Vorzeichentest auf den ungleichen Paaren."""
    besser = int(sum(1 for x, y in zip(a, b) if x > y))
    schlechter = int(sum(1 for x, y in zip(a, b) if x < y))
    n = besser + schlechter
    p = 1.0 if n == 0 else min(1.0, 2 * sum(math.comb(n, i) for i in range(min(besser, schlechter) + 1)) / 2 ** n)
    return besser, schlechter, p


def punkte(tab, zeile, el, prof):
    z = tab.z(zeile)
    if el:
        sw = stundenwerte(zeile)
        z = z + np.array([elementteil(el, prof.get(k), sw) for k in tab.kandidaten])
    return z


def unter(z, kandidaten, ok, k):
    return float(any(kandidaten[i] in ok for i in np.argsort(-z, kind='stable')[:k]))


def messe(tab, el, prof, faelle, leser, ks, klasse):
    """faelle: [{fall, ok, klasse}], leser: {Name: Fall → Zeile}. Treffer mit Tabelle und Elementteil (App) und nur mit der Tabelle."""
    roh = {}
    for name, lies_fall in leser.items():
        r = {'app': {k: [] for k in ks}, 'nur_tabelle': {k: [] for k in ks}}
        for d in faelle:
            zeile = lies_fall(d['fall'])
            for teil, e in (('app', el), ('nur_tabelle', None)):
                z = punkte(tab, zeile, e, prof)
                for k in ks:
                    r[teil][k].append(unter(z, tab.kandidaten, d['ok'], k))
        roh[name] = r
    aus = {'faelle': len(faelle), 'leser': {}}
    ref = next(iter(leser))
    for name, r in roh.items():
        x = {teil: {f'unter_{k}': bereich(v) for k, v in t.items()} for teil, t in r.items()}
        x['elementteil_gegen_tabelle'] = {f'unter_{k}': bereich(np.subtract(r['app'][k], r['nur_tabelle'][k])) for k in ks}
        if name != ref:
            x['gegen_etiketten'] = {}
            for k in ks:
                b, s, p = vorzeichen(r['app'][k], roh[ref]['app'][k])
                x['gegen_etiketten'][f'unter_{k}'] = {'unterschied': bereich(np.subtract(r['app'][k], roh[ref]['app'][k])), 'besser': b,
                                                      'schlechter': s, 'p': p}
        aus['leser'][name] = x
    je = {}
    for i, d in enumerate(faelle):
        j = je.setdefault(d[klasse], {'n': 0, **{n: 0.0 for n in roh}})
        j['n'] += 1
        for n in roh:
            j[n] += roh[n]['app'][ks[0]][i]
    aus[f'je_element_unter_{ks[0]}'] = {c: {'n': j['n'], **{n: round(100 * j[n] / j['n'], 1) for n in roh}}
                                        for c, j in sorted(je.items(), key=lambda t: (-t[1]['n'], t[0]))}
    return aus


def holm(ergebnis):
    """Holm über alle Vergleiche gegen die Etiketten; trägt p_holm ein."""
    alle = []
    for teil in ergebnis.values():
        for satz in teil.values():
            if isinstance(satz, dict) and 'leser' in satz:
                for x in satz['leser'].values():
                    alle += list(x.get('gegen_etiketten', {}).values())
    alle.sort(key=lambda v: v['p'])
    m, laufend = len(alle), 0.0
    for i, v in enumerate(alle):
        laufend = max(laufend, min(1.0, (m - i) * v['p']))
        v['p_holm'] = laufend
    return m


def kopf_wert(x):
    if isinstance(x, list):
        s = {w for w in x if w not in OHNE}
        return frozenset(s) if s else None
    return None if x in OHNE else x


def erkennung(etiketten, leser):
    """Je Kopf: Fälle mit Etikett, je Leser Anteil mit Angabe und Anteil gleich (eine Angabe: gleicher Wert; mehrere: gleiche Menge),
    dazu die Mehrheitsklasse der Etiketten."""
    koepfe = sorted({k for e in etiketten.values() for k in e})
    aus = {}
    for k in koepfe:
        faelle = [f for f, e in etiketten.items() if kopf_wert(e.get(k)) is not None]
        if not faelle:
            continue
        werte = [kopf_wert(etiketten[f][k]) for f in faelle]
        mehrheit = max(werte.count(w) for w in set(werte)) / len(werte)
        z = {'faelle': len(faelle), 'mehrere_werte': isinstance(werte[0], frozenset), 'mehrheitsklasse': round(100 * mehrheit, 1)}
        for name, lese in leser.items():
            angabe = gleich = 0
            for f, w in zip(faelle, werte):
                v = lese(f, k)
                if v is None:
                    continue
                angabe += 1
                gleich += int((frozenset(v) if isinstance(w, frozenset) else v) == w)
            z[name] = {'angabe': round(100 * angabe / len(faelle), 1), 'gleich': round(100 * gleich / len(faelle), 1),
                       'gleich_unter_angaben': round(100 * gleich / angabe, 1) if angabe else None}
        aus[k] = z
    return aus


def gb_wert(v, k):
    x = v.get(k)
    if not isinstance(x, dict):
        return None
    if 'werte' in x:
        s = [w for w in x['werte'] if w not in OHNE]
        return s or None
    return None if x.get('wert') in OHNE else x['wert']


def haiku_wert(m, k):
    w = (m.get(k) or [None])[0]
    if isinstance(w, list):
        s = [x for x in w if x not in OHNE]
        return s or None
    return None if w in OHNE else w


def main(ziel, paket, v4, d2_ketten, geistbert, lesungen, haiku, ansaetze, kette=None, kette_elemente=None, ansatz=None, ansatz_elemente=None):
    kette = kette or os.path.join(WURZEL, 'data', 'kettenwerte.json')
    kette_elemente = kette_elemente or os.path.join(WURZEL, 'data', 'elementgewichte.json')
    ansatz = ansatz or os.path.join(WURZEL, 'evaluation', 'ansatzwahl-alle', 'ansatzwerte-kandidat.json')
    ansatz_elemente = ansatz_elemente or os.path.join(WURZEL, 'evaluation', 'ansatzwahl-alle', 'elementgewichte-ansatz-kandidat.json')
    tk, ta = (Tabelle(json.load(open(p, encoding='utf8')), a) for p, a in ((kette, 'kette'), (ansatz, 'ansatz')))
    ek, ea = elementdatei(kette_elemente, 'kette'), elementdatei(ansatz_elemente, 'ansatz')
    pk, pa = elementprofile('kette'), elementprofile('ansatz')
    erg = {'tabellen': {'kette': os.path.relpath(kette, WURZEL), 'kette_elemente': os.path.relpath(kette_elemente, WURZEL),
                        'ansatz': os.path.relpath(ansatz, WURZEL), 'ansatz_elemente': os.path.relpath(ansatz_elemente, WURZEL)}}

    # Kette an den zurückgehaltenen Abläufen.
    et = {d['fall']: d for d in zeilen(os.path.join(paket, 'daten-zurueckgehalten.jsonl'))}
    vh = {d['fall']: d for d in zeilen(v4) if d['fall'] in et and sum(k in d for k in STUNDENMERKMALE) >= 3}
    faelle = [{'fall': f, 'ok': set(et[f].get('kette_ok') or []) | {et[f]['labels']['kette']}, 'kette': et[f]['labels']['kette']}
              for f in sorted(vh) if et[f]['labels'].get('kette')]
    gb_koepfe = sorted({k for v in vh.values() for k in v if k != 'fall'})
    leser = {'Etiketten': lambda f: TK.spalten(et[f]['labels']), 'GeistBERT': lambda f: aus_geistbert(vh[f], gb_koepfe)}
    robust = {'Etiketten, nur neun Kernköpfe': lambda f: TK.spalten(et[f]['labels'], KERN),
              'GeistBERT, nur neun Kernköpfe': lambda f: aus_geistbert(vh[f], KERN)}
    erg['kette'] = {'zurueckgehalten': messe(tk, ek, pk, faelle, leser, [1, 3], 'kette')}
    print('Kette, Abläufe', {n: x['app'] for n, x in erg['kette']['zurueckgehalten']['leser'].items()}, flush=True)
    rob = {'kette_zurueckgehalten': messe(tk, ek, pk, faelle, robust, [1, 3], 'kette')}

    # D2: Etiketten des Pakets und die Leser der App.
    pak = {d['fall']: d for d in zeilen(os.path.join(paket, 'daten.jsonl'))}
    D2, H, gb = lies(lesungen, 'D2.jsonl'), zusammen(haiku), lies(geistbert)
    koepfe = sorted({k for v in gb.values() for k in v if k != 'fall'})
    llm = lambda f: aus_llm({**D2[f]['m'], **H[f]}, koepfe)  # noqa: E731
    d2 = [f for f in sorted(D2) if f in H and f in gb and f in pak]
    leser = {'Etiketten': lambda f: TK.spalten(pak[f]['labels']), 'Haiku': llm,
             'Haiku und GeistBERT': lambda f: gemeinsam(aus_geistbert(gb[f], koepfe), llm(f)), 'GeistBERT': lambda f: aus_geistbert(gb[f], koepfe)}
    gold = {d['fall']: d for d in zeilen(d2_ketten)}
    fk = [{'fall': f, 'ok': set(gold[f].get('kette_ok') or []) | {gold[f]['kette']}, 'kette': gold[f]['kette']}
          for f in d2 if f in gold and gold[f].get('kette')]
    erg['kette']['d2'] = messe(tk, ek, pk, fk, leser, [1, 3], 'kette')
    print('Kette, D2', {n: x['app'] for n, x in erg['kette']['d2']['leser'].items()}, flush=True)

    A = lies(ansaetze, 'A.jsonl')
    ta_x = {d['fall']: d['x'] for d in TA.lernfaelle(paket, os.path.join(ansaetze, 'A.jsonl'))}
    leser_a = {'Etiketten': lambda f: ta_x[f], **{n: v for n, v in leser.items() if n != 'Etiketten'}}
    fa = []
    for f in d2:
        if f in A and f in ta_x:
            from ansatz_messen import wahlen
            w = wahlen(A[f])
            if w:
                fa.append({'fall': f, 'ok': set(w), 'ansatz': w[0]})
    erg['ansatz'] = {'d2': messe(ta, ea, pa, fa, leser_a, [2, 1], 'ansatz')}
    print('Ansatz, D2', {n: x['app'] for n, x in erg['ansatz']['d2']['leser'].items()}, flush=True)
    erg['vergleiche_holm'] = holm({'kette': erg['kette'], 'ansatz': erg['ansatz']})
    erg['robustheit'] = rob

    # Erkennung je Kopf.
    erg['erkennung'] = {
        'zurueckgehalten': erkennung({f: et[f]['labels'] for f in vh}, {'GeistBERT': lambda f, k: gb_wert(vh[f], k)}),
        'd2': erkennung({f: pak[f]['labels'] for f in d2}, {'GeistBERT': lambda f, k: gb_wert(gb[f], k),
                                                             'Haiku': lambda f, k: haiku_wert({**D2[f]['m'], **H[f]}, k)}),
    }
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('geschrieben', ziel, flush=True)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    schalter = {a[2:].split('=', 1)[0].replace('-', '_'): a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--')}
    pos = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(pos) != 1:
        sys.exit(__doc__)
    main(pos[0], **schalter)
