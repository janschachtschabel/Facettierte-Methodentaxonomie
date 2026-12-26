"""Liest den genannten Rahmen einer Anfrage (Schulform, Jahrgang, Zeit) mit festen Mustern, ohne Modell und ohne die Texte auszugeben.

  python scripts/kettenfix/vergleich/rahmen_lesen.py <daten.jsonl mit fall und text> <fälle.jsonl mit fall> <rahmen.jsonl>

Gelesen wird nur, was wörtlich dasteht; sonst fehlt das Merkmal. Mehrere Jahrgänge oder Schulformen ergeben mehrere Werte.
"""
import json
import re
import sys

SCHULFORMEN = [('kita', r'\bkita\w*|kindergarten|krippe|vorschul\w*'), ('grundschule', r'grundsch[uü]l\w*'), ('gymnasium', r'gymnasi\w*'),
               ('foerderschule', r'f[oö]rdersch[uü]l\w*|sondersch[uü]l\w*'), ('gesamtschule', r'gesamtsch[uü]l\w*|gemeinschaftssch[uü]l\w*|stadtteilsch[uü]l\w*'),
               ('haupt-realschule', r'realsch[uü]l\w*|hauptsch[uü]l\w*|oberschul\w*|mittelschul\w*|sekundarschul\w*'),
               ('berufsschule', r'beruf(?:s|liche[nr]?\s+)(?:fach)?sch[uü]l\w*|berufskolleg\w*|berufsbildende\w*'), ('hochschule', r'hochsch[uü]l\w*|universit[aä]t\w*|\buni\b|bachelor\w*|master\w*studi\w*')]
STUFENWORT = r'(?:klassen?|klassenstufen?|kl\.|jahrgangs?stufen?|jahrg[aä]nge?|jahrgangs|jgst\.?|schuljahre?|stufen?)'
ZAHL = r'(1[0-3]|[1-9])'
BIS = r'(?:\s*\.?\s*(?:-|–|/|bis|und|u\.)\s*' + ZAHL + r')?'
JAHRGANG = [re.compile(STUFENWORT + r'\s*' + ZAHL + BIS + r'(?![\d.,]*\d)', re.I), re.compile(r'(?<![\d,.])' + ZAHL + r'\.?' + BIS + r'\.\s*' + STUFENWORT, re.I)]
MINUTEN = re.compile(r'(?:(\d{1,2})\s*(?:x|×|mal)\s*(?:je\s*)?)?(\d{1,3})\s*[- ]?\s*min(?:uten?|\.|\b)', re.I)
MEHRERE = re.compile(r'unterrichtsreihe|unterrichtseinheit|projektwoche|projekttage?\b|mehrere (?:stunden|termine|wochen|tage)|\b(?:[2-9]|1\d|zwei|drei|vier|fünf|sechs|acht|zehn)\s+(?:unterrichts|doppel|schul|einzel)?(?:stunden|wochen|tage|termine|sitzungen)\b', re.I)


def band(n):
    return '11-13' if n >= 11 else f'{n - (n + 1) % 2}-{n + n % 2}'


def zeitklasse(minuten):
    return 'kurz' if minuten <= 30 else 'einzelstunde' if minuten <= 60 else 'doppelstunde' if minuten <= 100 else 'laenger'


def rahmen(text):
    """{Merkmal: [Werte]}, nur was der Text nennt."""
    o = {}
    formen = [n for n, p in SCHULFORMEN if re.search(p, text, re.I)]
    if formen:
        o['schulform'] = formen
    jahre = set()
    for muster in JAHRGANG:
        for a, b in muster.findall(text):
            von, bis = int(a), int(b or a)
            if bis >= von:
                jahre |= {band(n) for n in range(von, bis + 1)}
    if jahre:
        o['jahrgang'] = sorted(jahre)
    if MEHRERE.search(text):
        o['zeit'] = ['laenger']
    elif re.search(r'doppelstunde', text, re.I):
        o['zeit'] = ['doppelstunde']
    else:
        # Die größte Angabe ist die Stunde, kleinere sind Phasen.
        minuten = [int(n or 1) * int(m) for n, m in MINUTEN.findall(text)]
        if minuten:
            o['zeit'] = [zeitklasse(max(minuten))]
        elif re.search(r'einzelstunde|\beine (?:schul|unterrichts)?stunde\b', text, re.I):
            o['zeit'] = ['einzelstunde']
    return o


def main(daten, faelle, ziel):
    with open(faelle, encoding='utf8') as f:
        gesucht = {json.loads(z)['fall'] for z in f if z.strip()}
    n = 0
    with open(daten, encoding='utf8') as f, open(ziel, 'w', encoding='utf8', newline='\n') as aus:
        for z in f:
            d = json.loads(z)
            if d['fall'] in gesucht:
                aus.write(json.dumps({'fall': d['fall'], 'm': rahmen(d['text'])}, ensure_ascii=False) + '\n')
                n += 1
    print(n, 'von', len(gesucht), 'Fällen')


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
