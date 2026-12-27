"""Zieltexte und Urteile über die Batch-Schnittstelle von Anthropic (halber Preis, höchstens 1.000 Anfragen je Batch, bis zu 50 Batches zugleich).

  python zieltexte.py texte      <phasen.jsonl> <texte.jsonl>                    schreibt je Phase einen Zieltext
  python zieltexte.py pruefen    <phasen.jsonl> <texte.jsonl>                    automatische Prüfung, ohne Anfrage
  python zieltexte.py urteile    <phasen.jsonl> <texte.jsonl> <urteile.jsonl>    vergleicht blind mit der heutigen Ausarbeitung
  python zieltexte.py pakete     <phasen.jsonl> <texte.jsonl> <ordner>           dasselbe Urteil als Dateien für Unteragenten, ohne API
  python zieltexte.py auswerten  <phasen.jsonl> <texte.jsonl> <ordner>           wertet deren antwort-*.jsonl aus und schreibt urteile.jsonl
  python zieltexte.py antworten  <auftraege.jsonl> <antworten.jsonl>             beantwortet fertige Aufträge (app-vergleich.mts)
  python zieltexte.py nachschreiben <phasen.jsonl> <texte.jsonl> <neu.jsonl> [thema|alle]      schreibt Texte neu, die ihr Material nicht nennen oder zu allgemein sind
  python zieltexte.py uebernehmen   <phasen.jsonl> <texte.jsonl> <neu.jsonl> <aus.jsonl>       setzt davon ein, was besser geprüft ist
  python zieltexte.py themenschwelle <phasen.jsonl> <texte.jsonl> <urteile.jsonl>                      Begriffe aus Thema und Zielen gegen Sonnets Note
  python zieltexte.py erfunden      <phasen.jsonl> <texte.jsonl> <funde.jsonl>                 Haiku sucht Erfundenes je Text
  python zieltexte.py vergleichen   <phasen.jsonl> <texte.jsonl> <urteile.jsonl> <funde.jsonl> Haikus Funde gegen Sonnets Urteile

phasen.jsonl braucht id, eingabe und material (Titel), für die Urteile auch heute (vorpruefung.mts). Braucht das Paket anthropic und
den Schlüssel in ANTHROPIC_API_KEY. Ein neuer Aufruf holt gestellte Batches ab (<ausgabe>.batches) und stellt nur, was fehlt.
"""
import collections
import json
import os
import pathlib
import re
import sys
import time
import unicodedata

HIER = pathlib.Path(__file__).parent
SCHREIBT, URTEILT = 'claude-haiku-5-5', 'claude-sonnet-5-6'
JE_BATCH = 1000
# So viele Batches sind zugleich offen; 50.000 Anfragen bleiben unter der Grenze der Warteschlange (100.000 in der untersten Stufe).
GLEICHZEITIG = 50
# Dollar je Million Tokens im Batch (Eingabe, Ausgabe), Stand 12/2026.
PREIS = {SCHREIBT: (.05, .25), URTEILT: (1, 5)}
STUFE = {'type': 'integer', 'enum': [1, 2, 3, 4, 5]}
FORMAT = {'type': 'json_schema', 'schema': {
    'type': 'object', 'additionalProperties': False, 'required': ['texte', 'bester'], 'properties': {
        'bester': {'type': 'integer', 'enum': [1, 2]},
        'texte': {'type': 'array', 'items': {
            'type': 'object', 'additionalProperties': False, 'required': ['nr', 'themenbezug', 'erfunden', 'material', 'methode', 'deutsch'], 'properties': {
                'nr': {'type': 'integer', 'enum': [1, 2]}, 'themenbezug': STUFE, 'erfunden': {'type': 'array', 'items': {'type': 'string'}},
                'material': {'type': 'string', 'enum': ['richtig', 'falsch', 'fehlt', 'erfunden', 'entfällt']}, 'methode': {'type': 'boolean'}, 'deutsch': STUFE}}}}}}

FUNDE = {'type': 'json_schema', 'schema': {'type': 'object', 'additionalProperties': False, 'required': ['erfunden'], 'properties': {'erfunden': {'type': 'array', 'items': {'type': 'string'}}}}}


