#!/usr/bin/env node
/**
 * FMT 4.1 – Migrationsregister FMT 3 → FMT 4: genau ein Status je FMT-3-Merkmal (F01–F55), je Kompositionsmerkmal
 * (KM01–KM28) und je Teil der Typisierung 3.2.9, mit Nachfolger in FMT 4 und Begründung.
 *
 * Status: uebernommen | aufgeteilt | zusammengefuehrt | traegerwechsel | zurueckgestellt | entfernt
 * Stand des Nachfolgers: aktiv (wirkt) | vorschlag (in den Daten, wirkt nach Freigabe) | vorgesehen (nur registriert) | keiner
 * Nachfolger: Facetten-IDs aus data/fmt4/facetten.json (Methode, Szenario, Anfragevertrag, vorgesehen) oder ein Ort mit
 * Präfix (plan:, ablaufmuster:, komposition:, ausfuehrung:, aussage:, engine:, material:).
 *
 * Aufruf: node scripts/fmt4/migrationsregister.mjs   schreibt data/fmt4/migration/fmt3-merkmale.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { archiv } from './archiv.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lies = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

/** id → [status, stand, nachfolger[], begruendung] */
const MERKMALE = {
  F01: ['traegerwechsel', 'aktiv', ['scenario.text'], 'Anliegen in eigenen Worten steht im Freitext der Anfrage; kein eigenes Feld.'],
  F02: ['zurueckgestellt', 'keiner', [], 'Zielbestimmtheit (fest, Auswahl, offen) wird nicht gelesen; sinnvoll für offene Projekt- und Ideenfindungsanfragen.'],
  F03: ['uebernommen', 'aktiv', ['performance.action', 'objective.action'], 'Lernhandlung an der Methode und als Anfragefeld handlung.'],
  F04: ['traegerwechsel', 'aktiv', ['scenario.topic'], 'Gegenstand der Handlung nur als Thema in Freitext; strukturierter Inhaltsbezug fehlt.'],
  F05: ['zurueckgestellt', 'keiner', [], 'Ausführende der Zielhandlung (einzeln oder Gruppe); gehört zum Lernziel.'],
  F06: ['zurueckgestellt', 'keiner', [], 'Teilnahmeauftrag (verpflichtend, freiwillig); gehört ins Szenario.'],
  F07: ['traegerwechsel', 'aktiv', ['assessment.graded', 'assessment.mandate'], 'Benotung als Feld bewertet und Signal test; „nur anbieten“ und „ausgeschlossen“ vorgesehen.'],
  F08: ['entfernt', 'keiner', ['engine:begruendung'], 'Gebundener Zielbeitrag ist ein Ergebnis der Zuordnung (Begründung), keine gespeicherte Aussage.'],
  F09: ['zurueckgestellt', 'keiner', ['material:wlo'], 'Informationseigenschaft des Materials gehört ins Materialmodell (WLO-Metadaten).'],
  F10: ['uebernommen', 'aktiv', ['task.solution_path'], ''],
  F11: ['traegerwechsel', 'aktiv', ['participation.exposure', 'scenario.occasion', 'participation.exposure_limit'], 'Methode: Exposition (4.1); Szenario: Signal sensibel; Offenlegung, Aufnahme und Kontakt vorgesehen.'],
  F12: ['zusammengefuehrt', 'aktiv', ['ai.role', 'teacher.role'], 'Mensch oder Software steckt in den Rollen von Lehrkraft und KI.'],
  F13: ['zurueckgestellt', 'vorgesehen', ['subgroup.needs'], 'Teilgruppen mit Bedarf; adapt_scenario kennt Gruppen, der Plan liest sie nicht.'],
  F14: ['uebernommen', 'aktiv', ['ausfuehrung:gruppe', 'scenario.group_size'], ''],
  F15: ['uebernommen', 'aktiv', ['requirements.literacy', 'scenario.literacy_limits'], ''],
  F16: ['uebernommen', 'aktiv', ['teacher.role'], 'Aus den 2.1-Werten; Rollen der Lernenden fehlen (Lücke learner.role).'],
  F17: ['uebernommen', 'aktiv', ['decision.authority'], ''],
  F18: ['zusammengefuehrt', 'aktiv', ['activity.grouping'], 'Zusammen mit F19; jeder Wert in Sozialform, Kooperation und Leitung zerlegt.'],
  F19: ['zusammengefuehrt', 'aktiv', ['activity.grouping'], 'Zusammen mit F18.'],
  F20: ['uebernommen', 'aktiv', ['cooperation.condition'], ''],
  F21: ['uebernommen', 'aktiv', ['support.function'], ''],
  F22: ['zurueckgestellt', 'vorgesehen', ['support.allowed_use'], 'Erlaubte Hilfen je Leistung (z. B. KI beim Üben, nicht beim Nachweis).'],
  F23: ['zurueckgestellt', 'keiner', ['plan:anpassung'], 'Anpassung mit Auslöser; gehört als Beziehung in den Plan (Differenzierungsmodell).'],
  F24: ['uebernommen', 'aktiv', ['representation.form'], ''],
  F25: ['uebernommen', 'aktiv', ['representation.channel'], 'FMT 4.1: Kanal an vier Vortragsmethoden (aus E8); weitere Werte offen.'],
  F26: ['uebernommen', 'aktiv', ['delivery.place', 'scenario.room', 'scenario.delivery'], ''],
  F27: ['uebernommen', 'aktiv', ['delivery.time', 'scenario.delivery'], ''],
  F28: ['zurueckgestellt', 'vorgesehen', ['evidence.purpose', 'ablaufmuster:nachweis'], 'Zielbezug eines Nachweises; 8 aktive Ablaufmuster ohne Nachweisereignis.'],
  F29: ['zurueckgestellt', 'keiner', [], 'Zurechnung einzeln oder Gruppe; Kandidat für eine Methodenfacette.'],
  F30: ['uebernommen', 'aktiv', ['evidence.method', 'assessment.form'], ''],
  F31: ['uebernommen', 'aktiv', ['feedback.participants'], ''],
  F32: ['zurueckgestellt', 'keiner', ['plan:rueckmeldung'], 'Konkreter Inhalt einer Rückmeldung gehört in den Plan; die Methodenfacette feedback.information meint den Informationsgehalt.'],
  F33: ['uebernommen', 'aktiv', ['feedback.follow_up'], ''],
  F34: ['zurueckgestellt', 'keiner', [], 'Beurteilungsentscheidung und Folgen; gehört zu Szenario und Plan.'],
  F35: ['zurueckgestellt', 'keiner', ['ablaufmuster:operator'], 'Ablaufoperatoren parallel, Wahl, Wiederholung; Ablaufmuster sind linear.'],
  F36: ['traegerwechsel', 'aktiv', ['learning_state.requires', 'learning_state.produces'], 'Abhängigkeiten über Lernzustände; Materialabhängigkeit fehlt.'],
  F37: ['uebernommen', 'aktiv', ['ausfuehrung:dauer', 'scenario.duration_minutes'], ''],
  F38: ['traegerwechsel', 'aktiv', ['scenario.sessions'], 'Nur Zahl der Termine; Kalenderfenster und Fristen fehlen.'],
  F39: ['uebernommen', 'aktiv', ['workflow.repetition', 'ausfuehrung:termine_min'], ''],
  F40: ['aufgeteilt', 'aktiv', ['requirements.space', 'requirements.technology', 'requirements.internet', 'scenario.room_features', 'scenario.technology'], 'Leistung einer Ressource aufgeteilt nach Raum, Gerät und Internet; an der Methode als Bedarf, in der Anfrage als Angebot.'],
  F41: ['zusammengefuehrt', 'aktiv', ['requirements.technology'], 'Nutzbare Kapazität steckt in der Stufe des Gerätebedarfs (keine, Projektion, geteilt, einzeln).'],
  F42: ['zurueckgestellt', 'vorgesehen', ['objective.criteria'], 'Maßstab oder Rubrik eines Ziels.'],
  F43: ['zurueckgestellt', 'keiner', ['plan:ressource'], 'Ressourcenbindung gehört in den Plan.'],
  F44: ['uebernommen', 'aktiv', ['requirements.ai'], 'Bedingungsausdruck nur für KI übernommen; allgemeine Bedingungen tragen rolle und kraft.'],
  F45: ['uebernommen', 'aktiv', ['aussage:kraft'], 'Verbindlichkeit als Metadatum jeder Aussage.'],
  F46: ['uebernommen', 'aktiv', ['method.granularity'], ''],
  F47: ['aufgeteilt', 'aktiv', ['method.function', 'engagement.icap', 'world.reference', 'guidance.level', 'differentiation.mode', 'sequencing.order', 'learning_state.requires', 'learning_state.produces'], 'Sammelmerkmal auf acht Facetten verteilt.'],
  F48: ['uebernommen', 'aktiv', ['task.knowledge_type'], ''],
  F49: ['uebernommen', 'aktiv', ['task.reference_practice'], ''],
  F50: ['zurueckgestellt', 'keiner', ['plan:anpassung'], 'Zielwirkung einer Anpassung; gehört zum Differenzierungsmodell im Plan.'],
  F51: ['uebernommen', 'aktiv', ['education.sector', 'scenario.sector'], 'FMT-3-Werte als Vorschläge (positiv formuliert).'],
  F52: ['uebernommen', 'aktiv', ['subject.area', 'scenario.subject_area'], 'FMT-3-Werte als Vorschläge.'],
  F53: ['traegerwechsel', 'aktiv', ['scenario.prior_knowledge', 'scenario.learning_state'], 'Vorwissen ohne Reichweite (alle, einige).'],
  F54: ['traegerwechsel', 'aktiv', ['scenario.language_level'], 'Sprachniveau der Gruppe; Unterrichts- und Materialsprache fehlen.'],
  F55: ['zurueckgestellt', 'keiner', ['material:wlo'], 'Lizenz und Barrierefreiheit des Materials gehören ins Materialmodell (AMB, edu-sharing).']
};

