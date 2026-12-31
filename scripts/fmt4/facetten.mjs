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
 *   vokabular     { quelle: 'vocab', schema, gruppe? } | { quelle: 'datei', datei, vokabular? } (Datei unter data/fmt4/vokabulare) | null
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
  { id: 'method.granularity', label: 'Reichweite / Granularität', definition: 'Zeitliche Ebene, die die Methode beschreibt (r1 Interaktion … r5 Curriculum).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'reichweite' }, rolle: 'angebot', kraft: 'weich', matching: 'constraint', legacy: { fmt21: { feld: 'reichweite' }, fmt3: ['F46'] }, anmerkung: 'Abbildung auf die Bausteinebene: r1/r2 → activity, r3 → sequence, r4/r5 → programme.' },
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
  { id: 'support.function', label: 'Funktion einer Hilfe', definition: 'Welche Unterstützungsfunktion die Methode bereitstellt (z. B. Scaffold).', werttyp: 'code', vokabular: { quelle: 'datei', datei: 'support_types.json' }, rolle: 'angebot', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F21'] } },

  // ── Differenzierung ───────────────────────────────────────────────────────────────────────
  { id: 'differentiation.mode', label: 'Differenzierungsmodus', definition: 'Uniform, Makro- oder Mikroadaption.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'adaptivitaet', gruppe: 'differenzierung' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'adaptivitaet', gruppe: 'differenzierung' }, fmt3: ['F47'] } },
  { id: 'access.design', label: 'Zugangsgestaltung', definition: 'Universelle Zugänglichkeit nach UDL.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'adaptivitaet', gruppe: 'zugang' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'adaptivitaet', gruppe: 'zugang' } } },
  { id: 'differentiation.object', label: 'Differenzierungsgegenstand', definition: 'Was differenziert werden kann: Inhalt, Prozess, Produkt, Tempo.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'adaptivitaet', gruppe: 'diffgegenstand' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'adaptivitaet', gruppe: 'diffgegenstand' } } },

  // ── Aufgabe ───────────────────────────────────────────────────────────────────────────────
  { id: 'performance.action', label: 'Lernhandlung', definition: 'Beobachtbare Handlung, die die Methode den Lernenden abverlangt oder anbietet.', werttyp: 'code', vokabular: { quelle: 'datei', datei: 'actions.json' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt3: ['F03'] } },
  { id: 'task.knowledge_type', label: 'Wissensart', definition: 'Fakten, Konzepte, Prozeduren, metakognitives Wissen, Einstellungen, Psychomotorik.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'aufgabenstruktur', gruppe: 'wissensart' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'aufgabe', gruppe: 'wissensart' }, fmt3: ['F48'] } },
  { id: 'task.demand_level', label: 'Anforderungsbereich (AFB)', definition: 'KMK-Anforderungsbereich, den die Methode tragen kann.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'aufgabenstruktur', gruppe: 'anforderungsbereich' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'aufgabe', gruppe: 'anforderungsbereich' } } },
  { id: 'task.structure', label: 'Problemstruktur', definition: 'Wohlstrukturierte oder schlecht strukturierte Aufgaben.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'aufgabenstruktur', gruppe: 'problemstruktur' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'aufgabe', gruppe: 'problemstruktur' } }, anmerkung: 'Feinere Problemstruktur (investigativ, diagnostisch, Design, Ideation, Entscheidung) ist Szenario-Facette `problem.structure`, siehe szenario_facetten.' },
  { id: 'task.context', label: 'Aufgabenkontext', definition: 'Abstrakt, Fall, Simulation, authentisch.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'aufgabenstruktur', gruppe: 'aufgabenkontext' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'aufgabe', gruppe: 'aufgabenkontext' } } },
  { id: 'task.solution_path', label: 'Vorgabe des Bearbeitungswegs', definition: 'Ob der Lösungsweg vorgegeben, wählbar oder offen ist.', werttyp: 'code', vokabular: { quelle: 'datei', datei: 'solution_path.json' }, rolle: 'angebot', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F10'] } },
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
  { id: 'workflow.repetition', label: 'Wiederholung und Termine', definition: 'Mindestzahl der Termine und Abstand von Wiederholungen; der aktive Wert steht in ausfuehrung.termine_min.', werttyp: 'record', vokabular: null, rolle: 'hinweis', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F39'] } },
  { id: 'evidence.method', label: 'Art der Erhebung', definition: 'Wie Lernstand oder Leistung sichtbar wird (z. B. Antwort, Produkt, Beobachtung).', werttyp: 'code', vokabular: { quelle: 'datei', datei: 'evidence_methods.json' }, rolle: 'angebot', kraft: 'weich', matching: 'info', legacy: { fmt3: ['F30'] } },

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
  { id: 'requirements.ai', label: 'KI nötig', definition: 'Ob die Methode KI-Nutzung voraussetzt.', werttyp: 'bool', vokabular: null, rolle: 'bedingung', kraft: 'hart', matching: 'constraint', legacy: { fmt21: { feld: 'ki' }, fmt3: ['F44'] } },

  // ── Regelwissen (FMT 4.1): bis 4.0 E8 als Methodenkennungen in zuordnung.ts ───────────────
  { id: 'sequencing.position', label: 'Einsatzposition', definition: 'Einzige Stelle im Ablauf, an der die Methode passt (nur Eröffnung, nur Abschluss).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'einsatzposition' }, rolle: 'bedingung', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'einsatzposition' } } },
  { id: 'participation.exposure', label: 'Öffentliche Exposition', definition: 'Was Lernende in der Methode vor der Gruppe offenlegen (z. B. eine sichtbare Position).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'exposition' }, rolle: 'bedingung', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'exposition' }, fmt3: ['F11'] }, anmerkung: 'Gegenstück im Szenario: Situationssignale `sensibel`, `gefahrstoff`, `maschinensicherheit` (Grenze der Offenlegung).' },
  { id: 'method.family', label: 'Methodenfamilie', definition: 'Familie von Methoden mit derselben Leistung; höchstens eine je Einheit.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'methodenfamilie' }, rolle: 'hinweis', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'familie' } } },
  { id: 'selection.occasion', label: 'Anlass', definition: 'Situationssignal, das die Anfrage zeigen muss, damit die Methode ohne Malus in Frage kommt (z. B. Theater, Debatte, Programmieren).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'situationssignal' }, rolle: 'bedingung', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'anlass' } }, anmerkung: 'Verfeinert `method.specialized`: benennt, welcher Anlass die Methode trägt.' },
  { id: 'selection.excluded_occasion', label: 'Unpassender Anlass', definition: 'Situationssignal, bei dem die Methode nicht passt (z. B. Gefahrstoffe ohne Schutz, Programmieren im Rechnerraum).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'situationssignal' }, rolle: 'hinweis', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'anlassUnpassend' } } },
  { id: 'representation.channel', label: 'Kanal', definition: 'Kanal, über den die Methode Information überwiegend zugänglich macht; keine Lernstilannahme.', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'kanal' }, rolle: 'angebot', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'kanal' }, fmt3: ['F25'] } },
  { id: 'education.grade_min', label: 'Mindestklasse', definition: 'Niedrigste Klassenstufe, für die die Methode passt; ohne genannte Klasse gilt die höchste Klasse der Bildungsstufe.', werttyp: 'zahl', vokabular: null, rolle: 'hinweis', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'mindestKlasse' } } },
  { id: 'education.school_oriented', label: 'Schulgeprägt', definition: 'Methode ist auf die Schule zugeschnitten und verliert in Hochschule und Erwachsenenbildung.', werttyp: 'bool', vokabular: null, rolle: 'hinweis', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'schulgepraegt' } } },
  { id: 'requirements.learner_devices', label: 'Gerätearbeit der Lernenden', definition: 'Lernende arbeiten selbst an Geräten (Rechner, Medienproduktion, Online-Werkzeug).', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'geraetearbeit' }, rolle: 'bedingung', kraft: 'weich', matching: 'score', legacy: { fmt21: { feld: 'geraetearbeit' } } },

  // ── Typisierung (FMT 3.2.9, in 4.1 übernommen als Vorschlag; wirkt noch nicht) ────────────
  { id: 'method.class', label: 'Klasse des Planungsinstruments', definition: 'Methode und Technik, Ablaufgerüst (Format mit Plätzen) oder ausgearbeiteter Plan.', werttyp: 'code', vokabular: { quelle: 'datei', datei: 'planungsinstrumente.json', vokabular: 'instrument_classes' }, rolle: 'hinweis', kraft: 'weich', matching: 'info', legacy: {}, anmerkung: 'Grundlage für den Elementtyp „Format“ (Soll-Modell 4.x); 43 Einträge als Ablaufgerüst typisiert.' },
  { id: 'method.purpose', label: 'Einsatzzweck', definition: 'Wofür die Methode im Unterricht eingesetzt wird (1–3 Zwecke, der erste ist der Hauptzweck).', werttyp: 'code', vokabular: { quelle: 'datei', datei: 'planungsinstrumente.json', vokabular: 'instrument_purposes' }, rolle: 'hinweis', kraft: 'weich', matching: 'info', legacy: {} },
  { id: 'method.action_level', label: 'Handlungsebene', definition: 'Zeitliche Ebene, auf der die Methode handelt (Aufgabe, Phase, Stunde, Block, Einheit, Modul).', werttyp: 'code', vokabular: { quelle: 'datei', datei: 'planungsinstrumente.json', vokabular: 'action_levels' }, rolle: 'hinweis', kraft: 'weich', matching: 'info', legacy: {}, anmerkung: 'Soll die Größe tragen, die `method.granularity` heute mit dem Typ vermischt.' }
];

/**
 * Ordnung jeder Methodenfacette (FMT 4.1): W-Felder (data/vocab.json wfelder) und Aussageart (bauweise, beitrag, bedarf,
 * eignung, einordnung). Die W-Felder sind Sichten; eine Facette darf mehrere berühren.
 */
export const ORDNUNG = {
  'method.approach': [['methode'], 'einordnung'], 'method.function': [['lernziele', 'methode'], 'bauweise'],
  'engagement.icap': [['methode'], 'bauweise'], 'world.reference': [['methode', 'lerninhalte'], 'bauweise'],
  'guidance.level': [['methode', 'lernbegleitung'], 'bauweise'], 'decision.authority': [['methode', 'lernbegleitung'], 'bauweise'],
  'method.granularity': [['zeit', 'methode'], 'einordnung'], 'method.specialized': [['methode'], 'einordnung'],
  'classification.oeh_planning_tool': [['methode'], 'einordnung'], 'activity.grouping': [['methode', 'lernbegleitung'], 'bauweise'],
  'cooperation.condition': [['methode', 'lernbegleitung'], 'bauweise'], 'teacher.role': [['lernbegleitung', 'methode'], 'bauweise'],
  'ai.role': [['lernbegleitung', 'medien'], 'bauweise'], 'representation.form': [['methode', 'medien'], 'bauweise'],
  'delivery.place': [['lernumgebung'], 'bauweise'], 'delivery.time': [['zeit'], 'bauweise'],
  'support.function': [['lernbegleitung'], 'bauweise'], 'differentiation.mode': [['methode', 'lernende'], 'bauweise'],
  'access.design': [['methode', 'lernende'], 'bauweise'], 'differentiation.object': [['methode', 'lernende'], 'bauweise'],
  'performance.action': [['methode', 'lernziele'], 'bauweise'], 'task.knowledge_type': [['lernziele', 'lerninhalte'], 'bauweise'],
  'task.demand_level': [['lernziele'], 'bauweise'], 'task.structure': [['lerninhalte'], 'bauweise'],
  'task.context': [['lerninhalte'], 'bauweise'], 'task.solution_path': [['methode'], 'bauweise'],
  'task.reference_practice': [['lerninhalte'], 'bauweise'], 'objective.supported_process': [['lernziele'], 'beitrag'],
  'sequencing.order': [['methode', 'zeit'], 'bauweise'], 'sequencing.blocking': [['methode', 'zeit'], 'bauweise'],
  'sequencing.spacing': [['methode', 'zeit'], 'bauweise'], 'learning_state.requires': [['lernende'], 'bedarf'],
  'learning_state.produces': [['lernziele'], 'beitrag'], 'feedback.source': [['ueberpruefung'], 'bauweise'],
  'feedback.timing': [['ueberpruefung'], 'bauweise'], 'feedback.level': [['ueberpruefung'], 'bauweise'],
  'feedback.information': [['ueberpruefung'], 'bauweise'], 'assessment.function': [['ueberpruefung'], 'bauweise'],
  'assessment.norm': [['ueberpruefung'], 'bauweise'], 'feedback.participants': [['ueberpruefung'], 'bauweise'],
  'feedback.follow_up': [['ueberpruefung'], 'bauweise'], 'workflow.repetition': [['zeit'], 'bedarf'],
  'evidence.method': [['ueberpruefung'], 'bauweise'], 'subject.area': [['lerninhalte'], 'einordnung'],
  'subject.discipline': [['lerninhalte'], 'einordnung'], 'education.sector': [['lernende'], 'eignung'],
  'learner.prior_knowledge': [['lernende'], 'eignung'], 'requirements.literacy': [['lernende'], 'bedarf'],
  'requirements.space': [['lernumgebung'], 'bedarf'], 'requirements.equipment': [['lernumgebung'], 'bedarf'],
  'requirements.technology': [['medien'], 'bedarf'], 'requirements.internet': [['medien'], 'bedarf'],
  'requirements.ai': [['medien'], 'bedarf'], 'sequencing.position': [['zeit', 'methode'], 'bedarf'],
  'participation.exposure': [['lernende', 'methode'], 'bauweise'], 'method.family': [['methode'], 'einordnung'],
  'selection.occasion': [['lerninhalte'], 'bedarf'], 'selection.excluded_occasion': [['lerninhalte', 'lernumgebung'], 'eignung'],
  'representation.channel': [['medien', 'lernende'], 'bauweise'], 'education.grade_min': [['lernende'], 'eignung'],
  'education.school_oriented': [['lernende'], 'eignung'], 'requirements.learner_devices': [['medien'], 'bedarf'],
  'method.class': [['methode'], 'einordnung'], 'method.purpose': [['methode'], 'einordnung'], 'method.action_level': [['zeit'], 'einordnung']
};

/**
 * Pflege der Methodenfacetten (Literaturprüfung 11.12.2026, Nachtrag Abschnitt 2): jede Eigenschaft wird genau einmal
 * gepflegt. Facetten, die in Deutschland gebräuchlich oder außen anschlussfähig sind, bleiben in Export und Anzeige,
 * werden aber gegen die führende Facette geprüft (Konsistenzregel K7) statt frei gepflegt.
 *  gepflegt        frei gepflegt
 *  abgeleitet      folgt der führenden Facette (`aus`); Abweichungen sind Ausnahmen, die K7 meldet
 *  zusammengelegt  gehört inhaltlich zur Facette `in`; bleibt als Feld, bis der Planer umgestellt ist
 *  kennzeichen     an zu wenigen Methoden für eine eigene Facette; als Kennzeichen gezeigt
 * Feedbackquelle und „KI nötig“ bleiben gepflegt: die Daten tragen keine vollständige Ableitung (Messung 11.12.2026).
 * Keine Facette entfällt: Vorwissen trägt drei belegte Ausschlüsse (Expertise-Reversal) und bleibt als Kennzeichen.
 */
export const PFLEGE = {
  'method.granularity': { pflege: 'abgeleitet', aus: 'method.action_level', regel: 'Reichweite folgt der Handlungsebene (Aufgabe r1, Phase r1–r2, Stunde und Block r2–r3, Einheit r3–r4, Modul r4–r5).' },
  'task.demand_level': { pflege: 'abgeleitet', aus: 'objective.supported_process', regel: 'Anforderungsbereich folgt der Bloom-Stufe (erinnern → AFB I, verstehen/anwenden → AFB II, analysieren/bewerten/erschaffen → AFB III); sichtbar, weil KMK-Standard.' },
  'feedback.source': { pflege: 'gepflegt', regel: 'Bleibt gepflegt: die Feedbackbeziehung steht nur an 136 Methoden. Wo sie steht, muss ihre Quelle unter den Feedbackquellen sein (Hinweis K7).' },
  'requirements.ai': { pflege: 'gepflegt', regel: 'Bleibt gepflegt: KI-Rollen beschreiben auch freiwillige KI-Nutzung. KI nötig verlangt eine KI-Rolle (K7).' },
  'method.approach': { pflege: 'abgeleitet', aus: 'ansatzregister', regel: 'Katalogbereich für die Navigation; das Ansatzregister führt.' },
  'sequencing.position': { pflege: 'zusammengelegt', in: 'method.purpose', regel: 'Nur Einstieg oder Abschluss ist eine Einschränkung des Zwecks.' },
  'task.context': { pflege: 'zusammengelegt', in: 'task.reference_practice', regel: 'Kontextart steht in der Bezugspraxis (kind); Widersprüche authentisch/simuliert bereinigt.' },
  'requirements.equipment': { pflege: 'zusammengelegt', in: 'requirements.space', regel: 'Ausstattungsart ist Unterwert von Fachausstattung.' },
  'requirements.learner_devices': { pflege: 'zusammengelegt', in: 'requirements.technology', regel: 'Gerätearbeit ist ein Sonderfall des Technikbedarfs.' },
  'workflow.repetition': { pflege: 'zusammengelegt', in: 'ausfuehrung.termine_min', regel: 'Wiederholung steht als Zahl der Termine in der Ausführung.' },
  'education.grade_min': { pflege: 'zusammengelegt', in: 'education.sector', regel: 'Mindestklasse ist eine Feinangabe zur Bildungsstufe.' },
  'education.school_oriented': { pflege: 'zusammengelegt', in: 'education.sector', regel: 'Schulgeprägt ist eine Feinangabe zur Bildungsstufe.' },
  'representation.channel': { pflege: 'kennzeichen', regel: 'Kennzeichen „überwiegend auditiv“ für den Zugang.' },
  'participation.exposure': { pflege: 'kennzeichen', regel: 'Kennzeichen „Lernende positionieren sich sichtbar“.' },
  'access.design': { pflege: 'kennzeichen', regel: 'Kennzeichen „UDL-gestaltet“.' },
  'learner.prior_knowledge': { pflege: 'kennzeichen', regel: 'Belegter Ausschluss bei geringem oder hohem Vorwissen; sonst regelt die Kombination aus Anleitung und Vorwissen.' }
};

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
export const SUCHKERN_NEU = {
  F03: 'performance.action', F10: 'task.solution_path', F17: 'decision.authority', F20: 'cooperation.condition',
  F21: 'support.function', F30: 'evidence.method', F31: 'feedback.participants', F33: 'feedback.follow_up',
  F39: 'workflow.repetition', F49: 'task.reference_practice', F51: 'education.sector', F52: 'subject.area'
};
/** Diese FMT-3-Merkmale formulieren eine 2.1-Eigenschaft anders (positiv statt negativ, Freitext statt Code) → immer Vorschlag. */
export const SUCHKERN_IMMER_VORSCHLAG = new Set(['F51', 'F52']);

/** FMT-3-Merkmal → 4.0-Facette für aus 2.1 abgeleitete Aussagen (Herkunftsnachweis). */
export const SUCHKERN_ABGELEITET = {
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
  { id: 'context.qualification_level', label: 'Qualifikationsniveau (DQR/EQR)', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'dqr' }, anmerkung: 'Nur aus expliziter Nennung oder verifiziertem Abschluss, nie aus der Bildungsstufe.' },
  { id: 'scenario.occasion', label: 'Situationssignal', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'situationssignal' }, anmerkung: 'FMT 4.1: aus Text und Feldern gelesen (sensibles Thema, Gefahrstoffe, Hörbeeinträchtigung, kein Rechner, Debatte …); Gegenstück zu `selection.occasion`, `participation.exposure`, `representation.channel`, `requirements.learner_devices`.' },
  { id: 'scenario.grade', label: 'Klassenstufe', werttyp: 'zahl', anmerkung: 'FMT 4.1: aus den Signalen klasse-1, klasse-2, klasse-5-6; sonst die höchste Klasse der Bildungsstufe. Gegenstück zu `education.grade_min`.' },
  { id: 'lesson.starting_point', label: 'Ausgangspunkt der Stunde', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'ausgangspunkt' }, anmerkung: 'Stundenmerkmal (Kettenfix 2026-12-17): beschreibt die Hauptarbeit der Stunde, nicht Methoden; ab drei gesetzten Stundenmerkmalen wählt es mit Zielart und Lernhandlung die Kette. Bezug zu Methodenmerkmalen über skos:relatedMatch an den Werten.' },
  { id: 'lesson.work_object', label: 'Arbeitsgegenstand der Stunde', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'arbeitsgegenstand' }, anmerkung: 'Stundenmerkmal (Kettenfix 2026-12-17): beschreibt die Hauptarbeit der Stunde, nicht Methoden; ab drei gesetzten Stundenmerkmalen wählt es mit Zielart und Lernhandlung die Kette. Bezug zu Methodenmerkmalen über skos:relatedMatch an den Werten.' },
  { id: 'lesson.main_activity', label: 'Hauptarbeitsform der Stunde', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'hauptarbeitsform' }, anmerkung: 'Stundenmerkmal (Kettenfix 2026-12-17): beschreibt die Hauptarbeit der Stunde, nicht Methoden; ab drei gesetzten Stundenmerkmalen wählt es mit Zielart und Lernhandlung die Kette. Bezug zu Methodenmerkmalen über skos:relatedMatch an den Werten.' },
  { id: 'lesson.product', label: 'Produkt der Stunde', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'stundenprodukt' }, anmerkung: 'Stundenmerkmal (Kettenfix 2026-12-17): beschreibt die Hauptarbeit der Stunde, nicht Methoden; ab drei gesetzten Stundenmerkmalen wählt es mit Zielart und Lernhandlung die Kette. Bezug zu Methodenmerkmalen über skos:relatedMatch an den Werten.' },
  { id: 'lesson.function', label: 'Funktion der Stunde im Lernweg', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'stundenfunktion' }, anmerkung: 'Stundenmerkmal (Kettenfix 2026-12-17): beschreibt die Hauptarbeit der Stunde, nicht Methoden; ab drei gesetzten Stundenmerkmalen wählt es mit Zielart und Lernhandlung die Kette. Bezug zu Methodenmerkmalen über skos:relatedMatch an den Werten.' },
  { id: 'lesson.social_form', label: 'Sozialform der Hauptarbeit', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'sozialform' }, anmerkung: 'Stundenmerkmal (Kettenfix 2026-12-17): beschreibt die Hauptarbeit der Stunde, nicht Methoden; ab drei gesetzten Stundenmerkmalen wählt es mit Zielart und Lernhandlung die Kette. Bezug zu Methodenmerkmalen über skos:relatedMatch an den Werten.' },
  { id: 'lesson.pre_phase', label: 'Vorlauf vor der Stunde', werttyp: 'code', vokabular: { quelle: 'vocab', schema: 'vorlauf' }, anmerkung: 'Stundenmerkmal (Kettenfix 2026-12-17): beschreibt die Hauptarbeit der Stunde, nicht Methoden; ab drei gesetzten Stundenmerkmalen wählt es mit Zielart und Lernhandlung die Kette. Bezug zu Methodenmerkmalen über skos:relatedMatch an den Werten.' },
  { id: 'lesson.approach_family', label: 'Ansatzfamilie der Stunde', werttyp: 'code', vokabular: { quelle: 'ansatzregister' }, anmerkung: 'Didaktischer Ansatz des Registers, der die Stunde als Ganzes prägt (26.12.2026); zählt in den Ansatzvorschlägen neben den Merkmalen zur Hälfte und wählt keine Kette.' },
  { id: 'lesson.element_features', label: 'Weitere Merkmale der Stunde', werttyp: 'record', vokabular: null, anmerkung: 'Merkmal → Wert oder Werte, unter den Namen der Elementmerkmale (data/elementmerkmale.json, 29.12.2026). Gewichtet in der Wahl der Methoden und Großformen, filtert nichts (evaluation/elementwahl/ERGEBNIS.md).' },
  { id: 'step.social_form', label: 'Sozialform einzelner Schritte', werttyp: 'record', vokabular: null, anmerkung: 'Kettenschritt → einzeln, partner, gruppen-gleich, gruppen-arbeitsteilig, stationen oder plenum, frei gewählt im Baukasten (31.12.2026). Der Schritt nimmt eine Methode in dieser Form, wenn eine passt (evaluation/methodenwahl/verbesserung/ERGEBNIS.md).' }
];

