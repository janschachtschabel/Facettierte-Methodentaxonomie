# Strittige Fälle und spezialisierte Methoden entschieden (2026-12-11)

Auftrag: Jan, 11.12.2026 („die entscheidungen bei strittigen fällen oder spezialisierten methoden kannst du entscheiden“). Entschieden hat Claude (Sprachmodell); jede Entscheidung ist an der Aussage gekennzeichnet (`entschieden_von: claude`, bei Begründungen `begruendung_von: claude`) und in `provenienz.korrekturen_4_0` bzw. den Freigabelisten mit Begründung protokolliert. Die App zeigt solche Aussagen als „Entscheidung durch Claude“ bzw. „strittiger Fall, von Claude entschieden“. Fachpersonen haben nichts davon geprüft.

## 1 Typisierung: 19 strittige Fälle (aus docs/datenpflege/2026-12-11-typisierung-pruefung.md)

Mechanik wie bei der Typisierungsprüfung: `fmt3-freigaben.json` (Vorschlag aktiv), `datenkorrekturen.json` K41-TY005–014 (Klasse oder Ebene geändert), `typisierung-vorschlaege.json` (freigegeben bzw. „verworfen … (Claude)“). Einsatzzwecke: alle Vorschläge übernommen. Handlungsebene: wo der Vorschlag von der Regelableitung (Reichweite, Dauer) abwich, gilt die Regel; die doppelte Regelaussage entfällt.

### Ablaufgerüst (6, mit Plätzen und Ansatz)

| Eintrag | Begründung |
|---|---|
| `juniorfirma-schuelerfirma` | Produktion, Vertrieb und Buchhaltung werden über Wochen mit eigenen Methoden gefüllt; die Juniorfirma gibt Rahmen und Takt vor (Frage 2). |
| `simulation-globale` | Ort und Figuren rahmen die Arbeit; die Ereignisphase wird mit Schreib-, Rollen- und Sprechaufgaben gefüllt (Frage 2). |
| `produktives-lernen` | Praxisplatz und Auswertungsgruppe sind der Rahmen; was dort geschieht, füllen andere Methoden (Frage 2). |
| `dual-praxismodul` | Vorbereitung, Praxisphase und Kolloquium sind der Rahmen; Beobachtung und Bericht füllen andere Methoden (Frage 2). |
| `epochenunterricht` | Vorschlag war schon Gerüst; bestätigt, Phasenfolge beschrieben (Grenzfall Organisationsform). |
| `lernfeld-curriculum` | Vorschlag war schon Gerüst; bestätigt, Phasenfolge beschrieben (Grenzfall Curriculumkonzept). |

Ansatz: Juniorfirma und Simulation globale `ansatz.projekt`, Produktives Lernen und Praxismodul `ansatz.erfahrung`. Plätze aus Kernkomponenten und Schritten (ungeprüft).

### Methode und Technik (13)

| Eintrag | Begründung |
|---|---|
| `lernen-durch-lehren` | Der Kern ist ein festes Vorgehen (Stoff im Team erarbeiten, Mitlernende unterrichten); dass die Lernenden dabei Methoden wählen, macht es nicht zum Gerüst. |
| `gruppenarbeit-klassisch` | Die Beschreibung nennt ein Vorgehen (Teilaspekte verteilen, Rollen, Ergebnisse zusammenführen), nicht nur eine Sozialform. |
| `interaktives-whiteboard` | Grenzfall nach Frage 0 (Werkzeug, kein eigenes Vorgehen); als Methode geführt |
| `computerunterstuetztes-lernen` | Grenzfall nach Frage 0 (Lernumgebung bzw. Medium, kein eigenes Vorgehen); als Methode geführt |
| `partnerarbeit` | Grenzfall nach Frage 0 (Sozialform, kein eigenes Vorgehen); als Methode geführt |
| `einzelarbeit-uebung` | Grenzfall nach Frage 0 (Sozialform, kein eigenes Vorgehen); als Methode geführt |
| `unangeleitete-gruppenarbeit` | Grenzfall nach Frage 0 (Sozialform ohne Struktur (Kontrastbaustein), kein eigenes Vorgehen); als Methode geführt |
| `waldpaedagogik` | Grenzfall nach Frage 0 (Lernort und Ansatz, kein eigenes Vorgehen); als Methode geführt |
| `scaffolding-hilfen` | Grenzfall nach Frage 0 (Hilfe, kein eigenes Vorgehen); als Methode geführt |
| `zielsetzung-planungsbogen` | Grenzfall nach Frage 0 (Hilfe, kein eigenes Vorgehen); als Methode geführt |
| `sprachvergleich` | Grenzfall nach Frage 0 (Hilfe, kein eigenes Vorgehen); als Methode geführt |
| `gamification` | Grenzfall nach Frage 0 (Hilfe, kein eigenes Vorgehen); als Methode geführt |
| `satzmuster-redemittel` | Grenzfall nach Frage 0 (Hilfe, kein eigenes Vorgehen); als Methode geführt |

