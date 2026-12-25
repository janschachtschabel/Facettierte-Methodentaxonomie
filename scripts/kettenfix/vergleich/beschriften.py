"""Beschriftet Unterrichtsabläufe mit einem Claude-Modell: Stundenmerkmale, Kurzanfrage, Ketten und FMT-Elemente.

  python scripts/kettenfix/vergleich/beschriften.py <eingaben.jsonl> <ergebnis.jsonl> --anweisung=<datei.md> --modell=<id>
      --grenze=<Tokens> [--stapel=10] [--parallel=6] [--aufwand=low] [--voll=0.95] [--last=60 --start=2 --hoechstens=<datei>] [--schwach=<luecken.jsonl> --luecke=6]

Eingabe je Zeile: fall, text (gekürzter Ablauf) und stellen: [{nr, art, text, kandidaten: ["<id>: <Name>", …]}].
Ohne kandidaten gilt das feste Vokabular der Elementart (GESCHLOSSEN, bei art „kette“ alle Ketten); es steht in der Anweisung.
Trägt eine Zeile ein eigenes „vokabular“ (Elementart → Kennungen), fragt sie nur Stellen ab, ohne Kurzanfrage, Merkmale und Lücke
(nachbeschriften.py).
Das Modell antwortet je Stapel mit einer JSON-Liste aus
  {"fall", "anfrage", "merkmale": {…, "kette"}, "kette_ok": […], "stellen": [[nr, "<id>"|null, Passung], [nr, "<id>"|null, Passung, Lücke, "Stichwort"], …]}

Zwei getrennte Angaben, beide 0 bis 10. Passung: wie gut das Element die Stelle trifft (10 genau, 7 kleine Abstriche, 4 nur der
Grundgedanke, 0 kein Kandidat, id null). Lücke, nur bei Passung bis 4: wie sehr die Stelle ein eigenes, wiederverwendbares
didaktisches Element zeigt, das kein Kandidat abdeckt (0 Randdetail, 3 Variante, 6 eigenes Element als Nebensache, 9 bis 10 trägt
die Phase). Ab Lücke 3 nennt ein Stichwort das Element. Ist eine Ansatz-Stelle gar kein Ansatz (Lernziel, Material, Regel), lautet
die Antwort [nr, "kein-ansatz", null]. Ob dem Katalog etwas fehlt oder nur der richtige Kandidat nicht dabei war, klärt danach ein
Abgleich mit dem ganzen Katalog.

Aufruf über „claude -p“ ohne Werkzeuge, Einstellungen, MCP und Projektdateien, damit nur Anweisung und Stapel bezahlt
werden. Jede geprüfte Antwort wird sofort angehängt; derselbe Aufruf setzt fort. Ungültige Antworten werden einmal
wiederholt; ist nur höchstens ein Viertel der Stellen unbrauchbar, bleibt der Ablauf und diese Stellen heißen „ungültig“.
Hält an, wenn --grenze (alle Tokens dieses Laufs, laufende Stapel mitgerechnet) erreicht ist, die Anmeldung fehlt oder Aufrufe
kostenpflichtig würden. Ist das Kontingent des Abos fast voll, wartet der Lauf bis zur Rücksetzzeit
und beginnt mit einem Stapel; liegt sie mehr als sechs Stunden entfernt, hält er an.
Mit --last=60 sinkt oder steigt die Zahl der Aufrufe alle drei Minuten so, dass der Rechner unter dieser Auslastung bleibt.
"""
import collections
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor

ARTEN_VERBRAUCH = ('input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens', 'output_tokens')
VOLL, LANGE = 0.95, 6 * 3600  # ab dieser Auslastung eines Kontingentfensters warten; liegt die Rücksetzzeit ferner, anhalten
WEICH, LUECKE_MIT_WORT = 4, 3  # bis zu dieser Passung wird die Lücke bewertet; ab dieser Lücke mit Stichwort
ANHALTEN = ('limit', 'authenticat', 'signed in', 'log in', 'credit')
GESCHLOSSEN = {
    'phase': {'orientierung', 'erwerb', 'verstehen', 'anwendung', 'problemloesen', 'konsolidierung', 'metakognition', 'diagnose',
              'organisation', 'alternative'},
    'lernhandlung': {'act.' + h for h in (
        'analyse ask communicate compare create describe execute_procedure explain explore give_feedback investigate judge justify '
        'listen_watch monitor_adjust negotiate observe perform_artistic perform_movement plan predict present read recall translate write').split()},
    'hilfe': {'support.access', 'support.guidance', 'support.scaffold', 'support.delegation'},
}