/**
 * Anfragevertrag (FMT 4.1): jedes Feld, das der Kern liest (`matcher.felder()`), mit Facette, Träger und W-Feldern.
 * Träger: szenario (gegeben), lernziel (Ziel der Stunde), wunsch (Vorgabe an eine Methodenfacette), steuerung (Bedienung).
 * Ein Test prüft, dass jedes Feld des Kerns hier steht und umgekehrt.
 */
export const ANFRAGEVERTRAG = [
  { feld: 'text', facette: 'scenario.text', traeger: 'szenario', w_felder: [], anmerkung: 'Freitext; trägt alle W-Felder, ausdrücklich gesetzte Felder haben Vorrang.' },
  { feld: 'modus', facette: 'plan.mode', traeger: 'steuerung', w_felder: ['zeit'] },
  { feld: 'zieltyp', facette: 'objective.chain', traeger: 'lernziel', w_felder: ['lernziele'] },
  { feld: 'zielart', facette: 'objective.kind', traeger: 'lernziel', w_felder: ['lernziele'] },
  { feld: 'lernzielniveau', facette: 'objective.process', traeger: 'lernziel', w_felder: ['lernziele'] },
  { feld: 'liefert', facette: 'objective.state', traeger: 'lernziel', w_felder: ['lernziele'] },
  { feld: 'begleitziel', facette: 'objective.companion', traeger: 'lernziel', w_felder: ['lernziele'] },
  { feld: 'handlung', facette: 'objective.action', traeger: 'lernziel', w_felder: ['lernziele', 'methode'], fmt3: ['F03'] },
  { feld: 'handlung2', facette: 'objective.action', traeger: 'lernziel', w_felder: ['lernziele', 'methode'], fmt3: ['F03'] },
  { feld: 'ansatz', facette: 'method.approach', traeger: 'wunsch', w_felder: ['methode'] },
  { feld: 'lernfunktion', facette: 'method.function', traeger: 'wunsch', w_felder: ['methode'] },
  { feld: 'anleitung', facette: 'guidance.level', traeger: 'wunsch', w_felder: ['methode'] },
  { feld: 'engagement', facette: 'engagement.icap', traeger: 'wunsch', w_felder: ['methode'] },
  { feld: 'interaktion', facette: 'activity.grouping', traeger: 'wunsch', w_felder: ['methode'] },
  { feld: 'reichweite', facette: 'method.granularity', traeger: 'wunsch', w_felder: ['methode'] },
  { feld: 'weltbezug', facette: 'world.reference', traeger: 'wunsch', w_felder: ['methode'] },
  { feld: 'repraesentation', facette: 'representation.form', traeger: 'wunsch', w_felder: ['methode'] },
  { feld: 'feedback', facette: 'feedback.source', traeger: 'wunsch', w_felder: ['ueberpruefung'] },
  { feld: 'sequenz', facette: 'sequencing.order', traeger: 'wunsch', w_felder: ['methode'] },
  { feld: 'rolle', facette: 'teacher.role', traeger: 'wunsch', w_felder: ['lernbegleitung'] },
  { feld: 'dqr', facette: 'context.qualification_level', traeger: 'szenario', w_felder: ['lernende'] },
  { feld: 'zeitMin', facette: 'scenario.duration_minutes', traeger: 'szenario', w_felder: ['zeit'] },
  { feld: 'termine', facette: 'scenario.sessions', traeger: 'szenario', w_felder: ['zeit'], fmt3: ['F38'] },
  { feld: 'raumzeit', facette: 'scenario.delivery', traeger: 'szenario', w_felder: ['lernumgebung', 'zeit'], fmt3: ['F26', 'F27'] },
  { feld: 'gruppe', facette: 'scenario.group_size', traeger: 'szenario', w_felder: ['lernende'], fmt3: ['F14'] },
  { feld: 'lehrende', facette: 'scenario.staff', traeger: 'szenario', w_felder: ['lernbegleitung'] },
  { feld: 'vorwissen', facette: 'scenario.prior_knowledge', traeger: 'szenario', w_felder: ['lernende'], fmt3: ['F53'] },
  { feld: 'vorhanden', facette: 'scenario.learning_state', traeger: 'szenario', w_felder: ['lernende'], fmt3: ['F53'] },
  { feld: 'komplexitaet', facette: 'scenario.complexity', traeger: 'szenario', w_felder: ['lerninhalte'] },
  { feld: 'sprachniveau', facette: 'scenario.language_level', traeger: 'szenario', w_felder: ['lernende'], fmt3: ['F54'] },
  { feld: 'ohneSchrift', facette: 'scenario.literacy_limits', traeger: 'szenario', w_felder: ['lernende'], fmt3: ['F15'] },
  { feld: 'bildungsstufe', facette: 'scenario.sector', traeger: 'szenario', w_felder: ['lernende'], fmt3: ['F51'] },
  { feld: 'fachbereich', facette: 'scenario.subject_area', traeger: 'szenario', w_felder: ['lerninhalte'], fmt3: ['F52'] },
  { feld: 'thema', facette: 'scenario.topic', traeger: 'szenario', w_felder: ['lerninhalte'], fmt3: ['F04'] },
  { feld: 'einheit', facette: 'scenario.unit', traeger: 'szenario', w_felder: ['lerninhalte', 'zeit'] },
  { feld: 'maxTechnik', facette: 'scenario.technology', traeger: 'szenario', w_felder: ['medien'], fmt3: ['F40'] },
  { feld: 'ohneInternet', facette: 'scenario.internet', traeger: 'szenario', w_felder: ['medien'] },
  { feld: 'ohneKI', facette: 'scenario.ai', traeger: 'szenario', w_felder: ['medien'] },
  { feld: 'maxVorbereitung', facette: 'scenario.preparation', traeger: 'szenario', w_felder: ['lernbegleitung'] },
  { feld: 'raum', facette: 'scenario.room', traeger: 'szenario', w_felder: ['lernumgebung'], fmt3: ['F26'] },
  { feld: 'raumBietet', facette: 'scenario.room_features', traeger: 'szenario', w_felder: ['lernumgebung'], fmt3: ['F40'] },
  { feld: 'fachausstattungArt', facette: 'scenario.equipment', traeger: 'szenario', w_felder: ['lernumgebung'] },
  { feld: 'nachweis', facette: 'assessment.form', traeger: 'szenario', w_felder: ['ueberpruefung'], fmt3: ['F30'] },
  { feld: 'bewertet', facette: 'assessment.graded', traeger: 'szenario', w_felder: ['ueberpruefung'], fmt3: ['F07'] },
  { feld: 'variante', facette: 'plan.variant', traeger: 'steuerung', w_felder: [] },
  { feld: 'bevorzugt', facette: 'plan.preferred', traeger: 'steuerung', w_felder: ['methode'] },
  { feld: 'planungsprofil', facette: 'plan.profile', traeger: 'steuerung', w_felder: [] },
  { feld: 'ausgangspunkt', facette: 'lesson.starting_point', traeger: 'szenario', w_felder: ['lerninhalte'] },
  { feld: 'arbeitsgegenstand', facette: 'lesson.work_object', traeger: 'szenario', w_felder: ['lerninhalte'] },
  { feld: 'hauptarbeitsform', facette: 'lesson.main_activity', traeger: 'szenario', w_felder: ['methode'] },
  { feld: 'stundenprodukt', facette: 'lesson.product', traeger: 'szenario', w_felder: ['ueberpruefung'] },
  { feld: 'stundenfunktion', facette: 'lesson.function', traeger: 'szenario', w_felder: ['lernziele'] },
  { feld: 'sozialform', facette: 'lesson.social_form', traeger: 'szenario', w_felder: ['methode'] },
  { feld: 'vorlauf', facette: 'lesson.pre_phase', traeger: 'szenario', w_felder: ['zeit'] },
  { feld: 'ansatzfamilie', facette: 'lesson.approach_family', traeger: 'szenario', w_felder: ['methode'] },
  { feld: 'kettennennung', facette: 'objective.chain', traeger: 'lernziel', w_felder: ['lernziele'], anmerkung: 'Vom Sprachmodell genannt; entscheidet nicht, sondern steht bei Abweichung als zweiter Ablauf in weitereKetten.' },
  { feld: 'merkmale', facette: 'lesson.element_features', traeger: 'szenario', w_felder: ['methode', 'lernziele'], anmerkung: 'Weitere Merkmale unter den Namen der Elementmerkmale; ordnen Methoden und Großformen, filtern nichts.' },
  { feld: 'sozialformSchritt', facette: 'step.social_form', traeger: 'szenario', w_felder: ['methode'], anmerkung: 'Frei gewählte Sozialform einzelner Schritte; Methoden in dieser Form zuerst, genannte bleiben.' }
];

