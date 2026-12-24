"""Beschriftet Unterrichtsabläufe mit einem Claude-Modell: Stundenmerkmale, Kurzanfrage, Ketten und FMT-Elemente.

  python scripts/kettenfix/vergleich/beschriften.py <eingaben.jsonl> <ergebnis.jsonl> --anweisung=<datei.md> --modell=<id>
      --grenze=<Tokens> [--stapel=10] [--parallel=6] [--aufwand=low] [--schwach=<schwache-stellen.jsonl>]

Eingabe je Zeile: fall, text (gekürzter Ablauf) und stellen: [{nr, art, text, kandidaten: ["<id>: <Name>", …]}].
Ohne kandidaten gilt das feste Vokabular der Elementart (GESCHLOSSEN, bei art „kette“ alle Ketten); es steht in der Anweisung.
Das Modell antwortet je Stapel mit einer JSON-Liste aus
  {"fall", "anfrage", "merkmale": {…, "kette"}, "kette_ok": […], "stellen": [[nr, "<id>"|null, Passung, "Stichwort"], …]}

Passung des Elements zur Stelle (nicht die Sicherheit des Modells): 3 passt genau, 2 mit Abstrichen, 1 nur notdürftig,
0 kein Kandidat passt (id null). Bei 0 und 1 nennt ein Stichwort, was fehlt. Ob dem Katalog etwas fehlt oder nur der
richtige Kandidat nicht dabei war, klärt danach ein Abgleich mit dem ganzen Katalog.

Aufruf über „claude -p“ ohne Werkzeuge, Einstellungen, MCP und Projektdateien, damit nur Anweisung und Stapel bezahlt
werden. Jede geprüfte Antwort wird sofort angehängt; derselbe Aufruf setzt fort. Ungültige Antworten werden einmal
wiederholt. Hält an, wenn --grenze (alle Tokens dieses Laufs) erreicht ist oder das Kontingent aufgebraucht ist.
"""
import collections
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
from concurrent.futures import ThreadPoolExecutor

ARTEN_VERBRAUCH = ('input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens', 'output_tokens')
ANHALTEN = ('limit', 'authenticat', 'signed in', 'log in', 'credit')
GESCHLOSSEN = {
    'phase': {'orientierung', 'erwerb', 'verstehen', 'anwendung', 'problemloesen', 'konsolidierung', 'metakognition', 'diagnose',
              'organisation', 'alternative'},
    'lernhandlung': {'act.' + h for h in (
        'analyse ask communicate compare create describe execute_procedure explain explore give_feedback investigate judge justify '
        'listen_watch monitor_adjust negotiate observe perform_artistic perform_movement plan present read recall translate write').split()},
    'hilfe': {'support.access', 'support.guidance', 'support.scaffold', 'support.delegation'},
}


def aufteilen(liste, n):
    return [liste[i:i + n] for i in range(0, len(liste), n)]


def pruefe(a, ein, erlaubt):
    """Fehlertext oder None, wenn die Antwort vollständig und im Vokabular ist."""
    try:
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
        fest = {**GESCHLOSSEN, 'kette': erlaubt['kette']}
        soll = {s['nr']: {k.split(':', 1)[0].strip() for k in s['kandidaten']} if 'kandidaten' in s else fest[s['art']]
                for s in ein['stellen']}
        if sorted(s[0] for s in a['stellen']) != sorted(soll):
            return f'Stellen {sorted(soll)} erwartet'
        for nr, element, passung, *stichwort in a['stellen']:
            if passung not in (0, 1, 2, 3):
                return f'Stelle {nr}: Passung {passung}'
            if (passung == 0) != (element is None):
                return f'Stelle {nr}: Passung 0 nur ohne Element'
            if element is not None and element not in soll[nr]:
                return f'Stelle {nr}: {element} war kein Kandidat'
            if passung < 2 and not (stichwort and str(stichwort[0]).strip()):
                return f'Stelle {nr}: Stichwort fehlt'
    except (TypeError, KeyError, ValueError, AttributeError, IndexError) as e:
        return f'falsche Form: {type(e).__name__} {e}'
    return None