KEIN_ANSATZ = 'kein-ansatz'
SIEB_NAME = re.compile(r'''^(?:\S+\s+){0,2}(?:Material|Medien|Ausstattung|Arbeitsumgebung|Lernumgebung|Raum|Räum|Stationsbereich|Sitzordnung|Sozialform|
    Gruppengröße|Gruppenorganisation|Kursorganisation|Unterrichtsrahmen|Organisatorisch|Zeitrahmen|Zeitplan|Zeitliche|Stundendauer|Rahmenbedingung|
    Sicherheits(?!gefühl)|Arbeitssicherheit|Aufsicht|Lernziel|Stundenziel|Kompetenzziel|Einzel-|Einzelarbeit)''', re.X | re.I)
SIEB_ZIEL = re.compile(r'(?:SuS|Schüler\S*|Kinder|Lernende\S*|Teilnehmende\S*|Auszubildende\S*|Studierende\S*) sollen .*'
                       r'(?:kennen|können|nennen|benennen|beschreiben|erklären|anwenden|zuordnen|bestimmen|berechnen|unterscheiden|verstehen)\b')


def ist_kein_ansatz(text):
    """Erkennt „Ansatz“-Stellen, die nur Material, Raum, Zeit, Sozialform, Sicherheitsregel oder ein Lernziel nennen."""
    name, _, beschreibung = text.partition(':')
    return bool(SIEB_NAME.search(name) or SIEB_ZIEL.search(beschreibung))


def ist_wert(x):
    return type(x) is int and 0 <= x <= 10


class Kontingentende(RuntimeError):
    """Das Abo-Kontingent lehnt weitere Aufrufe ab; kontingent wie aus lies_strom."""

    def __init__(self, kontingent):
        super().__init__('Kontingent aufgebraucht')
        self.kontingent = kontingent


def lies_strom(text):
    """(Ergebnis, Kontingent) aus der stream-json-Ausgabe; das Kontingent nennt je Fenster Auslastung und Rücksetzzeit."""
    ergebnis = kontingent = None
    for z in text.splitlines():
        try:
            d = json.loads(z)
        except ValueError:
            continue
        if isinstance(d, dict) and d.get('type') == 'result':
            ergebnis = d
        elif isinstance(d, dict) and d.get('type') == 'rate_limit_event':
            i = d['rate_limit_info']
            kontingent = {'fenster': {n: (f.get('utilization') or 0, f.get('resetsAt')) for n, f in (i.get('unifiedWindows') or {}).items()},
                          'zurueck': i.get('resetsAt'), 'kostenpflichtig': bool(i.get('isUsingOverage')), 'abgelehnt': i.get('status') == 'rejected'}
    return ergebnis, kontingent


def lies_antworten(text):
    """Alle lesbaren Fall-Objekte der Antwort; ein Formfehler in einem Fall kostet die übrigen nicht."""
    antworten, lese = [], json.JSONDecoder().raw_decode
    for m in re.finditer(r'\{\s*"fall"', text):
        try:
            antworten.append(lese(text, m.start())[0])
        except ValueError:
            pass
    return antworten


def eingabetext(faelle):
    """Ein Stapel als knapper Text: jede Kandidatenbeschreibung nur einmal, je Stelle eine Zeile „nr | art | text | kandidaten“."""
    namen = dict(k.split(': ', 1) for d in faelle for s in d['stellen'] for k in s.get('kandidaten', []))
    teile = ['ELEMENTE (Kennung: Name)', *(f'{k}: {n}' for k, n in sorted(namen.items()))]
    for d in faelle:
        teile += ['', f'=== FALL {d["fall"]} ===', d['text'], 'Stellen:']
        for s in d['stellen']:
            zeile = [str(s['nr']), s['art'], ' '.join(s['text'].replace('|', '/').split())]
            if 'kandidaten' in s:
                zeile.append(', '.join(k.split(': ', 1)[0] for k in s['kandidaten']) or '–')
            teile.append(' | '.join(zeile))
    return '\n'.join(teile) + '\n'


