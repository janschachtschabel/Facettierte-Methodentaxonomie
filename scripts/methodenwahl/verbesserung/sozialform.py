"""Sozialform aus dem Text ohne Sprachmodell (PLAN.md, Sozial- und Arbeitsform je Schritt, (a)).

  python sozialform.py <ausgabe.json>   Anteil der Eingaben mit Angaben, Treffergenauigkeit an den Phasentexten der zurückgehaltenen Abläufe
"""
import collections, json, os, re, sys
D = os.environ.get('FMT_NB_DATEN', 'C:/Users/jan/github/fmt-nachbewertung-daten') + '/'
REGELN = [  # Reihenfolge: das Spezifischere zuerst
    ('stationen', r'\b(stationen\w*|lernzirkel|stationenlernen|stationsarbeit)\b'),
    ('gruppen-arbeitsteilig', r'\b(arbeitsteilig\w*|expertengruppe\w*|gruppenpuzzle)\b'),
    ('gruppen-gleich', r'\b(gruppenarbeit|kleingruppe\w*|in gruppen|gruppen von|tischgruppe\w*|gruppenweise)\b'),
    ('partner', r'\b(partnerarbeit|zu zweit|in paaren|paarweise|tandem\w*|mit (dem|der|einem|einer) (partner|partnerin|sitznachbar\w*|lernpartner\w*)|partner\w*)\b'),
    ('einzeln', r'\b(einzelarbeit|in stillarbeit|stillarbeit|jede[rs]? für sich|allein|selbstständig|selbständig|individuell)\b'),
    ('plenum', r'\b(plenum|klassengespräch|unterrichtsgespräch|sitzkreis|stuhlkreis|im kreis|mit der ganzen klasse|gesamte[nm]? klasse|lehrervortrag|vor der klasse)\b'),
]
R = [(w, re.compile(p, re.I)) for w, p in REGELN]


def sozialform(text):
    for w, r in R:
        if r.search(text or ''):
            return w
    return None


def zeilen(p):
    return [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]


def main(aus):
    T = {d['fall']: d for d in zeilen(D + 'texte-zurueck.jsonl')}
    U = {d['fall']: d for d in zeilen(D + 'urteile-zurueck.jsonl')}
    gleich, n, gefunden, alle = 0, 0, 0, 0
    je = collections.defaultdict(lambda: [0, 0])
    verw = collections.Counter()
    for k, u in U.items():
        tx = {p['nr']: p['text'] for p in T[k]['phasen']}
        for p in u['phasen']:
            alle += 1
            r = sozialform(tx.get(p['nr']))
            if not r:
                continue
            gefunden += 1
            if p.get('sf') and p['sf'] != 'keine-angabe':
                n += 1
                gleich += r == p['sf']
                je[r][0] += r == p['sf']
                je[r][1] += 1
                verw[(r, p['sf'])] += 1
    anfrage = lambda kopf: kopf.split('Ziel (Anfrage):', 1)[-1]
    ein = {}
    for name, datei in (('zurueckgehaltene Abläufe (Kurzanfrage)', 'texte-zurueck.jsonl'), ('WLO (Anfrage)', 'texte-wlo.jsonl')):
        K = [anfrage(d['kopf']) for d in zeilen(D + datei)]
        ein[name] = {'eingaben': len(K), 'mit_sozialform': round(100 * sum(bool(sozialform(x)) for x in K) / len(K), 1)}
    erg = {'stand': '2026-12-31', 'messplan': 'evaluation/methodenwahl/verbesserung/PLAN.md (Sozial- und Arbeitsform je Schritt, a)',
           'regeln': REGELN, 'eingaben': ein,
           'phasentexte_zurueck': {'phasen': alle, 'mit_angabe': round(100 * gefunden / alle, 1), 'gegen_urteil': n,
                                   'gleich': round(100 * gleich / n, 1),
                                   'je_wert': {w: {'gleich': round(100 * a / b, 1), 'n': b} for w, (a, b) in je.items()},
                                   'haeufigste_verwechslungen': [[f'{a} statt {b}', c] for (a, b), c in verw.most_common(12) if a != b][:8]}}
    json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    print(json.dumps(erg, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main(sys.argv[1])
