"""Beschriftet nur die Stellen nach, die neue Katalogeinträge betreffen, statt ganze Abläufe erneut zu bezahlen.

  python scripts/kettenfix/vergleich/nachbeschriften.py fragen <eingaben.jsonl> <ergebnisse.jsonl> <pakete.jsonl> <anweisung.md>
      [--luecke=6] [--paket=40] [--probe=200]
  python scripts/kettenfix/vergleich/beschriften.py <pakete.jsonl> <antworten.jsonl> --anweisung=<anweisung.md> --modell=<id>
      --grenze=<Tokens> --stapel=1 …
  python scripts/kettenfix/vergleich/nachbeschriften.py uebernehmen <ergebnisse.jsonl> <pakete.jsonl> <antworten.jsonl> <neu.jsonl> [--ab=6]

eingaben und ergebnisse sind Ein- und Ausgabe von beschriften.py. Gefragt wird nur:
  methode, ansatz   Stellen mit einer Lücke ab --luecke, gegen die neuen Einträge
  lernhandlung      Stellen, deren Name ein Vermuten nennt, gegen act.predict
  haupthandlung     Abläufe, deren Kurzanfrage ein Vermuten nennt: bisherige Handlung oder act.predict
  kette             Angebote für Kinder unter drei: bisherige Kette oder angebot-unter-drei
Bei methode, ansatz und lernhandlung ersetzt ein neues Element das alte nur ab Passung --ab und nur, wenn es besser passt; bei
haupthandlung und kette zählt die Wahl.
--probe nimmt je Art gleich viele zufällige Fragen, um Verbrauch und Güte vor dem ganzen Lauf zu messen.
"""
import collections
import json
import os
import random
import re
import sys

from datensatz import WURZEL, lies, schreibe

NEUE = {
    'methode': '''anfangs-abschlussritual arbeitsplan-freigabe begruenden-nach-schema bewegungslied-geschichte gefuehlskarten
        global-selektiv-lesen handlungsbegleitendes-sprechen hoeren-und-handeln informationsluecke korrektives-feedback
        loesung-selbst-pruefen loesungsschema nachsteuern-lernstand pantomime-ratespiel position-vorher-nachher saetze-bauen
        schaetzen-nachmessen sinneserkundung stoerungssuche strukturierte-uebergabe
        alltagsprotokoll bibliolog comic-fotostory karten-auswerten lernende-erstellen-aufgaben menschenmodell persona
        virtuelle-ortserkundung zeitstrahl'''.split(),
    'ansatz': ['approach.' + a for a in '''multiperspektivisch prozess-vor-produkt ethisch-religioes diskriminierungssensibel minimale-hilfe
        kommunikativ-sprache gesundheitsbildung bilingualer-sachfachunterricht'''.split()],
    'lernhandlung': ['act.predict'],
}
KETTE = 'angebot-unter-drei'
FEINE = {'act.write': 'Schreiben', 'act.translate': 'Übersetzen'}  # Merkmalswerte ohne eigenen Eintrag in actions.json
VERMUTEN = re.compile(r'\bvermut|vorherzusag|\bvorhersag|\bvoraussag|\bprognos|\bprognost|\bhypothes', re.I)
KRIPPE = re.compile(r'\bkrippe|\bunter[ -]?(?:3|drei)\b(?! ?(?:Personen|Minuten|Stunden))|\bU3\b', re.I)
JAHRE = re.compile(r'\b(\d)\s*(?:[-–]|bis)\s*(\d)\s*(?:Jahre|jährig)', re.I)
MONATE = re.compile(r'\b\d+\s*(?:[-–]|bis)\s*(\d+)\s*Monate', re.I)


def unter_drei(text):
    """Ob der Kopf des Ablaufs Kinder unter drei Jahren nennt."""
    alter = [int(bis) for _, bis in JAHRE.findall(text)]
    if any(bis <= 3 for bis in alter) or any(int(m) <= 36 for m in MONATE.findall(text)):
        return True
    return bool(KRIPPE.search(text)) and not alter and not re.search(r'\bKlasse\b', text)  # sonst ist es eine Weihnachtskrippe


