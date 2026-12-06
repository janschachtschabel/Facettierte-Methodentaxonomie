/**
 * FMT 4.0 – Kanonisches Facettenregister.
 *
 * Jede fachliche Eigenschaft ist genau einmal definiert. IDs folgen den kanonischen Prädikaten von FMT 3
 * (z. B. `decision.authority`, `representation.form`); für Eigenschaften, die nur FMT 2.1 kannte, gelten
 * neue IDs im selben Stil. Werte bleiben die stabilen Codes aus data/vocab.json (2.1) bzw. den FMT-3-Vokabularen.
 *
 * Felder je Facette:
 *   id            stabile, global eindeutige ID
 *   label         deutsche Bezeichnung
 *   definition    was die Facette an einer Methode aussagt
 *   werttyp       code | bool | record
 *   vokabular     { quelle: 'vocab', schema, gruppe? } | { quelle: 'fmt3', datei } | null
 *   rolle         angebot (Methode ermöglicht) | bedingung (Methode verlangt) | hinweis
 *   kraft         hart (schließt aus) | weich (ordnet)
 *   matching      constraint | score | kontext | info  (Wirkung in der Zuordnung)
 *   legacy        { fmt21: { feld, gruppe?, eignung? } , fmt3: ['Fxx'] }
 *   anmerkung     Konstrukt- oder Migrationshinweis
 */

