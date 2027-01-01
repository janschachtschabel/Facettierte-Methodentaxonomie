"""H2: Katalogfehler (Klasse A) und Lesefehler (Klasse B) aus der selbst gelesenen Einordnung, mit Zahl der Fälle und Anbieter.

  python h2_katalog.py <einordnung.jsonl> <methoden-urteil.jsonl> <verbleib.jsonl> <katalogfehler.json> <lesefehler.json>

einordnung.jsonl (privat, h2_einordnung.py): je Fall regel, fall, methode, k, bei A feld, heute, vorschlag. methoden-urteil.jsonl
(privat): Einordnung der 46 Methoden, je Methode katalog [[feld, heute, vorschlag]]. verbleib.jsonl: messen.mts --verbleib (Anbieter
je Fall). Ausgabe nur Kennungen, Zählungen und allgemeine Begründungen je Feld, keine Texte.
"""
import collections
import json
import sys

ein, meth, verb, aus_k, aus_b = sys.argv[1:6]
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
ANB = {d['fall']: d.get('gruppe') for d in zeilen(verb)}
GRUND = {
    'fachbereich': 'wird über den eingetragenen Fachbereich hinaus verwendet; Fachbereich zu eng',
    'dauerMin': 'Mindestdauer zu lang für den Einsatz als einzelner Schritt',
    'raumbedarf': 'Raumbedarf zu streng; geht im üblichen Raum',
    'ungeeignetBeiStufe': 'in dieser Stufe verwendet; Ausschluss zu streng',
    'nachbedingung': 'Nachbedingung fehlt oder zu eng; die Methode erreicht diesen Stand',
    'vorbedingung': 'Vorbedingung zu streng',
    'lernfunktion': 'Lernfunktion zu eng',
    'aufgabe': 'Wissensart zu eng',
    'handlung': 'Handlung unvollständig', 'handlungNeben': 'Nebenhandlungen unvollständig', 'interaktion': 'Interaktionsform unvollständig',
    'raumzeit': 'Raum-Zeit-Form zu eng',
    'anlass': 'Anlass zu streng; die Methode wird ohne diesen Anlass verwendet',
    'technik': 'Technikbedarf zu hoch; ein Gerät für die Lehrkraft genügt',
    'termineMin': 'geht in einem Termin',
    'durchfuehrung': 'Beschreibung liest sich als Bedarf an einem Vorprodukt, den es nicht gibt',
}
L = zeilen(ein)
kat = collections.defaultdict(lambda: {'faelle': set(), 'anbieter': set(), 'regeln': set()})
for d in L:
    if d['k'] == 'A' and d.get('feld'):
        x = kat[(d['methode'], d['feld'], str(d['heute']).strip(), str(d['vorschlag']).strip())]
        x['faelle'].add(d['fall']); x['anbieter'].add(ANB.get(d['fall'])); x['regeln'].add(d['regel'])
eintrag = lambda m, f, h, v, x, q: {'methode': m, 'feld': f, 'heute': h, 'vorschlag': v, 'faelle': len(x['faelle']), 'anbieter': len(x['anbieter'] - {None}),
                                    'regeln': sorted(x['regeln']), 'begruendung': GRUND.get(f, ''), 'quelle': q}
liste = [eintrag(m, f, h, v, x, 'fall') for (m, f, h, v), x in kat.items()]
schon = {(e['methode'], e['feld']) for e in liste}
for d in zeilen(meth):
    for f, h, v in d.get('katalog') or []:
        if (d['methode'], f) not in schon and f in GRUND:
            liste.append({'methode': d['methode'], 'feld': f, 'heute': h, 'vorschlag': v, 'faelle': None, 'anbieter': None, 'regeln': [d['haupt']],
                          'begruendung': GRUND[f], 'quelle': 'methodenpruefung'})
