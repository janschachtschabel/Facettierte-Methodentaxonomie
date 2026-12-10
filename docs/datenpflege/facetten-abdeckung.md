# Facetten: Träger, Belegung und Lücken

Erzeugt mit `node scripts/fmt4/facetten-abdeckung.mjs` aus `data/fmt4` (340 Methoden, 5 Hilfen). Nur Bericht, ändert keine Daten.

Spalten: **Soll** = P an jede Methode, Z nur wo zutreffend, H nur an Hilfen. **aktiv** = Methoden mit mindestens einer aktiven Aussage, **Vorschl.** = Methoden mit Aussagen im Stand `vorschlag` (wirken nicht), **Werte** = verschiedene aktive Werte.

## Methodenfacetten

| Facette | Bezeichnung | W-Felder | Art | Rolle | Kraft | Wirkung | Soll | aktiv | Vorschl. | Werte | Hilfen | Bemerkung |
|---|---|---|---|---|---|---|---|---:|---:|---:|---:|---|
| `method.approach` | Didaktischer Ansatz | methode | einordnung | angebot | weich | score | P | 340 | 0 | 12 | 5 |  |
| `method.function` | Lernfunktion | lernziele, methode | bauweise | angebot | weich | score | P | 340 | 0 | 8 | 5 |  |
| `engagement.icap` | Engagementmodus (ICAP) | methode | bauweise | angebot | weich | score | P | 340 | 0 | 4 | 5 |  |
| `world.reference` | Weltbezug | methode, lerninhalte | bauweise | angebot | weich | kontext | P | 340 | 0 | 4 | 5 |  |
| `guidance.level` | Anleitung | methode, lernbegleitung | bauweise | angebot | weich | score | P | 340 | 0 | 3 | 5 |  |
| `decision.authority` | Entscheidungsrecht je Bereich | methode, lernbegleitung | bauweise | angebot | weich | score | P | 340 | 17 | 15 | 5 |  |
| `method.granularity` | Reichweite / Granularität | zeit, methode | einordnung | angebot | weich | constraint | P | 340 | 0 | 4 | 5 |  |
| `method.specialized` | Spezialisiert | methode | einordnung | hinweis | weich | score | Z | 81 | 0 | 1 | 0 | nur spezialisierte Methoden |
| `classification.oeh_planning_tool` | OEH-Planungsinstrument | methode | einordnung | hinweis | weich | info | Z | 306 | 0 | 110 | 2 |  |
| `activity.grouping` | Interaktions- und Sozialform | methode, lernbegleitung | bauweise | angebot | weich | score | P | 340 | 0 | 6 | 5 |  |
| `cooperation.condition` | Kernbedingung kooperativer Struktur | methode, lernbegleitung | bauweise | bedingung | weich | info | Z | 59 | 1 | 83 | 1 | nur kooperative Strukturen |
| `teacher.role` | Rolle der Lehrkraft | lernbegleitung, methode | bauweise | angebot | weich | score | P | 339 | 0 | 4 | 5 | fehlt an 1: ki-chat |
| `ai.role` | Rolle einer KI | lernbegleitung, medien | bauweise | angebot | weich | score | P | 340 | 0 | 8 | 5 |  |
| `representation.form` | Darstellungsform | methode, medien | bauweise | angebot | weich | score | P | 340 | 0 | 3 | 5 |  |
| `delivery.place` | Räumliche Teilnahme | lernumgebung | bauweise | angebot | hart | constraint | P | 340 | 0 | 2 | 5 |  |
| `delivery.time` | Zeitliche Teilnahme | zeit | bauweise | angebot | hart | constraint | P | 334 | 0 | 2 | 5 | fehlt an 6: case-based-learning, gradual-release, kooperatives-skript, lernprodukt-galerie, numbered-heads-together, rosenshine-daily-review |
| `support.function` | Funktion einer Hilfe | lernbegleitung | bauweise | angebot | weich | info | H | 51 | 1 | 3 | 3 | nur Hilfen; an Methoden kommt der Wert aus Kooperationsstrukturen |
| `differentiation.mode` | Differenzierungsmodus | methode, lernende | bauweise | angebot | weich | score | P | 295 | 0 | 3 | 5 | fehlt an 45 |
| `access.design` | Zugangsgestaltung | methode, lernende | bauweise | angebot | weich | score | Z | 22 | 0 | 1 | 3 | nur Methoden mit eigener Zugangsgestaltung |
| `differentiation.object` | Differenzierungsgegenstand | methode, lernende | bauweise | angebot | weich | score | Z | 173 | 0 | 4 | 2 |  |
| `performance.action` | Lernhandlung | methode, lernziele | bauweise | angebot | weich | score | P | 333 | 47 | 22 | 5 | fehlt an 7: amerikanische-debatte, gruppenbildung-zufall, kreatives-schreiben, methodische-uebungsreihe, multiple-choice-test, spielform-zielspiel, vokabeltest-kurzkontrolle |
| `task.knowledge_type` | Wissensart | lernziele, lerninhalte | bauweise | angebot | weich | score | P | 339 | 0 | 6 | 5 | fehlt an 1: ki-chat |
| `task.demand_level` | Anforderungsbereich (AFB) | lernziele | bauweise | angebot | weich | score | P | 330 | 0 | 3 | 5 | fehlt an 10: cognitive-apprenticeship, flipped, gradual-release, ki-chat, kooperatives-skript, mastery-learning-bloom, microlearning-spaced, numbered-heads-together, rosenshine-daily-review, station-rotation-blended |
| `task.structure` | Problemstruktur | lerninhalte | bauweise | angebot | weich | score | Z | 200 | 0 | 2 | 1 |  |
| `task.context` | Aufgabenkontext | lerninhalte | bauweise | angebot | weich | score | Z | 192 | 0 | 4 | 1 |  |
| `task.solution_path` | Vorgabe des Bearbeitungswegs | methode | bauweise | angebot | weich | info | Z | 170 | 3 | 3 | 1 |  |
| `task.reference_practice` | Aufgabenrahmen und Bezugspraktik | lerninhalte | bauweise | angebot | weich | info | Z | 74 | 2 | 74 | 0 |  |
| `objective.supported_process` | Tragbarer kognitiver Prozess (Bloom) | lernziele | beitrag | angebot | weich | score | P | 340 | 0 | 6 | 0 |  |
| `sequencing.order` | Reihenfolge Instruktion/Problem | methode, zeit | bauweise | angebot | weich | score | Z | 221 | 0 | 2 | 2 | wo Instruktion und Problem zeitlich geordnet sind |
| `sequencing.blocking` | Blockung | methode, zeit | bauweise | angebot | weich | score | Z | 178 | 0 | 2 | 1 | nur Übungsformen |
| `sequencing.spacing` | Verteilung | methode, zeit | bauweise | angebot | weich | score | Z | 153 | 0 | 2 | 1 | nur Übungsformen |
| `learning_state.requires` | Vorausgesetzter Lernzustand | lernende | bedarf | bedingung | hart | constraint | Z | 198 | 0 | 8 | 2 | nur wenn ein Vorzustand nötig ist |
| `learning_state.produces` | Erzeugter Lernzustand | lernziele | beitrag | angebot | weich | score | P | 335 | 0 | 12 | 0 | fehlt an 5: bewegungspause, freie-internetrecherche, ki-chat, punktabfrage, stilleuebung |
| `feedback.source` | Feedbackquelle | ueberpruefung | bauweise | angebot | weich | score | P | 329 | 0 | 4 | 5 | fehlt an 11: bewegungspause, brainstorming, cognitive-apprenticeship, erfindungsaufgabe, fuenf-finger-feedback, gradual-release, impulsreferat, lehrervortrag, punktabfrage, rosenshine-daily-review, stilleuebung |
| `feedback.timing` | Feedbackzeitpunkt | ueberpruefung | bauweise | angebot | weich | score | P | 275 | 0 | 2 | 3 | fehlt an 65 |
| `feedback.level` | Feedbackebene | ueberpruefung | bauweise | angebot | weich | score | Z | 232 | 0 | 3 | 3 | wo Rückmeldung vorkommt |
| `feedback.information` | Informationsgehalt | ueberpruefung | bauweise | angebot | weich | score | Z | 150 | 0 | 3 | 2 | wo Rückmeldung inhaltlich gestuft ist |
| `assessment.function` | Funktion der Beurteilung | ueberpruefung | bauweise | angebot | weich | score | Z | 259 | 0 | 3 | 4 |  |
| `assessment.norm` | Bezugsnorm | ueberpruefung | bauweise | angebot | weich | score | Z | 183 | 0 | 3 | 2 | wo beurteilt wird |
| `feedback.participants` | Quelle, Empfänger und Bezug der Rückmeldung | ueberpruefung | bauweise | angebot | weich | info | Z | 135 | 1 | 117 | 1 |  |
| `feedback.follow_up` | Geplante Nutzung der Rückmeldung | ueberpruefung | bauweise | angebot | weich | info | Z | 88 | 0 | 88 | 0 |  |
| `workflow.repetition` | Wiederholung und Termine | zeit | bedarf | hinweis | weich | info | Z | 0 | 68 | 0 | 0 | nur Methoden mit Terminen oder Wiederholung |
| `evidence.method` | Art der Erhebung | ueberpruefung | bauweise | angebot | weich | info | Z | 122 | 0 | 4 | 1 |  |
| `subject.area` | Fachbereich | lerninhalte | einordnung | angebot | weich | score | P | 340 | 90 | 8 | 5 |  |
| `subject.discipline` | Schulfach (OEH) | lerninhalte | einordnung | angebot | weich | score | Z | 12 | 0 | 21 | 0 | nur fachgebundene Methoden (Entscheidung 2026-12-05) |
| `education.sector` | Bildungsstufe | lernende | eignung | hinweis | weich | score | Z | 98 | 64 | 6 | 0 | Eignung: nur mit Begründung und Grundlage |
| `learner.prior_knowledge` | Vorwissen | lernende | eignung | hinweis | weich | score | Z | 3 | 0 | 2 | 0 | Eignung: nur mit Begründung; sonst Sache der Situation |
| `requirements.literacy` | Schriftbedarf | lernende | bedarf | bedingung | hart | constraint | Z | 159 | 0 | 2 | 2 | nur bei Schriftbedarf |
| `requirements.space` | Raumbedarf | lernumgebung | bedarf | bedingung | hart | constraint | Z | 174 | 0 | 6 | 1 | nur bei Raumbedarf |
| `requirements.equipment` | Fachausstattung | lernumgebung | bedarf | bedingung | hart | constraint | Z | 9 | 0 | 4 | 0 | nur bei Fachausstattung |
| `requirements.technology` | Technikbedarf | medien | bedarf | bedingung | hart | constraint | P | 340 | 0 | 4 | 5 |  |
| `requirements.internet` | Internet nötig | medien | bedarf | bedingung | hart | constraint | P | 340 | 0 | 2 | 5 |  |
| `requirements.ai` | KI nötig | medien | bedarf | bedingung | hart | constraint | Z | 7 | 0 | 1 | 0 | nur KI-Methoden |
| `sequencing.position` | Einsatzposition | zeit, methode | bedarf | bedingung | weich | score | Z | 8 | 0 | 2 | 0 |  |
| `participation.exposure` | Öffentliche Exposition | lernende, methode | bauweise | bedingung | weich | score | Z | 3 | 0 | 1 | 0 |  |
| `method.family` | Methodenfamilie | methode | einordnung | hinweis | weich | score | Z | 10 | 0 | 4 | 0 | nur Methodenfamilien |
| `selection.occasion` | Anlass | lerninhalte | bedarf | bedingung | weich | score | Z | 30 | 0 | 9 | 0 |  |
| `selection.excluded_occasion` | Unpassender Anlass | lerninhalte, lernumgebung | eignung | hinweis | weich | score | Z | 11 | 0 | 8 | 0 |  |
| `representation.channel` | Kanal | medien, lernende | bauweise | angebot | weich | score | Z | 4 | 0 | 1 | 0 |  |
| `education.grade_min` | Mindestklasse | lernende | eignung | hinweis | weich | score | Z | 7 | 0 | 4 | 0 |  |
| `education.school_oriented` | Schulgeprägt | lernende | eignung | hinweis | weich | score | Z | 6 | 0 | 1 | 0 |  |
| `requirements.learner_devices` | Gerätearbeit der Lernenden | medien | bedarf | bedingung | weich | score | Z | 5 | 0 | 3 | 0 |  |
| `method.class` | Klasse des Planungsinstruments | methode | einordnung | hinweis | weich | info | P | 0 | 340 | 0 | 0 | fehlt an 340 |
| `method.purpose` | Einsatzzweck | methode | einordnung | hinweis | weich | info | P | 0 | 340 | 0 | 0 | fehlt an 340 |
| `method.action_level` | Handlungsebene | zeit | einordnung | hinweis | weich | info | P | 0 | 340 | 0 | 0 | fehlt an 340 |

