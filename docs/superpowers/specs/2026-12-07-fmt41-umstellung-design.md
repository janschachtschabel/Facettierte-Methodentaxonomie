# App einheitlich auf FMT 4.1 umstellen – Design

Stand 2026-12-07 · Ausgang `feat/fmt-4.1` (`9f74729`) · Arbeitsbranch `claude/project-thread-pp4ytw`

## Absicht

Jan (2026-12-07): Die App zeigt überall nur noch FMT 4.1. Keine Reste von FMT 2 und 3 in Oberfläche, Texten, API, MCP,
Code-Pfaden und Begriffen. MCP-Werkzeuge und REST-Endpunkte bekommen neutrale Namen ohne Versionsnummer. Der MCP-Server
liefert sein Vokabular sauber aus (Bezeichnung, Definition, alternative Bezeichnungen, OEH-Verweise) und hat wenige,
kompakte Werkzeuge. Außerdem wird geprüft, ob Auszeichnungen der Methoden und vorberechnete E5-Vektoren vollständig sind.

## Ausgangslage (Bestandsaufnahme 2026-12-07)

- Zur Laufzeit liest kein Code `data/fmt4`. FMT 4.1 erreicht die App nur über die Projektion `data/fmt4 → data/bausteine`
  (Form 2.1). Daneben läuft eine vollständige FMT-3-Schicht: `data/fmt3` (11 MB) → `loadFmt3Data` →
  `dist-data/fmt3.data.json` → `store.fmt3` mit Suche 3.0/3.2.8, Differenzierung, Komposition 3.1, Auftrag 3.2,
  Typisierung, Anzeige nach 55 Merkmalen und sechs Sichten; REST `/api/v3`, MCP `fmt3_*`, Web `Fmt3Context`,
  `components/fmt3`, `planner/fmt3*`.
- MCP: 23 Werkzeuge, rund 123.000 Zeichen (≈ 35.000 Tokens) in der Werkzeugliste. Grund: jedes Planungswerkzeug
  wiederholt die Enums aller Anfragefelder (`adapt_scenario` allein 21.500 Zeichen).
- Vokabular: alle Werte haben Labels; viele Schemata ohne Definition (weltbezug, interaktion, feedback, sequenzlogik,
  aufgabenstruktur, vorwissen, lernzustand …), altLabels fast nur bei lernfunktion, OEH-Verweise selten.
- Auszeichnungen: Regelwissen 4.1 (86 Aussagen) vollständig und aktiv, Prüfskripte grün; Typisierung nur als Vorschlag;
  42 Aussagen `classification.oeh_planning_tool` an 14 Profilen tragen alte Kurzcodes statt OEH-URIs; Einzellücken
  (ki-chat ohne teacher.role/knowledge_type/demand_level u. a.).
- E5: Vorberechnung generisch über alle vocab.json-Schemata (auch die neun neuen Felder und 32 Situationssignale),
  aber ohne Crosswalks, Typisierungsvokabulare und Hilfen; `dqr` wird trotz Streichung vorberechnet; Vektoren werden nur
  über Schlüssel und Modellprüfsumme wiederverwendet, nicht über den Text (veraltete Vektoren nach Text-Änderungen);
  kein Vollständigkeitstest.

## Entscheidungen von Jan (2026-12-07, Karten)

- **Umfang:** FMT-3-Funktionen auf FMT 4.1 umbauen (nicht nur umbenennen); `data/fmt3` danach aus dem Betrieb.
- **Entscheidung 1 (Einstiege):** weitere Einstiegsmethoden für „Fehlvorstellungen sichtbar“ zuordnen – als
  Datenvorschlag zur Freigabe.
- **Entscheidung 2 (gebundener Schritt):** Die Engine verbietet, dass Zustände aus einem Einstieg Übungs- oder
  Anwendungsschritte erfüllen (allgemein, keine Datenänderung).
- **Entscheidung 3 (Budgetklemme):** Eine Methode wird nie unter ihre Mindestdauer gekürzt; passt sie nicht, wird eine
  andere gewählt.

## Ansätze

1. **Nur umbenennen:** Namen und Texte neutral, FMT-3-Schicht bleibt intern. Schnell, aber F-Codes und `data/fmt3`
   bleiben – von Jan verworfen.
2. **Neufassung in einem Zug:** alle Engines direkt auf Facetten umschreiben. Sauber, aber ohne Zwischenstände, die
   Tests absichern; hohes Risiko.
