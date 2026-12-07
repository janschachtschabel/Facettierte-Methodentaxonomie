# Datenkorrekturen FMT 4.1 (PR 1, 2026-12-07)

Eindeutige Datenfehler, direkt korrigiert (Projektregel). Jede Änderung steht im Profil unter
`provenienz.korrekturen_4_0`; der Verlusttest (`scripts/fmt4/verlusttest.mjs`) nimmt dokumentiert korrigierte Felder aus
dem Rundlauf und prüft stattdessen, dass der Ausgangswert dem ersten `vorher` und die aktiven Werte dem letzten
`nachher` entsprechen.

Prüftest: `packages/fmt-core/test/fmt4/vokabular-werte.test.ts` – jeder Codewert einer aktiven oder vorgeschlagenen
Aussage steht im Vokabular seiner Facette (laut `data/fmt4/facetten.json`).

## K41-001 – Kurzcodes bei `classification.oeh_planning_tool`

42 Aussagen an 14 Profilen trugen Kurzcodes aus FMT 2.1 (Feld `kategorie`) statt Konzepten aus
`data/crosswalk/oeh-didacticPlanningTools.json`. Regel: abgebildet, wenn der Kurzcode (Kleinschreibung, Umlaute
gefaltet) genau einer Bezeichnung oder einem altLabel gleicht, dabei genau ein Konzept trifft und fachlich sicher passt;
sonst gestrichen. Präfix der URIs: `http://w3id.org/openeduhub/vocabs/didacticPlanningTools/`.

Nachtrag Review PR 1: `kooperativ` → `34` und `aktivierung` → `21-2` waren formal eindeutig, aber keine eindeutigen
Datenfehler. Sie sind zurückgenommen (gestrichen wie die übrigen Kurzcodes) und stehen als Vorschlag in
`data/fmt4/freigabe/planungsinstrument-vorschlaege.json` (`freigegeben: null`).

| Kurzcode alt | neu | Profile |
|---|---|---|
| `aktivierung` | gestrichen; Vorschlag `21-2` Motivation & Engagement (altLabel „Aktivierung“) zur Freigabe | numbered-heads-together |
| `differenzierung` | `24-5` Differenzierung | mastery-learning-bloom, station-rotation-blended |
| `handlungsorientiert` | `36` Erfahrungsorientiert & praktisch (altLabel „handlungsorientiert“) | juniorfirma-schuelerfirma |
| `kooperativ` | gestrichen; Vorschlag `34` Diskursiv & gemeinsam weiterdenken (altLabel „kooperativ“) zur Freigabe | kooperatives-skript, numbered-heads-together, team-based-learning |
| `diagnose` | gestrichen (altLabel von `15-4` und `41-11`, nicht eindeutig) | mastery-learning-bloom, numbered-heads-together |
| `abruf` | gestrichen | kooperatives-skript, microlearning-spaced, rosenshine-daily-review |
| `agil` | gestrichen | eduscrum |
| `anwendung` | gestrichen | team-based-learning |
| `blended` | gestrichen | station-rotation-blended |
| `digital` | gestrichen | microlearning-spaced |
| `diskurs` | gestrichen | case-based-learning |
| `einstieg` | gestrichen | rosenshine-daily-review |
| `fallarbeit` | gestrichen | case-based-learning, siebensprung-pbl |
| `forschend` | gestrichen | cognitive-apprenticeship, siebensprung-pbl |
| `hochschule` | gestrichen | team-based-learning |
| `instruktion` | gestrichen | gradual-release, rosenshine-daily-review |
| `kursmodell` | gestrichen | juniorfirma-schuelerfirma, mastery-learning-bloom |
| `pbl` | gestrichen | siebensprung-pbl |
| `peer-feedback` | gestrichen | lernprodukt-galerie |
| `praesentation` | gestrichen | lernprodukt-galerie |
| `problemloesen` | gestrichen | case-based-learning, cognitive-apprenticeship |
| `projekt` | gestrichen | eduscrum, juniorfirma-schuelerfirma |
| `scaffolding` | gestrichen | cognitive-apprenticeship, gradual-release |
| `selbstlernen` | gestrichen | microlearning-spaced |
| `selbststeuerung` | gestrichen | eduscrum |
| `sicherung` | gestrichen | lernprodukt-galerie |
| `stationen` | gestrichen | station-rotation-blended |
| `textarbeit` | gestrichen | kooperatives-skript |
| `uebung` | gestrichen | gradual-release |

Ergebnis: 3 Aussagen abgebildet (`24-5` zweimal, `36` einmal), 39 gestrichen. Elf Profile haben danach keine
OEH-Zuordnung mehr. Die Facette wirkt
nur als Hinweis (`matching: info`); die 300er-Messung ändert sich dadurch nicht.

**Zur Kuration (nicht angewendet, keine Bezeichnungsgleichheit mit dem Kurzcode; als Vorschlag in
`data/fmt4/freigabe/planungsinstrument-vorschlaege.json`):** Mehrere Profile entsprechen einem
OEH-Konzept dem Namen nach: kooperatives-skript → `18-3` Cooperative Script, station-rotation-blended → `311-4`
Station Rotation, siebensprung-pbl → `33-1` PBL 7-Step (Maastricht), mastery-learning-bloom → `37-1` Mastery Learning
Cycle, eduscrum → `35-4` Agile Sprint, gradual-release → `31-4` Direkte Instruktion / GRR, rosenshine-daily-review →
`31-5` Rosenshine-Abfolge, microlearning-spaced → `37-5` Spaced-Practice-Plan, case-based-learning → `33-4` Case-Cycle.
Die Zuordnung `kooperativ` → `34` (ein Ablaufgerüst für Diskurs) ist formal eindeutig, fachlich für
kooperatives-skript und numbered-heads-together aber schwächer als `18` Kooperation & Kollaboration; `aktivierung` →
`21-2` meint vermutlich eher `11` Einstieg & Aktivierung. Beide stehen deshalb nur als Vorschlag in derselben Liste
(13 Einträge, keiner freigegeben).

## K4-002 bis K4-004b (aus `data/fmt4/freigabe/datenkorrekturen.json`)

Als eindeutige Datenfehler angewendet (`freigegeben: "2026-12-07"`, `node scripts/fmt4/freigabe-anwenden.mjs`).
K4-001/001b bleiben offen (warten auf die Regel „stufenungeeignet nur ohne Alternative“).

| ID | Methode | Änderung | Wirkung |
|---|---|---|---|
| K4-002 | fishbowl | Raumbedarf ohne Bewegungsfläche | `mentions.test.ts` grün; Baustein stimmt wieder mit der FMT-3-Referenz überein (aus `data/fmt3/ergaenzungen/abweichungen.json` ausgetragen) |
| K4-003 | dauer-intervallmethode | kein Schriftbedarf | `fmt2-daten.test.ts` grün; ebenfalls ausgetragen |
| K4-004 / 004b | live-abstimmung | Technik `t-keine` → `t-einzeln`, Internet `false` → `true` | als Abweichung von der FMT-3-Referenz eingetragen (F40 Netz, F41 Gerät je Person). 300er-Messung ohne E5: genau ein Plan ändert sich (Fall 106: Einstieg Live-Abstimmung → Ampelspiel); Live-Abstimmung eröffnet 7 statt 8 Pläne, Ampelspiel 40 statt 39; Fehlbesetzungen unverändert 127/469 |
