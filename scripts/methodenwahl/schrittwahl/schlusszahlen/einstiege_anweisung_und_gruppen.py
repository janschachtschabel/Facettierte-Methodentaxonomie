"""Auftrag 6: Anweisung mit dem Katalog bauen (anweisung) und die offenen Handlungsbezeichnungen in Gruppen zusammenfassen (gruppen).
  python einstiege_anweisung_und_gruppen.py anweisung <repo> <aus-anweisung.md> <aus-katalog.json>
  python einstiege_anweisung_und_gruppen.py gruppen <aus.jsonl> <aus-gruppen.json> <aus-zuordnung.json>
Katalog: alle Bausteine ohne Hilfen (424) mit Name, Mindest- und Höchstdauer und den ersten 22 Wörtern der Kurzbeschreibung.
Gruppen: ein Aufruf bildet aus allen Bezeichnungen höchstens 40 Gruppen, dann ordnen Aufrufe zu je 250 Bezeichnungen jede genau einer Gruppe zu
(claude-sonnet-5-5, Aufwand niedrig)."""
import glob, json, shutil, subprocess, sys, tempfile
ANW = '''Du bist erfahrene Lehrkraft und Fachdidaktikerin. Du bekommst einen Stapel von Unterrichtsausschnitten. Zu jedem gibt es eine
Kopfzeile (Bildungsstufe, Fach, Dauer, Ziel) und einen Text. Bei „quelle: ablauf“ ist der Text die erste Phase eines Unterrichtsablaufs
(mit ihrer Dauer in Minuten). Bei „quelle: wlo“ ist der Text eine ganze Stunde: bestimme dann selbst ihre erste Phase (den Einstieg) und
beurteile nur diese.

Für den Ausschnitt gibst du an:
- "handlung": was in dieser ersten Phase geschieht, als kurze allgemeine Handlungsbezeichnung mit zwei bis fünf Wörtern, ohne Thema und
  Fach (etwa so allgemein wie „Bild betrachten und beschreiben“), so wie du sie einer Kollegin nennen würdest.
- "methode": die Kennung der Methode aus der Liste unten, die dieser Phase am besten entspricht, oder null, wenn keine auch nur ähnlich ist.
- "passung": "entspricht", wenn die Methode das Geschehen der Phase trifft; "aehnlich", wenn sie nur ähnlich ist; "keine", wenn keine passt
  (dann ist "methode" null).
- "minuten": bei „quelle: wlo“ die Dauer der ersten Phase in Minuten, wenn der Text sie nennt oder sie sich klar ergibt, sonst null; bei
  „quelle: ablauf“ null.

Antworte nur mit einer JSON-Liste, ein Objekt je Ausschnitt, in der Reihenfolge des Stapels, ohne Erklärung und ohne Markdown:
[{"fall": "u-B2-00001", "handlung": "…", "methode": "…", "passung": "entspricht", "minuten": null}]

METHODEN (Kennung: Name (Mindest–Höchstdauer) – kurz)
'''
GR1 = ('Du bekommst eine Liste kurzer Bezeichnungen dafür, was in der ersten Phase einer Unterrichtsstunde geschieht. Bilde daraus höchstens 40 '
       'Gruppen gleicher oder sehr ähnlicher Handlungen, jede mit einem kurzen allgemeinen Namen (zwei bis fünf Wörter, ohne Thema und Fach). '
       'Antworte nur mit einem JSON-Objekt {"gruppen": ["Name", …]}, ohne Erklärung und ohne Markdown.')
GR2 = ('Ordne jede Bezeichnung (was in der ersten Phase einer Unterrichtsstunde geschieht) genau einer der folgenden Gruppen zu. Gruppen: {G} '
       'Antworte nur mit einem JSON-Objekt {{"Bezeichnung": "Gruppe", …}} mit allen Bezeichnungen genau wie geschrieben, ohne Erklärung und ohne Markdown.')
def kurz(t, n=22):
    w = ' '.join(str(t or '').split()).split(' '); return ' '.join(w[:n]) + ('…' if len(w) > n else '')
def ruf(system, eingabe):
    leer = tempfile.mkdtemp(); open(leer + '/a.md', 'w', encoding='utf8').write(system)
    r = subprocess.run([shutil.which('claude'), '-p', '--model', 'claude-sonnet-5-5', '--effort', 'low', '--safe-mode', '--strict-mcp-config', '--tools', '',
                        '--no-session-persistence', '--system-prompt-file', leer + '/a.md'], input=eingabe, capture_output=True, text=True, encoding='utf8', cwd=leer, timeout=1200)
    t = r.stdout.strip(); return json.loads(t[t.index('{'):t.rindex('}') + 1])
if sys.argv[1] == 'anweisung':
    repo, aw, ak = sys.argv[2:5]
    M = sorted((b for b in (json.load(open(p, encoding='utf8')) for p in glob.glob(repo + '/data/bausteine/*.json')) if b.get('eintragsart') != 'hilfe'), key=lambda b: b['kennung'])
    open(aw, 'w', encoding='utf8').write(ANW + '\n'.join(f"{b['kennung']}: {b['name']} ({b.get('dauerMin', '?')}–{b.get('dauerMax', '?')} Min.) – {kurz(b.get('kurzbeschreibung'))}" for b in M) + '\n')
    json.dump({b['kennung']: {'name': b['name'], 'dauerMin': b.get('dauerMin'), 'reichweite': b.get('reichweite')} for b in M}, open(ak, 'w', encoding='utf8'), ensure_ascii=False)
else:
    aus, ag, az = sys.argv[2:5]
    hz = sorted({json.loads(l)['handlung'].strip() for l in open(aus, encoding='utf8')})
    G = ruf(GR1, '\n'.join(hz))['gruppen']; json.dump(G, open(ag, 'w', encoding='utf8'), ensure_ascii=False)
    Z = {}
    for i in range(0, len(hz), 250): Z.update(ruf(GR2.format(G=json.dumps(G, ensure_ascii=False)), '\n'.join(hz[i:i + 250])))
    json.dump(Z, open(az, 'w', encoding='utf8'), ensure_ascii=False)
