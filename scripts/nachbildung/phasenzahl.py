"""Hängt die Trefferquote der Kette an der Phasenzahl der synthetischen Abläufe oder an der Bildungsstufe?

  python scripts/nachbildung/phasenzahl.py <pläne-wlo> <pläne-synth> <ziel.json> <ordner mit einflussanalyse-eingang-1> <daten-zurueckgehalten.jsonl>

Gleiche Fälle und gleiche Etiketten wie auswerten.py; das Ziel enthält nur Zusammenzählungen.
"""
import json
import os
import random
import sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from auswerten import bereich, folge, grob, synth_ablaeufe, wlo_ablaeufe, zeilen  # noqa: E402

OHNE_STUFE = 'ohne Angabe'  # synthetisch: Elementarbereich, die App führt ihn nicht als Stufe


def faelle(echt, plaene):
    plan = {d['fall']: d['app'] for d in zeilen(plaene)}
    aus = []
    for fall, e in echt.items():
        abschnitte = folge(grob(e['phasen']))
        if fall in plan and len(abschnitte) >= 2:
            aus.append({'phasen': len(e['phasen']), 'funktionen': len(folge(e['phasen'])), 'abschnitte': len(abschnitte), 'passende': len(e['ok']),
                        'stufe': e['stufe'] or OHNE_STUFE, 'kette': e['kette'], 'treffer': float(plan[fall].get('kette') in e['ok'])})
    return aus


def mittel(werte):
    return sum(werte) / len(werte)


def je(liste, schluessel):
    gruppen = defaultdict(list)
    for x in liste:
        gruppen[schluessel(x)].append(x['treffer'])
    return {str(k): bereich(v) for k, v in sorted(gruppen.items(), key=lambda p: str(p[0]))}


def gewichtet(liste, anteile):
    """Trefferquote, wenn die Stufen so verteilt wären wie in `anteile`."""
    gruppen = defaultdict(list)
    for x in liste:
        gruppen[x['stufe']].append(x['treffer'])
    return sum(n * mittel(gruppen[s]) for s, n in anteile.items()) / sum(anteile.values())


def main():
    plaene_wlo, plaene_synth, ziel, ordner, daten = sys.argv[1:]
    saetze = {'wlo': faelle(wlo_ablaeufe(), plaene_wlo), 'synth': faelle(synth_ablaeufe(ordner, daten), plaene_synth)}
    synth = saetze['synth']
    aus = {}
    for name, liste in saetze.items():
        aus[name] = {'faelle': len(liste), 'mittel': {k: round(mittel([x[k] for x in liste]), 2) for k in ('phasen', 'funktionen', 'abschnitte', 'passende')},
                     'treffer': bereich([x['treffer'] for x in liste]), 'je_stufe': je(liste, lambda x: x['stufe'])}
    aus['synth']['je_phasenzahl'] = je(synth, lambda x: min(max(x['phasen'], 3), 11))
    kern = [x for x in synth if x['stufe'] not in (OHNE_STUFE, 'hochschule')]
    aus['synth']['ohne_elementar_und_hochschule'] = {'treffer': bereich([x['treffer'] for x in kern]),
                                                   'je_phasenzahl': je(kern, lambda x: 'bis 5' if x['phasen'] <= 5 else '6 bis 7' if x['phasen'] <= 7 else 'ab 8')}
    stufen = {x['stufe'] for x in synth} - {OHNE_STUFE}
    anteile = Counter(x['stufe'] for x in saetze['wlo'] if x['stufe'] in stufen)
    z = random.Random(42)
    ziehungen = sorted(gewichtet(z.choices(synth, k=len(synth)), anteile) for _ in range(400))
    aus['synth']['auf_wlo_stufen_gewichtet'] = {'wert': round(gewichtet(synth, anteile), 4), 'von': round(ziehungen[10], 4), 'bis': round(ziehungen[389], 4)}
    with open(ziel, 'w', encoding='utf8') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main()
