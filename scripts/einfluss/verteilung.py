"""Beschreibende Zahlen zu den beschrifteten Abläufen: Ketten, Methoden, Phasen, Stufen, Fächer, Handlungen, Hilfen, Ansätze.

  python scripts/einfluss/verteilung.py <paket> <eingang> <ausgabe.json> <ausgabe.csv>

Sätze: synth (34.689 erzeugte Abläufe, mit Kita), wlo (brauchbare WLO-Einträge, bei denen Text und Beschriftung zusammenpassen), dazu
wlo-gold (470 geprüfte Pläne: Ketten, Merkmale und die Phasen, wie die Lehrkraft sie im Original nennt). Gezählt wird je Fall, nicht je Nennung. Zuordnungen zählen ab Passung 6 bzw.
wie in sichere-zuordnungen.jsonl. Nur Summenwerte in der Ausgabe.
"""
import collections
import json
import os
import statistics
import sys

import daten

ARTEN = {'methode': 'methode', 'lernhandlung': 'lernhandlung', 'hilfe': 'hilfe', 'ansatz': 'ansatz', 'prinzip': 'ansatz', 'rahmen': 'ansatz', 'bildungsaufgabe': 'ansatz'}
KEINE = {None, 'ungueltig', 'kein-ansatz'}
# Keine Schritte des Lernwegs: Aufbau und Aufräumen, Varianten für andere Bedingungen.
RANDSCHRITTE = {'organisation', 'alternative', 'ungueltig', None}


def phasenfolge(stellen, sicher=None):
    """Funktionen aller Teilschritte in ihrer Reihenfolge. sicher: phasen aus sichere-zuordnungen (Lücken füllt stellen)."""
    neu = [k for _, art, k, _ in stellen if art == 'phase']
    if sicher is None:
        return neu
    rest = iter(neu)
    return [f if f else next(rest, None) for _, _, f, _ in sicher]


def zaehlweisen(folge):
    """Vier Zählweisen der Phasen eines Ablaufs."""
    lernweg = [f for f in folge if f not in RANDSCHRITTE]
    return {'teilschritte': len(folge), 'schritte_lernweg': len(lernweg),
            'abschnitte': sum(i == 0 or f != lernweg[i - 1] for i, f in enumerate(lernweg)), 'verschiedene_funktionen': len(set(lernweg))}


def lage(werte):
    q = statistics.quantiles(werte, n=4, method='inclusive')
    return {'faelle': len(werte), 'mittel': round(statistics.fmean(werte), 2), 'median': q[1], 'q1': q[0], 'q3': q[2], 'min': min(werte), 'max': max(werte)}


def lies(paket, eingang):
    sicher = {d['fall']: d for d in daten.zeilen(eingang, 'sichere-zuordnungen.jsonl')}
    fach = {d['fall']: d for d in daten.zeilen(eingang, 'fach-je-ablauf.jsonl')}
    aus = {'synth': [], 'wlo': [], 'wlo-gold': []}
    for satz, name in (('synth', 'ablaeufe-stellen.jsonl'), ('wlo', 'wlo-stellen.jsonl')):
        for d in daten.zeilen(eingang, name):
            if satz == 'wlo' and not d['text_passt']:
                continue
            s = sicher.get(d['fall'])
            werte = {'kette': {d['merkmale'].get('kette')}, **{p: {d['merkmale'].get(p)} for p in daten.PARAMETER if p in d['merkmale']}}
            for a in set(ARTEN.values()):
                werte[a] = {k for _, art, k, p in d['stellen'] if ARTEN.get(art) == a and (p or 0) >= daten.PASSUNG}
            for art, k, *_ in (s or {}).get('elemente', []):
                werte[ARTEN[art]].add(k)
            if s:
                f = fach.get(d['fall'], {})
                werte.update(bereich={f.get('bereich')}, fach={f.get('oeh_label')}, fachbereich={f.get('fachbereich')})
            else:
                werte.update({k: {v} for k, v in d['weitere'].items()}, art={d['art']})
            folge = phasenfolge(d['stellen'], s and s['phasen'])
            werte['phasenfunktion'] = {f for f in folge if f != 'ungueltig'}
            minuten = [p[1] for p in s['phasen'] if p[1]] if s else []
            aus[satz].append({'werte': {k: v - KEINE for k, v in werte.items()}, 'phasen': folge, 'art': d.get('art'), 'stellen': d['stellen'],
                              'minuten': sum(minuten) if s and len(minuten) == len(s['phasen']) else None})
    plan = {}
    for buchstabe, name in (('w', 'faelle'), ('p', 'pruefsatz'), ('f', 'frischsatz')):
        with open(os.path.join(daten.WURZEL, 'apps', 'server', 'test', 'wlo-real', f'{name}.json'), encoding='utf8') as f:
            plan.update({f"{buchstabe}-{d['wlo_id'][:8]}": d['referenz']['phasen'] for d in json.load(f)})
    for d in daten.zeilen(paket, 'daten.jsonl'):
        if d['fall'][0] in 'wpf' and d['labels'].get('kette'):
            aus['wlo-gold'].append({'werte': {k: {v} - KEINE for k, v in d['labels'].items()}, 'phasen': [], 'art': None, 'stellen': [], 'minuten': None,
                                    'original': plan[d['fall']]})
    return aus


