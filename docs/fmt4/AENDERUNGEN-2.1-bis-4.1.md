# FMT – Änderungen von 2.1 bis 4.1

Stand: 2026-12-07 · Branch `feat/fmt-4.1` auf Basis `b8979bb` (FMT 4.0 mit E3–E8) · Datenstand `data/fmt4` Schema 4.0.0 · löst `AENDERUNGEN-2.1-bis-4.0.md` ab

FMT 4.0 hat FMT 2.1 (App-Bausteine) und FMT 3 (Methodendatenbank 3.0–3.2.9) in **einem** kanonischen Datenkern zusammengeführt; die App (Stand 2.1) liest weiter das gewohnte Bausteinformat, `data/bausteine` wird aus `data/fmt4/methoden` erzeugt. Mit E3–E8 kamen Planungsregeln in den Code, die den 300er-Kennwert deutlich verbesserten. **FMT 4.1 räumt auf:** Das Regelwissen aus E3–E8 steht jetzt als Daten an den Methoden und als Situationssignale im Vokabular, die Regressionen aus E3–E8 sind behoben, die Erkennung hat vier Fehler weniger, ein KI-Client kann seine eigenen Wörter in FMT-Codes auflösen lassen, und Zielarchitektur, Migrationsregister und die Typisierung aus FMT 3 liegen als prüfbare Daten vor.

## 1. Versionsfolge

| Stand | Kern | Methoden-Daten | Wirkung in der App |
|---|---|---|---|
| FMT 2.1 | 13 Facetten + Bausteinfelder | `data/bausteine/*.json` (Quelle) | Planer, REST, MCP |
| FMT 3.0–3.2.9 | 55 Merkmale F01–F55, Aussagemodell mit Rolle/Kraft/Review | `data/fmt3/methoden/*.json` (parallel, alle Aussagen ungeprüft) | `/api/v3`, Suche 3.x |
| FMT 4.0 | Facettenregister (`data/fmt4/facetten.json`) im FMT-3-Aussagemodell | **`data/fmt4/methoden/*.json` (einzige Quelle)**; `data/bausteine` = Projektion | Planer unverändert lauffähig |
| FMT 4.0 E3–E8 | wie 4.0, dazu Kontextregeln im Code (58 Methodenkennungen, 20 Textmuster) | wie 4.0 | Planer mit Kontextmalus und -filter; 300er-Messung mit E5: 90/469 |
| **FMT 4.1** | Register mit Träger, W-Feldern, Aussageart, Anfragevertrag; Regelwissen als 9 Facetten + 32 Situationssignale | wie 4.0, 9 neue optionale Bausteinfelder; Typisierung 3.2.9 und Kompositionsschritte als Vorschläge | Kontextfilter ordnet nur; Begriffsauflösung (`resolve_terms`, `POST /api/v1/begriffe`) |

## 2. Was sich für die App ändert

- **Format:** Die Projektion erzeugt dieselben Bausteinfelder wie 2.1; seit 4.1 kommen neun **optionale** Felder hinzu (Abschnitt 3). Wer sie nicht kennt, kann sie ignorieren.
- **Feld `dqr` an Methoden entfällt** (seit 4.0). Ein in der Anfrage genanntes DQR-Niveau bleibt Kontext.
- **Pflege:** Methodendaten werden in `data/fmt4/methoden/<kennung>.json` geändert, danach `node scripts/fmt4/projektion.mjs`. Direkte Änderungen an `data/bausteine` schlagen im Test fehl. Regelwissen für die Planung wird nicht mehr im Code an Kennungen gehängt, sondern als Facette an der Methode oder als Situationssignal in `data/vocab.json` gepflegt.
- **Neue Schnittstelle (4.1):** `POST /api/v1/begriffe` und das MCP-Tool `resolve_terms` (Abschnitt 8). Die Codefelder aller MCP-Tools nehmen Bezeichnungen, alternative Bezeichnungen und Konzept-URIs; das JSON-Schema der Tools behält das Enum.
- **Freigabe:** Datenänderungen an Methoden wirken erst nach Freigabe (`data/fmt4/freigabe/`, Abschnitt 10).

## 3. Feldweise Abbildung 2.1 / FMT 3 → 4.1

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
| `einsatzposition` (4.1) | – | `sequencing.position` – Einsatzposition (einstieg, abschluss) | score | neu: Regelwissen aus E3–E8 als Daten |
| `exposition` (4.1) | – | `participation.exposure` – Öffentliche Exposition (Positionierung, Vorführen) | score | neu: Regelwissen aus E3–E8 als Daten |
| `familie` (4.1) | – | `method.family` – Methodenfamilie (nicht zweimal je Plan) | score | neu: Regelwissen aus E3–E8 als Daten |
| `anlass` (4.1) | – | `selection.occasion` – Anlass, den die Methode braucht | score | neu: Regelwissen aus E3–E8 als Daten |
| `anlassUnpassend` (4.1) | – | `selection.excluded_occasion` – Unpassender Anlass | score | neu: Regelwissen aus E3–E8 als Daten |
| `kanal` (4.1) | – | `representation.channel` – Kanal (auditiv, visuell …) | score | neu: Regelwissen aus E3–E8 als Daten |
| `mindestKlasse` (4.1) | – | `education.grade_min` – Mindestklasse | score | neu: Regelwissen aus E3–E8 als Daten |
| `schulgepraegt` (4.1) | – | `education.school_oriented` – Schulgeprägt (nicht in Hochschule/EB) | score | neu: Regelwissen aus E3–E8 als Daten |
| `geraetearbeit` (4.1) | – | `requirements.learner_devices` – Gerätearbeit der Lernenden | score | neu: Regelwissen aus E3–E8 als Daten |
| `dqr` | – | – | – | **gestrichen** (Konstruktfehler) |


Die neun Felder aus 4.1 projiziert `scripts/fmt4/projektion.mjs` als optionale Bausteinfelder; ihre Werte sind als Aussagen **aktiv, aber noch nicht freigegeben**: Sie wirken in Projektion und Planung (E3–E8 wandte dasselbe Wissen schon im Code an), und die Liste `data/fmt4/freigabe/regelwissen-e3-e8.json` legt sie Jan zur Bestätigung vor (Abschnitt 10). Seit 4.1 nennt das Register je Facette auch Träger (`methode`, `szenario`), W-Felder und Aussageart (`bedarf`, `eignung`, `bauweise`, `einordnung`).

Jede Aussage trägt `stand` (aktiv | vorschlag), `review` (kuratiert, entwurf, unreviewed, freigegeben), `quelle` (fmt2.1, fmt3:…, freigabe:…), bei Bedingungen `kraft: hart` und bei Ungeeignetheit `eignung: not_recommended` mit `grund`.

## 4. FMT 3 → 4.x: was mit den Aussagen geschah

| FMT-3-Aussagen | Anzahl | Behandlung |
|---|---:|---|
| aus 2.1 migriert (Quelle app-2.1 / app-ergaenzung) | 9.711 | Herkunftsnachweis an der 4.0-Facette; Kurationshinweise bleiben in `provenienz.fmt3_kurationshinweise` |
| neu, Facette ohne 2.1-Wert (z. B. F03 Lernhandlung, F20, F21, F30, F31, F33, F49) | 1.539 | aktive Aussagen, `review: unreviewed` |
| neu, aber 2.1-Wert vorhanden oder andere Formulierung (F17-KI-Kuration, F51, F52, F39, Vorschläge) | 1.026 | `stand: vorschlag`, Freigabeliste `data/fmt4/freigabe/fmt3-vorschlaege.json` |
| abgelöste Aussagen | 667 | Historie `provenienz.fmt3_abgeloest` |
| **gesamt** | **12.943** | 12.943 verbucht (`scripts/fmt4/verlusttest.mjs`) |

