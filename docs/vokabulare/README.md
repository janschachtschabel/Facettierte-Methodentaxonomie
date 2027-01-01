# Vokabulare der Facettierten Methodentaxonomie

Dieses Verzeichnis wird aus den SKOS-Exporten erzeugt (`npm run build:data`, dann `npm run build:vokabulare`). Jede Datei unter `dist-data/vocabs/` ist ein SKOS-ConceptScheme, wird von der App unter `/vocabs/<datei>.ttl` ausgeliefert und in der CI gegen die SKOHub-SHACL-Regeln geprüft (`scripts/vokabulare/pruefe_skos.py`).

Namensraum: `https://w3id.org/szenariobaukasten/vocab/` (w3id-Eintrag noch nicht beantragt). Lizenz: vorläufig CC BY 4.0, noch nicht festgeschrieben. Von OEH werden nur Bildungsstufe, Fach und Inhaltstyp als Abbildungsziel genutzt.

## Vokabulare in Gebrauch

| Kennung | Titel | Werte | Herkunft | genutzt von Facette | Seite · TTL |
|---|---|---:|---|---|---|
| `ablaufmuster` | Ablaufmuster (Zieltyp) | 38 | FMT | – | [Seite](ablaufmuster.md) · `/vocabs/ablaufmuster.ttl` |
| `actions` | Handlungen: erster fachübergreifender Bestand | 24 | FMT | `performance.action` | [Seite](actions.md) · `/vocabs/actions.ttl` |
| `adaptivitaet` | Adaptivität | 11 | FMT, Abbildung auf OEH (1) | – | [Seite](adaptivitaet.md) · `/vocabs/adaptivitaet.ttl` |
| `adaptivitaet__differenzierung` | Adaptivität – Differenzierung | 3 | FMT | `differentiation.mode` | [Seite](adaptivitaet__differenzierung.md) · `/vocabs/adaptivitaet__differenzierung.ttl` |
| `adaptivitaet__diffgegenstand` | Adaptivität – Angepasst wird | 4 | FMT | `differentiation.object` | [Seite](adaptivitaet__diffgegenstand.md) · `/vocabs/adaptivitaet__diffgegenstand.ttl` |
| `adaptivitaet__zugang` | Adaptivität – Zugangsoptionen | 1 | FMT, Abbildung auf OEH (1) | `access.design` | [Seite](adaptivitaet__zugang.md) · `/vocabs/adaptivitaet__zugang.ttl` |
| `agentenrolle` | Agentenrolle | 14 | FMT | – | [Seite](agentenrolle.md) · `/vocabs/agentenrolle.ttl` |
| `agentenrolle__ki-rolle` | Agentenrolle – KI/System | 8 | FMT | `ai.role` | [Seite](agentenrolle__ki-rolle.md) · `/vocabs/agentenrolle__ki-rolle.ttl` |
| `agentenrolle__lehrkraftrolle` | Agentenrolle – Lehrkraft | 4 | FMT | `teacher.role` | [Seite](agentenrolle__lehrkraftrolle.md) · `/vocabs/agentenrolle__lehrkraftrolle.ttl` |
| `anfrage__modus` | Planungsmodus | 2 | FMT | – | [Seite](anfrage__modus.md) · `/vocabs/anfrage__modus.ttl` |
| `anfrage__ohneSchrift` | Was die Lernenden noch nicht können | 2 | FMT | – | [Seite](anfrage__ohneSchrift.md) · `/vocabs/anfrage__ohneSchrift.ttl` |
| `anleitung` | Anleitungsgrad | 3 | FMT, Abbildung auf OEH (3) | `guidance.level` | [Seite](anleitung.md) · `/vocabs/anleitung.ttl` |
| `ansatz` | Didaktischer Ansatz / Bereich | 12 | FMT | `method.approach` | [Seite](ansatz.md) · `/vocabs/ansatz.ttl` |
| `ansatzfamilie` | Ansatzfamilie | 45 | FMT | `lesson.approach_family` | [Seite](ansatzfamilie.md) · `/vocabs/ansatzfamilie.ttl` |
| `arbeitsgegenstand` | Arbeitsgegenstand der Stunde | 14 | FMT | `lesson.work_object` | [Seite](arbeitsgegenstand.md) · `/vocabs/arbeitsgegenstand.ttl` |
| `aufgabenstruktur` | Aufgabenstruktur | 19 | FMT | – | [Seite](aufgabenstruktur.md) · `/vocabs/aufgabenstruktur.ttl` |
| `aufgabenstruktur__anforderungsbereich` | Aufgabenstruktur – Anforderungsbereich | 3 | FMT | `task.demand_level` | [Seite](aufgabenstruktur__anforderungsbereich.md) · `/vocabs/aufgabenstruktur__anforderungsbereich.ttl` |
| `aufgabenstruktur__aufgabenkontext` | Aufgabenstruktur – Kontext | 4 | FMT | `task.context` | [Seite](aufgabenstruktur__aufgabenkontext.md) · `/vocabs/aufgabenstruktur__aufgabenkontext.ttl` |
| `aufgabenstruktur__problemstruktur` | Aufgabenstruktur – Problemstruktur | 2 | FMT | `task.structure` | [Seite](aufgabenstruktur__problemstruktur.md) · `/vocabs/aufgabenstruktur__problemstruktur.ttl` |
| `aufgabenstruktur__wissensart` | Aufgabenstruktur – Zielart | 6 | FMT | `task.knowledge_type` | [Seite](aufgabenstruktur__wissensart.md) · `/vocabs/aufgabenstruktur__wissensart.ttl` |
| `aufgabentyp` | Aufgabentyp eines Schritts | 6 | FMT | – | [Seite](aufgabentyp.md) · `/vocabs/aufgabentyp.ttl` |
| `ausgangspunkt` | Ausgangspunkt der Stunde | 8 | FMT | `lesson.starting_point` | [Seite](ausgangspunkt.md) · `/vocabs/ausgangspunkt.ttl` |
| `begleitziel` | Begleitziel | 3 | FMT | – | [Seite](begleitziel.md) · `/vocabs/begleitziel.ttl` |
| `beschreibungsstufe` | Beschreibungsstufe | 6 | FMT | – | [Seite](beschreibungsstufe.md) · `/vocabs/beschreibungsstufe.ttl` |
| `bildungsstufe` | Bildungsstufe | 7 | FMT, Abbildung auf OEH (7) | `education.sector`, `scenario.sector` | [Seite](bildungsstufe.md) · `/vocabs/bildungsstufe.ttl` |
| `crosswalk__oeh-didacticPlanningTools` | Didaktische Planungsinstrumente für Openeduhub | 240 | FMT, Abbildung auf OEH (240) | `classification.oeh_planning_tool` | [Seite](crosswalk__oeh-didacticPlanningTools.md) · `/vocabs/crosswalk__oeh-didacticPlanningTools.ttl` |
| `crosswalk__oeh-faecher` | Zuordnung der OEH/WLO-Fachvokabulare zu den FMT-Fachbereichen | 414 | FMT, Abbildung auf OEH (414) | `subject.discipline` | [Seite](crosswalk__oeh-faecher.md) · `/vocabs/crosswalk__oeh-faecher.ttl` |
| `dqr` | DQR / EQR Niveaustufen (1–8) | 8 | FMT | `context.qualification_level` | [Seite](dqr.md) · `/vocabs/dqr.ttl` |
| `einsatzposition` | Einsatzposition | 2 | FMT | `sequencing.position` | [Seite](einsatzposition.md) · `/vocabs/einsatzposition.ttl` |
| `eintragsart` | Eintragsart | 2 | FMT | – | [Seite](eintragsart.md) · `/vocabs/eintragsart.ttl` |
| `engagement` | Engagementmodus | 4 | FMT | `engagement.icap` | [Seite](engagement.md) · `/vocabs/engagement.ttl` |
| `evidence_methods` | Art einer geplanten Erhebung | 4 | FMT | `evidence.method` | [Seite](evidence_methods.md) · `/vocabs/evidence_methods.ttl` |
| `evidenzbezug` | Bezug des Forschungsbefunds | 3 | FMT | – | [Seite](evidenzbezug.md) · `/vocabs/evidenzbezug.ttl` |
| `evidenzgrad` | Evidenzgrad | 3 | FMT | – | [Seite](evidenzgrad.md) · `/vocabs/evidenzgrad.ttl` |
| `exposition` | Öffentliche Exposition | 1 | FMT | `participation.exposure` | [Seite](exposition.md) · `/vocabs/exposition.ttl` |
| `fachausstattungart` | Art der Fachausstattung | 6 | FMT | `requirements.equipment` | [Seite](fachausstattungart.md) · `/vocabs/fachausstattungart.ttl` |
| `fachbereich` | Fachbereich | 8 | FMT, Abbildung auf OEH (56) | `subject.area`, `scenario.subject_area` | [Seite](fachbereich.md) · `/vocabs/fachbereich.ttl` |
| `feedback` | Feedback & Bewertung | 24 | FMT, Abbildung auf OEH (1) | – | [Seite](feedback.md) · `/vocabs/feedback.ttl` |
| `feedback__bezugsnorm` | Feedback & Bewertung – Bezugsnorm | 3 | FMT | `assessment.norm` | [Seite](feedback__bezugsnorm.md) · `/vocabs/feedback__bezugsnorm.ttl` |
| `feedback__ebene` | Feedback & Bewertung – Ebene | 3 | FMT | `feedback.level` | [Seite](feedback__ebene.md) · `/vocabs/feedback__ebene.ttl` |
| `feedback__funktion` | Feedback & Bewertung – Funktion | 3 | FMT, Abbildung auf OEH (1) | `assessment.function` | [Seite](feedback__funktion.md) · `/vocabs/feedback__funktion.ttl` |
| `feedback__informationsgehalt` | Feedback & Bewertung – Informationsgehalt | 3 | FMT | `feedback.information` | [Seite](feedback__informationsgehalt.md) · `/vocabs/feedback__informationsgehalt.ttl` |
| `feedback__quelle` | Feedback & Bewertung – Quelle | 4 | FMT | `feedback.source` | [Seite](feedback__quelle.md) · `/vocabs/feedback__quelle.ttl` |
| `feedback__zeitpunkt` | Feedback & Bewertung – Zeitpunkt | 2 | FMT | `feedback.timing` | [Seite](feedback__zeitpunkt.md) · `/vocabs/feedback__zeitpunkt.ttl` |
| `funktionskette` | Funktionskette | 206 | FMT, Abbildung auf OEH (4) | – | [Seite](funktionskette.md) · `/vocabs/funktionskette.ttl` |
| `geraetearbeit` | Gerätearbeit der Lernenden | 3 | FMT | `requirements.learner_devices` | [Seite](geraetearbeit.md) · `/vocabs/geraetearbeit.ttl` |
| `grundlage` | Grundlage einer Regel oder Angabe | 6 | FMT | – | [Seite](grundlage.md) · `/vocabs/grundlage.ttl` |
| `hauptarbeitsform` | Hauptarbeitsform der Stunde | 13 | FMT | `lesson.main_activity` | [Seite](hauptarbeitsform.md) · `/vocabs/hauptarbeitsform.ttl` |
| `interaktion` | Interaktionsstruktur | 6 | FMT, Abbildung auf OEH (1) | `activity.grouping` | [Seite](interaktion.md) · `/vocabs/interaktion.ttl` |
| `kanal` | Kanal | 3 | FMT | `representation.channel` | [Seite](kanal.md) · `/vocabs/kanal.ttl` |
| `komplexitaet` | Komplexität des Inhalts | 3 | FMT | – | [Seite](komplexitaet.md) · `/vocabs/komplexitaet.ttl` |
| `kompositionsoperator` | Kompositionsoperator | 6 | FMT, Abbildung auf OEH (1) | – | [Seite](kompositionsoperator.md) · `/vocabs/kompositionsoperator.ttl` |
| `lernfunktion` | Lernfunktion | 8 | FMT, Abbildung auf OEH (10) | `method.function` | [Seite](lernfunktion.md) · `/vocabs/lernfunktion.ttl` |
| `lernzielniveau` | Lernzielniveaustufen (Bloom / Anderson & Krathwohl) | 6 | FMT | `objective.supported_process`, `objective.process` | [Seite](lernzielniveau.md) · `/vocabs/lernzielniveau.ttl` |
| `lernzustand` | Lernzustand | 12 | FMT | `learning_state.requires`, `learning_state.produces` | [Seite](lernzustand.md) · `/vocabs/lernzustand.ttl` |
| `methodenfamilie` | Methodenfamilie | 4 | FMT | `method.family` | [Seite](methodenfamilie.md) · `/vocabs/methodenfamilie.ttl` |
| `nachweisform` | Nachweisform | 4 | FMT | – | [Seite](nachweisform.md) · `/vocabs/nachweisform.ttl` |
| `planungsprofil` | Planungsprofil | 6 | FMT | – | [Seite](planungsprofil.md) · `/vocabs/planungsprofil.ttl` |
| `problem.structure` | Problemstruktur der Aufgabe | 8 | FMT | `problem.structure` | [Seite](problem.structure.md) · `/vocabs/problem.structure.ttl` |
| `quelltyp` | Art der Quelle | 4 | FMT | – | [Seite](quelltyp.md) · `/vocabs/quelltyp.ttl` |
| `raumbedarf` | Raumbedarf | 6 | FMT | `requirements.space` | [Seite](raumbedarf.md) · `/vocabs/raumbedarf.ttl` |
| `raumtyp` | Raumtyp | 12 | FMT | – | [Seite](raumtyp.md) · `/vocabs/raumtyp.ttl` |
| `raumzeit` | Raum-Zeit-Modus | 6 | FMT | – | [Seite](raumzeit.md) · `/vocabs/raumzeit.ttl` |
| `raumzeit__ort` | Raum-Zeit-Modus – Ort | 2 | FMT | `delivery.place` | [Seite](raumzeit__ort.md) · `/vocabs/raumzeit__ort.ttl` |
| `raumzeit__zeit` | Raum-Zeit-Modus – Zeit | 2 | FMT | `delivery.time` | [Seite](raumzeit__zeit.md) · `/vocabs/raumzeit__zeit.ttl` |
| `reichweite` | Reichweite | 5 | FMT, Abbildung auf OEH (5) | `method.granularity` | [Seite](reichweite.md) · `/vocabs/reichweite.ttl` |
| `repraesentation` | Repräsentationsmodus | 3 | FMT | `representation.form` | [Seite](repraesentation.md) · `/vocabs/repraesentation.ttl` |
| `schriftbedarf` | Schriftbedarf | 2 | FMT | `requirements.literacy` | [Seite](schriftbedarf.md) · `/vocabs/schriftbedarf.ttl` |
| `schrittklasse` | Art eines Eintrags im Ablauf | 5 | FMT | – | [Seite](schrittklasse.md) · `/vocabs/schrittklasse.ttl` |
| `sequenzlogik` | Sequenzlogik | 9 | FMT, Abbildung auf OEH (2) | – | [Seite](sequenzlogik.md) · `/vocabs/sequenzlogik.ttl` |
| `sequenzlogik__blockung` | Sequenzlogik – Blockung | 2 | FMT, Abbildung auf OEH (1) | `sequencing.blocking` | [Seite](sequenzlogik__blockung.md) · `/vocabs/sequenzlogik__blockung.ttl` |
| `sequenzlogik__reihenfolge` | Sequenzlogik – Reihenfolge | 2 | FMT | `sequencing.order` | [Seite](sequenzlogik__reihenfolge.md) · `/vocabs/sequenzlogik__reihenfolge.ttl` |
| `sequenzlogik__verteilung` | Sequenzlogik – Verteilung | 2 | FMT, Abbildung auf OEH (1) | `sequencing.spacing` | [Seite](sequenzlogik__verteilung.md) · `/vocabs/sequenzlogik__verteilung.ttl` |
| `situationssignal` | Situationssignal | 34 | FMT | `selection.occasion`, `selection.excluded_occasion`, `scenario.occasion` | [Seite](situationssignal.md) · `/vocabs/situationssignal.ttl` |
| `solution_path` | Vorgabe des Bearbeitungswegs | 3 | FMT | `task.solution_path` | [Seite](solution_path.md) · `/vocabs/solution_path.ttl` |
| `sozialform` | Sozialform der Hauptarbeit | 6 | FMT | `lesson.social_form` | [Seite](sozialform.md) · `/vocabs/sozialform.ttl` |
| `sprachniveau` | Sprachniveau | 6 | FMT | – | [Seite](sprachniveau.md) · `/vocabs/sprachniveau.ttl` |
| `steuerungsdimension` | Steuerungsdimension | 5 | FMT | `decision.authority` | [Seite](steuerungsdimension.md) · `/vocabs/steuerungsdimension.ttl` |
| `steuerungstraeger` | Steuerungsträger | 3 | FMT | – | [Seite](steuerungstraeger.md) · `/vocabs/steuerungstraeger.ttl` |
| `stundenfunktion` | Funktion der Stunde im Lernweg | 7 | FMT | `lesson.function` | [Seite](stundenfunktion.md) · `/vocabs/stundenfunktion.ttl` |
| `stundenprodukt` | Produkt der Stunde | 6 | FMT | `lesson.product` | [Seite](stundenprodukt.md) · `/vocabs/stundenprodukt.ttl` |
| `support_types` | Funktion einer konkreten Hilfe | 4 | FMT | `support.function` | [Seite](support_types.md) · `/vocabs/support_types.ttl` |
| `technikbedarf` | Technikbedarf | 4 | FMT | `requirements.technology` | [Seite](technikbedarf.md) · `/vocabs/technikbedarf.ttl` |
| `typisierung__action_levels` | Handlungsebene | 6 | FMT | `method.action_level` | [Seite](typisierung__action_levels.md) · `/vocabs/typisierung__action_levels.ttl` |
| `typisierung__instrument_classes` | Klasse eines didaktischen Planungsinstruments | 3 | FMT | `method.class` | [Seite](typisierung__instrument_classes.md) · `/vocabs/typisierung__instrument_classes.ttl` |
| `typisierung__instrument_purposes` | Einsatzzweck | 65 | FMT | `method.purpose` | [Seite](typisierung__instrument_purposes.md) · `/vocabs/typisierung__instrument_purposes.ttl` |
| `umsetzungsebene` | Umsetzungsebene einer Hilfe | 3 | FMT | – | [Seite](umsetzungsebene.md) · `/vocabs/umsetzungsebene.ttl` |
| `vorbereitungsaufwand` | Vorbereitungsaufwand einer Hilfe | 3 | FMT | – | [Seite](vorbereitungsaufwand.md) · `/vocabs/vorbereitungsaufwand.ttl` |
| `vorlauf` | Vorlauf vor der Stunde | 2 | FMT | `lesson.pre_phase` | [Seite](vorlauf.md) · `/vocabs/vorlauf.ttl` |
| `vorwissen` | Vorwissen | 3 | FMT | `learner.prior_knowledge` | [Seite](vorwissen.md) · `/vocabs/vorwissen.ttl` |
| `w-feld` | W-Fragen der Planung | 9 | FMT | – | [Seite](w-feld.md) · `/vocabs/w-feld.ttl` |
| `weltbezug` | Weltbezug | 4 | FMT | `world.reference` | [Seite](weltbezug.md) · `/vocabs/weltbezug.ttl` |
| `zielart` | Zielart | 12 | FMT | `objective.kind` | [Seite](zielart.md) · `/vocabs/zielart.ttl` |

