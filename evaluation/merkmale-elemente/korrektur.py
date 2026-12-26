"""Berichtigt Angaben im Katalog, denen zwei Lesungen und Opus widersprechen (ABWEICHUNGEN.md), wo es ein echter Fehler ist.

Aufruf: python3 korrektur.py [MERKMAL …]     nimmt frühere Läufe zurück, trägt die Korrekturen (aller oder nur der genannten Merkmale) in
                                             data/fmt4/methoden ein und schreibt KORREKTUREN.md
        python3 korrektur.py --zurueck       stellt die alten Werte wieder her
Danach: node scripts/fmt4/projektion.mjs && npm run build:data

Die alten Aussagen stehen vollständig in provenienz.korrekturen_4_0 des Profils (id KM-…, Feld aussagen_vorher).
"""
import json, sys
from abgleich import ABBILDUNG
from auswerten import HIER, lies

METHODEN = HIER.parents[1] / 'data/fmt4/methoden'
DATUM = '2026-12-26'
# Eigener Wert -> Katalogwert, wo ABBILDUNG für die Frage „Fehler im Katalog?“ zu grob ist. LEER: Der Katalog drückt das durch Weglassen aus.
LEER = object()
GLEICH = {
    'aktivitaet': {'aufnehmend': 'passiv', 'aktiv': 'aktiv', 'konstruktiv': 'konstruktiv', 'interaktiv': 'interaktiv'},
    'rolle': {'erklaeren': 'instrukteur', 'anleiten': 'instrukteur', 'moderieren': 'moderator', 'begleiten': 'coach'},
    'reihenfolge': {'erklaerung-zuerst': 'instruktion-vor-problem', 'aufgabe-zuerst': 'problem-vor-instruktion', 'erkunden-zuerst': 'problem-vor-instruktion'},
    'wissensart': {'fakten': 'fakten', 'konzept': 'konzepte', 'verfahren': 'prozeduren', 'koerperlich': 'psychomotorik', 'haltung': 'einstellungen'},
    'problemstruktur': {'eine-loesung': 'wohlstrukturiert', 'mehrere-loesungen': 'schlecht-strukturiert', 'offen': 'schlecht-strukturiert', 'keine-loesung': LEER},
    'bezugsnorm': {'eigener-fortschritt': 'bn-individuell', 'kriterien': 'bn-kriterial', 'gruppe': 'bn-sozial'},
}
# Der Katalog nennt hier, was die Methode tragen kann, nicht das Überwiegende: ergänzen statt ersetzen.
ERGAENZEN = {'anforderungsbereich'}
BEDINGUNG = {'raumbedarf'}  # „möglich“ heißt hier: nicht nötig, also nicht behalten
NICHT = {
    'fachbereich': 'andere Frage: „übergreifend“ heißt im Katalog „nicht an ein Fach gebunden“, gelesen wurde, wo die Methode typisch ist',
    'verteilung': 'andere Frage: Der Katalog meint verteiltes Üben, gelesen wurde auch „über mehrere Termine fortgeführt“',
    'aufgabenmischung': 'andere Frage: Der Katalog meint verschachteltes Üben, gelesen wurde jede Mischung von Aufgaben',
    'problemstruktur': 'Pläne wurden im Blindvergleich schlechter (neu 3 : alt 9)',
    'rolle': 'Pläne wurden im Blindvergleich schlechter (neu 1 : alt 9)',
    'handlung': 'führend ist data/entwurf/schrittpassung.json, von zwei Modellen getrennt geprüft',
}
EINZELN_NICHT = {
    **{('loesungsweg', e): 'andere Frage: Der Ablauf der Methode steht fest, der Lösungsweg nicht' for e in (
        'agile-retrospektive analogiebildung argumentationsmap bedingung-veraendern begriffe-verkoerpern bild-leitfrage bisoziation clustering-schreiben '
        'debriefing-deroling ergebnissicherung-plenum feynman-methode gerichtssimulation hoeren-hoerauftraege informationsluecke input-anwendungs-wechsel '
        'kontrastvergleich persona quelleninterpretation sinneserkundung sos-modell szenische-interpretation teach-back wenn-dann-planung zeitstrahl').split()},
    ('reihenfolge', 'scaffolding-hilfen'): 'Hilfen legen keine Reihenfolge fest',
    ('raumbedarf', 'one-minute-paper'): 'Alle schreiben, der Schreibplatz ist nötig',
    ('raumbedarf', 'planspiel-simulation-computer'): 'Rechner stehen im Katalog unter Technikbedarf',
    ('raumbedarf', 'serious-game'): 'Rechner stehen im Katalog unter Technikbedarf',
    ('raumbedarf', 'zickzack-dialog'): 'Pläne wurden im Blindvergleich schlechter (neu 19 : alt 37): Berichtigt stünde die Methode in 48 von 300 Plänen, auch fachfremd',
    ('raumbedarf', 'stationenlernen'): 'Angabe ist falsch, hält die Methode aber aus einzelnen Schritten heraus (Prüfung runde2-vorschlaege: Excel-Kurs)',
    ('ansatz', 'beobachtungsbogen'): 'Verdrängt sonst den schriftlichen Test mit Note (Qualitätstest s1-mathe-bruch-test)',
    ('anleitung', 'klassenarbeit-summativ'): '„Offen“ meint in der Suche freies Arbeiten, nicht eine Prüfung ohne Hilfe',
    ('technik', 'hoeren-hoerauftraege'): 'Der Text lässt sich auch vorlesen',
}
VERTEILT_DOCH = {'lernprodukt-galerie', 'numbered-heads-together'}  # an einem Termin, auch im engeren Sinn kein verteiltes Üben