def fragen(eingaben, ergebnisse, schwelle=6, kopf=300):
    """Die einzelnen Rückfragen: {fall, nr, art, text} und bei haupthandlung und kette die beiden Kandidaten."""
    je, liste = {a['fall']: a for a in ergebnisse}, []
    for d in eingaben:
        a = je.get(d['fall'])
        if not a:
            continue
        stelle = {s['nr']: s for s in d['stellen']}
        for nr, _, passung, *rest in a['stellen']:
            art, text = stelle[nr]['art'], stelle[nr]['text']
            luecke = art in ('methode', 'ansatz') and passung is not None and rest and rest[0] >= schwelle
            if luecke or art == 'lernhandlung' and VERMUTEN.search(text.split(':', 1)[0]):
                liste.append({'fall': d['fall'], 'nr': nr, 'art': art, 'text': text})
        m = a['merkmale']
        if VERMUTEN.search(a['anfrage']) and m['handlung'] != 'act.predict':
            liste.append({'fall': d['fall'], 'nr': None, 'art': 'haupthandlung', 'text': a['anfrage'],
                          'kandidaten': [k for k in (m['handlung'], 'act.predict') if k]})
        if unter_drei(d['text'][:kopf]) and m['kette'] != KETTE:
            liste.append({'fall': d['fall'], 'nr': None, 'art': 'kette', 'text': a['anfrage'], 'kandidaten': [k for k in (m['kette'], KETTE) if k]})
    return liste


def lade(*teile):
    with open(os.path.join(WURZEL, 'data', *teile), encoding='utf8') as f:
        return json.load(f)


def handlungen():
    return {k['id']: k for k in eintraege(lade('fmt4', 'vokabulare', 'actions.json'))}


def eintraege(x):
    """Alle Objekte mit id und deutschem Namen, gleich wie tief die Datei sie ablegt."""
    if isinstance(x, dict) and 'id' in x and 'pref_label_de' in x:
        return [x]
    kinder = x.values() if isinstance(x, dict) else x if isinstance(x, list) else ()
    return [e for k in kinder for e in eintraege(k)]


def packe(liste, groesse):
    """Je Paket ein „Fall“ für beschriften.py; bezug führt jede Frage zu ihrem Ablauf zurück."""
    namen = {**FEINE, **{k: h['pref_label_de'] for k, h in handlungen().items()}, **{k['id']: k['label'] for k in lade('ketten.json')}}
    pakete = []
    for i in range(0, len(liste), groesse):
        stellen = []
        for nr, f in enumerate(liste[i:i + groesse], 1):
            s = {'nr': nr, 'art': f['art'], 'text': f['text'], 'bezug': [f['fall'], f['nr']]}
            if 'kandidaten' in f:
                s['kandidaten'] = [f'{k}: {namen[k]}' for k in f['kandidaten']]
            stellen.append(s)
        pakete.append({'fall': f'n-{len(pakete) + 1:05d}', 'text': '', 'vokabular': NEUE, 'stellen': stellen})
    return pakete


