# Umsetzungsvorschlag: eigene Vokabulare, SKOHub und Dokumentation der Systematiken

Stand: 11.12.2026 · Grundlage: main 8bdaddc · Status: **Vorschlag, nichts im Repo geändert**
Auslöser: Jan, 11.12.2026: „vom OEH-Vokabular lösen und ein eigenes aufstellen … neue Vokabulare vorschlagen und als SKOHub-File vorbereiten und dokumentieren … Dokumentation der Systematiken und Vocabs im Projekt und in der App“.
Erstellt mit KI-Unterstützung (Claude); Zahlen aus den Repo-Dateien gezählt.

---

## 1 Kurzfassung

- **Die Grundlage ist besser als gedacht.** Die App baut schon heute **77 SKOS-Dateien** (`npm run build:data` → `dist-data/vocabs/`, Namensraum `https://w3id.org/fmt/vocab/`) und liefert sie unter `/vocab/<schema>` und `/vocabs/<datei>.ttl` aus. Alle 77 sind gültiges Turtle (1 242 Begriffe).
- **SKOHub-tauglich mit zwei kleinen Nacharbeiten:** Gegen die offiziellen SKOHub-SHACL-Regeln fehlt 27 Schemata die Beschreibung (`dct:description`, dort als Verstoß gewertet), und allen 77 fehlt `vann:preferredNamespaceUri` (Warnung). Sonst keine Befunde.
- **Lücken:** 53 der 57 Vokabulardateien unter `data/fmt4/vokabulare/` werden nicht exportiert (die meisten sind an keiner Methode verwendet), alle 248 Begriffe dort stehen auf `proposal_unreviewed`, Gegenbeispiel und Abgrenzung gehen beim Export verloren, und die Systematikseite sagt „Lizenz der Vokabulare noch nicht entschieden“, während die TTL-Dateien CC BY 4.0 tragen.
- **OEH-Bezug neu geordnet:** Bildungsstufe, Fach und Inhaltstyp bleiben Abbildungsziele (Crosswalks). Der Methoden-Crosswalk `oeh-didacticPlanningTools` wird von „Bezug“ zu „Erkennungshilfe“ (E5 nutzt ihn für Synonyme) herabgestuft.
- **Vorgeschlagen sind sechs Schritte U1–U6**, davon U1–U4 reiner Code und Dokumentation (nach Projektregel ohne Rückfrage machbar), U5 ein Vorschlagspaket an OEH und U6 zwei Entscheidungen für Jan (Lizenz, Veröffentlichungsort).

---

## 2 Bestand

| Quelle | Inhalt | Export heute |
|---|---|---|
| `data/vocab.json` → `schemes` | 43 Schemata, 243 Werte (Ansatz, Bildungsstufe, Fachbereich, Lernfunktion, Reichweite …), teils mit Gruppen | ja, je Schema und je Gruppe eine Datei |
| `data/fmt4/vokabulare/*.json` | 57 Dateien, davon 54 mit Begriffen (248), Felder: Definition, Gegenbeispiel, Abgrenzung, Aliasse, Quellen, Prüfstatus | nur die von Facetten genutzten (z. B. `actions`, `support_types`, `evidence_methods`); 53 nicht |
| Facettenregister `data/fmt4/facetten.json` | 65 Facetten mit Vokabularbezug, W-Feldern, Rolle | als Ontologie `/ontologie.ttl` |
| Ablaufmuster, Ketten, Typisierung | Funktionsketten, Ablaufmuster, Instrumentklassen | ja (`funktionskette`, `ablaufmuster`, `typisierung__*`) |
| Crosswalks `data/crosswalk/` | OEH-Fächer (414 Abbildungen), OEH-didacticPlanningTools (240), WLO-Materialrollen | Fächer und Planungsinstrumente ja, Materialrollen nein |
| App | Systematikseite mit Abschnitt „Vokabulare“ (Komponente `Vokabulare.tsx`), Katalog-Art Facetten mit aufklappbaren Werten (`?facette=`) | – |

