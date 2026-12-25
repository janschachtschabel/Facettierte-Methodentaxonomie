"""Auswertung des Nachbildungstests (Maße: docs/superpowers/plans/2026-12-26-nachbildungstest.md).

  python scripts/nachbildung/auswerten.py wlo <pläne.jsonl> <ziel.json>
  python scripts/nachbildung/auswerten.py synth <pläne.jsonl> <ziel.json> <ordner mit einflussanalyse-eingang-1> <daten-zurueckgehalten.jsonl>

Das Ziel enthält nur Zusammenzählungen. Mit --je-fall=<datei> kommen Werte je Fall dazu (für den gepaarten Vergleich zweier Stände).
"""
import json
import os
import random
import sys
from collections import Counter, defaultdict

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
GRUPPE = {'orientierung': 'E', 'erwerb': 'A', 'verstehen': 'A', 'anwendung': 'U', 'problemloesen': 'U', 'konsolidierung': 'S', 'metakognition': 'S'}
FEIN = set(GRUPPE) | {'diagnose'}
GRUPPEN = {'E': 'Einstieg', 'A': 'Erarbeiten', 'U': 'Anwenden', 'S': 'Sichern'}
SCHWELLE, ZIEHUNGEN = 2 / 3, 2000


def zeilen(pfad):
    with open(pfad, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def grob(schritte):
    """[(Funktionen, Minuten)] → Gruppen: Diagnose zählt als erster Schritt zum Einstieg, sonst zum Sichern."""
    return [({GRUPPE.get(f) or ('E' if i == 0 else 'S') for f in fs}, m) for i, (fs, m) in enumerate(schritte)]


def folge(schritte):
    """Gleiche Nachbarn zusammenfassen."""
    aus = []
    for fs, _ in schritte:
        if not aus or aus[-1] != fs:
            aus.append(fs)
    return aus


def gleich(a, b):
    """2 × längste gemeinsame Teilfolge / Summe der Längen; Schritte passen, wenn sie eine Funktion teilen."""
    if not a or not b:
        return 0.0
    vor = [0] * (len(b) + 1)
    for x in a:
        neu = [0]
        for j, y in enumerate(b):
            neu.append(vor[j] + 1 if x & y else max(vor[j + 1], neu[j]))
        vor = neu
    return 2 * vor[-1] / (len(a) + len(b))


def zeitanteile(schritte):
    z = Counter()
    for fs, m in schritte:
        for f in fs:
            z[f] += (m or 0) / len(fs)
    s = sum(z.values())
    return {k: v / s for k, v in z.items()} if s else None


def ueberlappung(a, b):
    return None if not a or not b else sum(min(a.get(k, 0), b.get(k, 0)) for k in GRUPPEN)


def wlo_ablaeufe():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from pakete import wlo_faelle
    echt = wlo_faelle()
    gold = {d['fall']: d for d in zeilen(os.path.join(WURZEL, 'evaluation/kettenfix/ketten-gold.jsonl'))}
    aus = {}
    for d in zeilen(os.path.join(WURZEL, 'evaluation/nachbildung/wlo-phasen.jsonl')):
        x, g = echt[d['fall']], gold[d['fall']]
        minuten = [p.get('minuten') for p in x['referenz']['phasen']]
        aus[d['fall']] = {
            'phasen': [({f}, minuten[nr - 1]) for nr, f, _, _ in d['phasen'] if f in FEIN],
            'mit_zeit': all((m or 0) > 0 for m in minuten), 'dauer': sum(m or 0 for m in minuten),
            'methoden': {k for _, _, k, p in d['phasen'] if k and p >= 6}, 'stellen': [p if k else 0 for _, _, k, p in d['phasen']],
            'kette': g['beste'], 'ok': {g['beste'], *g['auch_gut']}, 'stufe': x['eingabe'].get('stufe'), 'fach': x['eingabe'].get('fach')}
    return aus


def synth_ablaeufe(ordner, daten):
    sicher = {d['fall']: d for d in zeilen(os.path.join(ordner, 'sichere-zuordnungen.jsonl'))}
    etikett = {d['fall']: d for d in zeilen(daten) if d['teil'] == 'test'}
    aus = {}
    for d in zeilen(os.path.join(ordner, 'ablaeufe-stellen.jsonl')):
        fall = d['fall']
        if fall not in etikett:
            continue
        neu = iter([s[2] for s in d['stellen'] if s[1] == 'phase'])
        phasen = [(f or next(neu, None), m) for _, m, f, _ in sicher[fall]['phasen']]
        methoden = [(s[2], s[3] or 0) for s in d['stellen'] if s[1] == 'methode']
        alt = {e[1] for e in sicher[fall]['elemente'] if e[0] == 'methode'}
        e = etikett[fall]
        aus[fall] = {
            'phasen': [({f}, m) for f, m in phasen if m and f in FEIN], 'mit_zeit': True, 'dauer': sum(m or 0 for _, m in phasen),
            'methoden': {k for k, p in methoden if k and p >= 6} | alt, 'stellen': [p for _, p in methoden] + [10] * len(alt),
            'kette': e['labels']['kette'], 'ok': set(e['kette_ok']), 'stufe': e['labels'].get('bildungsstufe'), 'fach': e['labels'].get('fachbereich')}
    return aus


def bereich(werte):
    werte = [w for w in werte if w is not None]
    if not werte:
        return None
    z, n = random.Random(42), len(werte)
    mittel = sorted(sum(z.choices(werte, k=n)) / n for _ in range(ZIEHUNGEN if n < 1000 else 400))
    return {'wert': round(sum(werte) / n, 4), 'von': round(mittel[int(.025 * len(mittel))], 4), 'bis': round(mittel[int(.975 * len(mittel)) - 1], 4), 'n': n}


def main():
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    art, plaene, ziel, *rest = [a for a in sys.argv[1:] if not a.startswith('--')]
    with open(os.path.join(WURZEL, 'data/ketten.json'), encoding='utf8') as f:
        ketten = json.load(f)
    funktion = {s['id']: set(s['funktion']) for k in ketten for s in k['schritte']}
    vorlage = {k['id']: grob([(set(s['funktion']), s.get('zeitanteil')) for s in k['schritte']]) for k in ketten}
    echt = wlo_ablaeufe() if art == 'wlo' else synth_ablaeufe(*rest)
    plan = {d['fall']: d for d in zeilen(plaene)}
    # Wenigstens zwei Phasengruppen, sonst ist „Folge“ nicht prüfbar.
    faelle = [f for f in sorted(echt) if f in plan and len(folge(grob(echt[f]['phasen']))) >= 2]
    zufall = random.Random(42)
    fremd = faelle[:]
    while any(a == b for a, b in zip(faelle, fremd)):
        zufall.shuffle(fremd)
    je_kette = defaultdict(list)
    for f in faelle:
        je_kette[echt[f]['kette']].append(f)

    def messe(e, p):
        schritte = [(funktion[s[0]], s[2]) for s in p['schritte']]
        g = grob(schritte)
        folgeE, folgeP = folge(grob(e['phasen'])), folge(g)
        m = {'kette': float(p['kette'] in e['ok']), 'folge': gleich(folgeE, folgeP), 'fein': gleich(folge(e['phasen']), folge(schritte)),
             'zeit': ueberlappung(zeitanteile(grob(e['phasen'])), zeitanteile(g)) if e['mit_zeit'] else None,
             'dauer': float(abs(sum(s[2] or 0 for s in p['schritte']) - e['dauer']) <= .1 * e['dauer']) if e['mit_zeit'] and e['dauer'] else None}
        for name, s in (('grob', SCHWELLE), ('grob_05', .5), ('grob_08', .8)):
            m[name] = float(m['kette'] and m['folge'] >= s - 1e-9)
        if e['methoden']:
            im = {s[1] for s in p['schritte']}
            m['methode'] = len(e['methoden'] & im) / len(e['methoden'])
            m['methode_auswahl'] = len(e['methoden'] & im.union(*[s[3] for s in p['schritte']], [])) / len(e['methoden'])
        return m

    laeufe = {'app': {f: messe(echt[f], plan[f]['app']) for f in faelle}, 'kette_vorgegeben': {f: messe(echt[f], plan[f]['kette']) for f in faelle if 'kette' in plan[f]},
              'immer_konzeptaufbau': {f: messe(echt[f], plan[f]['fest']) for f in faelle},
              'fremder_plan': {f: messe(echt[f], plan[g]['app']) for f, g in zip(faelle, fremd)}}
    masse = ['grob', 'grob_05', 'grob_08', 'kette', 'folge', 'fein', 'zeit', 'dauer', 'methode', 'methode_auswahl']
    aus = {'faelle': len(faelle), 'ohne_pruefbare_folge': len([f for f in echt if f in plan]) - len(faelle),
           'laeufe': {n: {m: bereich([x.get(m) for x in v.values()]) for m in masse} for n, v in laeufe.items()}}

    # So verschieden planen echte Abläufe mit derselben Kette.
    paare = []
    for fs in je_kette.values():
        if len(fs) > 1:
            for f in fs:
                g = zufall.choice([x for x in fs if x != f]) if len(fs) < 50 else next(x for x in iter(lambda: zufall.choice(fs), None) if x != f)
                paare.append((echt[f], echt[g]))
    aus['zwei_echte_gleiche_kette'] = {
        'folge': bereich([gleich(folge(grob(a['phasen'])), folge(grob(b['phasen']))) for a, b in paare]),
        'fein': bereich([gleich(folge(a['phasen']), folge(b['phasen'])) for a, b in paare]),
        'zeit': bereich([ueberlappung(zeitanteile(grob(a['phasen'])), zeitanteile(grob(b['phasen']))) for a, b in paare if a['mit_zeit'] and b['mit_zeit']]),
        'methode': bereich([len(a['methoden'] & b['methoden']) / len(a['methoden']) for a, b in paare if a['methoden']])}

    # Ausdrückbar: beste Kette nach Phasenfolge, gegen dieselbe Suche bei gemischter Reihenfolge.
    def beste(schritte):
        return max(gleich(folge(schritte), folge(v)) for v in vorlage.values())
    wahr, gemischt, beurteilt = [], [], []
    for f in faelle:
        g = grob(echt[f]['phasen'])
        wahr.append(beste(g))
        beurteilt.append(gleich(folge(g), folge(vorlage[echt[f]['kette']])) if echt[f]['kette'] in vorlage else 0.0)
        m = g[:]
        zufall.shuffle(m)
        gemischt.append(beste(m))
    stellen = [p for f in faelle for p in echt[f]['stellen']]
    aus['ausdrueckbar'] = {
        'folge_beurteilte_kette': bereich(beurteilt), 'folge_beste_kette': bereich(wahr), 'folge_beste_kette_gemischt': bereich(gemischt),
        'beste_kette_ab_2_3': bereich([float(x >= SCHWELLE - 1e-9) for x in wahr]), 'gemischt_ab_2_3': bereich([float(x >= SCHWELLE - 1e-9) for x in gemischt]),
        'methodenstellen': len(stellen), 'stellen_ab_7': round(sum(p >= 7 for p in stellen) / len(stellen), 4),
        'stellen_ab_6': round(sum(p >= 6 for p in stellen) / len(stellen), 4), 'stellen_ohne': round(sum(p == 0 for p in stellen) / len(stellen), 4)}

    # Woran es hängt.
    a = laeufe['app']
    aus['ursachen'] = dict(Counter(
        'grob nachgebildet' if a[f]['grob'] else 'falsche Kette, Folge passt' if a[f]['folge'] >= SCHWELLE - 1e-9
        else 'Kette passt, Folge weicht ab' if a[f]['kette'] else 'falsche Kette und Folge' for f in faelle))
    aus['laenge'] = {'ablauf': bereich([len(folge(grob(echt[f]['phasen']))) for f in faelle]), 'ablauf_phasen': bereich([len(echt[f]['phasen']) for f in faelle]),
                     'plan_phasen': bereich([len(plan[f]['app']['schritte']) for f in faelle])}
    fehlt, zuviel, n = Counter(), Counter(), len(faelle)
    zeitE, zeitP, nz = Counter(), Counter(), 0
    for f in faelle:
        ge = {k for fs, _ in grob(echt[f]['phasen']) for k in fs}
        schritte = grob([(funktion[s[0]], s[2]) for s in plan[f]['app']['schritte']])
        gp = {k for fs, _ in schritte for k in fs}
        fehlt.update(ge - gp)
        zuviel.update(gp - ge)
        ze, zp = zeitanteile(grob(echt[f]['phasen'])), zeitanteile(schritte)
        if echt[f]['mit_zeit'] and ze and zp:
            nz += 1
            zeitE.update(ze)
            zeitP.update(zp)
    aus['gruppen'] = {GRUPPEN[k]: {'fehlt_im_plan': round(fehlt[k] / n, 4), 'nur_im_plan': round(zuviel[k] / n, 4), 'zeit_ablauf': round(zeitE[k] / max(nz, 1), 4),
                                   'zeit_plan': round(zeitP[k] / max(nz, 1), 4)} for k in GRUPPEN}
    for feld in ('kette', 'stufe', 'fach'):
        g = defaultdict(list)
        for f in faelle:
            g[echt[f][feld] or 'ohne Angabe'].append(f)
        aus[f'nach_{feld}'] = {k: {'n': len(v), **{m: round(sum(a[f][m] for f in v) / len(v), 3) for m in ('grob', 'kette', 'folge')}}
                               for k, v in sorted(g.items(), key=lambda x: -len(x[1])) if len(v) >= 8}
    aus['verwechslungen'] = [[*k, v] for k, v in Counter((echt[f]['kette'], plan[f]['app']['kette']) for f in faelle if not a[f]['kette']).most_common(15)]
    genutzt, geplant = Counter(k for f in faelle for k in echt[f]['methoden']), Counter(s[1] for f in faelle for s in plan[f]['app']['schritte'])
    treffer = Counter(k for f in faelle for k in echt[f]['methoden'] & {s[1] for s in plan[f]['app']['schritte']})
    aus['methoden_im_ablauf'] = [[k, v, geplant[k], treffer[k]] for k, v in genutzt.most_common(20)]
    aus['methoden_im_plan'] = [[k, v, genutzt[k], treffer[k]] for k, v in geplant.most_common(20)]
    with open(ziel, 'w', encoding='utf8') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')
    if 'je-fall' in schalter:
        with open(schalter['je-fall'], 'w', encoding='utf8') as f:
            f.writelines(json.dumps({'fall': x, **{k: v if v is None else round(v, 4) for k, v in a[x].items()}}) + '\n' for x in faelle)
    print(json.dumps({k: aus[k] for k in ('faelle', 'laeufe', 'ausdrueckbar', 'zwei_echte_gleiche_kette', 'ursachen', 'laenge', 'gruppen')}, ensure_ascii=False))


if __name__ == '__main__':
    main()
