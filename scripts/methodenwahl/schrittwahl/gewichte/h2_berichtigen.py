"""Berichtigt Katalogangaben, die an WLO-Trainingsbeiträgen von mindestens zwei Anbietern falsch oder zu eng waren
(evaluation/methodenwahl/schrittwahl/gewichte/h2/katalogfehler.json) und die auch der Text der Methode nicht stützt.

Aufruf: python3 scripts/methodenwahl/schrittwahl/gewichte/h2_berichtigen.py
Danach: node scripts/fmt4/projektion.mjs && npm run build:data
Die alten Aussagen stehen in provenienz.korrekturen_4_0 (id H2-…). Ein zweiter Lauf ändert nichts.
"""
import json
from pathlib import Path

WURZEL = Path(__file__).resolve().parents[4]
METHODEN = WURZEL / 'data/fmt4/methoden'
PASSUNG = WURZEL / 'data/entwurf/schrittpassung.json'
BELEG = 'Belegt an WLO-Trainingsbeiträgen von mindestens zwei Anbietern (evaluation/methodenwahl/schrittwahl/gewichte/h2/katalogfehler.json). '
FACH, RAUM, ANLASS, STUFE = 'subject.area', 'requirements.space', 'selection.occasion', 'education.sector'

# Nicht übernommen, weil der Methodentext den heutigen Wert stützt oder die Pläne der Qualitätsfälle schlechter wurden; dort ist die Regel zu streng:
#   messreihe-auswertung Raum (Messgeräte sind nötig), klassenspaziergang Raum (Hinweis nennt Bewegungsfläche; sonst Einstieg in der Lehrküche),
#   brainstorming Anlass (sonst Einstieg in Übungsstunden zu Verfahren), gestaltungsaufgabe-gruppen Fach (verdrängt sonst Schreibaufgaben und fehlt in Kunst),
#   kreatives-schreiben „übergreifend“ (verliert sonst seinen Platz im Kernfach; stattdessen Gesellschaft ergänzt),
#   vorhersage-aufgabe Fach und tafelbild-entwicklung Lernfunktion (ändern viele Trainingspläne ohne Gewinn und verdrängen an zurückgehaltenen Abläufen passendere Methoden)
# (Methode, Facette, Werte weg, Werte dazu, Grund)
AUSSAGEN = [
    ('messreihe-auswertung', FACH, [], ['mathe-informatik'], 'Daten erheben und auswerten gehört auch zur Mathematik.'),
    ('erklaervideo', ANLASS, ['medienproduktion'], [], 'Das Video wird angesehen, nicht hergestellt.'),
    ('erklaervideo', 'requirements.technology', ['t-einzeln'], ['t-projektion'], 'Die Varianten nennen die gemeinsame Sichtung per Beamer.'),
    ('planspiel-simulation-computer', ANLASS, ['rechnerraum'], [], 'Die Methode braucht Geräte, keinen Computerraum; das regelt schon der Technikbedarf.'),
    ('lernspiel', 'learning_state.requires', ['erstwissen-ungesichert'], [], 'Das Spiel wiederholt auch Stoff früherer Stunden und steht dann am Anfang.'),
    ('lernspiel', STUFE, ['sek2', 'erwachsenenbildung'], [], 'Die Begründung nennt nur, wo Lernspiele üblich sind, kein Hindernis.'),
    ('lernspiel', 'task.knowledge_type', [], ['konzepte'], 'Zuordnungs- und Domino-Spiele üben auch Begriffe und Zusammenhänge.'),
    ('schnitzeljagd', RAUM, ['aussenort'], [], 'Der Raumhinweis nennt Klassenraum, Schulgebäude oder Außengelände.'),
    ('kreatives-schreiben', FACH, [], ['gesellschaft'], 'Die Kurzbeschreibung nennt Fachinhalte neben literarischen Stoffen.'),
    ('lernpodcast-hoeren', 'delivery.time', [], ['synchron'], 'Die Durchführung nennt gemeinsames Hören.'),
    ('gedankenexperiment', STUFE, ['primar'], [], 'Mit Bild oder Geschichte und Leitfragen wird es auch in der Grundschule eingesetzt.'),
]
# Lernstand nach der Methode, mit einem Maßstab an allen 37 kurzen Einstiegen ohne Voraussetzung geprüft: Sie zeigt ein konkretes Phänomen, Bild oder
# Problem und endet mit Vermutungen, Deutungen oder offenen Fragen dazu, wie schon beim stummen Impuls und Freihandexperiment.
# Nicht: tps, brainstorming, murmelgruppe, abc-liste (bringen selbst kein Problem mit), ampelspiel (auch bloße Richtig-Falsch-Abfrage), erotematik (endet mit Ergebnis).
BELEG_ZIEL = 'Gleicher Maßstab wie beim stummen Impuls (evaluation/methodenwahl/schrittwahl/gewichte/g1/stummer-impuls.json). '
ZIELE = [
    ('vermutungen-sammeln', 'Frage oder Phänomen wird gezeigt, Vermutungen dazu bleiben sichtbar stehen.'),
    ('vorhersage-aufgabe', 'Situation oder Versuchsaufbau wird gezeigt, die begründete Vorhersage bleibt offen.'),
    ('bild-leitfrage', 'Ein Bild mit offener Leitfrage wird gedeutet, offene Fragen werden festgehalten.'),
    ('concept-cartoon', 'Widerstreitende Aussagen zu einem Phänomen werden abgewogen und bleiben offen.'),
    ('figurenimpuls', 'Die Figur bringt ein Problem mit, das beschrieben und aus ihrer Sicht geklärt wird.'),
]
# (Methode, neue Mindestdauer, Grund)
DAUER = [
    ('messreihe-auswertung', 25, 'Eine kurze Messreihe oder die Auswertung vorgegebener Daten (Variante) füllt nur einen Schritt.'),
    ('gestaltungsaufgabe-gruppen', 30, 'Ein kleines Produkt entsteht in einem Schritt. Vorgeschlagen waren 20 min, für Entwurf, Umsetzung und Rückmeldung zu knapp.'),
    ('experiment', 20, 'Kurze Schülerversuche mit Auswertung füllen nur einen Schritt.'),
]
NEBEN = [('museumsgang', ['act.explain', 'act.describe'], 'Gruppen stellen ihre Ergebnisse am Stand vor.')]


