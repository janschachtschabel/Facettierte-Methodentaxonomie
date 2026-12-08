/**
 * Hinweise an KI-Clients für FMT 3.0 (Entscheidung D6). Der MCP-Server gibt sie in jeder Antwort von search_methods (modus lernhandlung)
 * als Feld `hinweise` mit. Der Satz „alle Katalogangaben ungeprüft“ steht nur,
 * solange er stimmt: Der Aufrufer leitet `alleUngeprueft` mit `katalogAlleUngeprueft` aus den Daten ab. Die Sprachregeln kommen aus regeln/ui_texte_3.1.json
 * (regel, verbotene_wendungen, nicht_gestuetzt_verboten); ein Test prüft, dass die Regelsätze selbst keine der Wendungen
 * enthalten, die sie verbieten (außer den erlaubten Ausnahmen).
 */

import type { SuchkernKurationsaussage, Methode3 } from './typen.js';

/** Satz zur Datengrundlage, solange keine Katalogangabe geprüft ist (abgeleitet über `katalogAlleUngeprueft`). */
export const SUCHKERN_KI_UNGEPRUEFT = 'Alle Katalogangaben sind derzeit ungeprüft (Datengrundlage „ungeprüft“); sag das dazu.';
/** Satz zur Datengrundlage, sobald es geprüfte Katalogangaben gibt. */
export const SUCHKERN_KI_TEILWEISE_GEPRUEFT =
  'Die Katalogangaben sind nur zum Teil geprüft; nenne bei jedem Eintrag seine Datengrundlage (datengrundlage) mit.';

/** Regeln für die Wiedergabe einer Antwort der Methodensuche; der Satz zur Datengrundlage folgt dem Prüfstand der Daten. */
export function suchkernKiRegeln(alleUngeprueft: boolean): string[] {
  return [
    'Suche nach Lernhandlung: Der Server prüft Methoden gegen den Suchvertrag und ordnet jede in eine Zusageklasse ein. Du wählst keine Methoden selbst und erfindest keine.',
    'Nur Einträge der Klasse „gestützt“ darfst du als Passung beschreiben; nenne bei jedem Eintrag den Namen seiner Klasse unverändert und bei „gestützt mit Vorbehalt“ immer den Vorbehalt.',
    'Keine Aussage über Lernwirksamkeit.',
    'Fehlt die Lernhandlung (handlung, was die Lernenden selbst tun sollen), frag den Nutzer danach, statt sie zu raten oder aus dem Text abzuleiten; strukturierte Angaben gehen vor dem Text.',
    'Keine Angaben über einzelne Lernende: Teilgruppen nur als Anzahl mit Bedarf (z. B. teilgruppe_hoeren: 1), keine Namen, keine Diagnosen.',
    alleUngeprueft ? SUCHKERN_KI_UNGEPRUEFT : SUCHKERN_KI_TEILWEISE_GEPRUEFT,
    'Die Antwort nennt Zusagegrenzen (zusagegrenzen); gib sie an den Nutzer weiter.',
    'Offene Punkte und die nächste Frage (naechste_frage) stellst du dem Nutzer als kurze Rückfrage; Vorbehalte gibst du mit ihrer Ursache weiter.'
  ];
}

/** Was in der Wiedergabe zu vermeiden ist (enthält die Wörter, die es verbietet). */
export const SUCHKERN_KI_ZU_VERMEIDEN: readonly string[] = [
  'Einträge der Klassen „zu klären“, „Idee“ und „Konflikt“ beschreibst du nie mit „passt“, „passend“, „geeignet“ oder „empfohlen“.',
  'Vermeide diese Wendungen: „wirksam“, „wirksamkeit“, „garantiert“, „empfohlen“, „empfehlen“, „beste“, „optimal“, „ideal“, „bewährt“, „wissenschaftlich belegt“, „evidenzbasiert“, „nachweislich“, „erfolgreich“.'
];

/** Alle Hinweise in fester Reihenfolge: erst die Regeln, dann die Aufzählung des zu Vermeidenden. */
export function suchkernKiHinweise(alleUngeprueft: boolean): string[] {
  return [...suchkernKiRegeln(alleUngeprueft), ...SUCHKERN_KI_ZU_VERMEIDEN];
}

type Kuration = { assertions?: ReadonlyArray<Pick<SuchkernKurationsaussage, 'scope' | 'review'>> } | null | undefined;
type Pruefbar = Pick<Methode3, 'kennung' | 'merkmale' | 'evidenz'> & { operativ?: Methode3['operativ'] };

/** Eine Aussage gilt als geprüft, wenn ihr Prüfstand „reviewed“ ist; ein Vorschlag bleibt ungeprüft. */
const geprueft = (a: { review?: unknown; status?: unknown }) => a.review === 'reviewed' && a.status !== 'vorschlag';

/**
 * Ob alle Angaben einer Methode ungeprüft sind: Aussagen (merkmale), Evidenz, Fakten der operativen Varianten und
 * geprüfte Kurationsaussagen zu ihren Varianten (scope.variant_ref „kennung“ oder „kennung:…“).
 */
export function methodeAlleUngeprueft(m: Pruefbar, kuratiert?: Kuration): boolean {
  if (m.merkmale.some(geprueft)) return false;
  if ((m.evidenz ?? []).some((e) => e.review === 'reviewed')) return false;
  if ((m.operativ ?? []).some((v) => v.facts.some((f) => f.review === 'reviewed'))) return false;
  return !(kuratiert?.assertions ?? []).some((a) => {
    const ref = a.scope?.variant_ref;
    return a.review?.status === 'reviewed' && typeof ref === 'string' && (ref === m.kennung || ref.startsWith(`${m.kennung}:`));
  });
}

/** Ob der ganze Katalog ungeprüft ist (keine geprüfte Aussage in einer Methode und keine geprüfte Kurationsaussage). */
export function katalogAlleUngeprueft(data: { methoden: ReadonlyArray<Pruefbar>; kuratiert?: Kuration }): boolean {
  if ((data.kuratiert?.assertions ?? []).some((a) => a.review?.status === 'reviewed')) return false;
  return data.methoden.every((m) => methodeAlleUngeprueft(m));
}

/** Satz für die Planungswerkzeuge der Version 2 (Ablaufplaner): ihr Ablauf ist nicht geprüft (Regel K9). */
export const SUCHKERN_ABLAUF_HINWEIS =
  'Der Ablauf ist eine ungeprüfte Ablaufvorlage (Regel K9); für die geprüfte Methodensuche mit Zusageklassen ist search_methods mit modus lernhandlung da.';
