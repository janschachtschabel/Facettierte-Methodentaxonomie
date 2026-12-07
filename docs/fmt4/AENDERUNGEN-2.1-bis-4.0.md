# FMT – Änderungen von 2.1 bis 4.0

> Abgelöst durch [AENDERUNGEN-2.1-bis-4.1.md](AENDERUNGEN-2.1-bis-4.1.md); dieser Stand bleibt als Historie.

Stand: 2026-12-06 · Branch `feat/fmt-4.0-sauber` auf Basis `feat/taxonomie-vollausnutzung` (`3d3d7fc`) · Datenstand `data/fmt4` Schema 4.0.0

FMT 4.0 führt FMT 2.1 (App-Bausteine) und FMT 3 (Methodendatenbank 3.0–3.2.9) in **einem** kanonischen Datenkern zusammen. Die App (Stand 2.1) liest weiter das gewohnte Bausteinformat: `data/bausteine` wird jetzt aus `data/fmt4/methoden` erzeugt. Die Migration ist verlustfrei nachgewiesen, und die Engine plant auf den neuen Daten alle 300 Testszenarien identisch zum Ausgangsstand; danach wurden Fehler korrigiert und die Erkennung gemessen verbessert.

## 1. Versionsfolge

| Stand | Kern | Methoden-Daten | Wirkung in der App |
|---|---|---|---|
| FMT 2.1 | 13 Facetten + Bausteinfelder | `data/bausteine/*.json` (Quelle) | Planer, REST, MCP |
| FMT 3.0–3.2.9 | 55 Merkmale F01–F55, Aussagemodell mit Rolle/Kraft/Review | `data/fmt3/methoden/*.json` (parallel, 26 von 55 Merkmalen belegt, alle Aussagen ungeprüft) | `/api/v3`, Suche 3.x |
| taxonomie-vollausnutzung | 2.1 + 3.x, dazu Bloom/DQR an Methoden | beide Schichten parallel | Planer mit erweitertem Soft-Score |
| **FMT 4.0** | Facettenregister (`data/fmt4/facetten.json`) im FMT-3-Aussagemodell | **`data/fmt4/methoden/*.json` (einzige Quelle)**; `data/bausteine` = Projektion | Planer unverändert lauffähig; `/api/v3` liest weiter die FMT-3-Lieferung |

## 2. Was sich für die App ändert

- **Format:** keines. Die Projektion erzeugt dieselben Bausteinfelder wie 2.1; ein Test (`packages/fmt-core/test/fmt4/kern.test.ts`) verhindert Abweichungen.
- **Feld `dqr` an Methoden entfällt.** Ein in der Anfrage genanntes DQR-Niveau bleibt Kontext, verschiebt die Methodenwahl aber nicht mehr.
- **Pflege:** Methodendaten werden in `data/fmt4/methoden/<kennung>.json` geändert, danach `node scripts/fmt4/projektion.mjs`. Direkte Änderungen an `data/bausteine` schlagen im Test fehl.
- **Freigabe:** Datenänderungen an Methoden wirken erst nach Freigabe (`data/fmt4/freigabe/`, Abschnitt 8).

## 3. Feldweise Abbildung 2.1 / FMT 3 → 4.0