liste.sort(key=lambda e: (-(e['anbieter'] or 0), -(e['faelle'] or 0), e['methode']))
mehrere = [e for e in liste if (e['anbieter'] or 0) >= 2]
einzeln = [e for e in liste if e not in mehrere]
je_feld = collections.Counter(e['feld'] for e in liste)
json.dump({'hinweis': 'H2: Katalogfehler (Klasse A) aus selbst gelesenen Fällen der WLO-Trainingsbeiträge (Kern c1461cbf/d5ec4e81, M1 '
                      'mit Text). Vorschläge, nicht geprüft; keine Texte. mehrere_anbieter: derselbe Fehler in Beiträgen von mindestens '
                      'zwei Anbietern; ein_anbieter: nur ein Anbieter oder nur aus der Methodenprüfung. Rechnung '
                      'scripts/methodenwahl/schrittwahl/gewichte/h2_katalog.py.',
           'zahl': len(liste), 'je_feld': dict(je_feld.most_common()), 'mehrere_anbieter': mehrere, 'ein_anbieter': einzeln},
          open(aus_k, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
# B: Lesefehler je Textregel
TEXTREGEL = {
    'kk:rahmen:nicht vorgesehen für: Distanz': ('raumzeit', 'Textregel raumzeit (online/distanz, alt)'),
    'zr:mehrtaegigImKurzbudget': ('raumzeit', 'asynchron: Heimarbeit nicht gelesen'),
    'kf:taxonomie': ('raumzeit', 'asynchron: Heimarbeit nicht gelesen'),
    'kf:technik': ('technik', 'Technikfrage (Wortliste digital/online/internet/app)'),
    'zr:digitalOhneTechnik': ('technik', 'Technikfrage (Wortliste digital/online/internet/app)'),
    'kf:raum': ('raum', 'Raumwörter'),
    'kk:stufe': ('bildungsstufe', 'Klassenspanne'),
    'kk:rahmen:braucht mindestens N min': ('zeitMin', 'Zeitangabe'),
    'kf:zeit': ('zeitMin', 'Zeitangabe'), 'zr:monolith': ('zeitMin', 'Zeitangabe'),
    'zr:diskursInDerPraxis': ('situationssignal', 'Signal praxis-handwerk (Themenwörter)'),
    'kf:spezial': ('situationssignal', 'Textbezug spezialisierter Methoden'),
}
b = collections.defaultdict(lambda: {'faelle': set(), 'anbieter': set(), 'regeln': collections.Counter()})
for d in L:
    if d['k'] != 'B':
        continue
    r = d['regel']
    feld, tr = TEXTREGEL.get(r) or (('situationssignal', 'Signal ' + r.split('anlass-fehlt-')[1]) if 'anlass-fehlt-' in r else ('sonst', r))
    x = b[(feld, tr)]
    x['faelle'].add(d['fall']); x['anbieter'].add(ANB.get(d['fall'])); x['regeln'][r] += 1
bl = sorted(({'feld': f, 'textregel': t, 'faelle': len(x['faelle']), 'anbieter': len(x['anbieter'] - {None}), 'sperrregeln': dict(x['regeln'])}
             for (f, t), x in b.items()), key=lambda e: -e['faelle'])
json.dump({'hinweis': 'H2: Lesefehler (Klasse B) je Feld und Textregel, gelesene Fälle (Stichprobe je Sperrregel). Nur Zählungen.',
           'gelesen_B': sum(1 for d in L if d['k'] == 'B'), 'je_feld': dict(collections.Counter({e['feld']: 0 for e in bl}) + collections.Counter({e['feld']: e['faelle'] for e in bl})),
           'je_textregel': bl}, open(aus_b, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(len(liste), 'mehrere', len(mehrere), 'je_feld', dict(je_feld.most_common()))
for e in mehrere: print('  ', e['anbieter'], e['faelle'], e['methode'], e['feld'], e['heute'], '->', e['vorschlag'])
for e in bl: print('B', e)