Vier FMT-3-Datensätze ohne eigenen Baustein (`partnerinterview`, `kopfstandmethode`, `quellenkritik-check`, `simulationsspiel-digital`) sind über `data/weiterleitungen.json` in ihre Zielmethoden zusammengeführt; ihre Werte stehen dort als Historie bzw. Vorschlag. F47 (Spiegel der 2.1-Altwerte) wird nicht mehr als eigene Eigenschaft geführt. `fmt3.operativ` wurde als vollständig aus 2.1 ableitbar nicht übernommen (`provenienz.nicht_uebernommen`); für die 13 Pilotmethoden stimmte das nicht, ihre kuratierten Bedingungen und Fakten stehen seit PR 3 unter `kuration.fmt3.pilot_operativ` (siehe Abschnitt 16).

**4.1 – aus dem Archiv gehoben** (`scripts/fmt4/archiv-heben.mjs`, alles `stand: vorschlag`):

| Herkunft | Ziel im Profil | Anzahl |
|---|---|---:|
| Typisierung 3.2.9: Klasse (Methode/Technik oder Ablaufgerüst) | Aussage `method.class` | 345 (302 Methode, 43 Gerüst) |
| Typisierung 3.2.9: Einsatzzwecke mit Rang | Aussagen `method.purpose` (`rang` 1..n) | 705 |
| Typisierung 3.2.9: Handlungsebene | Aussage `method.action_level` | 345 |
| `kuration.fmt3.ki.schritte_3_2_5` (Akteur, Lernhandlung, AFB) | `komposition.schritte` | 1.332 Schritte an 345 Profilen |
| `kuration.fmt3.ki.baustein_3_2_2.produziert` | `komposition.erzeugt` | 110 Lernprodukte an 108 Profilen |

Im Archiv bleibt ein Verweis, damit es nur eine Quelle gibt. Die Projektion auf 2.1 bleibt unverändert, der Verlusttest besteht. Jedes FMT-3-Merkmal (F01–F55), Kompositionsmerkmal (KM01–KM28) und jeder Teil der Typisierung hat jetzt genau einen Migrationsstatus (`data/fmt4/migration/fmt3-merkmale.json`): 40 übernommen, 13 Trägerwechsel, 4 zusammengeführt, 2 aufgeteilt, 1 entfernt, 30 zurückgestellt (von 90) – jeweils mit Nachfolger und, wo nicht 1:1, Begründung.


## 5. Korrigierte Konstruktfehler und Fehler

| Fehler | Korrektur |
|---|---|
| DQR/EQR als Methodeneigenschaft (Ø 6,6 von 8 Stufen, 86 Methoden mit allen 8) | gestrichen (Streichliste im Migrationsbericht); aus E5-Feldern entfernt, damit DQR nicht aus Textähnlichkeit erschlossen wird; Ranking-Code entfernt |
| Bloom-Niveau „an der Methode“ | umgedeutet zu `objective.supported_process` (welche Prozesse die Methode tragen kann); maximales Anspruchsband als Kennzahl |
| Anleitung und Steuerung vermischt (Vorschlag der Berichte) | beide bleiben getrennt: `guidance.level` ≠ `decision.authority` |
| `interaktion` mischt Sozialform, Kooperation, Leitung | Wertevokabular mit Zerlegung je Wert (`activity.grouping.zerlegung`) |
| W-Raster: `lernzielniveau` mit unbekannter Aussageart, `dqr` als Merkmal | Art `eignung`; `dqr`-Merkmal entfernt |
| zwei getrennte Fachdetektoren (Kern / Themenleser) | Kern greift zuletzt auf die Fachtabelle des Themenlesers zurück |
| Regelwissen als Methodenkennungen im Code (E8: 58 Kennungen, 20 Inline-Ausdrücke) – 4.1 | Facetten an den Methoden und Situationssignale in `data/vocab.json`; `kontextmalus.ts` nennt keine Kennung mehr (Test) |
| Kontextfilter schloss Methoden aus; blieb nichts, blieb der Schritt offen (ungültiger Plan) – 4.1 | Filter ordnet nur: herausgefilterte Kandidaten werden nach allen übrigen versucht, die in die Restzeit passen |
| Muster mit Umlauten griffen im gefalteten Text nie (17 Muster seit E8) – 4.1 | Muster werden wie der Text gefaltet (`faltMuster`) |
| Signal `kein-pc` prüfte `maxTechnik === 'keine'` statt `t-keine` – 4.1 | Code korrigiert, Test prüft Feldcodes aller Signale |
| „kein Beamer“ ergab `maxTechnik: t-projektion` – 4.1 | Verneinung vor Beamer/Projektor/Smartboard/digitaler Tafel |
| Codefelder der MCP-Tools nahmen nur Codes – 4.1 | Bezeichnung, alternative Bezeichnung und Konzept-URI werden vor dem Enum zum Code (Abschnitt 8) |

## 6. Erkennung in FMT 4.0: Änderungen und Messung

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

## 7. Planung in 4.0 E3–E8 und 4.1: Änderungen und Messung

**E3–E8 (Jan, `bb37ec3` bis `b8979bb`):** generische Phasen-, Kontext- und Zeitregeln, Kreativ-/Psychomotorik-/Test-/DaZ-Regeln, Fachbindung im Kandidatenfilter, Schutz vor doppelter Plenumsinstruktion, Stufenschutz Sek I und hohe Stufen, Monolith-Grenze. Fehlbesetzungen laut Gutachten mit E5-Modell von 174 auf 90 von 469. Die Regeln hingen an 58 Methodenkennungen und 20 Textmustern in `zuordnung.ts`; 30 Tests der Kernsuite wurden rot.

**4.1 Phase A – verlagert, nicht verändert** (`192cb09`): Regeln nach `kontextmalus.ts` und `situationssignale.ts`, Kennungen als Facetten an die Methoden (Freigabeliste, heute 86 Einträge), Textmuster als Situationssignale. Nachweis: 0 von 300 Plänen geändert (`evaluation/fmt4/f41-a-verlagert.json`).

**4.1 Phase B – Regressionen behoben** (`48c2e4b`), jede Änderung einzeln gemessen (`evaluation/fmt4/f41-b-ablation.json`):

- Der Kontextfilter (Malus ≥ 3,0) schloss Kandidaten aus der Erstwahl aus. Blieb danach keiner, der den Zielzustand erreicht, blieb der Schritt offen – im Alphabetisierungskurs ein ungültiger Plan (R-04). Jetzt werden die herausgefilterten Kandidaten nach allen anderen versucht, die in die Restzeit passen; Ersatzkandidaten werden nicht mehr zur Erstwahl befördert.
- Kürzung der Kette bei Budgets bis 20 Minuten entfernt (Ablation: ohne Kosten).
- Kreativ-Sperre auf 16 Ideenfindungsmethoden eingegrenzt (vorher alle 35 Methoden mit Ansatz „kreativ“).
- Signal `daz-schrift` entfernt (Ablation: ohne Kosten); `tandem` gilt auch im Bereich Sprachen, `debatte` auch bei genannter Kontroverse.
- Doppelte Instruktion: Vormachen bei psychomotorischen Methoden ausgenommen (Bewegung zweimal zeigen ist dort die Methode).