def arbeite(eingaben, aus, rufe, erlaubt, stapel=10, parallel=6, grenze=0, versuche=2):
    """Beschriftet alle noch fehlenden Fälle; rufe(stapel) liefert (Antworten, usage) oder wirft."""
    fertig = set()
    if os.path.exists(aus):
        with open(aus, encoding='utf8') as f:
            fertig = {json.loads(z)['fall'] for z in f}
    open(aus, 'a', encoding='utf8').close()  # auch ohne ein einziges Ergebnis lesbar
    schloss, verbrauch = threading.Lock(), collections.Counter()
    stand = {'fertig': len(fertig), 'offen': {}, 'angehalten': None}

    def bearbeite(faelle):
        if stand['angehalten']:
            return
        try:
            antworten, usage = rufe(faelle)
        except Exception as e:  # ein gescheiterter Stapel darf die übrigen nicht mitreißen
            with schloss:
                stand['offen'].update({d['fall']: str(e)[:300] for d in faelle})
                if any(w in str(e).lower() for w in ANHALTEN):
                    stand['angehalten'] = str(e)[:300]
            return
        je = {a.get('fall'): a for a in antworten if isinstance(a, dict)}
        with schloss, open(aus, 'a', encoding='utf8', newline='\n') as f:
            verbrauch.update({k: usage.get(k) or 0 for k in ARTEN_VERBRAUCH})
            verbrauch.update({'aufrufe': 1, 'denken': (usage.get('output_tokens_details') or {}).get('thinking_tokens') or 0,
                              'dauer_ms': usage.get('dauer_ms') or 0})
            for d in faelle:
                fehler = pruefe(je.get(d['fall']), d, erlaubt)
                if fehler:
                    stand['offen'][d['fall']] = fehler
                    continue
                a = je[d['fall']]
                k = a['merkmale']['kette']
                a['kette_ok'] = list(dict.fromkeys([k] * (k is not None) + a['kette_ok']))  # manche Modelle nennen nur die weiteren
                f.write(json.dumps(a, ensure_ascii=False) + '\n')
                stand['offen'].pop(d['fall'], None)
                fertig.add(d['fall'])
            stand['fertig'] = len(fertig)
            if grenze and sum(verbrauch[k] for k in ARTEN_VERBRAUCH) >= grenze and not stand['angehalten']:
                stand['angehalten'] = 'Tokengrenze erreicht'
            print(f'{len(fertig)} von {len(eingaben)}, {sum(verbrauch[k] for k in ARTEN_VERBRAUCH)} Tokens', flush=True)

    for _ in range(versuche):
        rest = [d for d in eingaben if d['fall'] not in fertig]
        if not rest or stand['angehalten']:
            break
        with ThreadPoolExecutor(parallel) as p:
            list(p.map(bearbeite, aufteilen(rest, stapel)))
    stand['verbrauch'] = dict(verbrauch)
    return stand


def schwache_stellen(eingaben, ergebnisse):
    """Stellen mit Passung 0 oder 1, gruppiert nach Elementart und Stichwort, häufigste zuerst."""
    art = {(d['fall'], s['nr']): s['art'] for d in eingaben for s in d['stellen']}
    gruppen = {}
    for a in ergebnisse:
        for nr, element, passung, *stichwort in a['stellen']:
            if passung < 2:
                k = (art[a['fall'], nr], ' '.join(str(stichwort[0]).casefold().split()))
                g = gruppen.setdefault(k, {'art': k[0], 'stichwort': k[1], 'anzahl': 0, 'nichts_passt': 0, 'naechste': [], 'stellen': []})
                g['anzahl'] += 1
                g['nichts_passt'] += passung == 0
                if element and element not in g['naechste']:
                    g['naechste'].append(element)
                g['stellen'].append(f'{a["fall"]}#{nr}')
    return sorted(gruppen.values(), key=lambda g: (g['art'], -g['anzahl'], g['stichwort']))


def claude(anweisung, modell, aufwand):
    programm, leer = shutil.which('claude'), tempfile.mkdtemp()
    if not programm:
        raise SystemExit('claude nicht gefunden')

    def rufe(faelle):
        felder = ('fall', 'text', 'stellen')
        frage = json.dumps([{k: d[k] for k in felder} for d in faelle], ensure_ascii=False, separators=(',', ':'))
        r = subprocess.run([programm, '-p', '--model', modell, '--effort', aufwand, '--safe-mode', '--strict-mcp-config', '--tools', '',
                            '--no-session-persistence', '--output-format', 'json', '--system-prompt-file', anweisung],
                           input=frage, capture_output=True, text=True, encoding='utf8', cwd=leer, timeout=900)
        try:
            d = json.loads(r.stdout)
        except ValueError:
            raise RuntimeError((r.stderr or r.stdout or 'keine Antwort').strip()[-300:]) from None
        if d.get('is_error'):
            raise RuntimeError(str(d.get('result')))
        t = d['result']
        try:
            antworten = json.loads(t[t.index('['):t.rindex(']') + 1])
        except ValueError:
            antworten = []  # zählt als ungültig, der Verbrauch bleibt erfasst
        return antworten, {**d['usage'], 'dauer_ms': d.get('duration_ms')}
    return rufe


def main():
    from datensatz import lies, schreibe, vokabular, SETFIT
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    ein_datei, aus = [a for a in sys.argv[1:] if not a.startswith('--')]
    eingaben = lies(ein_datei)
    alt = lies(os.path.join(SETFIT, 'daten-final.jsonl'))
    erlaubt = {z: w - {None} for z, w in vokabular(alt).items()}
    stand = arbeite(eingaben, aus, claude(os.path.abspath(schalter['anweisung']), schalter['modell'], schalter.get('aufwand', 'low')),
                    erlaubt, int(schalter.get('stapel', 10)), int(schalter.get('parallel', 6)), int(schalter['grenze']))
    print(json.dumps(stand, ensure_ascii=False, indent=1))
    if 'schwach' in schalter:
        schreibe(schalter['schwach'], schwache_stellen(eingaben, lies(aus)))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
