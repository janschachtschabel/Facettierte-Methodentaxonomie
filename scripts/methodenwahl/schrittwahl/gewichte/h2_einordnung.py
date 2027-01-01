"""H2: Zusammenfassung der selbst gelesenen Einordnung der Ausschlussgründe (Stichprobe je Regel, h2_gruende.py).

  python h2_einordnung.py <einordnung.jsonl> <gruende.json> <aus.json>

einordnung.jsonl (privat): je gelesenem Fall regel, fall, methode, k (A Katalogwert zu eng oder falsch, B Merkmal der Anfrage
falsch gelesen, C Regel zu streng, D Ausschluss berechtigt), n (Notiz), bei A feld, heute, vorschlag. gruende.json: Zählung je
Regel aus h2_gruende.py (Fälle, Methoden). Ausgabe nur Zählungen und Kennungen: je Regel Anzahl gelesen und A/B/C/D, je Regel
die häufigsten Methoden je Klasse, und die Katalogvorschläge (Methode, Feld, heute, Vorschlag, Zahl der Fälle). Keine Texte,
keine Notizen, keine Fallkennungen.
"""
import collections
import json
import sys

ein, gruende_p, aus = sys.argv[1:4]
L = [json.loads(z) for z in open(ein, encoding='utf8') if z.strip()]
G = json.load(open(gruende_p, encoding='utf8'))
regeln = collections.defaultdict(list)
for d in L:
    regeln[d['regel']].append(d)
out = {'hinweis': 'H2: Einordnung der Ausschlussgründe an selbst gelesenen Fällen (ab 10 Fällen Stichprobe 15, Seed 42; 3 bis 9 '
                  'alle). A Katalogwert zu eng/falsch, B Merkmal der Anfrage falsch gelesen, C Regel zu streng, D berechtigt. '
                  'Rechnung scripts/methodenwahl/schrittwahl/gewichte/h2_einordnung.py.',
       'gelesen': len(L), 'klassen': dict(collections.Counter(d['k'] for d in L)), 'regeln': {}, 'katalog': []}
for r, ds in sorted(regeln.items(), key=lambda x: -len(x[1])):
    je = collections.defaultdict(collections.Counter)
    for d in ds:
        je[d['k']][d['methode']] += 1
    out['regeln'][r] = {'gelesen': len(ds), 'klassen': dict(sorted(collections.Counter(d['k'] for d in ds).items())),
                        'methoden_je_klasse': {k: dict(v.most_common()) for k, v in sorted(je.items())},
                        **({'gesamt': {k: G['regeln'][r][k] for k in ('methoden', 'faelle')}} if r in G.get('regeln', {}) else {})}
kat = collections.Counter((d['methode'], d['feld'], d['heute'], d['vorschlag']) for d in L if d['k'] == 'A' and d.get('feld'))
regeln_je = collections.defaultdict(set)
for d in L:
    if d['k'] == 'A' and d.get('feld'):
        regeln_je[(d['methode'], d['feld'], d['heute'], d['vorschlag'])].add(d['regel'])
out['katalog'] = [{'methode': m, 'feld': f, 'heute': h, 'vorschlag': v, 'faelle': n, 'regeln': sorted(regeln_je[(m, f, h, v)])}
                  for (m, f, h, v), n in kat.most_common()]
json.dump(out, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(out['gelesen'], out['klassen'])
for r, x in out['regeln'].items():
    print(f"  {r[:50]:50s} {x['gelesen']:3d} {x['klassen']}")
print('Katalogvorschläge', len(out['katalog']))
for k in out['katalog'][:40]:
    print('  ', k['faelle'], k['methode'], k['feld'], '|', k['heute'], '->', k['vorschlag'], k['regeln'])