Grenzfälle nach Frage 0 (Sozialform, Werkzeug, Lernort, Hilfe) bleiben „Methode und Technik“, weil das Vokabular geschlossen ist und die Einträge im Katalog zur Planung bzw. als Hilfe genutzt werden. Eine eigene Klasse (Sozialform, Werkzeug, Hilfe) wäre eine Vokabularerweiterung und bleibt als Vorschlag offen.

Handlungsebene nach Regel statt Vorschlag: `dual-praxismodul` Modul, `computerunterstuetztes-lernen`, `unangeleitete-gruppenarbeit`, `scaffolding-hilfen`, `zielsetzung-planungsbogen`, `satzmuster-redemittel` Phase.

## 2 Spezialisierte Methoden ohne Anlass (55, Konsistenzregel K5)

Ergebnis: K5 von 55 auf 0. Alle 55 bleiben spezialisiert; K5 nimmt jetzt eine Begründung an der Aussage an (`begruendung` „Format: …“ oder „Zurückhaltung: …“).

### Anlass nachgetragen (12)

| Methode | Anlass |
|---|---|
| `dauer-intervallmethode` | `praxis-handwerk` (Sportpraxis) |
| `diktat-klassisch` | `test` (summative Rechtschreibprüfung) |
| `vokabeltest-kurzkontrolle` | `test` (schriftliche Kurzkontrolle) |
| `planspiel` | `theorie-wirtschaft-ethik` (Entscheidungsprozesse in Politik und Wirtschaft) |
| `swot-analyse` | `theorie-wirtschaft-ethik` (Bewertung von Konzepten und Vorhaben) |
| `kraftfeldanalyse` | `theorie-wirtschaft-ethik` (Veränderungs- und Entscheidungsanalyse) |
| `papiercomputer` | `theorie-wirtschaft-ethik` (Systemanalyse von Einflussfaktoren) |
| `fall-simulation-osce` | `beratungskontext` (standardisierte Berufs- und Gesprächssituation) |
| `ecriture-automatique` | `fachanker-aesthetik` (künstlerisch-literarischer Einstieg) |
| `sechs-denkhuete` | `kreativ` (Perspektivwechsel bei Ideen und Entscheidungen) |
| `marshmallow-challenge` | `kreativ` (Prototyping-Aufgabe) |
| `gedankenexperiment` | `fachanker-nawi-technik` (idealisierter Versuch) |

### Format (15)

| Methode | Begründung |
|---|---|
| `barcamp` | Großgruppen- und Konferenzformat |
| `open-space` | Großgruppen- und Konferenzformat |
| `world-cafe` | Großgruppenformat mit Tischwechseln |
| `markt-der-moeglichkeiten` | Ausstellungsformat für viele Stände |
| `klassenrat` | regelmäßiges Gremium der Klasse, kein Unterrichtsschritt zu einem Fachthema |
| `pecha-kucha` | streng getaktetes Präsentationsformat mit Folien |
| `microteaching` | Format der Lehrkräftebildung und Präsentationsübung |
| `vorlesung-klassisch` | Vortragsformat für große Gruppen, Kontrastelement |
| `wandzeitung` | langfristiges, prozessbegleitendes Plakat |
| `kanban-lernboard` | prozessbegleitendes Board für längere Gruppenarbeit |
| `netzplantechnik-projekt` | Planungswerkzeug für größere Projekte |
| `schnitzeljagd` | aufwendiges Stationsformat mit Rätselkette |
| `erfindungsaufgabe` | muss vor der Instruktion stehen (produktives Scheitern); gilt nur an dieser Stelle |
| `ki-tutor` | braucht ein eingerichtetes KI-System |
| `ki-simulationsdialog` | braucht ein eingerichtetes KI-System |