def aufteilen(liste, n):
    return [liste[i:i + n] for i in range(0, len(liste), n)]


def pruefe_merkmale(a, erlaubt):
    if not (a['anfrage'] or '').strip():
        return 'anfrage leer'
    m = a['merkmale']
    if fehlt := [z for z in erlaubt if z not in m]:
        return f'merkmale fehlen: {", ".join(fehlt)}'
    for z, werte in erlaubt.items():
        if m[z] is not None and m[z] not in werte:
            return f'unbekannter Wert {z}={m[z]}'
    if falsch := [k for k in a['kette_ok'] if k not in erlaubt['kette']]:
        return f'unbekannte Kette {falsch[0]}'


def pruefe(a, ein, erlaubt):
    """Fehlertext oder None, wenn die Antwort vollständig und im Vokabular ist."""
    try:
        nur_stellen = 'vokabular' in ein
        if not nur_stellen and (fehler := pruefe_merkmale(a, erlaubt)):
            return fehler
        fest = ein['vokabular'] if nur_stellen else {**GESCHLOSSEN, 'kette': erlaubt['kette']}
        soll = {s['nr']: {k.split(':', 1)[0].strip() for k in s['kandidaten']} if 'kandidaten' in s else fest[s['art']]
                for s in ein['stellen']}
        if sorted(s[0] for s in a['stellen']) != sorted(soll):
            return f'Stellen {sorted(soll)} erwartet'
        art = {s['nr']: s['art'] for s in ein['stellen']}
        for nr, element, passung, *rest in a['stellen']:
            if element == KEIN_ANSATZ:
                if art[nr] != 'ansatz':
                    return f'Stelle {nr}: {KEIN_ANSATZ} gilt nur bei Ansätzen'
                if passung is not None:
                    return f'Stelle {nr}: {KEIN_ANSATZ} steht ohne Passung'
                continue
            if not ist_wert(passung):
                return f'Stelle {nr}: Passung {passung}'
            if (passung == 0) != (element is None):
                return f'Stelle {nr}: Passung 0 nur ohne Element'
            if element is not None and element not in soll[nr]:
                return f'Stelle {nr}: {element} war kein Kandidat'
            if passung <= WEICH and not nur_stellen:
                if not rest:
                    return f'Stelle {nr}: Lücke fehlt'
                if not ist_wert(rest[0]):
                    return f'Stelle {nr}: Lücke {rest[0]}'
                if rest[0] >= LUECKE_MIT_WORT and not str((rest + [None])[1] or '').strip():
                    return f'Stelle {nr}: Stichwort fehlt'
    except (TypeError, KeyError, ValueError, AttributeError, IndexError) as e:
        return f'falsche Form: {type(e).__name__} {e}'
    return None


def bereinige(a):
    """Harmlose Formfehler: „kennung: Name“ statt Kennung, ein Element trotz Passung 0, eine Lücke trotz guter Passung."""
    if isinstance(a, dict) and isinstance(a.get('stellen'), list):
        for s in a['stellen']:
            if isinstance(s, list) and len(s) > 3 and ist_wert(s[2]) and s[2] > WEICH:
                del s[3:]
            if isinstance(s, list) and len(s) > 1 and isinstance(s[1], str):
                s[1] = s[1].split(':', 1)[0].strip()
                if s[1] != KEIN_ANSATZ and len(s) > 2 and s[2] == 0:
                    s[1] = None
    return a