**OEH-Abbildungen, die bleiben:** Bildungsstufe ↔ `educationalContext` (7 Abbildungen in `bildungsstufe.ttl`), Fachbereich ↔ `discipline` (56 in `fachbereich.ttl` plus Crosswalk), Inhaltstyp ↔ `new_lrt`/`new_lrt_aggregated` (WLO-Suche, Materialrollen, künftig Materialfunktion).
**OEH-Bezug, der wegfällt:** `reichweite.ttl` verweist mit `closeMatch`/`relatedMatch` auf `didacticPlanningTools`; `lernfunktion.ttl` hat 10 Abbildungen (Ziel prüfen). Diese bleiben als Abbildung erhalten, werden aber in der Dokumentation als „Erkennung, kein Bezug“ geführt.

---

## 3 Schritte

### U1 SKOS-Export vervollständigen (Code)

- `dct:description` für die 27 Schemata ohne Beschreibung ergänzen (Text aus `vocab.json` oder `facetten.json`; wo keiner da ist, kurz formulieren).
- `vann:preferredNamespaceUri` in alle Schemata.
- Gegenbeispiel als `skos:scopeNote` mit Präfix „Gegenbeispiel:“, Abgrenzung als `skos:scopeNote`, Quellen als `dct:source`, Prüfstatus als `adms:status` oder eigenes `fmt:pruefstatus` (sichtbar, damit niemand Vorschläge für geprüft hält).
- Die nicht exportierten Vokabulare aus `data/fmt4/vokabulare/` ebenfalls exportieren, aber mit Status „ungenutzt“ und in einem eigenen Ordner `vocabs/entwurf/`, damit Veröffentlichtes und Entwürfe getrennt bleiben.
- Die vier Materialvokabulare (Beilage C des Materialkonzepts) erst nach Jans Freigabe übernehmen (Datenerweiterung).
- **Prüfung in der CI:** jede TTL-Datei gegen `skohub.shacl.ttl` validieren (Node: `rdf-validate-shacl`, oder pyshacl in einem Prüfschritt), Fehler brechen den Build ab.

### U2 Vokabularverzeichnis im Repo (Dokumentation, generiert)

- Neuer Ordner `docs/vokabulare/`, **aus denselben Daten erzeugt** wie die TTL-Dateien (Skript neben `build-artefacts.ts`), damit Doku und Daten nie auseinanderlaufen.
- `docs/vokabulare/README.md`: Übersicht aller Vokabulare mit Kennung, Titel, Anzahl Werte, Herkunft (FMT eigen / Abbildung auf OEH), Prüfstand, genutzt von welcher Facette, an wie vielen Methoden belegt, Link zur TTL-Datei.
- Je Vokabular eine Seite: Beschreibung, Tabelle der Werte (Kennung, Bezeichnung, Definition, Gegenbeispiel, Abgrenzung, Aliasse, Abbildungen).
- `docs/vokabulare/systematik.md`: Aufbau der Systematik in einer Seite (W-Felder → Facetten → Vokabulare; Entitäten Methode, Hilfe, Ablaufmuster, Großform, Ansatz, Teilgruppe; Szenariofacetten und Anfragevertrag), mit einem Schaubild.
- CI-Prüfung „Doku aktuell“: Generator laufen lassen, Abweichung = Fehler.

### U3 Dokumentation in der App

Die App hat schon den Abschnitt „Vokabulare“ auf der Systematikseite und die Facetten-Kacheln. Vorschlag ohne neue Navigation:
- Im Abschnitt „Vokabulare“ je Vokabular: Herkunft (FMT / Abbildung OEH), Prüfstand, „genutzt von“ (Facette mit Link zur Facetten-Kachel), Download „SKOS (Turtle)“.
- Eigene Adresse je Vokabular, z. B. `/systematik/vokabulare/<kennung>`, auf die `/vocab/<kennung>` bei `Accept: text/html` weiterleitet (heute: Anker `#<schema>` auf der Systematikseite).
- Hinweiskasten „Abbildungen auf OEH“: nur Bildungsstufe, Fach, Inhaltstyp; Methodenvokabular von OEH nicht verwendet.
- Lizenzangabe aus einer Stelle (Datenkern), damit Systematikseite und TTL übereinstimmen (siehe U6).