| 2.1-Feld | FMT-3-Merkmal | FMT-4.0-Facette | Wirkung | Änderung |
|---|---|---|---|---|
| `ansatz` | – | `method.approach` – Didaktischer Ansatz | score | übernommen |
| `lernfunktion` | F47 | `method.function` – Lernfunktion | score | übernommen |
| `engagement` | F47 | `engagement.icap` – Engagementmodus (ICAP) | score | übernommen |
| `weltbezug` | F47 | `world.reference` – Weltbezug | kontext | übernommen |
| `anleitung` | F47 | `guidance.level` – Anleitung | score | getrennt von Entscheidungsrecht |
| `steuerung` | F17 | `decision.authority` – Entscheidungsrecht je Bereich | score | übernommen |
| `reichweite` | F46 | `method.granularity` – Reichweite / Granularität | constraint | übernommen |
| `spezialisiert` | – | `method.specialized` – Spezialisiert | score | übernommen |
| `kategorie` | – | `classification.oeh_planning_tool` – OEH-Planungsinstrument | info | übernommen |
| `interaktion` | F18, F19 | `activity.grouping` – Interaktions- und Sozialform | score | zerlegt in Sozialform, Kooperation, Leitung |
| `–` | F20 | `cooperation.condition` – Kernbedingung kooperativer Struktur | info | neu aus FMT 3 |
| `rolle (lehrkraftrolle)` | F16 | `teacher.role` – Rolle der Lehrkraft | score | Gruppe als eigene Facette |
| `rolle (ki-rolle)` | – | `ai.role` – Rolle einer KI | score | Gruppe als eigene Facette |
| `repraesentation` | F24 | `representation.form` – Darstellungsform | score | übernommen |
| `raumzeit (ort)` | F26 | `delivery.place` – Räumliche Teilnahme | constraint | Gruppe als eigene Facette |
| `raumzeit (zeit)` | F27 | `delivery.time` – Zeitliche Teilnahme | constraint | Gruppe als eigene Facette |
| `–` | F21 | `support.function` – Funktion einer Hilfe | info | neu aus FMT 3 |
| `adaptivitaet (differenzierung)` | F47 | `differentiation.mode` – Differenzierungsmodus | score | Gruppe als eigene Facette |
| `adaptivitaet (zugang)` | – | `access.design` – Zugangsgestaltung | score | Gruppe als eigene Facette |
| `adaptivitaet (diffgegenstand)` | – | `differentiation.object` – Differenzierungsgegenstand | score | Gruppe als eigene Facette |
| `–` | F03 | `performance.action` – Lernhandlung | score | neu aus FMT 3 |
| `aufgabe (wissensart)` | F48 | `task.knowledge_type` – Wissensart | score | Gruppe als eigene Facette |
| `aufgabe (anforderungsbereich)` | – | `task.demand_level` – Anforderungsbereich (AFB) | score | Gruppe als eigene Facette |
| `aufgabe (problemstruktur)` | – | `task.structure` – Problemstruktur | score | Gruppe als eigene Facette |
| `aufgabe (aufgabenkontext)` | – | `task.context` – Aufgabenkontext | score | Gruppe als eigene Facette |
| `–` | F10 | `task.solution_path` – Vorgabe des Bearbeitungswegs | info | neu aus FMT 3 |
| `–` | F49 | `task.reference_practice` – Aufgabenrahmen und Bezugspraktik | info | neu aus FMT 3 |
| `lernzielniveau` | – | `objective.supported_process` – Tragbarer kognitiver Prozess (Bloom) | score | umgedeutet: tragbarer Prozess statt Niveau der Methode |
| `sequenz (reihenfolge)` | F47 | `sequencing.order` – Reihenfolge Instruktion/Problem | score | Gruppe als eigene Facette |
| `sequenz (blockung)` | – | `sequencing.blocking` – Blockung | score | Gruppe als eigene Facette |
| `sequenz (verteilung)` | – | `sequencing.spacing` – Verteilung | score | Gruppe als eigene Facette |
| `vorbedingung` | F47 | `learning_state.requires` – Vorausgesetzter Lernzustand | constraint | übernommen |
| `nachbedingung` | F47 | `learning_state.produces` – Erzeugter Lernzustand | score | übernommen |
| `feedback (quelle)` | – | `feedback.source` – Feedbackquelle | score | Gruppe als eigene Facette |
| `feedback (zeitpunkt)` | – | `feedback.timing` – Feedbackzeitpunkt | score | Gruppe als eigene Facette |
| `feedback (ebene)` | – | `feedback.level` – Feedbackebene | score | Gruppe als eigene Facette |
| `feedback (informationsgehalt)` | – | `feedback.information` – Informationsgehalt | score | Gruppe als eigene Facette |
| `feedback (funktion)` | – | `assessment.function` – Funktion der Beurteilung | score | Gruppe als eigene Facette |
| `feedback (bezugsnorm)` | – | `assessment.norm` – Bezugsnorm | score | Gruppe als eigene Facette |
| `–` | F31 | `feedback.participants` – Quelle, Empfänger und Bezug der Rückmeldung | info | neu aus FMT 3 |
| `–` | F33 | `feedback.follow_up` – Geplante Nutzung der Rückmeldung | info | neu aus FMT 3 |
| `–` | F39 | `workflow.repetition` – Wiederholung und Termine | info | neu aus FMT 3 |
| `–` | F30 | `evidence.method` – Art der Erhebung | info | neu aus FMT 3 |
| `fachbereich + fachbereichUngeeignet` | F52 | `subject.area` – Fachbereich | score | Ungeeignet als Eignung not_recommended mit Grund |
| `faecher` | – | `subject.discipline` – Schulfach (OEH) | score | übernommen |
| `ungeeignetBeiStufe` | F51 | `education.sector` – Bildungsstufe | score | Ungeeignet als Eignung not_recommended mit Grund |
| `ungeeignetBeiVorwissen` | – | `learner.prior_knowledge` – Vorwissen | score | Ungeeignet als Eignung not_recommended mit Grund |
| `schriftbedarf` | F15 | `requirements.literacy` – Schriftbedarf | constraint | übernommen |
| `raumbedarf` | F40 | `requirements.space` – Raumbedarf | constraint | übernommen |
| `fachausstattungArt` | – | `requirements.equipment` – Fachausstattung | constraint | übernommen |
| `technik` | F40, F41 | `requirements.technology` – Technikbedarf | constraint | übernommen |
| `internet` | F40 | `requirements.internet` – Internet nötig | constraint | übernommen |
| `ki` | F44 | `requirements.ai` – KI nötig | constraint | übernommen |
| `dauerMin/dauerMax`, `gruppeMin/Max`, `teamMin/Max`, `vorbereitungMin`, `termineMin` | F14, F37, F39 | `ausfuehrung.*` | constraint | Strukturblock; `gruppeMax: null` bleibt „keine Obergrenze“ |
| `kurzbeschreibung`, `problem`, `durchfuehrung`, `material`, `variante`, `hinweis`, `qualitaetsrisiko`, `raumhinweis`, `betreuungshinweis` | – | `beschreibung.*` | info | übernommen |
| `kernkomponente`, `slot`, `komposit` | – | `komposition.*` | constraint | übernommen |
| `evidenz`, `quellen` | Evidenz 3.x | `evidenz[]`, `quellen[]` | info | FMT-3-Zusatzfelder (Richtung, Review) angehängt |
| `piktogramm`, `plot` | – | `darstellung.*` | info | aus der Taxonomie in die Darstellung |
| `dqr` | – | – | – | **gestrichen** (Konstruktfehler) |