## Entwürfe

Nicht in Gebrauch, nicht festgeschrieben. Quelle: `data/entwurf/materialvokabulare.json`; Abbilder unter `vokabulare/entwurf/`. Konzept: `docs/konzepte/materialanbindung/`.

| Kennung | Titel | Werte | Herkunft | genutzt von Facette | Seite · TTL |
|---|---|---:|---|---|---|
| `materialanforderung` | Anforderung an das Material | 8 | FMT | – | [Seite](materialanforderung.md) · `/vocabs/entwurf/materialanforderung.ttl` |
| `materialbedarf` | Materialbedarf einer Methode | 4 | FMT | – | [Seite](materialbedarf.md) · `/vocabs/entwurf/materialbedarf.ttl` |
| `materialfunktion` | Funktion des Materials im Lernschritt | 11 | FMT, Abbildung auf OEH (26) | – | [Seite](materialfunktion.md) · `/vocabs/entwurf/materialfunktion.ttl` |
| `materialherkunft` | Herkunft des Materials | 6 | FMT | – | [Seite](materialherkunft.md) · `/vocabs/entwurf/materialherkunft.ttl` |

## Ungenutzte Vokabulardateien

Diese Dateien unter `data/fmt4/vokabulare/` liegen im Datenkern, werden aber von keiner Facette genutzt und deshalb nicht als SKOS ausgeliefert:

- `accessibility_features.json`
- `actor_kinds.json`
- `adaptation_types.json`
- `angaben.json`
- `artifact_reach.json`
- `assessment_mandate.json`
- `assessment_reference.json`
- `authority_modes.json`
- `capabilities.json`
- `channels.json`
- `choice_holders.json`
- `condition_force.json`
- `decision_domains.json`
- `derivation_rules.json`
- `differentiation_dimensions.json`
- `duration_kinds.json`
- `education_sectors.json`
- `eingabevokabulare.json`
- `exposure_features.json`
- `feedback_focus.json`
- `feedback_information.json`
- `finding_results.json`
- `goal_determination.json`
- `goal_effect.json`
- `goal_profile_kinds.json`
- `granularity.json`
- `grouping_rules.json`
- `guidance_profile.json`
- `icap.json`
- `interaction_relations.json`
- `knowledge_reference.json`
- `learning_states.json`
- `legacy_learning_functions.json`
- `material_properties.json`
- `open_causes.json`
- `parallel_modes.json`
- `participation_mandate.json`
- `participation_modes.json`
- `plan_stages.json`
- `plan_status.json`
- `planungsinstrumente.json`
- `prior_knowledge_levels.json`
- `register.json`
- `representation_forms.json`
- `role_functions.json`
- `sequencing_patterns.json`
- `spatial_participation.json`
- `statement_status.json`
- `subgroup_status.json`
- `task_context.json`
- `temporal_participation.json`
- `variant_effects.json`
- `workflow_operators.json`
- `world_reference.json`

_Erzeugt mit `npm run build:vokabulare`; nicht von Hand ändern._