def zuordnung(merkmal):
    if merkmal in GLEICH:
        return GLEICH[merkmal]
    werte = ABBILDUNG[merkmal][1]
    z = {eigen: katalog for katalog, w in werte.items() for eigen in w.split()} if werte else {}
    return {**z, 'keiner': LEER} if merkmal == 'raumbedarf' else z


def neue_werte(merkmal, alt, urteil):
    """Die berichtigten Werte oder None, wenn das Urteil dem Katalog nicht widerspricht oder er keinen passenden Wert kennt."""
    z = zuordnung(merkmal)
    wert = lambda w: z.get(w, None if merkmal in GLEICH or ABBILDUNG[merkmal][1] else w)
    kern = list(dict.fromkeys(wert(w) for w in urteil if w[0] not in '+-'))
    if not kern or None in kern or set(kern) & set(alt):
        return None
    kern = [w for w in kern if w is not LEER]
    if merkmal in ERGAENZEN:
        return sorted({*alt, *kern})
    moeglich = {wert(w[1:]) for w in urteil if w[0] == '+'} if merkmal not in BEDINGUNG and kern else set()
    return kern + [w for w in alt if w in moeglich]


def aktiv(p, facette):
    return [a for a in p['aussagen'] if a['facette'] == facette and a['stand'] == 'aktiv' and a.get('eignung') != 'not_recommended']


def anwenden(p, facette, neu, kennung, grund):
    alt = aktiv(p, facette)
    vorhanden = {a['wert']: a for a in alt}
    muster = {k: v for k, v in alt[0].items() if k in ('rolle', 'kraft')}
    frisch = lambda w: {'facette': facette, 'wert': w, **muster, 'stand': 'aktiv', 'review': 'entwurf', 'quelle': 'entscheidung:claude', 'entschieden_von': 'claude'}
    stelle = p['aussagen'].index(alt[0])
    plaetze = [i for i, a in enumerate(p['aussagen']) if any(a is x for x in alt)]
    rest = [a for a in p['aussagen'] if not any(a is x for x in alt)]
    p['aussagen'] = rest[:stelle] + [vorhanden.get(w) or frisch(w) for w in neu] + rest[stelle:]
    p.setdefault('provenienz', {}).setdefault('korrekturen_4_0', []).append({
        'id': kennung, 'facette': facette, 'vorher': [a['wert'] for a in alt], 'nachher': neu, 'angewendet': DATUM, 'begruendung': grund,
        'plaetze_vorher': plaetze, 'aussagen_vorher': alt})