/**
 * Vorgesehene Szenariofacetten (FMT 4.1): fachlich nötig, vom Kern noch nicht als Feld gelesen. Quelle: FMT-3-Merkmale
 * ohne Methodenwerte und die Prüfung „Lesen und Zuordnung“ vom 4. 12. 2026 (Angaben ohne Feld in der Ablaufplanung).
 */
export const SZENARIO_VORGESEHEN = [
  { id: 'assessment.mandate', label: 'Auftrag zu Test oder Benotung', w_felder: ['ueberpruefung'], fmt3: ['F07'], stand: 'teilweise', anmerkung: 'Heute: Feld `bewertet` und Signal `test`; es fehlen „nur anbieten“ und „ausgeschlossen“.' },
  { id: 'participation.exposure_limit', label: 'Grenze für Öffentlichkeit und Offenlegung', w_felder: ['lernende'], fmt3: ['F11'], stand: 'teilweise', anmerkung: 'Heute: Signal `sensibel` aus dem Text; Offenlegung, Aufnahme und Kontakt fehlen (Prüfung 4. 12.: offenlegung).' },
  { id: 'subgroup.needs', label: 'Teilgruppen mit Bedarf', w_felder: ['lernende'], fmt3: ['F13'], stand: 'vorgesehen', anmerkung: 'adapt_scenario kennt Gruppen; der Plan liest Hören, Sehen und Bewegung nicht (Prüfung 4. 12.: teilgruppe_hoeren, teilgruppe_bewegung).' },
  { id: 'learner.choice', label: 'Wahlmöglichkeiten der Lernenden', w_felder: ['methode', 'lernende'], stand: 'vorgesehen', anmerkung: 'Prüfung 4. 12.: wahl.' },
  { id: 'teacher.action', label: 'Genannte Handlung der Lehrkraft', w_felder: ['lernbegleitung'], stand: 'vorgesehen', anmerkung: 'Prüfung 4. 12.: lehrkraft_handlung.' },
  { id: 'evidence.purpose', label: 'Zweck und Zielbezug des Nachweises', w_felder: ['ueberpruefung'], fmt3: ['F28'], stand: 'vorgesehen', anmerkung: 'Prüfung 4. 12.: nachweis_bezug, nachweis_zweck.' },
  { id: 'objective.criteria', label: 'Maßstab oder Rubrik', w_felder: ['lernziele', 'ueberpruefung'], fmt3: ['F42'], stand: 'vorgesehen' },
  { id: 'support.allowed_use', label: 'Erlaubte Hilfen je Leistung', w_felder: ['ueberpruefung', 'medien'], fmt3: ['F22'], stand: 'vorgesehen', anmerkung: 'Z. B. KI beim Üben erlaubt, beim Nachweis nicht.' },
  { id: 'risk.exclusion', label: 'Risiko und Ausschluss', w_felder: ['lernumgebung'], stand: 'teilweise', anmerkung: 'Heute: Signale `gefahrstoff`, `gefahrstoff-ungeschuetzt`, `maschinensicherheit`; allgemeine Ausschlüsse fehlen (Prüfung 4. 12.: risiko, ausschluss).' },
  { id: 'plan.intent', label: 'Absicht und Struktur der Planung', w_felder: ['zeit'], stand: 'vorgesehen', anmerkung: 'Prüfung 4. 12.: struktur.' },
  { id: 'lesson.learning_process', label: 'Art des Lernens', w_felder: ['lernziele', 'methode'], stand: 'vorgesehen', anmerkung: 'Kein eigenes Feld; seit 29. 12. 2026 über das Anfragefeld merkmale und die Lesung des Stundenlesers in der Methodenwahl gewichtet (evaluation/elementwahl/ERGEBNIS.md); Werte in evaluation/kettenfix/parameterlisten/Z-AUFTRAG.md, Merkmal lernprozess.' },
  { id: 'lesson.knowledge_type', label: 'Wissensart', w_felder: ['lerninhalte', 'lernziele'], stand: 'vorgesehen', anmerkung: 'Kein eigenes Feld; seit 29. 12. 2026 über das Anfragefeld merkmale und die Lesung des Stundenlesers in der Methodenwahl gewichtet (evaluation/elementwahl/ERGEBNIS.md); Werte in evaluation/kettenfix/parameterlisten/Z-AUFTRAG.md, Merkmal wissensart.' },
  { id: 'lesson.competence_area', label: 'Kompetenzbereich', w_felder: ['lernziele'], stand: 'vorgesehen', anmerkung: 'Kein eigenes Feld; seit 29. 12. 2026 über das Anfragefeld merkmale und die Lesung des Stundenlesers in der Methodenwahl gewichtet (evaluation/elementwahl/ERGEBNIS.md); Werte in evaluation/kettenfix/parameterlisten/Z-AUFTRAG.md, Merkmal kompetenzbereich.' },
  { id: 'lesson.disciplinary_practice', label: 'Fachliche Arbeitsweise', w_felder: ['lerninhalte', 'methode'], stand: 'vorgesehen', anmerkung: 'Kein eigenes Feld; seit 29. 12. 2026 über das Anfragefeld merkmale und die Lesung des Stundenlesers in der Methodenwahl gewichtet (evaluation/elementwahl/ERGEBNIS.md); Werte in evaluation/kettenfix/parameterlisten/Z-AUFTRAG.md, Merkmal facharbeitsweise.' },
  { id: 'lesson.contestedness', label: 'Strittigkeit der Sache', w_felder: ['lerninhalte'], stand: 'vorgesehen', anmerkung: 'Kein eigenes Feld; seit 29. 12. 2026 über das Anfragefeld merkmale und die Lesung des Stundenlesers in der Methodenwahl gewichtet (evaluation/elementwahl/ERGEBNIS.md); Werte in evaluation/kettenfix/parameterlisten/Z-AUFTRAG.md, Merkmal strittigkeit.' },
  { id: 'lesson.discourse', label: 'Gespräch untereinander', w_felder: ['methode'], stand: 'vorgesehen', anmerkung: 'Kein eigenes Feld; seit 29. 12. 2026 über das Anfragefeld merkmale und die Lesung des Stundenlesers in der Methodenwahl gewichtet (evaluation/elementwahl/ERGEBNIS.md); Werte in evaluation/kettenfix/parameterlisten/Z-AUFTRAG.md, Merkmal diskurs.' },
  { id: 'lesson.practice_proximity', label: 'Praxisnähe', w_felder: ['methode', 'lernumgebung'], stand: 'vorgesehen', anmerkung: 'Kein eigenes Feld; seit 29. 12. 2026 über das Anfragefeld merkmale und die Lesung des Stundenlesers in der Methodenwahl gewichtet (evaluation/elementwahl/ERGEBNIS.md); Werte in evaluation/kettenfix/parameterlisten/Z-AUFTRAG.md, Merkmal praxis.' },
  { id: 'lesson.named_procedure', label: 'Genanntes Unterrichtsverfahren', w_felder: ['methode'], stand: 'vorgesehen', anmerkung: 'Kein eigenes Feld; seit 29. 12. 2026 über das Anfragefeld merkmale und die Lesung des Stundenlesers in der Methodenwahl gewichtet (evaluation/elementwahl/ERGEBNIS.md); Werte in evaluation/kettenfix/parameterlisten/Z-AUFTRAG.md, Merkmal verfahren.' }
];
