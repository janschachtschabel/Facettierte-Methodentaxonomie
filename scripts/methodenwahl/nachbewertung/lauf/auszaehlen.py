"""Auszählung der Nachbewertung (nur Zählungen, keine Texte, keine Urteile einzelner Fälle).

  python auszaehlen.py <ziel.json>

Je Teil (training, zurueckgehalten, wlo): Urteile nach Herkunft und Stufe, Lernfunktion × Sozialform/Arbeitsform/Materialart,
je Methode (Urteil 2) die Verteilung von Lernfunktion, Sozialform, Arbeitsform und Materialart (ab 20 Phasen), Übereinstimmung der
Lernfunktion mit der Phasenfunktion des Datensatzes. Stufe der Abläufe aus der Kennung (B1 … B7), bei WLO aus `stufe`.
"""
import collections
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import orte  # noqa: E402
D = orte.daten()
STUFE = {'B1': 'elementar', 'B2': 'primar', 'B3': 'sek1', 'B4': 'sek2', 'B5': 'beruf', 'B6': 'hochschule', 'B7': 'erwachsene'}
MIN = 20


def zeilen(n):
    with open(os.path.join(D, n), encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def zaehle(urteile, faelle, kand, stufe_von):
    F = {d['fall']: d for d in zeilen(faelle)}
    K = {d['fall']: d['kontrolle'] for d in zeilen(kand)}
    C = collections.Counter
    herkunft = collections.defaultdict(C)
    herkunft_stufe = collections.defaultdict(C)
    lf_x = {f: collections.defaultdict(C) for f in ('sf', 'af', 'ma')}
    je_methode = collections.defaultdict(lambda: {f: C() for f in ('lf', 'sf', 'af', 'ma', 'stufe')})
    lf_gleich = C()
    phasen = 0
    for a in zeilen(urteile):
        f = F[a['fall']]
        st = stufe_von(a['fall'])
        fp = {p['nr']: p for p in f['phasen']}
        for p in a['phasen']:
            phasen += 1
            q = fp[p['nr']]
            verw = set(q.get('verwendet') or f.get('verwendet') or [])
            ktr = K[a['fall']].get(str(p['nr']))
            for m, u in p['u'].items():
                h = 'kontrolle' if m == ktr else 'verwendet' if m in verw else 'app'
                herkunft[h][int(u)] += 1
                herkunft_stufe[f'{st}|{h}'][int(u)] += 1
                if int(u) == 2:
                    jm = je_methode[m]
                    jm['lf'][p['lf']] += 1
                    jm['sf'][p['sf']] += 1
                    jm['af'][p['af']] += 1
                    jm['stufe'][st] += 1
                    for x in p['ma']:
                        jm['ma'][x] += 1
            lf_x['sf'][p['lf']][p['sf']] += 1
            lf_x['af'][p['lf']][p['af']] += 1
            for x in p['ma']:
                lf_x['ma'][p['lf']][x] += 1
            if q.get('funktion'):
                lf_gleich['vergleichbar'] += 1
                lf_gleich['gleich'] += q['funktion'] == p['lf']
    anteil = lambda c: {'n': sum(c.values()), **{str(k): round(v / max(1, sum(c.values())), 4) for k, v in sorted(c.items())}}
    return {
        'faelle': len({a['fall'] for a in zeilen(urteile)}), 'phasen': phasen,
        'urteil_nach_herkunft': {h: anteil(c) for h, c in sorted(herkunft.items())},
        'urteil_nach_stufe_und_herkunft': {k: anteil(c) for k, c in sorted(herkunft_stufe.items())},
        'lernfunktion_gleich_phasenfunktion': {**lf_gleich, 'anteil': round(lf_gleich['gleich'] / max(1, lf_gleich['vergleichbar']), 4)},
        'lernfunktion_mal': {f: {lf: dict(c.most_common()) for lf, c in sorted(x.items())} for f, x in lf_x.items()},
        'je_methode_passt_gut': {m: {f: dict(c.most_common()) for f, c in v.items()} for m, v in sorted(je_methode.items())
                                 if sum(v['lf'].values()) >= MIN},
        'methoden_unter_mindestzahl': sum(1 for v in je_methode.values() if sum(v['lf'].values()) < MIN),
    }


def main(ziel):
    wlo_stufe = {}
    with open(orte.ort('FMT_NB_HF_WLO') + 'v2/daten.jsonl', encoding='utf8') as f:
        for z in f:
            d = json.loads(z)
            wlo_stufe[d['fall']] = d.get('stufe') or 'unbekannt'
    ab = lambda fall: STUFE.get(fall.split('-')[1], 'unbekannt')
    aus = {'hinweis': 'Erzeugt von skripte/auszaehlen.py aus den Urteilen der Nachbewertung (Claude Sonnet 5.5, eine Lesung). Nur Zählungen.',
           'mindestzahl_je_methode': MIN,
           'training': zaehle('urteile.jsonl', 'faelle.jsonl', 'kandidaten.jsonl', ab),
           'zurueckgehalten': zaehle('urteile-zurueck.jsonl', 'faelle-zurueck.jsonl', 'kandidaten-zurueck.jsonl', ab),
           'wlo': zaehle('urteile-wlo.jsonl', 'faelle-wlo.jsonl', 'kandidaten-wlo.jsonl', lambda f: wlo_stufe.get(f, 'unbekannt'))}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')
    for t in ('training', 'zurueckgehalten', 'wlo'):
        x = aus[t]
        print(t, x['faelle'], x['phasen'], json.dumps(x['urteil_nach_herkunft'], ensure_ascii=False), x['lernfunktion_gleich_phasenfunktion'],
              'Methoden ab', MIN, len(x['je_methode_passt_gut']))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main(sys.argv[1])