**4.1 B1 – Erkennung** (`0004342`): Umlautmuster, Code `t-keine`, verneinter Beamer, „Erörterung“ im gefalteten Text (Abschnitt 5). 1 von 300 Plänen geändert.

Messung auf den 300 Szenarien. Das E5-Modell ist in der Arbeitsumgebung von 4.1 nicht verfügbar; alle 4.1-Werte sind **ohne E5** gemessen (`FMT_E5_MODEL_DIR=none`) und mit dem E8-Stand ohne E5 zu vergleichen.

| Kennzahl | E8 mit E5 | E8 ohne E5 | 4.1 A (verlagert) | **4.1 (B + B1)** |
|---|---:|---:|---:|---:|
| Fehlbesetzungen laut Gutachten, die bleiben | 90/469 | 119/469 | 119/469 | **127/469** |
| Fachbereich korrekt | 279/293 | 279/293 | 279/293 | 279/293 |
| fachfremde Methoden | 8 (0,5 %) | 10 (0,6 %) | 10 | 12 (0,8 %) |
| Experiment, wo verlangt | 16/19 | 16/19 | 16/19 | 16/19 |
| Sprechübung, wo verlangt | 17/21 | 18/21 | 18/21 | 18/21 |
| Sicherheitshinweis | 23/24 | 23/24 | 23/24 | 23/24 |
| Pläne unter 85 % der Zeit | 4 | 2 | 2 | **1** |
| leere Pläne / Stufenverstöße | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| verschiedene Methoden | 152 | 147 | 147 | **150** |
| rote Tests der Kernsuite | 30 | 30 | 30 | **6** |

Die acht zusätzlichen Fehlbesetzungen gegenüber E8 ohne E5 sind der Preis der behobenen Regressionen: Wo E8 einen Schritt offen ließ oder einen ungültigen Plan lieferte, steht jetzt eine Methode – manchmal eine, die das Gutachten in diesem Fall als unpassend markiert hat. Der Kennwert stammt aus einem LLM-Gutachten zu älteren Plänen und zählt nur, ob eine dort markierte Methode noch im Plan steht (Goodhart-Risiko); er ist ein Hinweis, kein Ziel. Ablationen auf dem E8-Stand ohne E5 (119): Kontextmalus aus → 173, Kontextfilter aus → 132, Kürzung aus → 119; auf dem reparierten Stand (127) einzelne Anlasssignale aus: kontroverse → 138, online-werkzeug → 136.

## 8. Begriffsauflösung (4.1)

Ein KI-Client, der den MCP-Server nutzt, kennt „Sekundarstufe I“, „Turnhalle“ oder „Beamer“, nicht `sek1`, `bewegungsraum` oder `t-projektion`. Bisher scheiterten solche Werte an der Enum-Prüfung des MCP-SDK.

- **Kern:** `createBegriffsaufloesung(data, matcher)` vergleicht einen Begriff mit Code, Bezeichnung, alternativen Bezeichnungen und den URIs passender Konzepte (`closeMatch`, `relatedMatch`, `broadMatch`) und liest ihn mit denselben Textregeln wie eine Freitextanfrage. Antwort je Begriff: `status` (eindeutig, mehrdeutig, unbekannt) und Kandidaten mit Feld, Wert, Bezeichnung, Weg (`code`, `bezeichnung`, `alternativ`, `uri`, `text`) und Beleg.
- **MCP:** Tool `resolve_terms` (bis 50 Begriffe, optional je Begriff das Feld). Alle Codefelder der Tools wandeln Bezeichnungen vorab in Codes; ein unbekannter Wert scheitert wie bisher mit den erlaubten Werten (R18).
- **REST:** `POST /api/v1/begriffe` mit `{ "begriffe": ["Sekundarstufe I", { "begriff": "Turnhalle", "feld": "raum" }] }`, gleiche Antwort wie das Tool.
- **Vokabulare:** Die SKOS-Ausgabe (`dist-data/vocabs/*.ttl`, Namensraum `https://w3id.org/fmt/`, `closeMatch` auf OEH-Vokabulare) gab es schon; die Auflösung nutzt dieselben Daten. Neue alternative Bezeichnungen wurden bewusst nicht ergänzt, weil sie die E5-Vektoren verändern würden.

## 9. Neue Objekte

| Datei | Inhalt |
|---|---|
| `data/fmt4/ablaufmuster.json` | 24 Muster: 16 aktive, Schritt für Schritt gleich `data/ketten.json` (Test), mit Pflicht- und Nachweisereignissen und geplanten Änderungen (`soll_4_0`); 8 neue als Entwurf (Text- und Medienanalyse, Diagnostizieren und fördern, selbstreguliert, Erfahrungszyklus, spielbasiert, Beobachten–Deuten–Anpassen, Design-Zyklus, Lernbüro-Schleife). **8 der 16 bestehenden Ketten haben kein Nachweisereignis** (Konzeptaufbau, Prozedur, Problemlösen, PBL, Projekt, Urteilsbildung, Fertigkeit, Kondition) – als Lücke ausgewiesen. |
| `data/fmt4/ansatzregister.json` | 50 didaktische Ansätze: 28 Ansatzfamilien, 9 Prinzipien, 5 Bildungsaufgaben, 8 Rahmen; Verweise auf Muster und vorhandene Methoden; fehlende Methoden benannt (Bildungs- und Lerngeschichten, Sinnesstationen, Sprachenporträt, Konflikttraining, Escape-Room) |
| `data/fmt4/kompetenzrahmen.json` | 12 Rahmen ohne erfundene Kompetenz-IDs; KMK „Bildung in der digitalen Welt“ mit KI-Aktualisierung vom 16.10.2026 (Quelle geprüft); DQR nur als Kontext |
| `data/fmt4/facetten.json → szenario_facetten` | Facetten der Anfrage, u. a. `problem.structure` (investigativ, diagnostisch, Design, Ideation …) und `scenario.sector` mit vorgesehener Stufe `elementar` |
| `data/fmt4/zielarchitektur.json` (4.1) | Soll-Ist-Verzeichnis: 31 Elemente auf drei Ebenen (Orientierung, Struktur, Umsetzung) und in den Bereichen Szenario, Plan, Querschnitt und Nachbarmodelle, mit Status (7 vorhanden, 19 teilweise, 3 Lücke, 1 neu ordnen, 1 Nachbarmodell), Fundstelle und Änderungsbedarf; 14 benannte Beziehungen (prägt, passt zu, stellt Anforderung, rahmt, begründet, nimmt auf, Phase/Platz gefüllt von, besteht aus, sieht vor, führt aus, erzeugt, dient als, belegt) |
| `data/fmt4/migration/fmt3-merkmale.json` (4.1) | Migrationsstatus je FMT-3-Bestandteil (Abschnitt 4) |
| `data/vocab.json → situationssignal` (4.1) | 32 Situationssignale (Muster, Ausschlussmuster, Felder, Bereich, Stufe, Zustand, Verweise `alle`/`keins`/`oder`, Gewicht); Grundlage von `anlass`, `anlassUnpassend` und `gesperrtBei` |
| `data/fmt4/facetten.json → anfragevertrag` (4.1) | 47 Anfragefelder mit Szenariofacette, Träger und W-Feldern; 10 vorgesehene Szenariofacetten (`szenario_vorgesehen`) |


## 10. Freigaben (Datenänderungen an Methoden)