## Szenariofacetten (Träger Szenario, nie an Methoden)

| Facette | Bezeichnung | Vokabular |
|---|---|---|
| `scenario.sector` | Bildungsstufe der Anfrage | bildungsstufe |
| `scenario.subject_area` | Fachbereich der Anfrage | fachbereich |
| `scenario.duration_minutes` | Zeitbudget | zahl |
| `objective.kind` | Zielart | zielart |
| `objective.process` | Kognitiver Prozess des Lernziels (Bloom) | lernzielniveau |
| `problem.structure` | Problemstruktur der Aufgabe | code |
| `context.qualification_level` | Qualifikationsniveau (DQR/EQR) | dqr |
| `scenario.occasion` | Situationssignal | situationssignal |
| `scenario.grade` | Klassenstufe | zahl |

## Vorgesehene Szenariofacetten (noch nicht im Anfragevertrag)

| Facette | Bezeichnung | W-Felder | Stand | Anmerkung |
|---|---|---|---|---|
| `assessment.mandate` | Auftrag zu Test oder Benotung | ueberpruefung | teilweise | Heute: Feld `bewertet` und Signal `test`; es fehlen „nur anbieten“ und „ausgeschlossen“. |
| `participation.exposure_limit` | Grenze für Öffentlichkeit und Offenlegung | lernende | teilweise | Heute: Signal `sensibel` aus dem Text; Offenlegung, Aufnahme und Kontakt fehlen (Prüfung 4. 12.: offenlegung). |
| `subgroup.needs` | Teilgruppen mit Bedarf | lernende | vorgesehen | adapt_scenario kennt Gruppen; der Plan liest Hören, Sehen und Bewegung nicht (Prüfung 4. 12.: teilgruppe_hoeren, teilgruppe_bewegung). |
| `learner.choice` | Wahlmöglichkeiten der Lernenden | methode, lernende | vorgesehen | Prüfung 4. 12.: wahl. |
| `teacher.action` | Genannte Handlung der Lehrkraft | lernbegleitung | vorgesehen | Prüfung 4. 12.: lehrkraft_handlung. |
| `evidence.purpose` | Zweck und Zielbezug des Nachweises | ueberpruefung | vorgesehen | Prüfung 4. 12.: nachweis_bezug, nachweis_zweck. |
| `objective.criteria` | Maßstab oder Rubrik | lernziele, ueberpruefung | vorgesehen |  |
| `support.allowed_use` | Erlaubte Hilfen je Leistung | ueberpruefung, medien | vorgesehen | Z. B. KI beim Üben erlaubt, beim Nachweis nicht. |
| `risk.exclusion` | Risiko und Ausschluss | lernumgebung | teilweise | Heute: Signale `gefahrstoff`, `gefahrstoff-ungeschuetzt`, `maschinensicherheit`; allgemeine Ausschlüsse fehlen (Prüfung 4. 12.: risiko, ausschluss). |
| `plan.intent` | Absicht und Struktur der Planung | zeit | vorgesehen | Prüfung 4. 12.: struktur. |