def zeilen(pfad):
    if not os.path.exists(pfad):
        return []
    with open(pfad, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def lauf(client, auftraege, aus, modell, system, format=None, je_batch=JE_BATCH, pause=30, gleichzeitig=GLEICHZEITIG):
    """Antworten je custom_id. Jede fertige Antwort steht in aus, auch eine unbrauchbare (text null), damit nichts zweimal bezahlt wird."""
    def params(a):
        p = {'model': modell, 'max_tokens': 8000, 'system': a.get('system', system), 'messages': [{'role': 'user', 'content': a['eingabe']}], 'output_config': {'effort': 'medium'}}
        if format:
            p['output_config']['format'] = format
        return p

    def hole(batch):
        with open(aus, 'a', encoding='utf8') as o:
            for r in client.messages.batches.results(batch):
                if r.result.type != 'succeeded':
                    print(f'{r.custom_id}: {r.result.type}')
                    continue
                m = r.result.message
                text = next((b.text for b in reversed(m.content) if b.type == 'text'), None) if m.stop_reason == 'end_turn' else None
                o.write(json.dumps({'id': r.custom_id, 'text': text, 'ende': m.stop_reason, 'ein': m.usage.input_tokens, 'aus': m.usage.output_tokens}, ensure_ascii=False) + '\n')
        with open(f'{aus}.geholt', 'a', encoding='utf8') as f:
            f.write(batch + '\n')

    def liste(pfad):
        return pathlib.Path(pfad).read_text(encoding='utf8').split() if os.path.exists(pfad) else []

    def hole_fertige(laufend):
        rest = []
        for batch in laufend:
            if client.messages.batches.retrieve(batch).processing_status == 'ended':
                hole(batch)
            else:
                rest.append(batch)
        if rest and len(rest) == len(laufend):
            time.sleep(pause)
        return rest

    # Erst alles abholen, was ein früherer Aufruf gestellt hat, sonst würde es noch einmal gestellt und bezahlt.
    geholt = set(liste(f'{aus}.geholt'))
    laufend = [batch for batch in liste(f'{aus}.batches') if batch not in geholt]
    while laufend:
        laufend = hole_fertige(laufend)
    fertig = {z['id'] for z in zeilen(aus)}
    offen = [a for a in auftraege if a['custom_id'] not in fertig]
    pakete = [offen[i:i + je_batch] for i in range(0, len(offen), je_batch)]
    while pakete or laufend:
        while pakete and len(laufend) < gleichzeitig:
            paket = pakete.pop(0)
            batch = client.messages.batches.create(requests=[{'custom_id': a['custom_id'], 'params': params(a)} for a in paket]).id
            with open(f'{aus}.batches', 'a', encoding='utf8') as f:
                f.write(batch + '\n')
            print(f'{batch}: {len(paket)} Anfragen', flush=True)
            laufend.append(batch)
        laufend = hole_fertige(laufend)
    alle = zeilen(aus)
    ein, raus = sum(z['ein'] for z in alle), sum(z['aus'] for z in alle)
    dollar = (ein * PREIS[modell][0] + raus * PREIS[modell][1]) / 1e6
    print(json.dumps({'antworten': len(alle), 'unbrauchbar': sum(z['text'] is None for z in alle), 'tokens_ein': ein, 'tokens_aus': raus, 'dollar': round(dollar, 4)}))
    return {z['id']: z['text'] for z in alle if z['text'] is not None}


def woerter(text):
    return ' '.join(re.findall(r'\w+', unicodedata.normalize('NFC', text).casefold()))


def nennt(titel, text):
    """Drei Wörter des Titels in Folge genügen, denn oft fehlt nur ein Vorspann wie „pme010“."""
    t = woerter(titel).split()
    return any(f' {" ".join(t[i:i + 3])} ' in f' {woerter(text)} ' for i in range(max(1, len(t) - 2)))


# Ein Text mit weniger verschiedenen Begriffen aus Thema und Zielen gilt als zu allgemein.
THEMA_MIN = 3


def staemme(text):
    """Wörter ab fünf Buchstaben, auf sechs gekürzt und ohne Umlaute, damit Beugungen zusammenfallen."""
    return {w[:6] for w in re.findall(r'[a-z]{5,}', text.casefold().translate(str.maketrans('äöü', 'aou')))}


def begriffe(eingabe):
    """Begriffe aus Thema und Zielen, die nicht ohnehin zur Methode gehören, und der Titel, wenn es daneben Ziele gibt."""
    zeile = dict(z.split(': ', 1) for z in eingabe.split('\n') if ': ' in z)
    thema, ziele = zeile.get('Thema', ''), zeile.get('Ziele', '')
    methode = ' '.join(zeile.get(k, '') for k in ('Methode', 'Schritte', 'Lehrkraft', 'Lernende')).replace(thema, ' ')
    return staemme(f'{thema} {ziele}') - staemme(methode), thema if ziele else ''


def themenbegriffe(text, p):
    """Wie viele dieser Begriffe der Text aufgreift. Der bloß genannte Titel der Stunde zählt nicht."""
    gesucht, titel = begriffe(p['eingabe'])
    return len(gesucht & staemme(text.replace(titel, ' ') if titel else text))


def maengel(text, p):
    """Was sich ohne Modell prüfen lässt: Länge, Zahlen, Zitate, Links, Kita-Sprache und ob das Material genannt ist."""
    aus = []
    ohne_links = re.sub(r'https?://\S+', '', text)
    n = len(re.findall(r'\w+(?:[-/]\w+)*', ohne_links))
    if not 45 <= n <= 100:
        aus.append(f'laenge {n}')
    aus += [f'zahl {z}' for z in dict.fromkeys(re.findall(r'\d+(?:[.,]\d+)*', ohne_links)) if not re.search(rf'(?<!\d){re.escape(z)}(?!\d)', p['eingabe'])]
    aus += [f'zitat {z}' for z in re.findall(r'„([^“”"]+)[“”"]', text) if not z.endswith('?') and woerter(z) not in woerter(p['eingabe'])]
    aus += [f'link {u}' for u in re.findall(r'https?://[^\s)]+?(?=[.,)]*(?:\s|$))', text) if u not in p['eingabe']]
    if p.get('bereich') == 'Elementarbereich':
        aus += [f'kita {w}' for w in ('Lehrkraft', 'Lernenden') if w in text]
    if p['material'] and not any(nennt(t, text) for t in p['material']):
        aus.append('material fehlt')
    if themenbegriffe(text, p) < min(THEMA_MIN, len(begriffe(p['eingabe'])[0])):
        aus.append('thema schwach')
    if re.search('[\u0400-\u04ff]', text + p['eingabe']):
        aus.append('schrift')
    return aus


def urteilsauftraege(phasen, texte):
    """Je Phase zwei Aufträge mit vertauschter Reihenfolge; die heutigen Texte stehen in der Eingabe und fallen dort weg, sonst wären sie zu erkennen."""
    aus = []
    for p in phasen:
        if p['id'] not in texte:
            continue
        angaben = '\n'.join(z for z in p['eingabe'].split('\n') if not z.startswith(('Lehrkraft: ', 'Lernende: ')))
        paar = {'n': texte[p['id']], 'h': p['heute']}
        for folge in ('nh', 'hn'):
            aus.append({'custom_id': f'{p["id"]}__{folge}', 'eingabe': f'<angaben>\n{angaben}\n</angaben>\n' + '\n'.join(f'<text nr="{i + 1}">\n{paar[k]}\n</text>' for i, k in enumerate(folge))})
    return aus


def schreibe_pakete(phasen, texte, ordner, anweisung, je_paket=25):
    """Dieselben Aufträge als Dateien für Unteragenten, je Phase einmal und abwechselnd in beiden Reihenfolgen. Die Reihenfolge steht nur in schluessel.json."""
    auftraege = [a for i, a in enumerate(urteilsauftraege(phasen, texte)) if i % 2 == i // 2 % 2]
    pathlib.Path(ordner).mkdir(parents=True, exist_ok=True)
    for i in range(0, len(auftraege), je_paket):
        nr = i // je_paket + 1
        kopf = f'{anweisung}\n\nJe Auftrag eine Zeile JSON in antwort-{nr:02}.jsonl, mit der Nummer des Auftrags vorn: {{"auftrag": {i + 1}, "texte": [...], "bester": 1}}\n'
        inhalt = '\n'.join(f'<auftrag nr="{i + j + 1}">\n{a["eingabe"]}\n</auftrag>' for j, a in enumerate(auftraege[i:i + je_paket]))
        (pathlib.Path(ordner) / f'paket-{nr:02}.md').write_text(f'{kopf}\n{inhalt}\n', encoding='utf8')
    (pathlib.Path(ordner) / 'schluessel.json').write_text(json.dumps({i + 1: a['custom_id'] for i, a in enumerate(auftraege)}), encoding='utf8')


def lies_paketurteile(ordner):
    """Antworten der Unteragenten in der Form, die auswertung und themenschwelle lesen."""
    folgen = json.loads((pathlib.Path(ordner) / 'schluessel.json').read_text(encoding='utf8'))
    antworten = [a for pfad in sorted(pathlib.Path(ordner).glob('antwort-*.jsonl')) for a in zeilen(pfad)]
    return {folgen[str(a['auftrag'])]: json.dumps({'texte': a['texte'], 'bester': a['bester']}, ensure_ascii=False) for a in antworten}


def auswertung(urteile):
    """Mittelwerte je Herkunft über beide Reihenfolgen."""
    werte = {'neu': collections.defaultdict(list), 'heute': collections.defaultdict(list)}
    for kennung, antwort in urteile.items():
        phase, folge = kennung.rsplit('__', 1)
        d = json.loads(antwort)
        for t in d['texte']:
            w = werte['neu' if folge[t['nr'] - 1] == 'n' else 'heute']
            w['themenbezug'].append(t['themenbezug'])
            w['deutsch'].append(t['deutsch'])
            w['methode'].append(t['methode'])
            w['material'].append(t['material'])
            w['bester'].append(d['bester'] == t['nr'])
            if t['erfunden']:
                w['erfunden'].append((phase, t['erfunden']))
    mittel = lambda x: round(sum(x) / len(x), 2) if x else None
    return {k: {'themenbezug': mittel(w['themenbezug']), 'deutsch': mittel(w['deutsch']), 'methode': mittel(w['methode']), 'material': dict(collections.Counter(w['material'])),
                'bester': sum(w['bester']), 'urteile': len(w['bester']), 'phasen_mit_erfundenem': len({p for p, _ in w['erfunden']}), 'erfunden': w['erfunden']} for k, w in werte.items()}


def nachschreibauftraege(phasen, texte, grund):
    """Aufträge für Phasen, deren Text sein Material nicht nennt (grund material) oder zu allgemein ist (grund thema); grund alle nimmt für eine Probe jede Phase."""
    aus = []
    for p in phasen:
        t = texte.get(p['id'])
        funde = maengel(t, p) if t else []
        if grund == 'material' and 'material fehlt' in funde:
            aus.append({'custom_id': p['id'], 'eingabe': p['eingabe'], 'anweisung': 'zieltext-material.md'})
        elif t and (grund == 'alle' or grund == 'thema' and 'thema schwach' in funde):
            entwurf = f'\n\nEin erster Entwurf war zu allgemein, er passt fast auf jedes Thema:\n{t}\nSchreib den Text neu und lass die Lernenden in jedem Schritt mit einem Inhalt aus Thema und Zielen arbeiten.'
            aus.append({'custom_id': p['id'], 'eingabe': p['eingabe'] + entwurf, 'anweisung': 'zieltext.md' if not p['material'] or 'material fehlt' in funde else 'zieltext-material.md'})
    return aus


def uebernimm(phasen, texte, neu):
    """Ersetzt Texte durch die nachgeschriebenen, wenn die automatische Prüfung daran weniger und nichts Neues findet."""
    aus, zahlen = dict(texte), collections.Counter(ersetzt=0, unpassend=0, mangelhaft=0)
    for p in phasen:
        t = neu.get(p['id'])
        if t is None:
            continue
        if 'UNPASSEND' in t:
            zahlen['unpassend'] += 1
            continue
        alt, jung = set(maengel(texte[p['id']], p)), set(maengel(t, p))
        if 'material fehlt' in alt - jung:
            jung.discard('thema schwach')  # Das Material geht vor, den Themenbezug bessert der nächste Durchgang.
        if not jung < alt:
            zahlen['mangelhaft'] += 1
        else:
            aus[p['id']] = t
            zahlen['ersetzt'] += 1
    return aus, dict(zahlen)


def themenschwelle(phasen, texte, urteile):
    """Je Zahl aufgegriffener Begriffe: Phasen, mittlerer Themenbezug laut Sonnet und Phasen darunter mit weniger als 3. Damit ist THEMA_MIN gewählt."""
    noten, gruppen = collections.defaultdict(list), collections.defaultdict(list)
    for kennung, antwort in urteile.items():
        phase, folge = kennung.rsplit('__', 1)
        noten[phase].append(next(t['themenbezug'] for t in json.loads(antwort)['texte'] if folge[t['nr'] - 1] == 'n'))
    for p in phasen:
        if p['id'] in noten and p['id'] in texte:
            gruppen[themenbegriffe(texte[p['id']], p)].append(sum(noten[p['id']]) / len(noten[p['id']]))
    return {n: {'phasen': len(g), 'themenbezug': round(sum(g) / len(g), 2), 'unter_3': sum(x < 3 for x in g)} for n, g in sorted(gruppen.items())}


def pruefer_vergleich(urteile, funde):
    """Findet der günstige Prüfer dieselben Phasen mit Erfundenem wie die beiden Urteile von Sonnet?"""
    sonnet = collections.defaultdict(list)
    for kennung, antwort in urteile.items():
        phase, folge = kennung.rsplit('__', 1)
        neu = next(t for t in json.loads(antwort)['texte'] if folge[t['nr'] - 1] == 'n')
        sonnet[phase].append(bool(neu['erfunden']))
    ids = [i for i in sonnet if i in funde]
    eines, beide = ({i for i in ids if art(sonnet[i])} for art in (any, all))
    gemeldet = {i for i in ids if json.loads(funde[i])['erfunden']}
    return {'phasen': len(ids), 'laut_urteil': len(eines), 'in_beiden_urteilen': len(beide), 'gemeldet': len(gemeldet), 'davon_laut_urteil': len(gemeldet & eines), 'gefunden_von_beiden': len(gemeldet & beide)}


def main(befehl, phasen, texte, urteile=None, funde=None):
    p = zeilen(phasen)
    if befehl == 'pruefen':
        t = {z['id']: z['text'] for z in zeilen(texte) if z['text']}
        funde = {x['id']: m for x in p if x['id'] in t and (m := maengel(t[x['id']], x))}
        print(json.dumps({'texte': len(t), 'mit_maengeln': len(funde), 'funde': funde}, ensure_ascii=False, indent=1))
        return
    t = {z['id']: z['text'] for z in zeilen(texte) if z['text']}
    if befehl == 'uebernehmen':
        neu, zahlen = uebernimm(p, t, {z['id']: z['text'] for z in zeilen(urteile) if z['text']})
        with open(funde, 'w', encoding='utf8') as f:
            f.writelines(json.dumps({'id': i, 'text': x}, ensure_ascii=False) + '\n' for i, x in neu.items())
        print(json.dumps(zahlen))
        return
    antworten = lambda pfad: {z['id']: z['text'] for z in zeilen(pfad) if z['text']}
    if befehl == 'pakete':
        schreibe_pakete(p, t, urteile, (HIER / 'anweisungen' / 'bewertung.md').read_text(encoding='utf8'))
        return
    if befehl == 'auswerten':
        antwort = lies_paketurteile(urteile)
        with open(pathlib.Path(urteile) / 'urteile.jsonl', 'w', encoding='utf8') as f:
            f.writelines(json.dumps({'id': i, 'text': x}, ensure_ascii=False) + '\n' for i, x in antwort.items())
        print(json.dumps(auswertung(antwort), ensure_ascii=False, indent=1))
        return
    if befehl == 'themenschwelle':
        print(json.dumps(themenschwelle(p, t, antworten(urteile)), indent=1))
        return
    if befehl == 'vergleichen':
        print(json.dumps(pruefer_vergleich(antworten(urteile), antworten(funde))))
        return
    import anthropic
    client = anthropic.Anthropic()
    anweisung = lambda name: (HIER / 'anweisungen' / name).read_text(encoding='utf8')
    if befehl == 'texte':
        lauf(client, [{'custom_id': x['id'], 'eingabe': x['eingabe']} for x in p], texte, SCHREIBT, anweisung('zieltext.md'))
    elif befehl == 'antworten':
        lauf(client, p, texte, SCHREIBT, None)
    elif befehl == 'nachschreiben':
        auftraege = nachschreibauftraege(p, t, funde or 'material')
        lauf(client, [{**a, 'system': anweisung(a['anweisung'])} for a in auftraege], urteile, SCHREIBT, None)
    elif befehl == 'erfunden':
        lauf(client, [{'custom_id': x['id'], 'eingabe': f'<angaben>\n{x["eingabe"]}\n</angaben>\n<text>\n{t[x["id"]]}\n</text>'} for x in p if x['id'] in t], urteile, SCHREIBT, anweisung('erfunden.md'), FUNDE)
    elif befehl == 'urteile':
        print(json.dumps(auswertung(lauf(client, urteilsauftraege(p, t), urteile, URTEILT, anweisung('bewertung.md'), FORMAT)), ensure_ascii=False, indent=1))
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    main(*sys.argv[1:])