Alle Listen haben `freigegeben: null`; nichts davon wirkt auf Methodendaten, bevor Jan freigibt. Ausnahme: die eindeutigen Datenfehler K4-002 bis K4-004b sind seit PR 1 (2026-12-07) angewendet (`docs/fmt4/datenkorrekturen-41.md`).

| Liste | Einträge | Inhalt |
|---|---:|---|
| `fmt3-vorschlaege.json` (4.0) | 1.026 | Entscheidungsrecht aus KI-Kuration, Fachbereich-Freitext, Wiederholung/Termine, Bildungsstufen, Lernhandlungen |
| `regelwissen-e3-e8.json` (4.1) | 86 | Regelwissen aus E3–E8 als Facetten: Anlass 30, unpassender Anlass 13, Methodenfamilie 10, Einsatzposition 8, Mindestklasse 7, schulgeprägt 6, Gerätearbeit 5, Kanal 4, Exposition 3. Die Werte wirken in der Planung bereits, weil E3–E8 sie im Code schon anwandten; die Freigabe bestätigt sie als Methodendaten. |
| `typisierung-vorschlaege.json` (4.1) | 1.395 | Klasse, Einsatzzwecke mit Rang und Handlungsebene aus der Typisierung 3.2.9 (Abschnitt 4); wirken nirgends, bis sie freigegeben sind |
| `einstiege-fehlvorstellungen.json` (PR 1) | 6 | Entscheidung 1: entry-ticket, kwl-methode, rosenshine-daily-review, tps, erotematik und freihandexperiment erzeugen „Fehlvorstellungen sichtbar“; simulierte Wirkung in `docs/fmt4/vorschlag-einstiege-fehlvorstellungen.md` |
| `datenkorrekturen.json` | 6 | siehe unten; K4-002 bis K4-004b angewendet |

| ID | Methode | Änderung | Wirkung nach Freigabe |
|---|---|---|---|
| K4-001 / 001b | teil-ganz-ueben | Fachbereich + Naturwissenschaft/Technik, Beruf und Praxis; Bindung an Musik/DS entfällt | `ausgang.test.ts`; Folgewirkung beachten (Freispiel im Werkstattfall) |
| K4-002 | fishbowl | Raumbedarf ohne Bewegungsfläche | **angewendet 2026-12-07**; `mentions.test.ts` grün |
| K4-003 | dauer-intervallmethode | kein Schriftbedarf | **angewendet 2026-12-07**; `fmt2-daten.test.ts` grün |
| **K4-004 / 004b** (4.1) | live-abstimmung | Technik `t-keine` → `t-einzeln`, Internet `false` → `true` | **angewendet 2026-12-07**; Live-Abstimmung nicht mehr in Räumen ohne Internet |

Anwenden: `freigegeben` auf ein Datum setzen, dann `node scripts/fmt4/freigabe-anwenden.mjs && npm run build:data`.

## 11. Tests

| Suite | FMT 4.0 (`890eba5`) | 4.0 E8 (`b8979bb`, Phase A) | FMT 4.1 | **4.1 nach PR 1** |
|---|---|---|---|---|
| `@fmt/core` | 3 rot / 1.629 grün | 30 rot | 6 rot / 1.653 grün | **2 rot** / 1.663 grün |
| `@fmt/server` | 2 rot | `api-v3`, `plan-befunde B3` rot (nur diese geprüft) | 2 rot / 397 grün (4 übersprungen) | **0 rot** / 406 grün (4 todo) |
| `@fmt/web` | 1 rot | nicht geprüft | 1 rot / 506 grün | **0 rot** / 507 grün |

Die 6 roten Core-Tests: drei warten auf die Datenkorrekturen K4-001 bis K4-003 (`ausgang`, `mentions`, `fmt2-daten`, wie in 4.0), drei sind die offenen Entscheidungen 1–3 aus Abschnitt 12 (`golden: Einstiege wechseln`, `core: gebundener Schritt`, `qualitaet: s2-bio-genetik-digital`). Server: die `/api/v3`-Aussagenzählung war schon in 4.0 rot; `plan-befunde B3` (Phasenhinweis ohne Zeitangabe) ist seit E3–E8 rot. Web: Baukasten-Schritt 2, schon in 4.0 rot. Zwei `bekannt`-Marker in `faelle-reihe5.ts` sind entfernt, weil ihre Prüfung jetzt besteht. **Nach PR 1** (alle ohne E5, `FMT_E5_MODEL_DIR=none`): Rot bleiben `golden: Einstiege wechseln` (bis zur Freigabe von `einstiege-fehlvorstellungen.json`; simuliert grün) und `ausgang` (K4-001 für die beiden Technikfälle, dazu `r3-s1-kunst-perspektive-90`, Abschnitt 12). Grün durch Engine-Regeln: `core: gebundener Schritt` (Entscheidung 2), `qualitaet: s2-bio-genetik-digital` (Entscheidung 3); durch K4-002/003: `mentions`, `fmt2-daten`. Veraltete Erwartungen mit Begründung im Test angepasst: `fmt3-daten` und Web-Fußzeile (Version 4.1.0 seit `9f74729`), `/api/v3`-Aussagenzählung (+30 abgeleitete Aussagen der Ergänzungen nach der Bausteinpflege `2714a22`/`561c372`), `plan-befunde B3` (der Fall bekommt seit E3–E8 einen Ablauf der angenommenen 45 Minuten statt einer Einzelphase; geprüft wird jetzt die ausgewiesene Zeitannahme), Baukasten-Schritt 2 (Klassenspaziergang braucht seit `2714a22` Bewegungsfläche und steht nicht mehr unter den gezeigten Vorschlägen). Neu in PR 1: `test/fmt4/mindestdauer`, `einstiegszustand`, `vokabular-werte` (Kern), `e5-vollstaendig` (Server).

Neue Tests in 4.1: `test/fmt4/regelwissen`, `erkennung-41`, `zielarchitektur`, `begriffe`, `register` (Kern) und `test/begriffe` (Server); jeder Erkennungstest wurde ohne den Fix rot geprüft.

## 12. Entscheidungen 1–3 (Jan, 2026-12-07) und offene Punkte

**Entscheidungen** (Fragen aus dem Stand vor PR 1):

1. **Zielkonflikt „Einstiege wechseln“** (`golden.test.ts`; Ampelspiel eröffnet 18 von 30 Themenszenarien, erlaubt ist die Hälfte). *Jan:* „Weitere Einstiegsmethoden zuordnen – vorhandene Methoden vorschlagen, die ‚Fehlvorstellungen sichtbar‘ erzeugen; wirkt nach Freigabe der Daten.“ *Umsetzung:* Freigabeliste `data/fmt4/freigabe/einstiege-fehlvorstellungen.json` mit sechs Profilen (`freigegeben: null`). Simuliert ohne E5: höchster Anteil eines Einstiegs 0,60 → 0,20, 300er-Messung 128 → 126/469; mit dem Vorschlag wird `qualitaet: bs-it-netzwerk-ohneinternet` rot (Begründung und Zahlen in `docs/fmt4/vorschlag-einstiege-fehlvorstellungen.md`). Der Test bleibt bis zur Freigabe rot.
2. **Gebundener Schritt** (`core.test.ts`, Sport ohne Bewegungsraum). *Jan:* Die Engine verbietet, dass Zustände aus einem Einstieg Übungs- oder Anwendungsschritte erfüllen. *Umsetzung* (`validate.ts`, `466507d`): Eine Methode in einem Einstiegsschritt (vor dem ersten Haupt- oder Sicherungsschritt) liefert keine Übungszustände; Vorwissenszustände bleiben wirksam. Test grün.
3. **Budgetklemme** (`qualitaet.test.ts`, s2-bio-genetik-digital: VBE auf 17 statt 20 min gekürzt). *Jan:* Eine Methode wird nie unter ihre Mindestdauer gekürzt; passt sie nicht, wird eine andere gewählt. *Umsetzung* (`zuordnung.ts`, `79f4837`): Die Schrittwahl nimmt keine Methode, deren Mindestdauer mit den übrigen Mindestdauern das Budget übersteigt, und versucht den nächsten Kandidaten; bleibt keiner, bleibt der Schritt offen („Zeit reicht nicht“). Die Klemme kürzt höchstens auf die Mindestdauer. Test grün.

