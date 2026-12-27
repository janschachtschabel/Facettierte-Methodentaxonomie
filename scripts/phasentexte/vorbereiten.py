"""Schritt 1a: Planungen, Kurzanfragen, Fach und Etiketten zusammenführen und je Ablauf Suchbegriffe bestimmen (braucht pyarrow).

  python -I scripts/phasentexte/vorbereiten.py <train.parquet> <texte.jsonl> <daten.jsonl> <fach-je-ablauf.jsonl> <aus.jsonl> [--stichprobe=N]

Suchbegriffe: Substantive der Planung nach Häufigkeit im Text mal Seltenheit im ganzen Bestand; Wörter aus dem Titel zählen dreifach,
aus der Kurzanfrage anderthalbfach. Sehr seltene Wörter (Namen, Eigenbildungen) bekommen keinen Vorteil, zu ihnen findet WLO nichts. Die Stichprobe ist nach Bildungsstufe gleich verteilt (Startwert 42). Die Ausgabe enthält Planungstexte: nie ins Repo.
"""
import collections
import json
import math
import random
import re
import sys

KEIN_THEMA = re.compile(r'^(?:Direkt|Unterrichts|Hochschul|Bildungsangebot|Klasse|Sekundarstufe|Primarstufe|Qualifikationsphase|Einführungsphase|Minuten)')
SELTEN = 10
WORT = re.compile(r'[A-ZÄÖÜ][A-Za-zÄÖÜäöüßéèàçñ]*(?:-[A-Za-zÄÖÜäöüß]+)*')


def substantive(text):
    """Großgeschriebene Wörter ab vier Buchstaben, die nicht am Satz- oder Zeilenanfang stehen."""
    aus = []
    for m in WORT.finditer(text):
        davor = text[:m.start()].rstrip(' „“"»«*_(')
        if len(m.group()) >= 4 and davor and davor[-1] not in '.!?:|-–#\n•':
            aus.append(m.group())
    return aus


def suchbegriffe(antwort, kurz, df, n, fach='', anzahl=3):
    """Die stärksten Themenwörter, bestes zuerst; der Name des Fachs ist keins."""
    titel = antwort.split('\n', 1)[0].split(':', 1)[-1]
    im_titel, in_anfrage = set(WORT.findall(titel)), set(WORT.findall(kurz))
    tf = collections.Counter(substantive(antwort))
    for w in WORT.findall(titel):
        if len(w) >= 4:
            tf[w] += 1
    wert = {w: (1 + math.log(c)) * math.log(max(n, SELTEN) / max(1 + df[w], SELTEN)) * (3 if w in im_titel else 1.5 if w in in_anfrage else 1) for w, c in tf.items() if not KEIN_THEMA.match(w) and w.casefold()[:6] not in fach.casefold()}
    wahl = []
    for w, _ in sorted(wert.items(), key=lambda x: (-x[1], x[0])):
        # Beugungen und Zusammensetzungen desselben Wortes bringen keine neue Suche.
        if not any(w[:5].casefold() == v[:5].casefold() for v in wahl):
            wahl.append(w)
        if len(wahl) == anzahl:
            break
    return wahl


def zeilen(pfad):
    with open(pfad, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def main(argv):
    import pyarrow.parquet as pq
    n_stich = next((int(a.split('=')[1]) for a in argv if a.startswith('--stichprobe=')), None)
    parquet, texte, daten, fach, aus = [a for a in argv if not a.startswith('--')]
    plaene = pq.read_table(parquet, columns=['id', 'bildungsstufe', 'antwort']).to_pylist()
    kurz = {d['fall']: d['text'] for d in zeilen(texte)}
    etikett = {d['fall']: d['labels'] for d in zeilen(daten)}
    faecher = {d['fall']: d for d in zeilen(fach)}
    df = collections.Counter()
    for p in plaene:
        df.update(set(substantive(p['antwort'])))
    wahl = [p for p in plaene if f'u-{p["id"]}' in kurz]
    if n_stich:
        gruppen = collections.defaultdict(list)
        for p in wahl:
            gruppen[p['bildungsstufe']].append(p)
        rnd = random.Random(42)
        je = math.ceil(n_stich / len(gruppen))
        wahl = [p for g in sorted(gruppen) for p in rnd.sample(gruppen[g], je)]
    with open(aus, 'w', encoding='utf8') as o:
        for p in wahl:
            f = f'u-{p["id"]}'
            v = faecher.get(f, {})
            name = v.get('oeh_label') or v.get('fach_original')
            o.write(json.dumps({'fall': f, 'text': kurz[f], 'antwort': p['antwort'], 'bereich': p['bildungsstufe'], 'niveau': v.get('niveau'),
                                'fach': name, 'oeh_uri': v.get('oeh_uri'), 'fachbereich': v.get('fachbereich'),
                                'labels': etikett.get(f, {}), 'begriffe': suchbegriffe(p['antwort'], kurz[f], df, len(plaene), name or '')}, ensure_ascii=False) + '\n')
    print(f'{len(wahl)} Abläufe → {aus}')


if __name__ == '__main__':
    main(sys.argv[1:])