### U4 Veröffentlichung über SKOHub (Code plus einmalige Einrichtung)

- Eigenes öffentliches Repository, z. B. `janschachtschabel/fmt-vokabulare`, das bei jedem Release die geprüften TTL-Dateien aus `dist-data/vocabs/` übernimmt (GitHub Action im Hauptrepo oder manueller Abgleich).
- Darin die SKOHub-Pages-Action, die daraus HTML-, JSON-LD- und Turtle-Seiten auf GitHub Pages baut.
- **Namensraum:** Die Exporte nutzen `https://w3id.org/fmt/`. Im w3id-Verzeichnis habe ich keinen Eintrag `fmt/` gefunden; die Adressen lösen also vermutlich noch nicht auf (aus der Cloud nicht direkt prüfbar). Für eine echte Veröffentlichung braucht es einen Pull Request an `perma-id/w3id.org` mit einer Weiterleitung auf GitHub Pages oder die App. Das kann nur Jan (oder ein Konto von ihm) einreichen.
- Bis dahin bleibt die App selbst die Auslieferungsstelle (`/vocab/…`).

### U5 Vorschlagspaket an OEH (extern)

- **Materialvokabulare:** die vier SKOS-Dateien aus dem Materialkonzept (fertig, SHACL-geprüft) mit einer Seite Begleittext: Zweck, Abgrenzung zu `new_lrt`, gewünschte Felder am Material (Funktion, Anforderung).
- **Methodenvokabulare:** FMT-Ansätze (12), Großform-Typen und die Methodenliste selbst als Begriffe (345, mit Aliassen) als Vorschlag zur Überarbeitung von `didacticPlanningTools` und des `new_lrt`-Zweigs „Methode“. Die vorhandene Abbildung (240 Einträge) dient als Übergangstabelle.
- Format wie bei OEH üblich: ein ConceptScheme je Datei, SKOHub-geprüft, Lizenz nach U6.

### U6 Entscheidungen für Jan

1. **Lizenz der Vokabulare.** Heute steht CC BY 4.0 in den TTL-Dateien und „noch nicht entschieden“ auf der Systematikseite. OEH veröffentlicht seine Vokabulare unter CC0. **Empfehlung: CC0 für Vokabulare und Schemata** (Methodentexte können CC BY bleiben), weil Übernahme durch OEH und andere dann ohne Namensnennung je Begriff möglich ist.
2. **Veröffentlichungsort und Namensraum.** w3id-Eintrag `fmt/` beantragen (Empfehlung) oder Namensraum auf GitHub-Pages-Adressen umstellen.

---

## 4 Reihenfolge und Aufwand

| Schritt | Art | Aufwand (Schätzung) | braucht |
|---|---|---|---|
| U1 Export vervollständigen + SHACL in CI | Code | klein bis mittel | – |
| U2 Verzeichnis in `docs/vokabulare/` (generiert) | Code, Doku | mittel | U1 |
| U3 App-Anzeige | Code | mittel | U2 (gleiche Daten) |
| U6 Lizenz, Namensraum | Entscheidung | – | Jan |
| U4 SKOHub-Repository und w3id | Einrichtung | klein, aber Jans Konto | U1, U6 |
| U5 Vorschlag an OEH | extern | klein (Dateien fertig) | U4, Freigabe der Materialvokabulare |

**Empfehlung:** U1 bis U3 als ein Pull Request (keine Datenänderung, nur Export, Doku, Anzeige; 300er-Lauf bleibt unberührt). Danach U6 klären, dann U4 und U5.

---

## 5 Prüfgrundlage

- SKOHub-SHACL-Regeln: `skohub-io/shapes`, Datei `skohub.shacl.ttl` (Abruf 11.12.2026), geprüft mit pyshacl 0.40.2 gegen alle 77 Exporte und die vier Materialvokabulare.
- Export: `npm run build:data` auf main 8bdaddc („Built dist-data/ (v4.1.0, 345 blocks, 77 SKOS schemes)“).
- OEH-Vokabulare: `openeduhub/oeh-metadata-vocabs` (master), Abruf 11.12.2026.