**Grenzen der Umsetzung:**

- Die Mindestdauer-Sperre in der Schrittwahl gilt erst ab 25 min Budget. Darunter hat die Klemme nie gekürzt; eine Budgetüberschreitung bei sehr kleinen Budgets bleibt möglich.
- Gewünschte (in der Anfrage genannte) Methoden zählen nicht als Reserve für spätere Schritte.
- Übungszustände werden kettenübergreifend bestimmt, nicht je Kette: gesperrt sind für Einstiege `prozedur-gelaeufig`, `wissen-konsolidiert`, `transfer-gezeigt`, `leistung-trainiert` und `loesungsversuche` (Ziele von Haupt- und Sicherungsschritten, deren erste Lernfunktion Konsolidierung oder Anwendung ist).
- Fall s2-bio-genetik-digital nimmt jetzt das Ampelspiel als zurückgestellten Kandidaten (laut Daten in Sek II ungeeignet, daher nach allen anderen versucht), weil VBE mit voller Dauer nicht mehr passt.

**Messwerte 4.1 ohne E5 nach PR 1** (300 Szenarien, `evaluation/fmt4/pr1-t1.json`, `pr1-t2.json`): 128/469 Fehlbesetzungen (eine mehr als 127: Fall 90 nimmt mit voller Experimentdauer die Produktionskette), 0 leere Pläne, 0 Stufenverstöße, 1 Plan unter 85 % der Zeit; Methoden unter ihrer Mindestdauer 4 → 0.

**Offene Punkte:**

1. **Freigabe** von `einstiege-fehlvorstellungen.json` (Entscheidung 1) und Klärung der Folgewirkung auf `bs-it-netzwerk-ohneinternet`.
2. **`ausgang`: Kunst Zentralperspektive** (`r3-s1-kunst-perspektive-90`, Prüfung „praxis“): seit E3–E8 plant der Fall `kooperatives-skript` und `lernplakat` statt `demonstration-nachmachen` und `gestaltungsaufgabe-gruppen`, weil das Regelwissen beide für diesen Anlass zurückstellt (`anlassUnpassend`: `zeichnen-ohne-bewegung` bzw. `perspektivkonstruktion`, Liste `regelwissen-e3-e8.json`). Zielkonflikt zwischen Gutachtenregel und Ausgangserwartung; mit der Freigabe des Regelwissens entscheiden.
3. **Messung mit E5 wiederholen:** `FMT_E5_MODEL_DIR=<pfad> npx tsx scripts/fmt4/messung-300.mts f41-e5` – erst dann ist 4.1 mit dem E8-Wert 90/469 vergleichbar.
4. **Freigaben** der übrigen Listen (Abschnitt 10); K4-001 erst nach der Regel „stufenungeeignet nur ohne Alternative“.
5. **Zielarchitektur-Lücken** (`zielarchitektur.json`, Status `luecke`/`teilweise`): u. a. Format als eigener Elementtyp (Grundlage: `method.class` = Gerüst, 43 Profile), Nachweisereignisse in 8 Ketten, Elementarbereich.
6. **Kleinigkeiten:** Die Seite „API & MCP“ (`apps/web`) nennt noch „15 von 20 Tools“; `resolve_terms` fehlt dort.

## 13. Vollständigkeit (Prüfung PR 1)

Geprüft wurden Vokabulare, Auszeichnungen der Profile und E5-Vektoren entlang `data/fmt4/facetten.json`.

- **Codewerte:** Jeder Codewert einer aktiven oder vorgeschlagenen Aussage steht im Vokabular seiner Facette (neuer Test `test/fmt4/vokabular-werte`). Die 42 Kurzcodes bei `classification.oeh_planning_tool` sind korrigiert (5 abgebildet, 37 gestrichen; `docs/fmt4/datenkorrekturen-41.md`).
- **E5:** Jeder Wert jeder Facette mit Code-Vokabular hat einen E5-Text, auch Typisierungsvokabulare und der Crosswalk `oeh-didacticPlanningTools` (Schalter `FMT_E5_CROSSWALKS`, OEH-Fächer nur auf Wunsch); `dqr` bekommt keinen Vektor mehr; ein Vektor wird nur mit passendem Texthash wiederverwendet (Test `e5-vollstaendig`, `0b26fd3`). Vorberechnete Vektoren ohne Texthash werden beim nächsten Lauf mit Modell neu kodiert.

**Offene Datenvorschläge** (nicht geändert: neue Definitionen, altLabels oder Werte ändern E5-Vektoren und Schwellen):

- **Fehlende Definitionen:** 74 von 211 Werten der `vocab.json`-Schemata, die Methodenfacetten tragen, haben keine Definition – Aufgabenstruktur 12, Lernzustand 11, Feedback 11, Agentenrolle 9, Interaktion 6, Lernzielniveau 6, Sequenzlogik 6, Bildungsstufe 6, Weltbezug 4, Vorwissen 3.
- **Einzellücken an Profilen** (keine aktive Aussage): `ki-chat` ohne `teacher.role`, `task.knowledge_type` und `task.demand_level`; `delivery.time` fehlt an 6 Profilen (u. a. case-based-learning, gradual-release, rosenshine-daily-review), `performance.action` an 7 (u. a. amerikanische-debatte, multiple-choice-test, vokabeltest-kurzkontrolle), `task.demand_level` an 10, `feedback.source` an 11 (u. a. lehrervortrag, impulsreferat, brainstorming).
- **Kanal:** `representation.channel` tragen nur 4 Profile, alle mit `auditiv` (Vortragsformen); `visuell` und `taktil` sind unbenutzt.
- **Verweise:** Die 4.1-Schemata `kanal` und `exposition` haben keinen `closeMatch` auf die FMT-3-Vokabulare `channels` und `exposure_features`, obwohl sie dieselben Begriffe meinen.

## 14. Schnittstellen 4.1

REST steht ohne Versionsnummer unter `/api` (`/api/methods`, `/api/plan`, `/api/search`, `/api/checks/*`,
`/api/bundle` …); neu sind `/api/vocabularies`, `/api/vocabularies/:id`, `/api/terms`, `/api/facets` und
`/api/profiles/:kennung`. Die früheren Pfade unter `/api/v1` antworten weiter, mit `Deprecation: true` und `Link` auf den neuen Pfad; die 18
früheren Pfade unter `/api/v3` sind beendet und antworten mit `410 Gone` und dem Ersatz (Kopf `Link`, Feld `ersatz`). Die
vollständigen Tabellen stehen in [docs/api/weiterleitungen.md](../api/weiterleitungen.md).
Die Web-App ruft nur noch `/api/*` auf. SKOS gibt es für jedes Vokabular des Datenkerns (`/vocabs/<id>.ttl`, `/` und `:`
in der ID werden zu `__`).