Jede Aussage trägt `stand` (aktiv | vorschlag), `review` (kuratiert, entwurf, unreviewed, freigegeben), `quelle` (fmt2.1, fmt3:…, freigabe:…), bei Bedingungen `kraft: hart` und bei Ungeeignetheit `eignung: not_recommended` mit `grund`.

## 4. FMT 3 → 4.0: was mit den Aussagen geschah

| FMT-3-Aussagen | Anzahl | Behandlung |
|---|---:|---|
| aus 2.1 migriert (Quelle app-2.1 / app-ergaenzung) | 9.711 | Herkunftsnachweis an der 4.0-Facette; Kurationshinweise bleiben in `provenienz.fmt3_kurationshinweise` |
| neu, Facette ohne 2.1-Wert (z. B. F03 Lernhandlung, F20, F21, F30, F31, F33, F49) | 1.539 | aktive Aussagen, `review: unreviewed` |
| neu, aber 2.1-Wert vorhanden oder andere Formulierung (F17-KI-Kuration, F51, F52, F39, Vorschläge) | 1.026 | `stand: vorschlag`, Freigabeliste `data/fmt4/freigabe/fmt3-vorschlaege.json` |
| abgelöste Aussagen | 667 | Historie `provenienz.fmt3_abgeloest` |
| **gesamt** | **12.943** | 12.943 verbucht (`scripts/fmt4/verlusttest.mjs`) |

Vier FMT-3-Datensätze ohne eigenen Baustein (`partnerinterview`, `kopfstandmethode`, `quellenkritik-check`, `simulationsspiel-digital`) sind über `data/weiterleitungen.json` in ihre Zielmethoden zusammengeführt; ihre Werte stehen dort als Historie bzw. Vorschlag. F47 (Spiegel der 2.1-Altwerte) wird nicht mehr als eigene Eigenschaft geführt. `fmt3.operativ` ist vollständig aus 2.1 ableitbar und nicht übernommen (`provenienz.nicht_uebernommen`).

## 5. Korrigierte Konstruktfehler

| Fehler | Korrektur |
|---|---|
| DQR/EQR als Methodeneigenschaft (Ø 6,6 von 8 Stufen, 86 Methoden mit allen 8) | gestrichen (Streichliste im Migrationsbericht); aus E5-Feldern entfernt, damit DQR nicht aus Textähnlichkeit erschlossen wird; Ranking-Code entfernt |
| Bloom-Niveau „an der Methode“ | umgedeutet zu `objective.supported_process` (welche Prozesse die Methode tragen kann); maximales Anspruchsband als Kennzahl |
| Anleitung und Steuerung vermischt (Vorschlag der Berichte) | beide bleiben getrennt: `guidance.level` ≠ `decision.authority` |
| `interaktion` mischt Sozialform, Kooperation, Leitung | Wertevokabular mit Zerlegung je Wert (`activity.grouping.zerlegung`) |
| W-Raster: `lernzielniveau` mit unbekannter Aussageart, `dqr` als Merkmal | Art `eignung`; `dqr`-Merkmal entfernt |
| zwei getrennte Fachdetektoren (Kern / Themenleser) | Kern greift zuletzt auf die Fachtabelle des Themenlesers zurück |