const KOMPOSITION = {
  KM01: ['uebernommen', 'aktiv', ['plan:einsatz'], 'Einsatzknoten des Arrangements.'],
  KM02: ['traegerwechsel', 'aktiv', ['plan:ablauf', 'ablaufmuster:operator'], 'Arrangement kennt Folge, parallel und Auswahl; Ablaufmuster sind linear.'],
  KM03: ['zurueckgestellt', 'keiner', [], 'Parallele Wege (wer welchen Weg geht) plant die Zuordnung nicht; Arrangements kennen nur Sequenz und Belegung.'],
  KM04: ['zurueckgestellt', 'keiner', [], 'Auswahl mit Mindest- und Höchstzahl von Wegen gibt es im Arrangement nicht.'],
  KM05: ['zurueckgestellt', 'keiner', [], 'Entscheidungsrecht im Ablauf fehlt; nur decision.authority an der Methode.'],
  KM06: ['traegerwechsel', 'aktiv', ['workflow.repetition'], 'Nur Mindestzahl der Termine.'],
  KM07: ['zurueckgestellt', 'keiner', [], 'Zusammenführung paralleler Wege entfällt mit KM03.'],
  KM08: ['uebernommen', 'aktiv', ['komposition:plaetze'], ''],
  KM09: ['uebernommen', 'aktiv', ['plan:belegung'], ''],
  KM10: ['zurueckgestellt', 'keiner', [], 'Festgelegte Werte je Verwendung (lokale Bindung) speichert der Plan nicht; nur die Dauer je Einsatz.'],
  KM11: ['uebernommen', 'aktiv', ['komposition:kernkomponenten'], 'Kernkomponenten; Handlungen und Anschlüsse als konstitutive Felder fehlen.'],
  KM12: ['traegerwechsel', 'aktiv', ['komposition:varianten'], 'Varianten nur als Text.'],
  KM13: ['traegerwechsel', 'aktiv', ['ausfuehrung:team'], 'Teamgröße; Regel der Gruppenbildung fehlt.'],
  KM14: ['uebernommen', 'vorschlag', ['komposition:erzeugt'], 'FMT 4.1: aus kuration.fmt3 (produziert, 108 Profile) als Vorschlag gehoben.'],
  KM15: ['zurueckgestellt', 'keiner', ['komposition:benoetigt'], 'Keine Daten in FMT 3 (verbraucht: 0).'],
  KM16: ['zurueckgestellt', 'keiner', [], 'Ob Anwesende selbst handeln, steht nicht am Einsatz; engagement an der Methode kommt dem nahe.'],
  KM17: ['zurueckgestellt', 'keiner', ['plan:anpassung'], 'Anpassungen gelten für den ganzen Plan; der Knoten, an dem sie gelten, wird nicht gespeichert.'],
  KM18: ['uebernommen', 'aktiv', ['ablaufmuster:funktionen'], ''],
  KM19: ['uebernommen', 'aktiv', ['plan:phase'], ''],
  KM20: ['uebernommen', 'aktiv', ['method.granularity'], ''],
  KM21: ['uebernommen', 'aktiv', ['engine:pflichtangaben'], 'Herkunft einer Angabe: erkannt, angenommen, fehlt.'],
  KM22: ['uebernommen', 'aktiv', ['engine:erkannt'], 'Beleg einer Angabe im Text.'],
  KM23: ['zurueckgestellt', 'keiner', [], 'Spannen der Lehrkraft (z. B. 20–30 min) liest die Anfrage nicht; nur Einzelwerte.'],
  KM24: ['zurueckgestellt', 'keiner', [], 'Wechselzeiten zwischen Verwendungen derselben Phase plant die Zuordnung nicht ein.'],
  KM25: ['traegerwechsel', 'aktiv', ['sequencing.spacing'], 'Verteilung statt Abstand in Tagen.'],
  KM26: ['uebernommen', 'aktiv', ['plan.preferred', 'engine:ausschluss'], 'Wünsche (bevorzugt) und verneinte Methoden.'],
  KM27: ['uebernommen', 'aktiv', ['plan:einsatz'], ''],
  KM28: ['zurueckgestellt', 'keiner', [], 'Abschnitt einer Methode mit eigener Phase und Dauer.']
};