Der MCP-Server hat neun Werkzeuge statt 23:

| Früher | Jetzt |
|---|---|
| `list_vocabularies` | `describe_vocabulary` (`feld: "katalog"` oder ein Schema) |
| `fmt3_contract` | `describe_vocabulary` (`feld: "suchvertrag"`) |
| `fmt3_features` | Ressource `fmt://facets` |
| `list_differentiation_options` | `describe_vocabulary` (`feld: "differenzierung"`) |
| `classify_scenario_text` | `resolve_terms` (`text`) |
| `fmt3_search` | `search_methods` (`modus: "lernhandlung"`) |
| `get_method`, `compare_methods`, `fmt3_method` | `get_methods` |
| `build_scenario_plan` | `plan_scenario` |
| `match_scenario` | `plan_scenario` (`umfang: "kandidaten"`) |
| `validate_arrangement` | `check_plan` (`pruefen: ["regeln"]`) |
| `suggest_replacements` | `check_plan` (`pruefen: ["ersatz"]`) |
| `fmt3_check_plan` | `check_plan` (`pruefen: ["ablauf"]`) |
| `fmt3_check_order` | `check_plan` (`pruefen: ["auftrag"]`) |
| `adapt_scenario` | `differentiate_plan` (`art: "anpassen"`) |
| `score_differentiation_matrix` | `differentiate_plan` (`art: "matrix"`) |
| `fmt3_check_differentiation` | `differentiate_plan` (`art: "pruefen"`) |
| `elaborate_scenario` | `elaborate_plan` (`teil: "ausarbeitung"`) |
| `generate_phase_material` | `elaborate_plan` (`teil: "material"`) |
| `search_wlo_oer` | `search_oer` |

Ressourcen: `fmt://catalog/summary`, `fmt://method/{kennung}`, `fmt://vocab/{id}`, `fmt://facets`, `fmt://differentiation/options`.

## 15. Werkzeuge

```bash
node scripts/fmt4/projektion.mjs              # data/bausteine aus data/fmt4/methoden erzeugen
node scripts/fmt4/projektion.mjs --pruefen    # Abweichungen erkennen
node scripts/fmt4/verlusttest.mjs             # Rundlauf gegen 3d3d7fc (aus Git): 345/345, FMT 3 12.943/12.943
node scripts/fmt4/register.mjs --pruefen      # Register (Träger, W-Felder, Aussageart, Anfragevertrag) aktuell?
node scripts/fmt4/regelwissen.mjs --pruefen   # Regelwissen aus E3–E8 vollständig in den Profilen?
node scripts/fmt4/migrationsregister.mjs      # Migrationsstatus FMT 3 neu schreiben
node scripts/fmt4/archiv-heben.mjs            # Typisierung/Schritte aus dem Archiv heben (idempotent)
npx tsx scripts/fmt4/archiv-nachtrag.mts      # Pilotbedingungen, Typisierung, Suchnamen aus dem Archiv (idempotent)
node scripts/fmt4/freigabe-anwenden.mjs       # freigegebene Korrekturen übernehmen
npm run build:data                            # Artefakte bauen
npx tsx scripts/fmt4/messung-300.mts <label>  # Erkennung und Planung messen (vorher bauen)
```

Alle Skripte, die den früheren FMT-3-Stand brauchen, lesen ihn über `scripts/fmt4/archiv.mjs` aus Git (`--quelle <ordner>`
liest stattdessen aus einem Ordner mit der Struktur von `data/`). Ein flacher Klon braucht dafür `git fetch --unshallow`.

## 16. Ablösung der FMT-3-Daten (PR 3, 2026-12-08)

`data/fmt3` ist aus dem Betrieb (Entscheidung Jan, 2026-12-08). Was umgezogen ist und was abgeleitet wird:

| Früher in `data/fmt3` | Jetzt |
|---|---|
| Vokabulare | `data/fmt4/vokabulare/` |
| Eingabevertrag, Merkmale der Suche, Schemas, Beispiele | `data/fmt4/suche/` |
| Regeln (Suche, Ablauf, Auftrag, Projektion, Kuration, Texte, Differenzierungsfälle) | `data/fmt4/regeln/` |
| Datenkorrekturen 1–25, Merkmalsliste | `data/fmt4/uebergang/` |
| Methodendatenbank (`methoden/`, `ergaenzungen/methoden/`), Typisierung 3.2.9 | abgeleitet aus den Profilen (`packages/fmt-core/src/suchkern/aus-profilen.ts`); was die Migration verworfen hatte, steht unter `kuration.fmt3.{typisierung,pilot_operativ,suchnamen}` |
| Goldantworten, Abnahmefälle, Katalog 3.2.7 | Testgut unter `packages/fmt-core/test/fixtures/fmt3/` |
| Pakete, Prüfsummen, Kopf der Methodendatenbank | entfallen; Archiv in Git (`3d3d7fc`, `a3c6086`) |

Vergleich der Engines vor und nach dem Umbau ([Bericht](../qualitaet/2026-12-08-fmt3-abloesung.md)): Suchstand und
Typisierung unverändert (K1, K2 = 0); 110 von 133 Suchergebnislisten geändert, alle begründet: Die Bausteine haben sich
seit FMT 4 geändert, die alte Methodendatenbank war dazu veraltet. Mit den alten Daten liefert die neue Engine die alten
Antworten. 300er-Messung ohne E5: Fehlbesetzungen 128 → 120 von 469, keine leeren Pläne, keine Stufenverstöße.

Arbeitsablauf ab jetzt: Eine neue Methode ist ein 4.1-Profil unter `data/fmt4/methoden/` plus
`node scripts/fmt4/projektion.mjs` für den Baustein; Suche und Prüfungen sehen sie ohne weiteren Schritt. Der Wächtertest
`packages/fmt-core/test/fmt4/ohne-fmt3.test.ts` verhindert, dass Code wieder `data/fmt3` liest.

## 17. Oberfläche und Namen (Schritt 4, 2026-12-08)

Die Web-App zeigt die Methoden nach den Facetten von 4.1 und nennt keine frühere Fassung mehr.

| Bereich | Jetzt |
|---|---|
| Methodenseite | „Eigenschaften der Methode“ je W-Feld (Frage als Überschrift); Rolle „Bedingung“/„Hinweis“, „Vorschlag (ungeprüft)“, ausgeschlossene Werte als „nicht für …“ |
| Vergleich | Zeilen = Facetten je W-Feld, dazu Gruppengröße, Dauer und Termine aus dem Baustein; Filter „Nur Unterschiede“/„Nur Gemeinsames“ |
| Katalog | Filtergruppen nach W-Feldern; Kennzeichen „2.1“/„3.0“ entfallen, nur „ungeprüft“; alte Links (`lernhandlung`, `stand3`, `klasse`, `zweck`, `ebene`) wirken weiter |
| Systematik | „Neun W-Felder“, „Rolle und Aussageart“, „Alle 65 Methodenfacetten und 9 Szenariofacetten“; `#sichten` → `#w-felder`, `#merkmale` → `#facetten` |
| Baukasten, Planer, Prüfungen | „Prüfung“ statt „Prüfung nach FMT 3.0“, keine Merkmalscodes (F…, E50) |

Daten der Anzeige: `GET /api/profiles` liefert alle Profile kompakt (Facettenregister mit Klartext der vorkommenden Werte,
Werttyp, Szenariofacetten; je Methode die aktiven Aussagen und Vorschläge), cachebar über `?v=` aus
`GET /api/profiles/version`. Der Kern bildet daraus mit `fmt4.profilAusBuendel` dieselbe Anzeige wie `fmt4.profilAnzeige`.

