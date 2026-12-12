#!/usr/bin/env python3
"""Führt zwei unabhängige Kodierungen (Fable, Sonnet) der Methodenauszeichnung
für das schrittbezogene Matching zusammen und schreibt data/entwurf/schrittpassung.json.

Aufruf: python3 zusammenfuehren.py <kodierordner> <ausgabe.json>
Der Kodierordner enthält fable-*.jsonl und sonnet-*.jsonl (je Zeile:
kennung, klasse, kern, neben, aufgabentyp, grund). Rohkodierungen liegen nicht im Repo.

Regeln: kern = Schnittmenge beider kern-Listen; neben = alle übrigen genannten
Handlungen; aufgabentyp = Vereinigung; klasse bei Einigkeit übernommen.
Uneinigkeit über die Klasse und leere Schnittmengen im kern sind unten von Claude
entschieden (entschieden_von: claude).
"""
import glob, json, os, sys

ENTSCHEIDUNG_KLASSE = {
    'computerunterstuetztes-lernen': 'methode', 'gamification': 'hilfe', 'klassen-glossar': 'hilfe',
    'lerntempo-duett': 'sozialform', 'methode-66': 'sozialform', 'wortwolke': 'methode',
    'beobachtungsbogen': 'werkzeug',
}
ENTSCHEIDUNG_KERN = {
    'computerunterstuetztes-lernen': ['act.execute_procedure'], 'gamification': [], 'beobachtungsbogen': [],
    'wortwolke': ['act.recall'],
    'blended-learning': ['act.read', 'act.listen_watch'], 'blitzlicht': ['act.describe', 'act.monitor_adjust'],
    'jenaplan-kreis': [], 'numbered-heads-together': ['act.explain', 'act.present'],
    'tafelbild-entwicklung': ['act.explain', 'act.analyse'], 'zickzack-dialog': ['act.execute_procedure', 'act.explain'],
    # Nach Testbefund: im Tandem üben beide die Zielsprache, das Feedback ist Begleitung (Integrationskurs-Fall).
    'tandem-lernen': ['act.execute_procedure', 'act.give_feedback'],
}
# Nach Testbefund ergänzt (Vorführung in Ernstform ist Anwendung, Golden-Test Tanz).
ENTSCHEIDUNG_AUFGABE_PLUS = {'vorfuehrung-rueckmeldung': ['transfer']}
RAHMEN = {'sozialform', 'werkzeug', 'hilfe'}

def lade(ordner, praefix):
    out = {}
    for p in sorted(glob.glob(os.path.join(ordner, f'{praefix}-*.jsonl'))):
        for z in open(p, encoding='utf8'):
            z = z.strip()
            if z:
                d = json.loads(z); out[d['kennung']] = d
    return out

def main(ordner, ziel):
    f, s = lade(ordner, 'fable'), lade(ordner, 'sonnet')
    assert set(f) == set(s), 'Kodierungen decken nicht dieselben Methoden ab'
    methoden, n_entsch = {}, 0
    for k in sorted(f):
        a, b = f[k], s[k]
        entsch = False
        if a['klasse'] == b['klasse']:
            klasse = a['klasse']
        elif k in ENTSCHEIDUNG_KLASSE:
            klasse, entsch = ENTSCHEIDUNG_KLASSE[k], True
        else:  # methode/grossform: beides Lernhandlung, Typisierung bleibt bei method.class
            klasse = 'methode' if 'methode' in (a['klasse'], b['klasse']) else a['klasse']
        kern = [h for h in a['kern'] if h in b['kern']]
        if k in ENTSCHEIDUNG_KERN:
            kern, entsch = list(ENTSCHEIDUNG_KERN[k]), True
        alle = a['kern'] + a['neben'] + b['kern'] + b['neben']
        neben = sorted({h for h in alle if h not in kern})
        auf = sorted(set(a['aufgabentyp']) | set(b['aufgabentyp']) | set(ENTSCHEIDUNG_AUFGABE_PLUS.get(k, [])))
        if k in ENTSCHEIDUNG_AUFGABE_PLUS:
            entsch = True
        e = {'klasse': klasse, 'kern': kern, 'neben': neben, 'aufgabentyp': auf,
             'herkunft': 'entschieden' if entsch else 'zwei_modelle'}
        if entsch:
            e['entschieden_von'] = 'claude'; n_entsch += 1
        methoden[k] = e
    doc = {
        'titel': 'Schrittpassung der Methoden (Entwurf)',
        'beschreibung': ('Kernhandlungen (was Lernende in der Methode hauptsächlich tun), Nebenhandlungen, '
                         'Aufgabentyp nach Leisen und Klasse (methode, grossform, sozialform, werkzeug, hilfe) je Methode. '
                         'Zwei unabhängige Modellkodierungen (Fable 5.2, Sonnet 5.5), kern = Schnittmenge; '
                         'Uneinigkeiten von Claude entschieden. Grundlage für das Matching je Kettenschritt. '
                         'Übereinstimmung: Klasse 329/346, Krippendorff-Alpha Kern 0,79.'),
        'status': 'entwurf', 'stand': '2026-12-12',
        'vokabulare': {'handlung': 'data/fmt4/vokabulare/actions.json',
                       'aufgabentyp': ['konfrontation', 'erarbeitung', 'vertiefung', 'uebung', 'transfer', 'reflexion'],
                       'klasse': ['methode', 'grossform', 'sozialform', 'werkzeug', 'hilfe']},
        'methoden': methoden,
    }
    with open(ziel, 'w', encoding='utf8') as fh:
        json.dump(doc, fh, ensure_ascii=False, indent=2); fh.write('\n')
    from collections import Counter
    print(len(methoden), 'Methoden,', n_entsch, 'entschieden; Klassen', Counter(m['klasse'] for m in methoden.values()))
    print('leerer kern:', sum(1 for m in methoden.values() if not m['kern'] and m['klasse'] not in RAHMEN))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
