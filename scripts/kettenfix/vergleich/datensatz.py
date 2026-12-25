"""Setzt den Datensatz des Modellvergleichs zusammen (nur Standardbibliothek).

  python scripts/kettenfix/vergleich/datensatz.py <texte.jsonl> <daten-aus.jsonl> <texte-aus.jsonl> <neu.jsonl>...
      [--textfeld=text] [--herkunftfeld=herkunft]   (herkunft.id für ein Feld in einem Objekt)
      [--weitere=bildungsstufe,fachbereich,planungsprofil]

texte.jsonl kommt aus scripts/kettenfix/texte.mts, die neuen Dateien haben das Format von daten-final.jsonl und
zusätzlich Kurzanfrage und Herkunft. Die Ausgaben sind die Eingaben von mehrkopf_lauf.py (--daten=, texte.jsonl) und
guenstig_lauf.py.

Test sind die 470 echten WLO-Fälle (w, p, f) und die 240 Fälle mit seltenen Werten (split=train2 in daten.jsonl);
alles andere ist Training. Neue Fälle mit teil=test bleiben draußen. --weitere ergänzt bei den bisherigen Fällen Ziele aus
dem Parameter-Gold (erster Wert), die neuen Fälle bringen sie in labels mit. Bricht ab, wenn eine Kennung doppelt ist, Text oder Herkunft fehlt, ein Wert nicht im
Vokabular steht oder derselbe Text in Training und Test vorkommt.
"""
import collections
import json
import os
import sys

WURZEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
SETFIT = os.path.join(WURZEL, 'evaluation', 'kettenfix', 'setfit')


def herkunft(d, feld):
    """Kennung der Vorlage als Text; „herkunft.id“ greift in ein Objekt. Eigens geschriebene Fälle sind ihre eigene Vorlage."""
    oben, *innen = feld.split('.')
    w = o = d.get(oben)
    for teil in innen:
        w = w.get(teil) if isinstance(w, dict) else None
    if w is None and isinstance(o, dict) and o.get('art') == 'eigens-geschrieben':
        return d['fall']
    return None if w is None or isinstance(w, dict) else str(w)


def baue(alt, texte, neu, s2, textfeld, herkunftfeld, erlaubt=None, parameter=None, weitere=()):
    """(Fälle mit neuem split, Fall → Text) aus den bisherigen und den neuen Fällen."""
    daten, alle = [], {}
    neu = [d for d in neu if d.get('teil') != 'test']
    for d in alt:
        p = (parameter or {}).get(d['fall'], {})
        zusatz = {z: (w[0] if isinstance(w, list) else w) if (w := p.get(z, [None])[0]) else None for z in weitere}
        daten.append({**d, 'labels': {**d['labels'], **zusatz}, 'split': 'test' if d['fall'][0] in 'wpf' or d['fall'] in s2 else 'train'})
        alle[d['fall']] = (texte.get(d['fall']) or '').strip()
    for d in neu:
        if d['fall'] in alle:
            raise ValueError(f'doppelte Kennung: {d["fall"]}')
        alle[d['fall']] = (d.get(textfeld) or '').strip()
        rest = {k: d[k] for k in ('fall', 'satz', 'labels', 'kette_ok') if k in d}
        daten.append({**rest, 'split': 'train', 'herkunft': herkunft(d, herkunftfeld)})
    if leer := [f for f, t in alle.items() if not t]:
        raise ValueError(f'{len(leer)} Fälle ohne Text (Textfeld {textfeld}): {", ".join(leer[:5])}')
    if ohne := [d['fall'] for d in daten if 'herkunft' in d and d['herkunft'] is None]:
        raise ValueError(f'{len(ohne)} Fälle ohne Herkunft (Feld {herkunftfeld}): {", ".join(ohne[:5])}')
    falsch = collections.Counter(f'{z}={d["labels"].get(z)}' for d in daten for z, werte in (erlaubt or {}).items()
                                 if d['labels'].get(z) is not None and d['labels'][z] not in werte)
    if falsch:
        raise ValueError(f'Werte außerhalb des Vokabulars: {dict(falsch)}')
    norm = lambda d: ' '.join(alle[d['fall']].casefold().split())
    test = {norm(d): d['fall'] for d in daten if d['split'] == 'test'}
    if doppelt := [(d['fall'], test[norm(d)]) for d in daten if d['split'] == 'train' and norm(d) in test]:
        raise ValueError(f'gleicher Text in Training und Test: {doppelt[:5]}')
    return daten, alle


def vokabular(alt):
    """Erlaubte Werte je Ziel: Vokabular der App, Ketten und die Werte der bisherigen Fälle."""
    erlaubt = collections.defaultdict(set)
    for d in alt:
        for z, w in d['labels'].items():
            erlaubt[z].add(w)
    with open(os.path.join(WURZEL, 'data', 'vocab.json'), encoding='utf8') as f:
        for s in json.load(f)['schemes']:
            if s['id'] in erlaubt:
                erlaubt[s['id']] |= {w['id'] for w in s['werte']}
    with open(os.path.join(WURZEL, 'data', 'ketten.json'), encoding='utf8') as f:
        ketten = json.load(f)
    erlaubt['kette'] |= {k['id'] for k in ketten}
    erlaubt['handlung'] |= {h for k in ketten for s in k['schritte'] for h in s.get('handlung', [])}
    return erlaubt


def lies(pfad):
    with open(pfad, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def schreibe(pfad, zeilen):
    with open(pfad, 'w', encoding='utf8', newline='\n') as f:
        f.writelines(json.dumps(z, ensure_ascii=False) + '\n' for z in zeilen)


def main():
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    texte_datei, daten_aus, texte_aus, *neue = [a for a in sys.argv[1:] if not a.startswith('--')]
    alt = lies(os.path.join(SETFIT, 'daten-final.jsonl'))
    s2 = {d['fall'] for d in lies(os.path.join(SETFIT, 'daten.jsonl')) if d['split'] == 'train2'}
    weitere = [z for z in schalter.get('weitere', '').split(',') if z]
    gold = {d['fall']: d['p'] for d in lies(os.path.join(SETFIT, '..', 'parameter-gold.jsonl'))} if weitere else {}
    erlaubt = vokabular([*alt, {'labels': {z: None for z in weitere}}])
    daten, alle = baue(alt, {d['fall']: d['text'] for d in lies(texte_datei)}, [d for p in neue for d in lies(p)], s2,
                       schalter.get('textfeld', 'text'), schalter.get('herkunftfeld', 'herkunft'), erlaubt, gold, weitere)
    schreibe(daten_aus, daten)
    schreibe(texte_aus, [{'fall': f, 'text': t} for f, t in alle.items()])
    zahl = collections.Counter((d['split'], d['fall'][0]) for d in daten)
    print('  '.join(f'{s}/{b}: {n}' for (s, b), n in sorted(zahl.items())))
    train = [d for d in daten if d['split'] == 'train']
    for z in [*alt[0]['labels'], *weitere]:
        n = collections.Counter(d['labels'].get(z) for d in train)
        print(f'{z}: ' + ', '.join(f'{w} {k}' for w, k in n.most_common()))
        if fehlt := sorted({d['labels'].get(z) for d in daten if d['split'] == 'test'} - set(n) - {None}):
            print(f'  im Test, aber nie im Training: {", ".join(fehlt)}')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
