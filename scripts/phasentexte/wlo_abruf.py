"""Schritt 2: holt die WLO-Treffer zu den Suchen aus plane.mts (nur Standardbibliothek, läuft auf jedem Rechner mit Zugang zu WLO).

  python -I scripts/phasentexte/wlo_abruf.py <suchen.jsonl> <treffer.jsonl> [--parallel=4,8,16] [--sekunden=540]

Jede Suche hat mehrere Stufen von eng nach weit; die nächste läuft nur, wenn weniger als vier Treffer da sind. Mehrere Werte bei
--parallel teilen die offenen Suchen in gleich große Abschnitte mit so vielen gleichzeitigen Anfragen. Scheitern über 2 % der
Suchen oder verdoppelt sich die mittlere Antwortzeit, bleibt es bei der letzten guten Zahl. Ein neuer Aufruf holt nur, was fehlt.
--sekunden beendet den Aufruf nach dieser Zeit geordnet; „offen“ in der Ausgabe sagt, wie viele Suchen noch fehlen.
"""
import concurrent.futures
import json
import os
import statistics
import sys
import threading
import time
import urllib.error
import urllib.request

URL = ('https://redaktion.openeduhub.net/edu-sharing/rest/search/v1/queries/-home-/mds_oeh/ngsearch'
       '?contentType=FILES&maxItems=24&skipCount=0&propertyFilter=-all-')
GENUG = 4
VERSUCHE = 3
TEXT_MAX = 600
# Was normalizeWloNodes (apps/server/src/routes/oer.ts) und die Auswahl je Phase lesen.
FELDER = ('cclom:title', 'cm:title', 'cm:name', 'cclom:general_description', 'cm:description', 'cclom:general_keyword', 'ccm:wwwurl', 'cclom:location',
          'ccm:replicationsourceid', 'ccm:oeh_lrt_aggregated_DISPLAYNAME', 'ccm:oeh_lrt_DISPLAYNAME', 'ccm:taxonid_DISPLAYNAME',
          'ccm:educationalcontext_DISPLAYNAME', 'ccm:commonlicense_key', 'ccm:commonlicense_key_DISPLAYNAME', 'ccm:commonlicense_cc_version')


def kurz(n):
    e = n.get('properties') or {}
    return {'ref': {'id': (n.get('ref') or {}).get('id')}, 'name': n.get('name'), 'properties': {k: [w[:TEXT_MAX] if isinstance(w, str) else w for w in e[k][:12]] for k in FELDER if e.get(k)}}


def anfrage(url, kriterien, pause, zeiten):
    """Knoten einer Anfrage; nach Fehlern mit wachsender Pause noch zweimal."""
    daten = json.dumps({'criteria': kriterien}).encode()
    kopf = {'Accept': 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'FMT-Methodendatenbank/1.5'}
    for versuch in range(VERSUCHE):
        t = time.monotonic()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, daten, kopf), timeout=30) as r:
                nodes = json.load(r).get('nodes') or []
            zeiten.append(time.monotonic() - t)
            return nodes
        except urllib.error.HTTPError as e:
            if e.code < 500 and e.code != 429:
                raise
        except (OSError, ValueError):
            pass
        if versuch + 1 < VERSUCHE:
            time.sleep(pause * 3 ** versuch)
    raise OSError('keine Antwort')


def hole(s, url, pause, zeiten):
    nodes, n = {}, 0
    for kriterien in s['stufen']:
        n += 1
        for k in anfrage(url, kriterien, pause, zeiten):
            nodes.setdefault((k.get('ref') or {}).get('id'), kurz(k))
        if len(nodes) >= GENUG:
            break
    return {'suche': s['suche'], 'anfragen': n, 'nodes': list(nodes.values())}


def abschnitt(suchen, o, parallel, url, pause, ende):
    zeiten, sperre, gescheitert, fertig = [], threading.Lock(), 0, []
    start = time.monotonic()

    def eine(s):
        if time.monotonic() > ende:
            return
        d = hole(s, url, pause, zeiten)
        with sperre:
            o.write(json.dumps(d, ensure_ascii=False) + '\n')
            o.flush()
            fertig.append(d['suche'])

    with concurrent.futures.ThreadPoolExecutor(parallel) as pool:
        for f in [pool.submit(eine, s) for s in suchen]:
            try:
                f.result()
            except OSError:
                gescheitert += 1
    dauer = time.monotonic() - start
    z = sorted(zeiten)
    return {'parallel': parallel, 'suchen': len(fertig) + gescheitert, 'gescheitert': gescheitert, 'anfragen': len(z), 'sekunden': round(dauer, 1),
            'suchen_je_s': round(len(fertig) / dauer, 2) if dauer else None,
            'median_s': round(statistics.median(z), 3) if z else None, 'p95_s': round(z[int(len(z) * .95)], 3) if z else None}


def lauf(suchen, aus, stufen, url=URL, pause=2, sekunden=float('inf')):
    ende = time.monotonic() + sekunden
    fertig = set()
    if os.path.exists(aus):
        with open(aus, encoding='utf8') as f:
            fertig = {json.loads(z)['suche'] for z in f if z.strip()}
    offen = [s for s in suchen if s['suche'] not in fertig]
    n = -(-len(offen) // len(stufen))
    berichte, parallel, erster, geholt = [], None, None, 0
    with open(aus, 'a', encoding='utf8') as o:
        for i, stufe in enumerate(stufen):
            teil = offen[i * n:(i + 1) * n]
            if not teil or time.monotonic() > ende:
                break
            zu_viel = berichte and (berichte[-1]['gescheitert'] > .02 * berichte[-1]['suchen'] or (berichte[-1]['median_s'] or 0) > 2 * erster)
            if not zu_viel:
                gut, parallel = parallel, stufe
            elif len(berichte) > 1 and gut:
                parallel = gut
            b = abschnitt(teil, o, parallel, url, pause, ende)
            erster = erster or b['median_s'] or 0
            berichte.append(b)
            geholt += b['suchen'] - b['gescheitert']
            b['offen'] = len(offen) - geholt
            print(json.dumps(b), flush=True)
    return berichte


if __name__ == '__main__':
    ein, aus = [a for a in sys.argv[1:] if not a.startswith('--')]
    werte = next((a.split('=')[1] for a in sys.argv if a.startswith('--parallel=')), '8')
    sekunden = next((float(a.split('=')[1]) for a in sys.argv if a.startswith('--sekunden=')), float('inf'))
    with open(ein, encoding='utf8') as f:
        lauf([json.loads(z) for z in f if z.strip()], aus, [int(w) for w in werte.split(',')], sekunden=sekunden)
