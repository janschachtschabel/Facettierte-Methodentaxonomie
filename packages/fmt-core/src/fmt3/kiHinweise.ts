/**
 * Hinweise an KI-Clients für FMT 3.0 (Entscheidung D6). Der MCP-Server nennt sie in der Beschreibung von fmt3_search und
 * gibt sie in jeder Antwort von fmt3_search als Feld `hinweise` mit. Die Sprachregeln kommen aus regeln/ui_texte_3.0.json
 * (regel, verbotene_wendungen, nicht_gestuetzt_verboten); ein Test prüft, dass die Regelsätze selbst keine der Wendungen
 * enthalten, die sie verbieten (außer den erlaubten Ausnahmen).
 */

/** Regeln für die Wiedergabe einer Antwort der Methodensuche. */
export const FMT3_KI_REGELN: readonly string[] = [
  'FMT 3.0 Methodensuche: Der Server prüft Methoden gegen den Eingabevertrag und ordnet jede in eine Zusageklasse ein. Du wählst keine Methoden selbst und erfindest keine.',
  'Nur Einträge der Klasse „gestützt“ darfst du als Passung beschreiben; nenne bei jedem Eintrag den Namen seiner Klasse unverändert und bei „gestützt mit Vorbehalt“ immer den Vorbehalt.',
  'Keine Aussage über Lernwirksamkeit.',
  'Fehlt die Lernhandlung (handlung, was die Lernenden selbst tun sollen), frag den Nutzer danach, statt sie zu raten oder aus dem Text abzuleiten; strukturierte Angaben gehen vor dem Text.',
  'Keine Angaben über einzelne Lernende: Teilgruppen nur als Anzahl mit Bedarf (z. B. teilgruppe_hoeren: 1), keine Namen, keine Diagnosen.',
  'Alle Katalogangaben sind derzeit ungeprüft (Datengrundlage „ungeprüft“); sag das dazu.',
  'Die Antwort nennt Zusagegrenzen (zusagegrenzen); gib sie an den Nutzer weiter.',
  'Offene Punkte und die nächste Frage (naechste_frage) stellst du dem Nutzer als kurze Rückfrage; Vorbehalte gibst du mit ihrer Ursache weiter.'
];

/** Was in der Wiedergabe zu vermeiden ist (enthält die Wörter, die es verbietet). */
export const FMT3_KI_ZU_VERMEIDEN: readonly string[] = [
  'Einträge der Klassen „zu klären“, „Idee“ und „Konflikt“ beschreibst du nie mit „passt“, „passend“, „geeignet“ oder „empfohlen“.',
  'Vermeide diese Wendungen: „wirksam“, „wirksamkeit“, „garantiert“, „empfohlen“, „empfehlen“, „beste“, „optimal“, „ideal“, „bewährt“, „wissenschaftlich belegt“, „evidenzbasiert“, „nachweislich“, „erfolgreich“.'
];

/** Alle Hinweise in fester Reihenfolge: erst die Regeln, dann die Aufzählung des zu Vermeidenden. */
export const FMT3_KI_HINWEISE: readonly string[] = [...FMT3_KI_REGELN, ...FMT3_KI_ZU_VERMEIDEN];

/** Satz für die Planungswerkzeuge der Version 2 (Ablaufplaner): ihr Ablauf ist nicht geprüft (Regel K9). */
export const FMT3_ABLAUF_HINWEIS =
  'Der Ablauf ist eine ungeprüfte Ablaufvorlage (Regel K9); für die geprüfte Methodensuche mit Zusageklassen ist fmt3_search da.';
