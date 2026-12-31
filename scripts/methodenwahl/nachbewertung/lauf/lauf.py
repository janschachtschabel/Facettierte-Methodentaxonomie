"""Voller Lauf der Nachbewertung (Freigabe Jan 29.12.2026 19:08: jetzt starten, Halt bei 98 %).

  python lauf.py            (läuft als eigener Prozess; Fortsetzen ist eingebaut)

Erst die Abläufe (eingaben.jsonl -> urteile.jsonl), dann WLO (eingaben-wlo.jsonl -> urteile-wlo.jsonl), je Stapel 5, drei Versuche.
Hält beschriften.arbeite am Kontingent an (98 %, Rücksetzung mehr als 6 h entfernt), wartet dieser Treiber bis 5 min nach der
Rücksetzung und setzt fort. Bei anderem Halt (Anmeldung, kostenpflichtig, Fehler) endet er und schreibt den Grund in lauf-stand.json.
Höchstzahl der Aufrufe und Speicherreserve stehen in plaetze.txt („4 1.5“) und lassen sich im Lauf ändern.
"""
import datetime
import functools
import json
import os
import sys
import threading
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import orte  # noqa: E402
D = orte.daten()
W = orte.WURZEL
sys.path.insert(0, W + 'scripts/kettenfix/vergleich')
sys.path.insert(0, W + 'scripts/methodenwahl/nachbewertung')
orte.claude_pfad()
import beschriften as B  # noqa: E402
import urteile as U  # noqa: E402

MODELL, AUFWAND, STAPEL, VERSUCHE, VOLL, LAST = 'claude-sonnet-5-5', 'low', 5, 3, 0.99, 50  # 99 %: Jan 29.12. 21:16
GRENZE = 400_000_000  # nur Schutz gegen Endlosschleifen; der eigentliche Halt ist das Kontingent
PLAETZE = os.path.join(D, 'plaetze.txt')


def log(*x):
    print(time.strftime('%Y-%m-%d %H:%M:%S'), *x, flush=True)


def stand_schreiben(**k):
    with open(os.path.join(D, 'lauf-stand.json'), 'w', encoding='utf8') as f:
        json.dump({'zeit': time.strftime('%Y-%m-%d %H:%M:%S'), **k}, f, ensure_ascii=False, indent=1, default=str)


def teil(ein, aus, stapel, rufe):
    with open(os.path.join(D, ein), encoding='utf8') as f:
        eingaben = [{**json.loads(z), 'vokabular': {}} for z in f]
    while True:
        st = B.arbeite(eingaben, os.path.join(D, aus), rufe, {}, stapel, 9, GRENZE, versuche=VERSUCHE, voll=VOLL)
        fertig = st['fertig']
        log(ein, 'fertig', fertig, 'von', len(eingaben), 'offen', len(st['offen']), 'Halt', st['angehalten'], 'Kontingent', st.get('kontingent'),
            'Verbrauch', st.get('verbrauch'))
        stand_schreiben(teil=ein, fertig=fertig, gesamt=len(eingaben), offen=len(st['offen']), angehalten=st['angehalten'],
                        kontingent=st.get('kontingent'), verbrauch=st.get('verbrauch'))
        h = st['angehalten'] or ''
        if h.startswith('Kontingent'):
            zurueck = max((z for a, z in (st.get('kontingent') or {}).values() if a >= VOLL and z), default=time.time() + 3600)
            bis = zurueck + 300
            log('Kontingent voll, warte bis', datetime.datetime.fromtimestamp(bis))
            stand_schreiben(teil=ein, fertig=fertig, gesamt=len(eingaben), angehalten=h, wartet_bis=str(datetime.datetime.fromtimestamp(bis)))
            time.sleep(max(60, bis - time.time()))
            continue
        if h:
            log('Halt ohne Fortsetzung:', h)
            raise SystemExit(1)
        return st


def main():
    if not os.path.exists(PLAETZE):
        with open(PLAETZE, 'w') as f:
            f.write('4 1.5\n')
    B.pruefe, B.rette, B.eingabetext, B.bereinige = U.pruefe, (lambda *_: None), U.eingabetext, (lambda a: a)
    dr = B.Drossel(9, LAST, 4)
    threading.Thread(target=dr.messe, args=(PLAETZE,), daemon=True).start()
    rufe = dr.umhuelle(B.claude(os.path.join(W, 'scripts/methodenwahl/nachbewertung/anweisung.md'), MODELL, AUFWAND))
    log('Start Abläufe', MODELL, AUFWAND, 'Stapel', STAPEL, 'Versuche', VERSUCHE, 'voll', VOLL, 'Last', LAST)
    teil('eingaben.jsonl', 'urteile.jsonl', STAPEL, rufe)
    log('Start zurückgehaltene Abläufe (nur Messung, nie Lernen; Freigabe Jan 29.12. 22:38)')
    teil('eingaben-zurueck.jsonl', 'urteile-zurueck.jsonl', STAPEL, rufe)
    log('Start WLO')
    teil('eingaben-wlo.jsonl', 'urteile-wlo.jsonl', STAPEL, rufe)
    log('Ende')
    stand_schreiben(ende=True)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