Namen im Code ohne Fassung: Namensraum `fmt3` → `suchkern` (`packages/fmt-core/src/suchkern/`), `components/suchkern`,
`SuchdatenProvider`/`useSuchdaten`, `store.suchkern`, `dist-data/suchkern.data.json`, Exporte `@fmt/core/suchkern-laden`
und `@fmt/core/suchkern-suche-laden`. Datenfelder in `data/fmt4` (`kuration.fmt3`, `fmt3_abgeloest` …), frühere
Werkzeugnamen und das Testgut `fixtures/fmt3` behalten ihren Namen. Wächter: `apps/web/test/ohne-versionen.test.ts`
(sichtbare Texte) und `packages/fmt-core/test/neutrale-namen.test.ts` (Datei- und Bezeichnernamen).

## 18. Entscheidungsrecht bereinigt (2026-12-10)

Befund der Außenprüfung: Die Facette `decision.authority` trug an 281 Methoden zwei Wahrheiten, den aktiven Wert aus
2.1 (`{bereich, traeger}`) und offene KI-Vorschläge aus der Merkmalskuration (`{bereich, modus, halter}`). An 271
Methoden widersprachen sie sich. Die Suche ließ den Vorschlag den aktiven Wert überschreiben, Planung und Anzeige lasen
den aktiven Wert. Jan (2026-12-10): „bereinige das bitte mit und entscheide und kuratiere selbst“.

Entscheidung je Methode, als Korrekturen `K41-DA001` bis `K41-DA273` in `data/fmt4/freigabe/datenkorrekturen.json`:

- Die aktiven Werte waren meist Vorlagenwerte (Organisation, Inhalt, Bewertung: Lehrkraft; Lernweg, Sozialform: geteilt).
  Deshalb gilt der KI-Vorschlag, wenn er der Methode entspricht.
- Regel: Was die Methode festlegt, entscheidet die Lehrkraft. „Geteilt“ oder „Lernende“ nur, wenn die Methode Wahl vorsieht.
- Kuratierte Werte bleiben, außer sie sind offensichtlich falsch (4 Fälle korrigiert). Der alte Wert bleibt auch an
  23 Methoden ganz oder je Bereich, wo der Vorschlag der Methode widerspricht (z. B. Flipped, KI-Tutor, Lerntagebuch,
  Productive Failure, Think-Pair-Share).
- Ergebnis: je Methode und Bereich genau ein aktiver Wert; 644 erledigte Vorschläge aus `fmt3-vorschlaege.json`
  gestrichen. Die 18 Vorschläge für den Bereich „Ziele“ bleiben offen, weil das 4.1-Vokabular ihn nicht kennt.

Werkzeug: `freigabe-anwenden.mjs` kennt das Feld `vorschlaege_erledigt`. Es entfernt die genannten Vorschläge aus dem
Profil und aus dem Register und protokolliert sie in `provenienz.korrekturen_4_0`.

Engine: `lehrkraftGebunden` (Teilgruppen) wertete „Lernweg: Lehrkraft“ als „Lehrkraft leitet die ganze Phase“. Das traf
schon vorher 16 Methoden wie Peer-Tutoring oder Brain-Dump zu Unrecht. Jetzt bindet eine Methode die Lehrkraft nur bei der
Rolle Instrukteur oder bei festem Lernweg im lehrergeleiteten Plenum.

Prüfung: `packages/fmt-core/test/fmt4/entscheidungsrecht.test.ts` (keine Vorschläge in den fünf Bereichen, jeder Bereich
genau einmal, Korrekturen protokolliert, Register stimmig), drei Tests zu `lehrkraftGebunden`. Abweichungen im
Engine-Vergleich (F17, fünf Wahlmöglichkeiten) sind in `fixtures/abloesung/gruende.json` begründet. Die Messung auf den
300 Szenarien (`evaluation/fmt4/entscheidungsrecht.json`) ist in allen Kennzahlen gleich wie vorher (u. a. Fehlbesetzungen
120/469, Fach 279/293).

## 19. Oberfläche mit Seitenleiste (2026-12-10)

Die Web-App ordnet sich um eine Seitenleiste. Daten, Engine, REST-API und MCP bleiben unverändert; die Messung auf den
300 Szenarien (`evaluation/fmt4/app-seitenleiste.json`) ist in allen Kennzahlen gleich wie `entscheidungsrecht.json`.

| Bereich | Jetzt |
|---|---|
| Seitenleiste | Gruppen Planen, Katalog, Verstehen; 248 px ab 1100 px, darunter Kopfzeile mit Menüknopf und Schublade (Bewegung höchstens 200 ms, nicht unter `prefers-reduced-motion`). Im Baukasten unter 1440 px eine Schiene von 64 px, Zustand in `localStorage` unter `fmt_leiste`; die Schiene zeigt je Gruppe ein Symbol mit Link (Planen `/`, Katalog `/katalog`, Verstehen `/systematik`, Name in `aria-label` und `title`) und unten Symbolknöpfe für KI-Einstellungen und Farbschema; „»“ klappt sie auf. Je Eintrag Name, Zahl rechtsbündig und feiner Prüfbalken; die Zahlen stammen nur aus dem geladenen Bündel, bis dahin steht „…“ |
| Start | `/` ist der Szenario-Baukasten; `/planer` leitet weiter. `/?<Katalogfilter>` leitet nach `/katalog/methoden?…` weiter |
| Katalog | `/katalog` zeigt Kacheln je Art; die Arten liegen unter `/katalog/<id>`: `methoden`, `grossformen` (Gerüste, Teilmenge der Methoden, `klasse.geruest`), `hilfen`, `ablaufmuster` (+ `/:id`), `ansaetze` (+ `/:id`), `teilgruppen`, `facetten`. Ablaufmuster, Ansätze, Teilgruppen (Lernvoraussetzungen) und Facetten haben je ein Feld „Suchen“ nach Name und Beschreibung mit „n von m“ (Komponente `ArtSuche`, Aussehen wie die Methoden-Suche; bei den Facetten dazu der Filter W-Feld). Ein Klick auf eine Muster- oder Ansatz-Kachel öffnet die Details an Ort und Stelle |
| Alte Adressen | `/differenzierung` und `/matrix` → `/katalog/teilgruppen`; `/katalog/merkmale` → `/katalog/facetten`; `/ablaufmuster` → `/katalog/ablaufmuster` |
| Prüfstand | zählt Methoden mit Status `kuratiert` (22 von 340) |
| Merkliste | „Merken“/„Gemerkt“ an jeder Methodenkarte, in jeder Zeile der Tabellenansicht und auf der Methodenseite; Speicher `localStorage` unter `fmt_merkliste` (bleibt über Sitzungen). Die Leiste am unteren Rand führt mit „Vergleichen“ zu `/vergleich?a=&b=`; einen anderen Weg zum Vergleich gibt es nicht |
| Baukasten | klebende Schrittleiste mit fünf Stationen (erreichte bleiben anklickbar, gesperrte nennen den Grund), Weiter-Leiste mit „Zurück“/„Weiter“ und offenen Punkten, darunter in der Leiste „Als Nächstes: …“. Der Stand bleibt als Entwurf, auch beim Wechsel in den Katalog: `sessionStorage` unter `fmt_active_planner_draft_v1`, also je Tab und nur bis der Tab schließt. Der Entwurf enthält Ablauf, Angaben, Teilgruppen, Schritt, das Material je Phase (OER, Hilfen, Begleitstränge) und die KI-Ergebnisse (thematische Tabelle, Ausarbeitung, KI-Materialien, Vorschläge). Passt er nicht in den Speicher, wird er ohne die KI-Ergebnisse gespeichert; nach der Rückkehr sagt ein Hinweis, dass die KI-Ausgestaltung neu erzeugt werden muss. „Neu beginnen“ steht im Menü „Mehr“ |
| Styling | nur Tokens aus `tokens.css`. Neue Dateien: `leiste.css` (Seitenleiste, Schiene, Schublade), `kacheln.css` (Kacheln der Übersicht, Kopf je Art), `merkliste.css` (Merkliste). Geändert: `baukasten.css` (klebende Schritt- und Weiter-Leiste), `global.css` (alte Kopfzeile und Navigation entfernt), `ablaufmuster.css` (Kacheln und Details), `katalog.css` (Suche der übrigen Arten, `.art-suche-*`) |

