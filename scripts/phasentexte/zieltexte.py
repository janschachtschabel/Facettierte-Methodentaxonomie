"""Zieltexte und Urteile über die Batch-Schnittstelle von Anthropic (halber Preis, höchstens 1.000 Anfragen je Batch, bis zu 50 Batches zugleich).

  python zieltexte.py texte      <phasen.jsonl> <texte.jsonl>                    schreibt je Phase einen Zieltext
  python zieltexte.py pruefen    <phasen.jsonl> <texte.jsonl>                    automatische Prüfung, ohne Anfrage
  python zieltexte.py urteile    <phasen.jsonl> <texte.jsonl> <urteile.jsonl>    vergleicht blind mit der heutigen Ausarbeitung
  python zieltexte.py antworten  <auftraege.jsonl> <antworten.jsonl>             beantwortet fertige Aufträge (app-vergleich.mts)
  python zieltexte.py nachschreiben <phasen.jsonl> <texte.jsonl> <neu.jsonl>                   schreibt Texte neu, die ihr Material nicht nennen
  python zieltexte.py uebernehmen   <phasen.jsonl> <texte.jsonl> <neu.jsonl> <aus.jsonl>       setzt die einwandfreien davon ein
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
    return ' '.join(re.findall(r'\w+', text.casefold()))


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
    if p['material'] and not any(' '.join(woerter(t).split()[:3]) in woerter(text) for t in p['material']):
        aus.append('material fehlt')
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


def ohne_material(phasen, texte):
    """Phasen, deren Text das zugeordnete Material nicht nennt."""
    return [p for p in phasen if p['id'] in texte and 'material fehlt' in maengel(texte[p['id']], p)]


def uebernimm(phasen, texte, neu):
    """Ersetzt Texte durch die nachgeschriebenen, aber nur, wenn die automatische Prüfung nichts findet."""
    aus, zahlen = dict(texte), collections.Counter(ersetzt=0, unpassend=0, mangelhaft=0)
    for p in phasen:
        t = neu.get(p['id'])
        if t is None:
            continue
        if 'UNPASSEND' in t:
            zahlen['unpassend'] += 1
        elif maengel(t, p):
            zahlen['mangelhaft'] += 1
        else:
            aus[p['id']] = t
            zahlen['ersetzt'] += 1
    return aus, dict(zahlen)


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
    if befehl == 'vergleichen':
        antworten = lambda pfad: {z['id']: z['text'] for z in zeilen(pfad) if z['text']}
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
        lauf(client, [{'custom_id': x['id'], 'eingabe': x['eingabe']} for x in ohne_material(p, t)], urteile, SCHREIBT, anweisung('zieltext-material.md'))
    elif befehl == 'erfunden':
        lauf(client, [{'custom_id': x['id'], 'eingabe': f'<angaben>\n{x["eingabe"]}\n</angaben>\n<text>\n{t[x["id"]]}\n</text>'} for x in p if x['id'] in t], urteile, SCHREIBT, anweisung('erfunden.md'), FUNDE)
    elif befehl == 'urteile':
        print(json.dumps(auswertung(lauf(client, urteilsauftraege(p, t), urteile, URTEILT, anweisung('bewertung.md'), FORMAT)), ensure_ascii=False, indent=1))
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    main(*sys.argv[1:])
