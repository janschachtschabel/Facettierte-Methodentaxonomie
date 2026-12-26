"""Führt zwei Lesungen je Element zu einem Endstand zusammen und listet, was strittig ist.

Aufruf: python3 endstand.py ERSTE … --zweit ZWEITE … [--urteile DATEI …]
        python3 endstand.py pruefen DATEI      (Antworten auf den Auftrag gegen strittig.jsonl)
Schreibt endstand.json und strittig.jsonl (Eingang für S-AUFTRAG.md). Mit den Antworten auf den Auftrag sind die strittigen Stellen entschieden.

Kern ist, was beide Lesungen als Kern nennen. Was nur eine als Kern nennt, wird „möglich“. Unpassend ist nur, was beide so nennen.
Strittig ist ein Merkmal, wenn die Kerne sich ausschließen, wenn eine Lesung einen Wert als Kern und die andere ihn als unpassend nennt oder wenn der
geprüfte Kern der Angabe im Katalog widerspricht. Strittige Merkmale entscheidet Opus 5.6; bis dahin gelten sie nur als möglich.
"""
import collections, json, sys
from abgleich import ABBILDUNG, katalogwerte, vergleiche
from auswerten import HIER, fehler, kern, lies, zeilen


def teile(antwort):
    t = {'': [], '+': [], '-': []}
    for w in antwort:
        t[w[0] if w[0] in '+-' else ''].append(w.lstrip('+-'))
    return t


def vereine(a, b):
    ta, tb = teile(a), teile(b)
    alle = list(dict.fromkeys(w.lstrip('+-') for w in [*a, *b]))
    kern = [w for w in alle if w in ta[''] and w in tb['']]
    unpassend = [w for w in alle if w in ta['-'] and w in tb['-']]
    streit = [w for w in alle if (w in ta[''] and w in tb['-']) or (w in ta['-'] and w in tb[''])]
    moeglich = [w for w in alle if w not in kern and (w in streit or (w in ta[''] + ta['+'] + tb[''] + tb['+'] and w not in ta['-'] + tb['-']))]
    return {'kern': kern, 'moeglich': moeglich, 'unpassend': unpassend, 'strittig': bool(streit or (ta[''] and tb[''] and not kern))}


def mit_urteil(antwort):
    t = teile(antwort)
    return {'kern': t[''], 'moeglich': t['+'], 'unpassend': t['-'], 'strittig': False}


def streitfall(merkmal, streit):
    """Was der Prüfer sieht: die verschiedenen Antworten in alphabetischer Folge, ohne Herkunft, damit keine bevorzugt wird."""
    antworten = [streit[q] for q in ('lesung1', 'lesung2', 'katalog') if q in streit]
    return {'frage': merkmal['frageElement'] or merkmal['frage'], 'werte': merkmal['werte'], 'vorschlaege': sorted(a for i, a in enumerate(antworten) if a not in antworten[:i])}


def luecken(eingang, antworten):
    da = {z['fall']: z for z in antworten}
    aus = {z['fall']: fehler(da[z['fall']], {k: m['werte'] for k, m in z['m'].items()}) if z['fall'] in da else ['fehlt ganz'] for z in eingang}
    return {e: f for e, f in aus.items() if f}


def abweichungen(grund, urteile):
    """Stellen, an denen zwei Lesungen und das Urteil dem Katalog widersprechen: Kandidaten für eine Korrektur."""
    return [(e, k, g['katalog'], urteile[e][k]) for (e, k), g in grund.items() if 'katalog' in g and k in urteile.get(e, {}) and not kern(urteile[e][k]) & set(g['katalog'])]


def main(erste, zweite, urteile):
    stand = {e: {k: vereine(w, zweite[e][k]) for k, w in m.items() if k in zweite[e]} for e, m in erste.items() if e in zweite}
    grund = {(e, k): {} for e, m in stand.items() for k, z in m.items() if z['strittig']}
    katalog = katalogwerte()
    for k, (facette, werte) in ABBILDUNG.items():
        # Nur wo beide Lesungen einig sind, spricht ein Widerspruch zum Katalog für einen Fehler auf einer der beiden Seiten.
        einig = {e: m[k]['kern'] + ['+' + w for w in m[k]['moeglich']] for e, m in stand.items() if k in m and m[k]['kern'] and not m[k]['strittig']}
        for e in vergleiche(katalog[facette], einig, werte)['widerspruch']:
            stand[e][k]['strittig'] = True
            grund[e, k] = {'katalog': sorted({z for w in katalog[facette][e] for z in (werte.get(w, '').split() if werte else [w])})}
    merkmale = {m['id']: m for m in json.loads((HIER / 'katalog.json').read_text())['merkmale']}
    texte = {z['id']: z['text'] for z in zeilen(HIER / 'elemente.jsonl')}
    offen = collections.defaultdict(dict)
    for (e, k), g in grund.items():
        offen[e][k] = streitfall(merkmale[k], {'lesung1': erste[e][k], 'lesung2': zweite[e][k], **g})
        if k in urteile.get(e, {}):
            stand[e][k] = mit_urteil(urteile[e][k])
    (HIER / 'endstand.json').write_text(json.dumps(stand, ensure_ascii=False, separators=(',', ':')) + '\n')
    (HIER / 'strittig.jsonl').write_text(''.join(json.dumps({'fall': e, 'text': texte[e], 'm': m}, ensure_ascii=False) + '\n' for e, m in offen.items()))
    if urteile:
        zeile = lambda x: f"| {x[1]} | {x[0].split(':')[1]} | {', '.join(x[2])} | {', '.join(x[3]) or 'legt sich nicht fest'} |"
        liste = sorted(abweichungen(grund, urteile), key=lambda x: (x[1], x[0]))
        (HIER / 'ABWEICHUNGEN.md').write_text('# Angaben im Katalog, denen die Lesungen widersprechen\n\nErzeugt von `endstand.py`. Zwei Lesungen von Sonnet und das Urteil von '
            f'Opus nennen einen anderen Kern als der Katalog ({len(liste)} Stellen). Der Katalog ist nicht geändert: Er steuert Suche und Planung.\n\n'
            '| Merkmal | Methode | Katalog | Urteil |\n|---|---|---|---|\n' + '\n'.join(map(zeile, liste)) + '\n')
    felder = sum(map(len, stand.values()))
    print(f'{len(stand)} Elemente, {felder} Angaben, strittig {len(grund)} ({100 * len(grund) / felder:.1f} %) an {len(offen)} Elementen, '
          f"davon gegen den Katalog {sum(map(bool, grund.values()))}")
    print('noch offen:', sum(z['strittig'] for m in stand.values() for z in m.values()))
    print(collections.Counter(k for _, k in grund).most_common(15))


def pruefen(datei):
    schlecht = luecken(zeilen(HIER / 'strittig.jsonl'), zeilen(datei))
    for e, f in schlecht.items():
        print(e, '; '.join(f))
    print(len(schlecht), 'Elemente mit Verstößen')


if __name__ == '__main__' and sys.argv[1:2] == ['pruefen']:
    pruefen(sys.argv[2])
elif __name__ == '__main__':
    gruppen = {'erste': [], '--zweit': [], '--urteile': []}
    ziel = 'erste'
    for x in sys.argv[1:]:
        if x in gruppen:
            ziel = x
        else:
            gruppen[ziel].append(x)
    main(*(lies(g) for g in gruppen.values()))