const TYPISIERUNG = {
  klasse: ['uebernommen', 'vorschlag', ['method.class'], 'FMT 4.1: als Vorschlag in die Profile; Grundlage des Elementtyps Format.'],
  zwecke: ['uebernommen', 'vorschlag', ['method.purpose'], 'FMT 4.1: als Vorschlag in die Profile.'],
  ebene: ['uebernommen', 'vorschlag', ['method.action_level'], 'FMT 4.1: als Vorschlag in die Profile; soll die Größe von method.granularity tragen.'],
  ansatz: ['zurueckgestellt', 'keiner', [], 'Drittes Ansatzvokabular (11 Werte, an 43 Gerüsten); Abgleich mit dem Ansatzregister offen.'],
  pattern: ['zurueckgestellt', 'keiner', [], 'Kennzeichen Pattern ist bei allen 349 Einträgen falsch.'],
  probleme: ['zurueckgestellt', 'keiner', [], 'Gestaltungsprobleme der Pattern-Sicht.'],
  schritte_3_2_5: ['uebernommen', 'vorschlag', ['komposition:schritte'], 'FMT 4.1: 1.346 Schritte mit Akteur, Lernhandlung und AFB als Vorschlag gehoben.']
};

const eintrag = (id, [status, stand, nachfolger, begruendung], extra = {}) => ({ id, ...extra, status, stand, nachfolger, ...(begruendung ? { begruendung } : {}) });