def zurueck(p):
    """Nimmt die Korrekturen dieses Skripts in umgekehrter Folge zurück."""
    liste = p.get('provenienz', {}).get('korrekturen_4_0', [])
    for k in [k for k in reversed(liste) if k['id'].startswith('KM-')]:
        weg = aktiv(p, k['facette'])
        p['aussagen'] = [a for a in p['aussagen'] if not any(a is x for x in weg)]
        for i, a in zip(k['plaetze_vorher'], k['aussagen_vorher']):
            p['aussagen'].insert(i, a)
        liste.remove(k)
    if not liste:
        p.get('provenienz', {}).pop('korrekturen_4_0', None)


def main(nur):
    profile = {f: json.loads(f.read_text()) for f in sorted(METHODEN.glob('*.json'))}
    for p in profile.values():
        zurueck(p)
    if nur != ['--zurueck']:
        eintragen(profile, nur)
    for f, p in profile.items():
        text = json.dumps(p, ensure_ascii=False, indent=2) + '\n'
        if text != f.read_text():
            f.write_text(text)


def eintragen(profile, nur):
    urteile = lies([HIER / 'lesungen/urteil-1.jsonl', HIER / 'lesungen/urteil-2.jsonl'])
    stellen = [[z.strip() for z in x.split('|')[1:3]] for x in (HIER / 'ABWEICHUNGEN.md').read_text().splitlines() if x.startswith('| ')][1:]
    neu, bleibt, gleich = [], [], 0
    for merkmal, e in stellen:
        p = profile[METHODEN / f'{e}.json']
        facette, urteil = ABBILDUNG[merkmal][0], urteile[f'methode:{e}'][merkmal]
        alt = [a['wert'] for a in aktiv(p, facette)]
        werte = neue_werte(merkmal, alt, urteil)
        grund = EINZELN_NICHT.get((merkmal, e)) or (NICHT.get(merkmal) if e not in VERTEILT_DOCH else None)
        if werte is None:
            kern = {w for w in urteil if w[0] not in '+-'}
            if kern and any(zuordnung(merkmal).get(w, w) in alt for w in kern):
                gleich += 1
                continue
            grund = grund or ( 'Der Katalog kennt keinen passenden Wert' if kern else 'Das Urteil legt sich nicht fest')
        if grund:
            bleibt.append((merkmal, e, alt, urteil, grund))
        elif not nur or merkmal in nur:
            anwenden(p, facette, werte, f'KM-{merkmal}', 'Zwei Lesungen (Sonnet 5.6) und das Urteil von Opus 5.6 widersprechen dem bisherigen Wert; siehe evaluation/merkmale-elemente/KORREKTUREN.md')
            neu.append((merkmal, e, alt, werte, urteil))
    if not nur:
        t = lambda w: ', '.join(w) or '(keine Angabe)'
        (HIER / 'KORREKTUREN.md').write_text(
            f'# Berichtigte Angaben im Katalog\n\nErzeugt von `korrektur.py` aus ABWEICHUNGEN.md ({len(stellen)} Stellen): {len(neu)} berichtigt, {len(bleibt)} mit Grund belassen, '
            f'{gleich} meinen in beiden Vokabularen dasselbe. Nicht von Menschen geprüft. Zurücknehmen: `python3 korrektur.py --zurueck`.\n\n## Berichtigt\n\n| Merkmal | Methode | vorher | jetzt |\n|---|---|---|---|\n'
            + ''.join(f'| {m} | {e} | {t(a)} | {t(w)} |\n' for m, e, a, w, _ in neu)
            + '\n## Belassen\n\n| Merkmal | Methode | Katalog | Urteil | Grund |\n|---|---|---|---|---|\n' + ''.join(f'| {m} | {e} | {t(a)} | {t(u)} | {g} |\n' for m, e, a, u, g in bleibt))
    print(len(stellen), 'Stellen:', len(neu), 'berichtigt,', len(bleibt), 'belassen,', gleich, 'gleichbedeutend')


if __name__ == '__main__':
    main(sys.argv[1:])