def rette(a, ein, erlaubt):
    """Bei höchstens einem Viertel unbrauchbarer Stellen: Antwort mit diesen Stellen als „ungültig“ (ohne Passung), sonst None."""
    if not isinstance(a, dict) or not isinstance(a.get('stellen'), list) or pruefe({**a, 'stellen': []}, {**ein, 'stellen': []}, erlaubt):
        return None
    je = {}
    for s in a['stellen']:
        if isinstance(s, list) and s and isinstance(s[0], int):
            je.setdefault(s[0], s)
    neu, schlecht = [], 0
    for s in ein['stellen']:
        wahl = je.get(s['nr'])
        if wahl is None or pruefe({**a, 'stellen': [wahl]}, {**ein, 'stellen': [s]}, erlaubt):
            wahl, schlecht = [s['nr'], None, None, 'ungültig'], schlecht + 1
        neu.append(wahl)
    return ({**a, 'stellen': neu}, schlecht) if schlecht * 4 <= len(neu) else None


def arbeite(eingaben, aus, rufe, erlaubt, stapel=10, parallel=6, grenze=0, versuche=2, warte=time.sleep, uhr=time.time, voll=VOLL):
    """Beschriftet alle noch fehlenden Fälle; rufe(stapel) liefert (Antworten, usage) oder wirft."""
    fertig = set()
    if os.path.exists(aus):
        with open(aus, encoding='utf8') as f:
            fertig = {json.loads(z)['fall'] for z in f}
    open(aus, 'a', encoding='utf8').close()  # auch ohne ein einziges Ergebnis lesbar
    schloss, verbrauch = threading.Lock(), collections.Counter()
    stand = {'fertig': len(fertig), 'offen': {}, 'angehalten': None, 'stellen_ungueltig': 0}
    laufend, pause = [0], [0]  # pause: Uhrzeit, bis zu der das Kontingent voll ist
    einzeln = threading.Lock()  # nach einer Pause geht zuerst nur ein Stapel hinaus

    def merke(k):
        """Kontingent auswerten (im Schloss)."""
        if not k:
            return
        stand['kontingent'] = k['fenster']
        if k['kostenpflichtig']:
            stand['angehalten'] = 'Aufrufe würden kostenpflichtig'
        for name, (a, z) in k['fenster'].items():
            if a >= voll and z and z - uhr() > LANGE and not stand['angehalten']:
                stand['angehalten'] = f'Kontingent {name} bei {100 * a:.0f} %'
        volle = [z for a, z in k['fenster'].values() if a >= voll and z] or ([k['zurueck'] or uhr() + 1800] if k['abgelehnt'] else [])
        if volle:
            pause[0] = max(pause[0], *volle)

    def summe():
        return sum(verbrauch[k] for k in ARTEN_VERBRAUCH)

    def bearbeite(faelle):
        if pause[0]:
            with einzeln:
                if pause[0] and not stand['angehalten']:
                    dauer = max(0, pause[0] - uhr()) + 60
                    print(f'Kontingent voll, warte {dauer / 60:.0f} min', flush=True)
                    warte(dauer)
                    pause[0] = 0
                    return einmal(faelle)
        einmal(faelle)

    def einmal(faelle):
        with schloss:
            # laufende Stapel mitrechnen, sonst überschreiten sie die Grenze noch nach dem Anhalten
            je_stapel = summe() / verbrauch['aufrufe'] if verbrauch['aufrufe'] else 0
            if grenze and not stand['angehalten'] and summe() + (laufend[0] + 1) * je_stapel > grenze:
                stand['angehalten'] = 'Tokengrenze erreicht'
            if stand['angehalten']:
                return
            laufend[0] += 1
        try:
            antworten, usage = rufe(faelle)
        except Exception as e:  # ein gescheiterter Stapel darf die übrigen nicht mitreißen
            with schloss:
                laufend[0] -= 1
                stand['offen'].update({d['fall']: str(e)[:300] for d in faelle})
                if isinstance(e, Kontingentende):
                    merke(e.kontingent)
                    abgelehnt[0] = True
                elif any(w in str(e).lower() for w in ANHALTEN):
                    stand['angehalten'] = str(e)[:300]
            return
        je = {a.get('fall'): bereinige(a) for a in antworten if isinstance(a, dict)}
        with schloss, open(aus, 'a', encoding='utf8', newline='\n') as f:
            laufend[0] -= 1
            merke(usage.get('kontingent'))
            verbrauch.update({k: usage.get(k) or 0 for k in ARTEN_VERBRAUCH})
            verbrauch.update({'aufrufe': 1, 'denken': (usage.get('output_tokens_details') or {}).get('thinking_tokens') or 0,
                              'dauer_ms': usage.get('dauer_ms') or 0})
            for d in faelle:
                fehler = pruefe(je.get(d['fall']), d, erlaubt)
                if fehler and (gerettet := rette(je.get(d['fall']), d, erlaubt)):
                    je[d['fall']], schlecht = gerettet
                    stand['stellen_ungueltig'] += schlecht
                elif fehler:
                    stand['offen'][d['fall']] = fehler
                    print(f'ungültig {d["fall"]}: {fehler}', flush=True)
                    continue
                a = je[d['fall']]
                if 'vokabular' not in d:
                    k = a['merkmale']['kette']
                    a['kette_ok'] = list(dict.fromkeys([k] * (k is not None) + a['kette_ok']))  # manche Modelle nennen nur die weiteren
                f.write(json.dumps(a, ensure_ascii=False) + '\n')
                stand['offen'].pop(d['fall'], None)
                fertig.add(d['fall'])
            stand['fertig'] = len(fertig)
            if grenze and summe() >= grenze and not stand['angehalten']:
                stand['angehalten'] = 'Tokengrenze erreicht'
            print(f'{len(fertig)} von {len(eingaben)}, {summe()} Tokens', flush=True)

    abgelehnt = [False]
    while versuche:
        rest = [d for d in eingaben if d['fall'] not in fertig]
        if not rest or stand['angehalten']:
            break
        abgelehnt[0] = False
        with ThreadPoolExecutor(parallel) as p:
            list(p.map(bearbeite, aufteilen(rest, stapel)))
        versuche -= not abgelehnt[0]  # vom Kontingent abgelehnte Stapel zählen nicht als Versuch
    stand['verbrauch'] = dict(verbrauch)
    return stand