// FMT-3-Merkmale aus dem Archiv (Ausgangsstand der Migration, scripts/fmt4/archiv.mjs)
const fmt3 = archiv();
const merkmale = fmt3.liesJson('fmt3/taxonomie/merkmale_3.2.json').attributes;
const komposition = fmt3.liesJson('fmt3/taxonomie/kompositionsmerkmale_3.2.json').merkmale;

const fehlend = [...merkmale.map((m) => m.id).filter((id) => !MERKMALE[id]), ...komposition.map((m) => m.id).filter((id) => !KOMPOSITION[id])];
if (fehlend.length) throw new Error(`Ohne Status: ${fehlend.join(', ')}`);

const register = {
  hinweis: 'Erzeugt von scripts/fmt4/migrationsregister.mjs. Genau ein Status je FMT-3-Bestandteil; der Test test/fmt4/zielarchitektur.test.ts prüft Vollständigkeit und Nachfolger.',
  status_werte: ['uebernommen', 'aufgeteilt', 'zusammengefuehrt', 'traegerwechsel', 'zurueckgestellt', 'entfernt'],
  merkmale: merkmale.map((m) => eintrag(m.id, MERKMALE[m.id], { praedikat: m.canonical_predicate, label: m.label_de, bereich_3_2: m.canonical_owner_area })),
  kompositionsmerkmale: komposition.map((m) => eintrag(m.id, KOMPOSITION[m.id], { label: m.label_de || m.label })),
  typisierung: Object.entries(TYPISIERUNG).map(([teil, e]) => eintrag(teil, e))
};
fs.writeFileSync(path.join(ROOT, 'data', 'fmt4', 'migration', 'fmt3-merkmale.json'), JSON.stringify(register, null, 2) + '\n');
const zaehle = (liste) => liste.reduce((z, e) => ({ ...z, [e.status]: (z[e.status] || 0) + 1 }), {});
console.log('Merkmale', JSON.stringify(zaehle(register.merkmale)), '· Komposition', JSON.stringify(zaehle(register.kompositionsmerkmale)));