def anweisung():
    """Systemanweisung mit den Definitionen der neuen Einträge aus dem Katalog."""
    kurz = lambda t: ' '.join(t.split())
    methoden = [(k, m['name'], m['beschreibung']['kurz']) for k in NEUE['methode'] for m in [lade('fmt4', 'methoden', f'{k}.json')]]
    register = {a['id']: a for a in lade('fmt4', 'ansatzregister.json')['ansaetze']}
    ansaetze = [(k, register[k]['name'], f'{register[k]["beschreibung"]} Kennzeichen: {"; ".join(register[k]["kennzeichen"])}') for k in NEUE['ansatz']]
    h = handlungen()['act.predict']
    kette = next(k for k in lade('ketten.json') if k['id'] == KETTE)
    zeilen = lambda l: '\n'.join(f'{k}: {n}. {kurz(b)}' for k, n, b in l)
    return f'''Du ordnest einzelne Stellen aus Unterrichtsplanungen neuen Katalogeinträgen zu. Jede Zeile unter „Stellen“ ist eine eigene Frage: nr | art | text | kandidaten.

Prüfe streng. Die Einträge sind neu, die meisten Stellen betreffen keinen davon. „Nichts passt“ ist eine gute Antwort.

art methode, ansatz, lernhandlung: Welcher Eintrag aus der Liste dieser Art beschreibt, was in der Stelle geschieht? Passt keiner: null.
art haupthandlung: Der Text ist eine kurze Anfrage. Welche der beiden Handlungen ist die wichtigste der Lernenden? act.predict nur, wenn das Vermuten selbst im Mittelpunkt steht, nicht wenn es nur der Einstieg in einen Versuch oder Text ist.
art kette: Der Text ist die Anfrage zu einem Angebot für Kinder unter drei. Welche der beiden Folgen trifft den Ablauf besser?

Passung 0 bis 10: 10 genau, 7 kleine Abstriche, 4 nur der Grundgedanke, 0 passt nicht (dann null).

METHODEN
{zeilen(methoden)}

ANSÄTZE
{zeilen(ansaetze)}

LERNHANDLUNG
act.predict: {h['pref_label_de']}. {kurz(h['definition_de'])} Nicht gemeint: {kurz(h['counterexample_de'])}

KETTE
{KETTE}: {kette['label']}. Kurze Gruppenzeit, in der die Kinder freiwillig wahrnehmen und mitmachen und die Fachkraft mit Worten begleitet.

Antworte nur mit einer JSON-Liste, ein Objekt je FALL, jede Stelle genau einmal, ohne Erklärung:
[{{"fall": "n-00001", "stellen": [[1, "sinneserkundung", 8], [2, null, 0]]}}]
'''


def uebernimm(ergebnisse, pakete, antworten, ab=6):
    """(neue Ergebnisse, Zahl der Änderungen je Art); die Eingaben bleiben unverändert."""
    neu, zahl = json.loads(json.dumps(ergebnisse)), collections.Counter()
    je, frage = {a['fall']: a for a in neu}, {(p['fall'], s['nr']): s for p in pakete for s in p['stellen']}
    for a in antworten:
        for nr, element, passung, *_ in a['stellen']:
            s = frage[a['fall'], nr]
            fall, stelle = s['bezug']
            if element is None:
                continue
            ziel = je[fall]
            if s['art'] in ('haupthandlung', 'kette'):
                feld = 'handlung' if s['art'] == 'haupthandlung' else 'kette'
                if ziel['merkmale'][feld] == element:
                    continue
                ziel['merkmale'][feld] = element
                if feld == 'kette':
                    ziel['kette_ok'] = list(dict.fromkeys([element, *ziel['kette_ok']]))
            else:
                i = next(i for i, x in enumerate(ziel['stellen']) if x[0] == stelle)
                if passung < ab or passung <= (ziel['stellen'][i][2] or 0):
                    continue
                ziel['stellen'][i] = [stelle, element, passung]
            zahl[s['art']] += 1
    return neu, zahl


def main():
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[2:] if a.startswith('--'))
    befehl, *dateien = [a for a in sys.argv[1:] if not a.startswith('--')]
    if befehl == 'fragen':
        ein, erg, aus, text = dateien
        liste = fragen(lies(ein), lies(erg), int(schalter.get('luecke', 6)))
        print('Fragen:', dict(collections.Counter(f['art'] for f in liste)))
        if n := int(schalter.get('probe', 0)):
            random.Random(42).shuffle(liste)
            arten = collections.defaultdict(list)
            for f in liste:
                arten[f['art']].append(f)
            liste = [f for a in arten.values() for f in a[:n // len(arten)]]
        pakete = packe(liste, int(schalter.get('paket', 40)))
        schreibe(aus, pakete)
        with open(text, 'w', encoding='utf8', newline='\n') as f:
            f.write(anweisung())
        print(f'{len(liste)} Fragen in {len(pakete)} Paketen')
    elif befehl == 'uebernehmen':
        erg, pakete, antworten, aus = dateien
        neu, zahl = uebernimm(lies(erg), lies(pakete), lies(antworten), int(schalter.get('ab', 6)))
        schreibe(aus, neu)
        print('Geändert:', dict(zahl))
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