3. **Gestuft (gewählt):** zuerst ein FMT-4.1-Lader im Kern und die neue, neutrale Schnittstelle; dann die Engines über
   einen Adapter aus `data/fmt4` speisen und `data/fmt3` aus dem Betrieb nehmen; zuletzt Oberfläche und Code-Pfade.
   Jeder Schritt ist ein PR mit grünen Tests.

## Gestaltung

### PR 1 – Regeln, Vollständigkeit, Datenvorschlag

- Engine: Regel E2 (Einstiegszustände erfüllen keine Übungs-/Anwendungsschritte) und E3 (Budgetklemme nie unter
  `dauerMin`; sonst andere Methode). Die zugehörigen roten Kerntests werden grün oder auf die neue Regel umgestellt.
- E5: Texthash je Vektor (veraltete Vektoren werden neu kodiert), `dqr` raus, Typisierungsvokabulare und
  Facettenvokabulare aus `facetten.json` vollständig hinein (Crosswalks über Schalter, Standard an für
  didacticPlanningTools, aus für die 414 OEH-Fächer – die erkennt der Fachleser über Wortlisten); Vollständigkeitstest
  entlang `facetten.json`.
- Prüftest „jeder Codewert einer Aussage steht im Vokabular seiner Facette“; die 42 Kurzcodes werden als Datenfehler
  direkt korrigiert (auf OEH-URI abgebildet, wo eindeutig; sonst gestrichen und im Bericht genannt).
- Datenvorschlag Entscheidung 1: Einstiegsmethoden für den Zielzustand „Fehlvorstellungen sichtbar“ als
  Freigabeliste `data/fmt4/freigabe/einstiege-fehlvorstellungen.json` (`freigegeben: null`).
- Dokumentation: AENDERUNGEN §3 präzisieren (Regelwissen aktiv, noch nicht freigegeben).

### PR 2 – FMT-4.1-Lader, neutrale API und kompakter MCP-Server

- Kern: `loadFmt4Data` (Facettenregister, Anfragevertrag, Profile, Vokabulare je Facette mit Label, Definition,
  altLabels, Verweisen) und ein Vokabulardienst (`vokabularFuer(feld|facette)`, nächste Treffer für unbekannte Werte
  über die Begriffsauflösung + Zeichenähnlichkeit).
- REST ohne Versionsnummer unter `/api/…` (englische Pfade wie bisher in v1):
  `/api/meta`, `/api/catalog`, `/api/methods`, `/api/methods/:kennung`, `/api/vocabularies`, `/api/vocabularies/:id`,
  `/api/facets`, `/api/terms` (Begriffsauflösung), `/api/classify`, `/api/plan`, `/api/match`, `/api/validate`,
  `/api/replacements`, `/api/adapt`, `/api/differentiation/*`, `/api/search` (Suche nach Lernhandlung),
  `/api/checks/plan`, `/api/checks/order`, `/api/checks/differentiation`, `/api/assistant/*`, `/api/oer/*`,
  `/api/openapi`. **Weiterleitung:** `/api/v1/*` bleibt als Alias desselben Handlers (Header `Deprecation: true`,
  `Link` auf den neuen Pfad), weil externe Clients und die Doku ihn nutzen; `/api/v3/*` antwortet bis PR 3 als Alias auf
  die neuen Pfade, wo es eine Entsprechung gibt, danach `410 Gone` mit Verweis. Liste in `docs/api/weiterleitungen.md`.
- MCP: höchstens 10 Werkzeuge, zusammen unter 10.000 Tokens (Test misst die Liste):
  `describe_vocabulary` (Facetten/Anfragefelder; mit `feld` die Werte samt Label, Definition, altLabels, OEH-Verweisen,
  seitenweise), `resolve_terms` (Begriffe und Freitext → Codes; ersetzt `classify_scenario_text`),
  `search_methods` (Text + Kernfelder + `facetten`-Objekt; ersetzt `fmt3_search`), `get_methods` (eine oder mehrere
  Kennungen; ersetzt `get_method`, `compare_methods`, `fmt3_method`), `plan_scenario` (ersetzt `build_scenario_plan`,
  `match_scenario`), `check_plan` (ersetzt `validate_arrangement`, `suggest_replacements`, `fmt3_check_plan`,
  `fmt3_check_order`), `differentiate_plan` (ersetzt `adapt_scenario`, `score_differentiation_matrix`,
  `list_differentiation_options`, `fmt3_check_differentiation`), `elaborate_plan` (ersetzt `elaborate_scenario`,
  `generate_phase_material`), `search_oer` (ersetzt `search_wlo_oer`). `fmt3_contract`/`fmt3_features` gehen in
  `describe_vocabulary` auf.