## Lücken bei Pflichtfacetten

- `teacher.role`: 1 ohne aktive Aussage (ki-chat)
- `delivery.time`: 6 ohne aktive Aussage (case-based-learning, gradual-release, kooperatives-skript, lernprodukt-galerie, numbered-heads-together, rosenshine-daily-review)
- `differentiation.mode`: 45 ohne aktive Aussage
- `performance.action`: 7 ohne aktive Aussage, 47 mit Vorschlag (amerikanische-debatte, gruppenbildung-zufall, kreatives-schreiben, methodische-uebungsreihe, multiple-choice-test, spielform-zielspiel, vokabeltest-kurzkontrolle)
- `task.knowledge_type`: 1 ohne aktive Aussage (ki-chat)
- `task.demand_level`: 10 ohne aktive Aussage (cognitive-apprenticeship, flipped, gradual-release, ki-chat, kooperatives-skript, mastery-learning-bloom, microlearning-spaced, numbered-heads-together, rosenshine-daily-review, station-rotation-blended)
- `learning_state.produces`: 5 ohne aktive Aussage (bewegungspause, freie-internetrecherche, ki-chat, punktabfrage, stilleuebung)
- `feedback.source`: 11 ohne aktive Aussage (bewegungspause, brainstorming, cognitive-apprenticeship, erfindungsaufgabe, fuenf-finger-feedback, gradual-release, impulsreferat, lehrervortrag, punktabfrage, rosenshine-daily-review, stilleuebung)
- `feedback.timing`: 65 ohne aktive Aussage
- `method.class`: 340 ohne aktive Aussage, 340 mit Vorschlag
- `method.purpose`: 340 ohne aktive Aussage, 340 mit Vorschlag
- `method.action_level`: 340 ohne aktive Aussage, 340 mit Vorschlag

## Abhängige Lücken

| hat | fehlt | Anzahl |
|---|---|---:|
| `feedback.source` | `feedback.timing` | 62 |
| `feedback.source` | `feedback.level` | 98 |
| `feedback.source` | `feedback.information` | 179 |
| `assessment.function` | `assessment.norm` | 82 |