### Begründete Zurückhaltung (28)

Fachunabhängige Methoden, die ungefragt oft unpassend vorkamen; sie kommen, wenn sie genannt oder im Kettenschritt vorgesehen sind.

| Methode | Begründung |
|---|---|
| `cornell-methode` | Notiztechnik, in jedem Fach mit Vortrag oder Text nutzbar |
| `eselsbruecken-mnemonik` | Merktechnik für jeden Lernstoff |
| `loci-methode` | Merktechnik für jeden Lernstoff |
| `kofferpacken` | kurze Abrufkette, fachunabhängig |
| `laufdiktat` | bewegte Abschreib- und Merkübung, fachunabhängig |
| `lehrfilm-rezeption` | Film mit Beobachtungsaufträgen, fachunabhängig |
| `museumsgang` | Ergebnispräsentation im Rundgang, Alltagsmethode |
| `galeriemethode` | Ergebnisse aufhängen und überarbeiten, Alltagsmethode |
| `partnerpuzzle` | kooperative Grundform |
| `peer-assessment` | Rückmeldung unter Lernenden, fachunabhängig |
| `peer-feedback-rubric` | Rückmeldung unter Lernenden, fachunabhängig |
| `textlupe` | Schreibrückmeldung, in jedem Fach mit Texten |
| `schreiben-mit-schreibrahmen` | Schreibhilfe für Fachtexte jedes Fachs |
| `referat` | Präsentationsform, fachunabhängig |
| `reziprokes-lesen` | Lesestrategie für Sachtexte jedes Fachs |
| `sq3r-lesemethode` | Lesestrategie für Sachtexte jedes Fachs |
| `sos-modell` | induktive Regelentdeckung, fachunabhängig |
| `rollenspiel` | Grundform des szenischen Lernens in vielen Fächern |
| `fishbowl` | Diskussionsform, fachunabhängig |
| `chorsprechen` | kurze Sprech- und Merkübung, fachunabhängig |
| `cocktail-party` | bewegter Austausch, fachunabhängig |
| `elevator-pitch` | Kurzpräsentation, fachunabhängig |
| `fantasiereise` | Einstimmung, in mehreren Fächern üblich |
| `freewriting` | Schreibeinstieg, fachunabhängig |
| `gruppenbildung-zufall` | Organisationshilfe, fachunabhängig |
| `soziometrie-aufstellung` | bewegter Einstieg und Stimmungsbild, fachunabhängig |
| `survey-feedback` | Rückmeldung zum Unterricht, fachunabhängig |
| `case-based-learning` | Fallarbeit, in vielen Fächern üblich |

### Geprüft und verworfen

1. **Spezialisierung bei den 28 aufheben.** 300er: 126 Pläne anders, Fehlbesetzungen 120 → 145 (26 neue laut Gutachten, u. a. Schreibrahmen 7, Fantasiereise, Loci, Fishbowl, Rollenspiel); mehr Vielfalt (149 → 170 Methoden, Top-3 23,2 % → 18,7 %), aber schlechter. Das Kennzeichen tut also, wofür es gesetzt wurde.
2. **Spezialisierungsmalus aufheben, wenn der Anlass in der Anfrage vorliegt** (Code in `zuordnung.ts`). 300er: 17 Pläne anders, Fehlbesetzungen 120 → 123; teils besser (Sport Ausdauer → Dauer-/Intervallmethode, Zauberlehrling szenisch → Standbild), oft schlechter (Winkel messen → Écriture automatique, Le Chatelier → Egg Race, Inhaltsangabe und Mängelbrief → kreatives Schreiben). Grund: breite Signale wie „kreativ“ oder „ästhetischer Anlass“ greifen zu oft. Nicht übernommen; der Anlass wirkt wie bisher nur als zusätzlicher Malus, wenn er fehlt.

## Wirkung

300er (`FMT_E5_MODEL_DIR=none`) gegen den Stand von PR 70: **0 von 300 Plänen geändert**, Kennzahlen identisch (120/469 Fehlbesetzungen). Konsistenzhinweise: K3 0, K5 0, K2 67 (+3, weil die Zwecke der strittigen Fälle jetzt aktiv sind).
