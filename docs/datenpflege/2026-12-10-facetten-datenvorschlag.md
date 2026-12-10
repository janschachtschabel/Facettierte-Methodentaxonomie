# Datenvorschlag: Lücken an Methodenfacetten nachtragen (2026-12-10)

Grundlage: [facetten-abdeckung.md](facetten-abdeckung.md) (Tabelle aller 65 Methodenfacetten, 9 Szenariofacetten und
10 vorgesehenen Szenariofacetten mit Träger, Belegung, Soll und Lücken; neu erzeugen mit
`node scripts/fmt4/facetten-abdeckung.mjs > docs/datenpflege/facetten-abdeckung.md`).

**Nur Vorschlag. Nichts davon ist in den Daten.** Nach Freigabe: Aussagen mit `quelle: "kuration-2026-12-10"`,
`review: "entwurf"` eintragen, dann 300-Szenarien-Test nachmessen.

## Befund in einem Satz

Von 27 Facetten, die an jede Methode gehören, sind 15 vollständig. Die Lücken der übrigen sind klein (1 bis 11 Methoden)
bis auf `differentiation.mode` (45), `feedback.timing` (65) und die drei Typisierungsfacetten, die nur als
KI-Vorschlag vorliegen (340). Alle Facetten mit „nur wo zutreffend“ haben plausible Leerstellen; auffällig sind nur
die abhängigen Lücken der Rückmeldung (Quelle ohne Ebene 98, ohne Informationsgehalt 179) und Beurteilung ohne
Bezugsnorm (82).

## A. Kleine Lücken, konkrete Werte (Empfehlung: freigeben)

| Facette | Methode | Vorschlag | Begründung |
|---|---|---|---|
| `delivery.time` | case-based-learning, gradual-release, kooperatives-skript, lernprodukt-galerie, numbered-heads-together, rosenshine-daily-review | `synchron` | alle sechs laufen gemeinsam im Raum oder in der Videokonferenz; `delivery.place` ist gesetzt, die Zeit fehlt nur |
| `task.demand_level` | cognitive-apprenticeship | `afb2`, `afb3` | Modellieren bis Exploration, endet im Transfer |
| | flipped | `afb1`, `afb2` | Ersterwerb vorab, Anwendung in Präsenz |
| | gradual-release | `afb1`, `afb2` | vom Nachvollzug zur selbstständigen Anwendung |
| | kooperatives-skript | `afb1`, `afb2` | Zusammenfassen und Erläutern eines Textes |
| | mastery-learning-bloom | `afb1`, `afb2` | Lernziele mit Diagnose und Korrektur |
| | microlearning-spaced | `afb1` | Abruf kurzer Einheiten |
| | numbered-heads-together | `afb1`, `afb2` | gemeinsame Antwort auf Fragen |
| | rosenshine-daily-review | `afb1` | Abruf von Vorwissen |
| | station-rotation-blended | `afb1`, `afb2` | Instruktion, Übung, Anwendung |
| `feedback.source` | cognitive-apprenticeship, gradual-release, rosenshine-daily-review | `fb-lehrkraft` | Coaching bzw. Kontrolle durch die Lehrkraft ist Teil der Methode |
| | erfindungsaufgabe | `fb-lehrkraft` | die Rückmeldung kommt mit der anschließenden Instruktion (`feedback.timing: verzoegert` ist schon gesetzt) |
| | fuenf-finger-feedback | `peer` | Lernende geben einander und der Lehrkraft Rückmeldung |
| `performance.action` | amerikanische-debatte (`act.justify`), kreatives-schreiben (`act.create`), methodische-uebungsreihe und spielform-zielspiel (`act.perform_movement`), multiple-choice-test und vokabeltest-kurzkontrolle (`act.recall`) | vorhandenen Vorschlag auf `aktiv` setzen | die Vorschläge passen zur Beschreibung; ohne aktive Lernhandlung findet die Suche nach Lernhandlung diese Methoden nicht |

Bewusst leer lassen (kein Fehler): `ki-chat` (Kontrast-Baustein: keine Lehrkraftrolle, Wissensart, AFB, kein
erzeugter Lernzustand), `bewegungspause` und `stilleuebung` (keine Rückmeldung, kein fachlicher Lernzustand),
`brainstorming`, `impulsreferat`, `lehrervortrag`, `punktabfrage` (keine Rückmeldung als Teil der Methode),
`freie-internetrecherche` (Kontrast-Baustein), `gruppenbildung-zufall` (organisatorisch, keine Lernhandlung).

## B. Größere Lücken (Empfehlung: in einer eigenen Kodierrunde nachtragen)

| Facette | fehlt an | Vorgehen |
|---|---:|---|
| `differentiation.mode` | 45 | Wert `uniform`, wenn die Beschreibung keine Varianten nennt; sonst `mikro`/`makro`. Wirkt auf die Teilgruppen-Prüfung, deshalb mit 300er-Test |
| `feedback.timing` | 65 (62 davon mit Feedbackquelle) | aus Durchführungsschritten ableiten (Rückmeldung im Ablauf = `unmittelbar`, nach Abgabe = `verzoegert`) |
| `feedback.level` | 98 mit Quelle, ohne Ebene | nur dort, wo die Beschreibung die Ebene nennt (Aufgabe, Prozess, Selbstregulation) |
| `feedback.information` | 179 mit Quelle, ohne Gehalt | niedrige Priorität, wirkt nur als Score |
| `assessment.norm` | 82 mit Beurteilungsfunktion, ohne Norm | kriterial ist der Normalfall; individuell nur bei Lernfortschritt |

## C. Vorschläge, die schon in den Daten liegen und nicht wirken

| Facette | Methoden mit Vorschlag | Herkunft | Empfehlung |
|---|---:|---|---|
| `method.class`, `method.purpose`, `method.action_level` | 340 je | KI-Typisierung 3.2.9 | so lassen: Anzeige und Filter nutzen sie ausdrücklich als Vorschlag, die Rangfolge der Suche nicht |
| `subject.area` | 170 | KI-Kuration 3.2.3 und Ergänzung 4. 12. | nicht pauschal aktivieren: zusätzliche Fachbereiche schwächen die Fachpassung; Stichprobe prüfen |
| `education.sector` | 64 | dto. | Eignung braucht Begründung und Grundlage; ohne diese nicht aktivieren |
| `workflow.repetition` | 69 | dto. | aktivieren erst, wenn eine Regel sie liest (heute `info`) |
| `performance.action` | 47 weitere | Vorschlag 2.3 / Kuration 3.2.2 | nach A die übrigen Methoden in einer Runde prüfen |
| `decision.authority` | 18 | KI-Kuration 3.2.3 | nach der Bereinigung (PR 51) nur Rest; einzeln prüfen |