def schwache_stellen(eingaben, ergebnisse, schwelle):
    """Stellen mit einer Lücke ab der Schwelle, gruppiert nach Elementart und Stichwort, häufigste zuerst."""
    art = {(d['fall'], s['nr']): s['art'] for d in eingaben for s in d['stellen']}
    gruppen = {}
    for a in ergebnisse:
        for nr, element, passung, *rest in a['stellen']:
            if passung is not None and rest and rest[0] >= schwelle:
                k = (art[a['fall'], nr], ' '.join(str(rest[1]).casefold().split()))
                g = gruppen.setdefault(k, {'art': k[0], 'stichwort': k[1], 'anzahl': 0, 'nichts_passt': 0, 'naechste': [], 'stellen': []})
                g['anzahl'] += 1
                g['nichts_passt'] += passung == 0
                if element and element not in g['naechste']:
                    g['naechste'].append(element)
                g['stellen'].append(f'{a["fall"]}#{nr}')
    return sorted(gruppen.values(), key=lambda g: (g['art'], -g['anzahl'], g['stichwort']))


class Drossel:
    """Begrenzt gleichzeitige Aufrufe so, dass der ganze Rechner unter einer Auslastung bleibt (mindestens ein Aufruf läuft)."""

    def __init__(self, hoechstens, last, start=2):
        self.hoechstens, self.last, self.plaetze, self.laufend, self.frei = hoechstens, last, min(start, hoechstens), 0, threading.Condition()
        self.reserve = 3  # GB Arbeitsspeicher, die frei bleiben sollen

    def regle(self, wert, frei_gb=99):
        """Rechner zu voll oder Speicherreserve angebrochen: weniger Aufrufe; deutlich darunter: mehr, bei viel Luft drei auf einmal."""
        with self.frei:
            alt = self.plaetze
            if frei_gb < self.reserve:
                self.plaetze = max(1, alt - 2)
            elif wert > self.last:
                self.plaetze = max(1, alt - 1)
            elif wert < self.last - 8 and frei_gb >= self.reserve + 1:
                self.plaetze = alt + (3 if wert < self.last - 20 else 1)
            self.plaetze = min(self.hoechstens, self.plaetze)
            self.frei.notify_all()
        print(f'{time.strftime("%H:%M:%S")} Last {wert:.0f} %, frei {frei_gb:.1f} GB, Aufrufe {alt} → {self.plaetze}', flush=True)

    def messe(self, datei=None, sekunden=180):
        """Regelt laufend nach; die Datei ändert ohne Neustart die Höchstzahl und, als zweite Zahl, die Speicherreserve in GB."""
        import psutil
        while True:
            wert = psutil.cpu_percent(sekunden)
            if datei and os.path.exists(datei):
                with open(datei, encoding='utf8') as f:
                    zahlen = f.read().split()
                self.hoechstens, self.reserve = int(zahlen[0]), float((zahlen + [3])[1])
            self.regle(wert, psutil.virtual_memory().available / 2**30)

    def umhuelle(self, rufe):
        def gedrosselt(faelle):
            with self.frei:
                self.frei.wait_for(lambda: self.laufend < self.plaetze)
                self.laufend += 1
            try:
                return rufe(faelle)
            finally:
                with self.frei:
                    self.laufend -= 1
                    self.frei.notify_all()
        return gedrosselt