- Schemas: nur Text und wenige Kernfelder (Bildungsstufe, Fachbereich, Zeit, Gruppe, Raum, Technik) ohne Enum-Listen;
  alle weiteren Facetten im Objekt `facetten` (Schlüssel = Anfragefeld oder Facetten-ID). Werte dürfen Code,
  Bezeichnung, altLabel oder Konzept-URI sein; die Antwort meldet die Übersetzung (`uebersetzt`). Unbekannte Werte:
  Fehler mit den drei nächsten Treffern statt der ganzen Liste.
- Alte MCP-Werkzeugnamen werden nicht als Aliasse gelistet (das würde die Liste wieder aufblähen); MCP-Clients lesen
  die Liste bei jeder Sitzung neu. Abbildung alt → neu in `docs/api/weiterleitungen.md` und auf der Seite „API & MCP“.
  Ressourcen `fmt://…` und Prompts bleiben, Namen neutral.
- Seite „API & MCP“ zeigt die neuen Namen ohne Versionsangaben.

### PR 3 – Suche und Prüfungen aus FMT 4.1, `data/fmt3` aus dem Betrieb

- Benötigte FMT-3-Dateien (Vokabulare actions, capabilities, legacy_learning_functions, support_types,
  solution_path, evidence_methods, eingabevokabulare, planungsinstrumente; Eingabevertrag und Ergänzung, ui-Texte,
  teilgruppen_bedarf) ziehen nach `data/fmt4/vokabulare/` bzw. `data/fmt4/regeln/`; `facetten.json` verweist dorthin.
- Ein Lader baut die Daten der Engines (Suche, Differenzierung, Komposition, Auftrag, Typisierung, Anzeige) aus den
  4.1-Profilen; `operativ` wird aus dem projizierten Baustein abgeleitet. Vorschläge (`stand: vorschlag`) bleiben als
  „vorläufig“ sichtbar wie bisher.
- Testgut der Referenz (Goldantworten, Abnahmefälle) zieht nach `packages/fmt-core/test/fixtures/`; Prüfsummentests
  gegen das FMT-3-Paket entfallen bewusst. Pflicht: Vergleichslauf alt/neu über die Szenarien; Abweichungen
  begründet im Bericht.
- Pflege- und Migrationsskripte, die `data/fmt3` lesen, nehmen den Ausgangsstand über `--quelle` (Archiv-Commit).
  Danach wird `data/fmt3` gelöscht (Git-Historie bleibt Archiv).

### PR 4 – Oberfläche und Code-Pfade

- Ein Datenkontext für 4.1 (Facetten, Vokabulare, Profile) ersetzt `Fmt3Context`; Methodenseite, Vergleich, Katalogfilter,
  Systematik und Baukasten zeigen Facetten (gegliedert nach W-Feldern und Aussageart) statt Merkmalen/Sichten und
  „13 Facetten (2.1)“. Alte URL-Filter-Schlüssel bleiben lesbar.
- Code-Pfade und Namen ohne Version (`components/fmt3` → `components/profil` u. Ä., `fmt3.*`-Namensraum im Kern →
  neutral). Wächtertest: keine sichtbaren Texte „FMT 2/3“, „2.1“, „3.0“, „F\d\d“ in `apps/web/src`, keine
  Pfade/Werkzeugnamen mit Versionsnummer in Server und MCP.

## Nicht-Ziele

- Keine Änderung der Methodendaten ohne Freigabe, außer eindeutigen Datenfehlern (Projektregel).
- Keine neuen Vokabularwerte, Definitionen oder altLabels in diesem Auftrag (ändern E5-Vektoren und Schwellen); fehlende
  Definitionen werden als Datenvorschlag gelistet.
- Keine E5-Messung in der Cloud (Modell gesperrt); Messung auf Jans PC, wenn nötig.

## Dem Umsetzer überlassen

Genaue Dateinamen, Zuschnitt der Module, Wortlaut der Werkzeugbeschreibungen (knapp, deutsch), Reihenfolge innerhalb
eines PRs.