## 6. Erkennung: Änderungen und Messung

Messung auf den 300 Freitext-Szenarien (`npx tsx scripts/fmt4/messung-300.mts <label>`, Rohdaten in `evaluation/fmt4/`). „Fachbereich korrekt“ prüft den Inhalt, nicht nur ob ein Fach erkannt wurde.

| Kennzahl | Ausgangsstand 3.x | FMT 4.0 Paritätslauf | FMT 4.0 jetzt |
|---|---:|---:|---:|
| Stufe exakt | 294/294 | 294/294 | 294/294 |
| Fachbereich korrekt | 269/293 (91,8 %) | 269/293 | **279/293 (95,2 %)** |
| Zeit exakt | 297/299 | 297/299 | 297/299 |
| Fehlbesetzungen laut Gutachten, die bleiben | 176/469 | 176/469 | **174/469** |
| fachfremde Methoden | 14 | 14 | **12** |
| Experiment, wo verlangt | 14/19 | 14/19 | **15/19** |
| Sprechübung, wo verlangt | 16/21 | 16/21 | **18/21** |
| Sicherheitshinweis | 23/24 | 23/24 | 23/24 |
| ohne Schrift erkannt | 5/7 | 5/7 | 5/7 |
| leere Pläne | 0 | 0 | 0 |
| Pläne identisch zum Ausgang | – | **300/300** | – |

Änderungen an der Erkennung:

- Fächer hinter beruflichen Schulformen („Berufsschule Politik / Gemeinschaftskunde:“) und mit Zielgruppe („Englisch für Techniker:“) werden erkannt; ein Lernfeld hält den Fachbereich Beruf und Praxis.
- Ein im Text genanntes Fach ohne OEH-Treffer (Wirtschaft an der Hochschule, Pädagogik, Medizin & Gesundheit, Agrar) liefert den Fachbereich über die Fachtabelle des Themenlesers.
- Unterrichtssprache ist kein Fach („BWL … auf Englisch“); „Data Science“ ist Informatik, nicht Naturwissenschaft.
- „Temperatur-/pH-/Licht-/Konzentrationsabhängigkeit“ in Naturwissenschaften wählt die Kette Experiment.
- In Fremdsprachenstunden wählen Erzählen, Diskussionsrunde, Präsentieren oder Rollenspiel die Kette Sprechen üben.

Bewusst nicht geändert: Titrieren im Labor bleibt Fertigkeit (Entscheidung Runde 5), Klasse 1 schließt Schrift nicht aus, sondern stellt Schreibmethoden zurück (Runde 2), eine Experimentalvorlesung ist kein Schülerexperiment.

## 7. Neue Objekte

| Datei | Inhalt |
|---|---|
| `data/fmt4/ablaufmuster.json` | 24 Muster: 16 aktive, Schritt für Schritt gleich `data/ketten.json` (Test), mit Pflicht- und Nachweisereignissen und geplanten Änderungen (`soll_4_0`); 8 neue als Entwurf (Text- und Medienanalyse, Diagnostizieren und fördern, selbstreguliert, Erfahrungszyklus, spielbasiert, Beobachten–Deuten–Anpassen, Design-Zyklus, Lernbüro-Schleife). **8 der 16 bestehenden Ketten haben kein Nachweisereignis** (Konzeptaufbau, Prozedur, Problemlösen, PBL, Projekt, Urteilsbildung, Fertigkeit, Kondition) – als Lücke ausgewiesen. |
| `data/fmt4/ansatzregister.json` | 50 didaktische Ansätze: 28 Ansatzfamilien, 9 Prinzipien, 5 Bildungsaufgaben, 8 Rahmen; Verweise auf Muster und vorhandene Methoden; fehlende Methoden benannt (Bildungs- und Lerngeschichten, Sinnesstationen, Sprachenporträt, Konflikttraining, Escape-Room) |
| `data/fmt4/kompetenzrahmen.json` | 12 Rahmen ohne erfundene Kompetenz-IDs; KMK „Bildung in der digitalen Welt“ mit KI-Aktualisierung vom 16.10.2026 (Quelle geprüft); DQR nur als Kontext |
| `data/fmt4/facetten.json → szenario_facetten` | Facetten der Anfrage, u. a. `problem.structure` (investigativ, diagnostisch, Design, Ideation …) und `scenario.sector` mit vorgesehener Stufe `elementar` |