def main():
    paket, eingang, js, csv = sys.argv[1:]
    saetze, aus, reihen = lies(paket, eingang), {}, ['satz,merkmal,wert,faelle,belegte_faelle,anteil']
    for satz, faelle in saetze.items():
        a = aus[satz] = {'faelle': len(faelle), 'phasen': {}, 'je_fall': {}, 'passung': {}, 'verschiedene_werte': {}, 'belegt': {}}
        for m in sorted({k for d in faelle for k in d['werte']}):
            belegt = [d['werte'][m] for d in faelle if d['werte'].get(m)]
            if not belegt:
                continue
            c = collections.Counter(w for ws in belegt for w in ws)
            a['belegt'][m], a['verschiedene_werte'][m] = len(belegt), len(c)
            if m in ARTEN.values():
                a['je_fall'][m] = {'alle_faelle': lage([len(d['werte'][m]) for d in faelle]), 'faelle_mit_wert': lage([len(ws) for ws in belegt])}
            reihen += [f'{satz},{m},"{w}",{n},{len(belegt)},{n / len(belegt):.4f}' for w, n in c.most_common()]
        gruppen = {'alle': faelle, **{k: [d for d in faelle if d['art'] == k] for k in sorted({d['art'] for d in faelle if d['art']})}}
        for g, ds in gruppen.items():
            if z := [zaehlweisen(d['phasen']) for d in ds if d['phasen']]:
                a['phasen'][g] = {k: lage([x[k] for x in z]) for k in z[0]}
        if satz == 'synth':
            je = collections.defaultdict(list)
            for d in faelle:
                je[next(iter(d['werte']['bereich']))].append(zaehlweisen(d['phasen']))
            a['phasen_je_bereich'] = {b: {k: round(statistics.fmean(x[k] for x in z), 2) for k in z[0]} for b, z in sorted(je.items())}
            a['minuten_wo_alle_phasen_angegeben'] = lage([d['minuten'] for d in faelle if d['minuten']])
        if satz == 'wlo-gold':
            a['phasen_im_original'] = lage([len(d['original']) for d in faelle])
            m = [[p['minuten'] for p in d['original']] for d in faelle]
            a['minuten_wo_alle_phasen_angegeben'] = lage([sum(x) for x in m if x and all(x)])
        for art in ('kette', 'phase', 'methode', 'lernhandlung', 'hilfe', 'ansatz'):
            p = [(k, w) for d in faelle for _, x, k, w in d['stellen'] if x == art and k not in ('ungueltig', 'kein-ansatz')]
            if p:
                w = [w or 0 for k, w in p if k]
                a['passung'][art] = {'stellen': len(p), 'ohne_passendes_element': round(1 - len(w) / len(p), 4), 'mittel': round(statistics.fmean(w), 2),
                                     'ab_8': round(sum(x >= 8 for x in w) / len(p), 4), '6_bis_7': round(sum(6 <= x < 8 for x in w) / len(p), 4), 'unter_6': round(sum(x < 6 for x in w) / len(p), 4)}
    with open(js, 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')
    with open(csv, 'w', encoding='utf8', newline='\n') as f:
        f.write('\n'.join(reihen) + '\n')


if __name__ == '__main__':
    main()