def claude(anweisung, modell, aufwand):
    programm, leer = shutil.which('claude'), tempfile.mkdtemp()
    if not programm:
        raise SystemExit('claude nicht gefunden')

    def rufe(faelle):
        r = subprocess.run([programm, '-p', '--model', modell, '--effort', aufwand, '--safe-mode', '--strict-mcp-config', '--tools', '',
                            '--no-session-persistence', '--output-format', 'stream-json', '--verbose', '--system-prompt-file', anweisung],
                           input=eingabetext(faelle), capture_output=True, text=True, encoding='utf8', cwd=leer, timeout=900)
        d, kontingent = lies_strom(r.stdout)
        if (not d or d.get('is_error')) and kontingent and kontingent['abgelehnt']:
            raise Kontingentende(kontingent)
        if not d:
            raise RuntimeError((r.stderr or r.stdout or 'keine Antwort').strip()[-300:])
        if d.get('is_error'):
            raise RuntimeError(str(d.get('result')))
        antworten = lies_antworten(d['result'])
        if len(antworten) < len(faelle):  # zur Ursachensuche; der Verbrauch bleibt erfasst
            with open(os.path.join(tempfile.gettempdir(), 'beschriften-unlesbar.txt'), 'a', encoding='utf8') as f:
                f.write(f'##### {len(antworten)} von {len(faelle)} gelesen, Ende: {d.get("stop_reason")}\n{d["result"]}\n')
        return antworten, {**d['usage'], 'dauer_ms': d.get('duration_ms'), 'kontingent': kontingent}
    return rufe


def main():
    from datensatz import lies, schreibe, vokabular, SETFIT
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    ein_datei, aus = [a for a in sys.argv[1:] if not a.startswith('--')]
    eingaben = lies(ein_datei)
    alt = lies(os.path.join(SETFIT, 'daten-final.jsonl'))
    erlaubt = {z: w - {None} for z, w in vokabular(alt).items()}
    rufe, parallel = claude(os.path.abspath(schalter['anweisung']), schalter['modell'], schalter.get('aufwand', 'low')), int(schalter.get('parallel', 6))
    if 'last' in schalter:
        drossel = Drossel(parallel, float(schalter['last']), int(schalter.get('start', 2)))
        threading.Thread(target=drossel.messe, args=(schalter.get('hoechstens'),), daemon=True).start()
        rufe = drossel.umhuelle(rufe)
    stand = arbeite(eingaben, aus, rufe, erlaubt, int(schalter.get('stapel', 10)), parallel, int(schalter['grenze']), voll=float(schalter.get('voll', VOLL)))
    print(json.dumps(stand, ensure_ascii=False, indent=1))
    if 'schwach' in schalter:
        schreibe(schalter['schwach'], schwache_stellen(eingaben, lies(aus), int(schalter.get('luecke', 6))))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