## 8. Freigaben (Datenänderungen an Methoden)

**FMT-3-Vorschläge** (`data/fmt4/freigabe/fmt3-vorschlaege.json`, 1.026 Einträge): Entscheidungsrecht aus KI-Kuration 662, Fachbereich-Freitext 170, Wiederholung/Termine 69, Bildungsstufen positiv formuliert 64, Lernhandlungen 53, Weiteres 8. Freigabe je Eintrag über `data/fmt4/freigabe/fmt3-freigaben.json`.

**Datenkorrekturen** (`data/fmt4/freigabe/datenkorrekturen.json`):

| ID | Methode | Änderung | Wirkung nach Freigabe |
|---|---|---|---|
| K4-001 / 001b | teil-ganz-ueben | Fachbereich + Naturwissenschaft/Technik, Beruf und Praxis; Bindung an Musik/DS entfällt | Technikfälle im Ausgangsvergleich; **Folgewirkung beachten** (siehe offene Punkte) |
| K4-002 | fishbowl | Raumbedarf ohne Bewegungsfläche | `mentions.test.ts` grün; stellt den FMT-3-Referenzwert wieder her |
| K4-003 | dauer-intervallmethode | kein Schriftbedarf | `fmt2-daten.test.ts` grün; stellt den FMT-3-Referenzwert wieder her |

Anwenden: `freigegeben` auf ein Datum setzen, dann `node scripts/fmt4/freigabe-anwenden.mjs && npm run build:data`. Der Befehl protokolliert jede Übernahme im Profil (`provenienz.korrekturen_4_0`) und pflegt die Abweichungsliste der FMT-3-Referenz.

## 9. Tests

| Suite | Ausgangsstand `3d3d7fc` | FMT 4.0 |
|---|---|---|
| `@fmt/core` | 7 rot / 1.613 grün | **3 rot** / 1.629 grün (inkl. 12 neue FMT-4.0-Tests) |
| `@fmt/server` | 2 rot | 2 rot (unverändert) |
| `@fmt/web` | 1 rot | 1 rot (unverändert) |

Die 3 roten Core-Tests hängen an den Datenkorrekturen K4-001 bis K4-003 (Freigabe). Die übrigen 3 waren schon vorher rot: `/api/v3`-Aussagenzählung (FMT-3-Ergänzungen), MCP-Planwerkzeug für einen Grundschulfall, Baukasten-Schritt 2 im Web. Drei veraltete Testerwartungen wurden an dokumentierte Entscheidungen angepasst (Zentralperspektive → Produktion, „Vortrag mit Prompts“ verlangt Schrift, Prüfschritt im Bruchtest besteht); zwei DQR-Tests prüfen jetzt den neuen Vertrag.

## 10. Offene Punkte und nächste Schritte

1. **Engine modulweise umstellen, jeweils gemessen:** Erkennung als gemeinsame `FacetEvidence`-Schicht (Adapter um `textsignale`, E5, `fach.ts`, `zielart.ts`), Ablaufmuster statt Ketten im bestehenden Planer, Zeitklassen, Scoregruppen statt `taxonomiePassung`.
2. **Regel „stufenungeeignet nur ohne Alternative“** vor Freigabe von K4-001: Sonst rückt im Werkstattfall Freispiel in einen Sek-I-Plan.
3. **Nachweisereignisse** in den 8 Ketten ohne Nachweis ergänzen.
4. **Elementarbereich:** Bildungsstufe `elementar`, Methoden (Lerngeschichten, Sinnesstationen) und die Muster spielbasiert / Beobachten–Deuten–Anpassen aktivieren.
5. **Judge-Lauf** (300 Szenarien, Rubrik wie loop19) auf diesem Stand; Rohdaten unter `evaluation/`.
6. FMT-3-Altschnittstelle (`/api/v3`) später aus dem Kern projizieren statt aus der Lieferung lesen.

## 11. Werkzeuge

```bash
node scripts/fmt4/projektion.mjs            # data/bausteine aus data/fmt4/methoden erzeugen
node scripts/fmt4/projektion.mjs --pruefen  # Abweichungen erkennen
node scripts/fmt4/verlusttest.mjs           # Rundlauf gegen 3d3d7fc: 345/345, FMT 3 12.943/12.943
node scripts/fmt4/freigabe-anwenden.mjs     # freigegebene Korrekturen übernehmen
npm run build:data                          # Artefakte bauen
npx tsx scripts/fmt4/messung-300.mts <label> # Erkennung und Planung messen
npx tsx scripts/fmt4/fall.mts 49 185        # Einzelfälle der 300 Szenarien ansehen
```