Prüfung: `scripts/web/bildschirmfotos.mjs` startet den gebauten Server auf Port 8787 und nimmt Bildschirmfotos auf 1440,
1280 und 390 px auf (`evaluation/oberflaeche/2026-12-10/`). Es prüft dabei: der Plan in Schritt 2 ist auf 1280 px
mindestens 1100 px breit, Schrittleiste und Weiter-Leiste sind nach dem Scrollen sichtbar, und auf 390 px gibt es keinen
waagerechten Bildlauf. Der Wächter `apps/web/test/ohne-versionen.test.ts` bleibt grün.

## 20. Oberfläche Etappe 2 (2026-12-10)

Die Oberfläche bekommt Belege, Regeln, einen Prüfstand je Eintrag und eine neue Systematik. Daten, Engine, REST-API und
MCP bleiben unverändert; die vier Vertrauensstufen aus dem Prüfbericht stehen nicht in den Daten und sind nur ein
Vorschlag. Die Messung auf den 300 Szenarien (`evaluation/fmt4/app-etappe2.json`) ist in allen Kennzahlen und
Rohwerten gleich wie `app-seitenleiste.json`.

| Bereich | Jetzt |
|---|---|
| Quellen & Belege | `/katalog/belege` direkt nach den Methoden. Ansichten Evidenzaussagen (Grad A/B/C, Bezug, Befund, Quelle) und Quellen (Typ, Lizenz, Link); Suche und Filter nach Grad, Bezug und Quelltyp; unbekannte Filterwerte zeigen alles; unsichere Adressen erscheinen ohne Link. Die Grade sind die heutige Einstufung |
| Regeln | `/katalog/regeln` am Ende der Katalog-Gruppe: Planungsregeln und Ablaufprüfungen mit Wirkung, Grundlage, W-Feldern und Quelle, gemeinsame Suche |
| Prüfstand je Eintrag | Karte „Prüfstand dieses Eintrags“ auf der Methodenseite: Redaktionsstatus des Eintrags („redaktionell kuratiert“ oder „Ersterfassung“), Aussagen mit Prüfstand (`kuratiert` = „redaktionell kuratiert“, `entwurf` = „Ersterfassung“, `unreviewed` = „ungeprüft“, `freigegeben` = „Freigabe nach Durchsicht“, keine Stufe eine fachliche Prüfung) und Herkunft (Abruf `GET /api/profiles/:kennung?herkunft=1`, bei Fehlschlag „gerade nicht verfügbar“), Evidenz, Quellen, Verwendung |
| Systematik | vier Schaubilder mit Titel, Bildunterschrift und Textalternative: Gesamtbild, neun W-Felder (Links nach `/katalog/facetten?wfeld=`), Anatomie einer Aussage, Evidenzgrade (Links nach `/katalog/belege?grad=`); die Vertiefungen bleiben darunter |
| Kachel | eine Komponente für alle Listen (Link, Knopf oder ohne Ziel, sichtbarer Fokus); Filter bei Ablaufmustern (Stand) und Ansätzen (Art) |
| Baukasten-Entwurf | enthält die Entscheidungen aus Schritt 3 (`subgroupMethods`); beim Laden aus Entwurf, Datei oder gespeichertem Szenario werden gefährliche Schlüssel und Nicht-Text-Werte verworfen, unbekannte Methoden fallen still weg |
| Bedienung | KI-Knopf der Schiene zeigt den Status; der Dialog der KI-Einstellungen schließt mit Esc und gibt den Fokus zurück (ohne fokussierten Öffner an den KI-Knopf, unter 1100 px an „Menü“); die Matrix behält selbst geöffnete Gruppen; ersetzende Navigation springt nach oben, außer der Pfad bleibt gleich oder die Seite setzt die Position selbst (Zustand „oeffnen“/„springen“) |

Prüfung: `scripts/web/bildschirmfotos.mjs` nimmt zusätzlich `katalog-belege`, `katalog-regeln`, `systematik` und
`methode` auf 1440, 1280 und 390 px auf. Es prüft: kein waagerechter Bildlauf auf 390 px auf den neuen Seiten, auf
1440 px Kachelliste und Schaubild 1 mindestens 1000 px breit und mindestens drei Kacheln nebeneinander bei den Belegen,
und die Prüfstand-Karte nennt die Zahl der Aussagen.

## 21. Forschungsbezug und Aufnahmekriterium (2026-12-10)

Zwei Literaturrecherchen zu Taxonomien von Lehrmethoden und zu Szenario-Facetten sind an den Originalen geprüft
(Prüfprotokoll bei den Projektdateien). Übernommen ist nur, was sich dort bestätigt hat. Keine Datenänderung.

| Bereich | Änderung |
|---|---|
| Systematik | neuer Abschnitt „Wie die Taxonomie zur Forschung steht“ vor dem Stand der Datenbank: W-Fragen als Ordnung, Ebenen von der Ausrichtung bis zur Aufgabe, Lernergebnis als Dimension, Name vs. Vorgehen; offene Grenze (Übereinstimmung der Kodierung ungeprüft); Quellen mit DOI |
| Datenpflege | Aufnahmekriterium „belegte Verwendung“ für Neuaufnahmen (`docs/datenpflege/2026-12-10-aufnahmekriterium-belegte-verwendung.md`) |

## 22. Typisierung geprüft und freigegeben (2026-12-11)

Die Typisierung 3.2.9 (Klasse, Einsatzzwecke, Handlungsebene) stand an allen 345 Einträgen nur als Vorschlag. Sie ist
an der Entscheidungsregel und den Beschreibungen geprüft (`docs/datenpflege/2026-12-11-typisierung-pruefung.md`).

| Bereich | Änderung |
|---|---|
| Daten | 326 Einträge freigegeben (1.312 Aussagen aktiv, Prüfstand `freigegeben`; 285 Methoden, 41 Ablaufgerüste); 4 Handlungsebenen korrigiert (K41-TY001–004); 19 strittige Einträge bleiben Vorschlag |
| Kern | `typisierungAusProfil`: review/status `freigegeben` mit Datum, wenn die Klasse aktiv ist; sonst wie bisher `unreviewed`/`ki_vorschlag` |
| App, MCP | Hinweis nennt den Prüfstand: freigegeben (nicht von Fachpersonen kodiert) oder ungeprüfter KI-Vorschlag |
| Messung | 300er unverändert (`evaluation/fmt4/typisierung-freigabe.json`) |