/** @type {Array<Record<string, any>>} */
export const FACETTEN = [
  // ── Didaktik ──────────────────────────────────────────────────────────────────────────────
  { id: 'method.approach', label: 'Didaktischer Ansatz', definition: 'Übergeordnete didaktische Herangehensweise, der die Methode zugehört.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'ansatz' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'ansatz' } }, anmerkung: 'Wert „kreativ“ meint Ansatzfamilie; die Eignung für Ideenfindung trägt problem-bezogen `task.structure`/Ideation-Gate.' },
  { id: 'method.function', label: 'Lernfunktion', definition: 'Funktion im Lernprozess, die die Methode erfüllen kann.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'lernfunktion' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'lernfunktion' }, fmt3: ['F47'] } },
  { id: 'engagement.icap', label: 'Engagementmodus (ICAP)', definition: 'Intendierter kognitiver Aktivitätsmodus der Lernenden.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'engagement' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'engagement' }, fmt3: ['F47'] } },
  { id: 'world.reference', label: 'Weltbezug', definition: 'Worauf sich die Lernhandlung richtet: Gegenstand, Selbst, andere, Gesellschaft.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'weltbezug' }, rolle: 'angebot', kraft: 'weich', matching: 'kontext', legacy: { fmt21: { feld: 'weltbezug' }, fmt3: ['F47'] } },
  { id: 'guidance.level', label: 'Anleitung', definition: 'Wie viel Unterstützung und Vorstrukturierung die Methode vorsieht (explizit, geleitet, offen).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'anleitung' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'anleitung' }, fmt3: ['F47'] }, anmerkung: 'Bewusst getrennt von `decision.authority`: Unterstützungsgrad ≠ Entscheidungsrecht.' },
  { id: 'decision.authority', label: 'Entscheidungsrecht je Bereich', definition: 'Wer in welchem Bereich (Organisation, Lernweg, Inhalt, Sozialform, Bewertung) entscheidet.', werttyp: 'record', vokabular: { quelle: 'vocab', schema: 'steuerungsdimension', traeger: 'steuerungstraeger' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'steuerung' }, fmt3: ['F17'] } },
  { id: 'method.granularity', label: 'Reichweite / Granularität', definition: 'Zeitliche Ebene, die die Methode beschreibt (r1 Interaktion … r5 Curriculum).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'reichweite' }, rolle: 'angebot', kraft: 'weich', matching: 'constraint', legacy: { fmt21: { feld: 'reichweite' }, fmt3: ['F46'] }, anmerkung: 'Abbildung auf FMT-3-Granularität: r1/r2 → activity, r3 → sequence, r4/r5 → programme.' },
  { id: 'method.specialized', label: 'Spezialisiert', definition: 'Methode ist an einen besonderen Anlass, ein Fach oder Format gebunden und gehört nicht in beliebige Szenarien.', werttyp: 'bool', vokabular: null, rolle: 'hinweis', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'spezialisiert' } } },
  { id: 'classification.oeh_planning_tool', label: 'OEH-Planungsinstrument', definition: 'Zuordnung zum OpenEduHub-Vokabular didacticPlanningTools (Crosswalk).', werttyp: 'code', vokabular: { quelle: 'crosswalk', datei: 'crosswalk/oeh-didacticPlanningTools.json' }, rolle: 'hinweis', kraft: 'weich', matching: 'info', legacy: { fmt21: { feld: 'kategorie' } } },

  // ── Organisation ──────────────────────────────────────────────────────────────────────────
  { id: 'activity.grouping', label: 'Interaktions- und Sozialform', definition: 'Arbeitsgruppierung der Lernenden mit ihrer Kooperations- bzw. Leitungsstruktur.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'interaktion' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'interaktion' }, fmt3: ['F18', 'F19'] }, zerlegung: { einzel: { sozialform: 'einzel' }, partner: { sozialform: 'partner' }, 'kleingruppe-unstrukturiert': { sozialform: 'kleingruppe', kooperation: 'unstrukturiert' }, 'kleingruppe-kooperativ': { sozialform: 'kleingruppe', kooperation: 'kooperativ' }, 'plenum-lehrergeleitet': { sozialform: 'plenum', leitung: 'lehrkraft' }, 'plenum-lernendengeleitet': { sozialform: 'plenum', leitung: 'lernende' } }, anmerkung: 'Jeder Wert ist in Sozialform, Kooperationsstruktur und Leitung zerlegt (`zerlegung`); die Engine kann jede Achse einzeln lesen.' },
  { id: 'cooperation.condition', label: 'Kernbedingung kooperativer Struktur', definition: 'Bedingung, die eine Gruppenarbeit kooperativ macht (z. B. individuelle Verantwortlichkeit) mit Mechanismus.', werttyp: 'record', vokabular: null, rolle: 'bedingung', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F20'] } },
  { id: 'teacher.role', label: 'Rolle der Lehrkraft', definition: 'Rolle, die die Lehrkraft in der Methode einnimmt.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'agentenrolle', gruppe: 'lehrkraftrolle' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'rolle', gruppe: 'lehrkraftrolle' }, fmt3: ['F16'] } },
  { id: 'ai.role', label: 'Rolle einer KI', definition: 'Rolle, die eine KI in der Methode übernimmt (oder keine).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'agentenrolle', gruppe: 'ki-rolle' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'rolle', gruppe: 'ki-rolle' } } },
  { id: 'representation.form', label: 'Darstellungsform', definition: 'Enaktive, ikonische oder symbolische Darstellung.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'repraesentation' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'repraesentation' }, fmt3: ['F24'] } },
  { id: 'delivery.place', label: 'Räumliche Teilnahme', definition: 'Präsenz oder Distanz.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'raumzeit', gruppe: 'ort' }, rolle: 'angebot', kraft: 'hart', matching: 'constraint', legacy: { fmt21: { feld: 'raumzeit', gruppe: 'ort' }, fmt3: ['F26'] } },
  { id: 'delivery.time', label: 'Zeitliche Teilnahme', definition: 'Synchron oder asynchron.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'raumzeit', gruppe: 'zeit' }, rolle: 'angebot', kraft: 'hart', matching: 'constraint', legacy: { fmt21: { feld: 'raumzeit', gruppe: 'zeit' }, fmt3: ['F27'] } },
  { id: 'support.function', label: 'Funktion einer Hilfe', definition: 'Welche Unterstützungsfunktion die Methode bereitstellt (z. B. Scaffold).', werttyp: 'code', vokabular: { quelle: 'fmt3', datei: 'support_types_3.0.json' }, rolle: 'angebot', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F21'] } },

  // ── Differenzierung ───────────────────────────────────────────────────────────────────────
  { id: 'differentiation.mode', label: 'Differenzierungsmodus', definition: 'Uniform, Makro- oder Mikroadaption.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'adaptivitaet', gruppe: 'differenzierung' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'adaptivitaet', gruppe: 'differenzierung' }, fmt3: ['F47'] } },
  { id: 'access.design', label: 'Zugangsgestaltung', definition: 'Universelle Zugänglichkeit nach UDL.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'adaptivitaet', gruppe: 'zugang' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'adaptivitaet', gruppe: 'zugang' } } },
  { id: 'differentiation.object', label: 'Differenzierungsgegenstand', definition: 'Was differenziert werden kann: Inhalt, Prozess, Produkt, Tempo.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'adaptivitaet', gruppe: 'diffgegenstand' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'adaptivitaet', gruppe: 'diffgegenstand' } } },

  // ── Aufgabe ───────────────────────────────────────────────────────────────────────────────
  { id: 'performance.action', label: 'Lernhandlung', definition: 'Beobachtbare Handlung, die die Methode den Lernenden abverlangt oder anbietet.', werttyp: 'code', vokabular: { quelle: 'fmt3', datei: 'actions_3.0.json' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt3: ['F03'] } },
  { id: 'task.knowledge_type', label: 'Wissensart', definition: 'Fakten, Konzepte, Prozeduren, metakognitives Wissen, Einstellungen, Psychomotorik.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'aufgabenstruktur', gruppe: 'wissensart' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'aufgabe', gruppe: 'wissensart' }, fmt3: ['F48'] } },
  { id: 'task.demand_level', label: 'Anforderungsbereich (AFB)', definition: 'KMK-Anforderungsbereich, den die Methode tragen kann.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'aufgabenstruktur', gruppe: 'anforderungsbereich' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'aufgabe', gruppe: 'anforderungsbereich' } } },
  { id: 'task.structure', label: 'Problemstruktur', definition: 'Wohlstrukturierte oder schlecht strukturierte Aufgaben.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'aufgabenstruktur', gruppe: 'problemstruktur' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'aufgabe', gruppe: 'problemstruktur' } }, anmerkung: 'Feinere Problemstruktur (investigativ, diagnostisch, Design, Ideation, Entscheidung) ist Szenario-Facette `problem.structure`, siehe szenario_facetten.' },
  { id: 'task.context', label: 'Aufgabenkontext', definition: 'Abstrakt, Fall, Simulation, authentisch.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'aufgabenstruktur', gruppe: 'aufgabenkontext' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'aufgabe', gruppe: 'aufgabenkontext' } } },
  { id: 'task.solution_path', label: 'Vorgabe des Bearbeitungswegs', definition: 'Ob der Lösungsweg vorgegeben, wählbar oder offen ist.', werttyp: 'code', vokabular: { quelle: 'fmt3', datei: 'solution_path_3.0.json' }, rolle: 'angebot', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F10'] } },
  { id: 'task.reference_practice', label: 'Aufgabenrahmen und Bezugspraktik', definition: 'Authentische Praxis, auf die sich die Aufgabe bezieht, mit relevanten Abweichungen.', werttyp: 'record', vokabular: null, rolle: 'angebot', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F49'] } },
  { id: 'objective.supported_process', label: 'Tragbarer kognitiver Prozess (Bloom)', definition: 'Kognitive Prozesse (Bloom revidiert), die die Methode tragen kann. Keine Niveauangabe der Methode, sondern ihr Spielraum.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'lernzielniveau' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'lernzielniveau' } }, anmerkung: 'Lernzielniveaus gehören an Lernziele; an der Methode bedeutet der Wert „kann diesen Prozess tragen“. Abgeleitet: maximales Anspruchsband in `kennzahlen.anspruchsband_max`.' },

  // ── Sequenz und Lernzustände ──────────────────────────────────────────────────────────────
  { id: 'sequencing.order', label: 'Reihenfolge Instruktion/Problem', definition: 'Instruktion vor Problem oder Problem vor Instruktion.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'sequenzlogik', gruppe: 'reihenfolge' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'sequenz', gruppe: 'reihenfolge' }, fmt3: ['F47'] } },
  { id: 'sequencing.blocking', label: 'Blockung', definition: 'Geblockt oder verschachtelt üben.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'sequenzlogik', gruppe: 'blockung' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'sequenz', gruppe: 'blockung' } } },
  { id: 'sequencing.spacing', label: 'Verteilung', definition: 'Massiert oder verteilt üben.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'sequenzlogik', gruppe: 'verteilung' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'sequenz', gruppe: 'verteilung' } } },
  { id: 'learning_state.requires', label: 'Vorausgesetzter Lernzustand', definition: 'Lernzustand, der vor der Methode erreicht sein muss.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'lernzustand' }, rolle: 'bedingung', kraft: 'hart', matching: 'constraint', legacy: { fmt21: { feld: 'vorbedingung' }, fmt3: ['F47'] }, anmerkung: 'Grundlage der Ablaufkomposition; darf bei keiner Migration verloren gehen.' },
  { id: 'learning_state.produces', label: 'Erzeugter Lernzustand', definition: 'Lernzustand, den die Methode herstellt.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'lernzustand' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'nachbedingung' }, fmt3: ['F47'] } },

  // ── Feedback und Nachweis ─────────────────────────────────────────────────────────────────
  { id: 'feedback.source', label: 'Feedbackquelle', definition: 'Wer Rückmeldung gibt: Lehrkraft, Peer, Selbstkontrolle, System.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'feedback', gruppe: 'quelle' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'feedback', gruppe: 'quelle' } } },
  { id: 'feedback.timing', label: 'Feedbackzeitpunkt', definition: 'Unmittelbar oder verzögert.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'feedback', gruppe: 'zeitpunkt' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'feedback', gruppe: 'zeitpunkt' } } },
  { id: 'feedback.level', label: 'Feedbackebene', definition: 'Aufgaben-, Prozess- oder Selbstregulationsebene.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'feedback', gruppe: 'ebene' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'feedback', gruppe: 'ebene' } } },
  { id: 'feedback.information', label: 'Informationsgehalt', definition: 'Knowledge of Result, Correct Response oder elaboriert.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'feedback', gruppe: 'informationsgehalt' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'feedback', gruppe: 'informationsgehalt' } } },
  { id: 'assessment.function', label: 'Funktion der Beurteilung', definition: 'Formativ, summativ, diagnostisch.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'feedback', gruppe: 'funktion' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'feedback', gruppe: 'funktion' } } },
  { id: 'assessment.norm', label: 'Bezugsnorm', definition: 'Kriteriale, individuelle oder soziale Bezugsnorm.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'feedback', gruppe: 'bezugsnorm' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'feedback', gruppe: 'bezugsnorm' } } },
  { id: 'feedback.participants', label: 'Quelle, Empfänger und Bezug der Rückmeldung', definition: 'Strukturierte Rückmeldebeziehung (wer an wen worüber).', werttyp: 'record', vokabular: null, rolle: 'angebot', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F31'] } },
  { id: 'feedback.follow_up', label: 'Geplante Nutzung der Rückmeldung', definition: 'Wie die Rückmeldung weiterverwendet wird.', werttyp: 'record', vokabular: null, rolle: 'angebot', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F33'] } },
  { id: 'workflow.repetition', label: 'Wiederholung und Termine', definition: 'Mindestzahl der Termine und Abstand von Wiederholungen; der aktive 2.1-Wert steht in ausfuehrung.termine_min.', werttyp: 'record', vokabular: null, rolle: 'hinweis', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F39'] } },
  { id: 'evidence.method', label: 'Art der Erhebung', definition: 'Wie Lernstand oder Leistung sichtbar wird (z. B. Antwort, Produkt, Beobachtung).', werttyp: 'code', vokabular: { quelle: 'fmt3', datei: 'evidence_methods_3.0.json' }, rolle: 'angebot', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F30'] } },

  // ── Fach und Zielgruppe ───────────────────────────────────────────────────────────────────
  { id: 'subject.area', label: 'Fachbereich', definition: 'Fächergruppe, in der die Methode typisch ist (Eignung `not_recommended` = ungeeignet).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'fachbereich' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'fachbereich', ungeeignet: 'fachbereichUngeeignet' }, fmt3: ['F52'] } },
  { id: 'subject.discipline', label: 'Schulfach (OEH)', definition: 'Bindung an OpenEduHub-Schulfächer innerhalb der Fachbereiche.', werttyp: 'code', vokabular: { quelle: 'crosswalk', datei: 'crosswalk/oeh-faecher.json' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'faecher' } } },
  { id: 'education.sector', label: 'Bildungsstufe', definition: 'Eignung für Bildungsstufen; `not_recommended` = für diese Stufe ungeeignet (mit Begründung).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'bildungsstufe' }, rolle: 'hinweis', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'ungeeignetBeiStufe', eignung: 'not_recommended', grund: 'stufe' }, fmt3: ['F51'] } },
  { id: 'learner.prior_knowledge', label: 'Vorwissen', definition: 'Eignung nach Vorwissen; `not_recommended` = bei diesem Vorwissen ungeeignet.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'vorwissen' }, rolle: 'hinweis', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'ungeeignetBeiVorwissen', eignung: 'not_recommended', grund: 'vorwissen' } } },

  // ── Anforderungen (Machbarkeit) ───────────────────────────────────────────────────────────
  { id: 'requirements.literacy', label: 'Schriftbedarf', definition: 'Ob Lernende lesen bzw. schreiben müssen.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'schriftbedarf' }, rolle: 'bedingung', kraft: 'hart', matching: 'constraint', legacy: { fmt21: { feld: 'schriftbedarf' }, fmt3: ['F15'] } },
  { id: 'requirements.space', label: 'Raumbedarf', definition: 'Raumeigenschaften, die die Methode verlangt.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'raumbedarf' }, rolle: 'bedingung', kraft: 'hart', matching: 'constraint', legacy: { fmt21: { feld: 'raumbedarf' }, fmt3: ['F40'] } },
  { id: 'requirements.equipment', label: 'Fachausstattung', definition: 'Art der benötigten Fachausstattung.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'fachausstattungart' }, rolle: 'bedingung', kraft: 'hart', matching: 'constraint', legacy: { fmt21: { feld: 'fachausstattungArt' } } },
  { id: 'requirements.technology', label: 'Technikbedarf', definition: 'Benötigte Technik (keine, Projektion, geteilte, je Person).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'technikbedarf' }, rolle: 'bedingung', kraft: 'hart', matching: 'constraint', legacy: { fmt21: { feld: 'technik' }, fmt3: ['F40', 'F41'] } },
  { id: 'requirements.internet', label: 'Internet nötig', definition: 'Ob die Methode Internet voraussetzt.', werttyp: 'bool', vokabular: null, rolle: 'bedingung', kraft: 'hart', matching: 'constraint', legacy: { fmt21: { feld: 'internet' }, fmt3: ['F40'] } },
  { id: 'requirements.ai', label: 'KI nötig', definition: 'Ob die Methode KI-Nutzung voraussetzt.', werttyp: 'bool', vokabular: null, rolle: 'bedingung', kraft: 'hart', matching: 'constraint', legacy: { fmt21: { feld: 'ki' }, fmt3: ['F44'] } }
];

/** Felder der Ausführung (Zahlen) – kein Aussage-, sondern ein Strukturblock. */
export const AUSFUEHRUNG = {
  dauerMin: ['dauer', 'min'], dauerMax: ['dauer', 'max'],
  gruppeMin: ['gruppe', 'min'], gruppeMax: ['gruppe', 'max'],
  teamMin: ['team', 'min'], teamMax: ['team', 'max'],
  vorbereitungMin: ['vorbereitung_min'], termineMin: ['termine_min']
};

/** Beschreibende Felder (Prosa) → beschreibung.* */
export const BESCHREIBUNG = {
  kurzbeschreibung: 'kurz', problem: 'problem', durchfuehrung: 'durchfuehrung', material: 'material', variante: 'varianten',
  hinweis: 'hinweis', qualitaetsrisiko: 'qualitaetsrisiken', raumhinweis: 'raumhinweis', betreuungshinweis: 'betreuungshinweis'
};

/** 2.1-Felder, die bewusst nicht übernommen werden (Streichliste mit Begründung). */
export const STREICHLISTE = {
  dqr: 'Konstruktfehler: DQR/EQR beschreibt Qualifikationen, nicht Methoden. Ø 6,6 von 8 Stufen je Methode, 86 Methoden mit allen 8 Stufen – keine Trennschärfe. DQR wirkt in FMT 4.0 nur noch als Kontext einer Anfrage (explizite Nennung) oder als Kompetenzbezug eines Lernziels.'
};

/** Pflichtfelder des 2.1-Bausteinschemas (build-artefacts.ts): werden in der Projektion auch leer ausgegeben. */
export const PFLICHT_21 = ['vorbedingung', 'nachbedingung', 'kernkomponente'];

/** FMT-3-Merkmal → 4.0-Facette für neue (nicht aus 2.1 abgeleitete) Aussagen. */
export const FMT3_NEU = {
  F03: 'performance.action', F10: 'task.solution_path', F17: 'decision.authority', F20: 'cooperation.condition',
  F21: 'support.function', F30: 'evidence.method', F31: 'feedback.participants', F33: 'feedback.follow_up',
  F39: 'workflow.repetition', F49: 'task.reference_practice', F51: 'education.sector', F52: 'subject.area'
};
/** Diese FMT-3-Merkmale formulieren eine 2.1-Eigenschaft anders (positiv statt negativ, Freitext statt Code) → immer Vorschlag. */
export const FMT3_IMMER_VORSCHLAG = new Set(['F51', 'F52']);

/** FMT-3-Merkmal → 4.0-Facette für aus 2.1 abgeleitete Aussagen (Herkunftsnachweis). */
export const FMT3_ABGELEITET = {
  F14: 'ausfuehrung.gruppe', F15: 'requirements.literacy', F17: 'decision.authority', F18: 'activity.grouping', F19: 'activity.grouping',
  F24: 'representation.form', F26: 'delivery.place', F27: 'delivery.time', F37: 'ausfuehrung.dauer', F39: 'ausfuehrung.termine_min',
  F40: 'requirements.space', F41: 'requirements.technology', F44: 'requirements.ai', F46: 'method.granularity', F47: 'legacy', F48: 'task.knowledge_type'
};

/** Szenario- und Lernziel-Facetten (Erkennung): nicht an Methoden gespeichert, aber im Register definiert. */
export const SZENARIO_FACETTEN = [
  { id: 'scenario.sector', label: 'Bildungsstufe der Anfrage', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'bildungsstufe' }, anmerkung: 'Erweiterung um `elementar` vorgesehen (Elementarbereich); erst mit Methoden- und Engine-Unterstützung aktiv.' },
  { id: 'scenario.subject_area', label: 'Fachbereich der Anfrage', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'fachbereich' } },
  { id: 'scenario.duration_minutes', label: 'Zeitbudget', werttyp: 'zahl', anmerkung: 'Mehrfachangaben wie „2 × 45 Minuten“ werden multipliziert.' },
  { id: 'objective.kind', label: 'Zielart', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'zielart' }, anmerkung: 'Steuert die Ablaufwahl; Mehrfachziele über `begleitziel`.' },
  { id: 'objective.process', label: 'Kognitiver Prozess des Lernziels (Bloom)', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'lernzielniveau' } },
  { id: 'problem.structure', label: 'Problemstruktur der Aufgabe', werttyp: 'code', vokabular: { quelle: 'fmt4', werte: ['well_defined', 'investigative', 'diagnostic', 'ill_defined', 'design', 'ideation', 'decision', 'argumentative'] }, anmerkung: 'Trennt untersuchendes Problemlösen von Ideenfindung (Ideation-Gate).' },
  { id: 'context.qualification_level', label: 'Qualifikationsniveau (DQR/EQR)', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'dqr' }, anmerkung: 'Nur aus expliziter Nennung oder verifiziertem Abschluss, nie aus der Bildungsstufe.' }
];