def main():
    profile = {}
    hole = lambda m: profile.setdefault(m, json.loads((METHODEN / f'{m}.json').read_text()))

    def vermerke(p, eintrag):
        p.setdefault('provenienz', {}).setdefault('korrekturen_4_0', []).append(eintrag)

    ziele = [(m, 'learning_state.produces', [], ['problem-erschlossen'], BELEG_ZIEL + grund) for m, grund in ZIELE]
    for m, facette, weg, dazu, grund in [(*a[:4], BELEG + a[4]) for a in AUSSAGEN] + ziele:
        p = hole(m)
        alt = [a for a in p['aussagen'] if a['facette'] == facette and a['stand'] == 'aktiv']
        raus = [a for a in alt if a['wert'] in weg]
        neu = [w for w in dazu if w not in [a['wert'] for a in alt]]
        if not raus and not neu:
            continue
        muster = {k: v for k, v in alt[0].items() if k in ('rolle', 'kraft')}
        stelle = p['aussagen'].index(alt[-1]) + 1
        p['aussagen'][stelle:stelle] = [{'facette': facette, 'wert': w, **muster, 'stand': 'aktiv', 'review': 'entwurf', 'quelle': 'entscheidung:claude', 'entschieden_von': 'claude'} for w in neu]
        p['aussagen'] = [a for a in p['aussagen'] if not any(a is r for r in raus)]
        jetzt = [a['wert'] for a in p['aussagen'] if a['facette'] == facette and a['stand'] == 'aktiv']
        vermerke(p, {'id': f'H2-{facette}', 'facette': facette, 'vorher': [a['wert'] for a in alt], 'nachher': jetzt, 'angewendet': '2027-01-01',
                     'entschieden_von': 'claude', 'begruendung': grund, 'aussagen_vorher': alt})
    for m, minuten, grund in DAUER:
        p = hole(m)
        dauer = p['ausfuehrung']['dauer']
        if dauer['min'] != minuten:
            vermerke(p, {'id': 'H2-dauer', 'facette': 'ausfuehrung.dauer.min', 'vorher': [dauer['min']], 'nachher': [minuten], 'angewendet': '2027-01-01',
                         'entschieden_von': 'claude', 'begruendung': BELEG + grund})
            dauer['min'] = minuten
    for m, p in profile.items():
        (METHODEN / f'{m}.json').write_text(json.dumps(p, ensure_ascii=False, indent=2) + '\n')
    roh = PASSUNG.read_text()
    passung = json.loads(roh)
    for m, dazu, _ in NEBEN:
        e = passung['methoden'][m]
        e['neben'] += [h for h in dazu if h not in e['neben'] + e['kern']]
    einzug = 1 if roh.startswith('{\n "') else 2
    PASSUNG.write_text(json.dumps(passung, ensure_ascii=False, indent=einzug) + ('\n' if roh.endswith('\n') else ''))
    print(len(profile), 'Methoden geprüft')


if __name__ == '__main__':
    main()
