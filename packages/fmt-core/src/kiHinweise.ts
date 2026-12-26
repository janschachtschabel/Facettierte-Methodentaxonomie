/**
 * Guide for an AI that calls the FMT server (MCP server instructions). One text for the MCP server and the web page
 * "API & MCP", so both always say the same.
 */

import type { Pflichtangabe } from './situation.js';

/** Readable name of each required detail (pflichtangaben.fehlt holds the codes); MCP answers and the web app use it. */
export const PFLICHTANGABEN_NAMEN: Readonly<Record<Pflichtangabe, string>> = {
  ziel: 'Ziel',
  'fach-und-thema': 'Fach und Thema',
  bildungsstufe: 'Bildungsstufe',
  anzahl: 'Anzahl der Lernenden',
  raum: 'Raum',
  zeit: 'Zeit'
};

/** Required details for a plan, as the calling AI should ask its user for them. */
export const KI_PFLICHTANGABEN = 'Bildungsstufe, Fach und Thema, Zeit, Gruppengröße, Raum, Ziel bzw. Zielart';
/** Optional details that change the plan when the user knows them. */
export const KI_OPTIONALE_ANGABEN =
  'Vorwissen, Sprachniveau, Komplexität, Teilgruppen mit Merkmalen, Begleitziel, Planungsprofil, Termine, Nachweis, Lehrende';

/** Server instructions for the calling AI: what to ask its user, how to read the answer, what never to do. At most 1,500 characters. */
export const MCP_HINWEISE = [
  'FMT-Methodendatenbank: Der Server wählt Methoden aus dem Katalog. Du wählst keine Methoden selbst und erfindest keine.',
  `Erfrage grob, was fehlt: ${KI_PFLICHTANGABEN}; wenn bekannt ${KI_OPTIONALE_ANGABEN}. Teilgruppen als Gruppe mit Anzahl und Merkmal, nie einzelne Personen.`,
  'Ablauf: 1. Text an plan_scenario (oder resolve_terms mit text); Kernfelder und facetten nehmen Code oder Bezeichnung, Werte über describe_vocabulary. ' +
    '2. pflichtangaben.fehlt lesen; fehlt etwas, stelle eine kurze Frage nach genau diesen Angaben und rufe erneut auf. ' +
    'Kann oder will der Nutzer nicht antworten, plane trotzdem weiter und nenne die Annahmen aus pflichtangaben.angenommen. ' +
    '3. regelmeldungen mit Grundlage weitergeben; teilgruppenMethoden, zusatzphasen und begleitstrang sind Vorschläge. ' +
    'Weitere Argumente eines Werkzeugs: describe_vocabulary feld:<Werkzeug>.',
  'Lies zuerst aus dem Text die Stundenmerkmale und den didaktischen Ansatz: describe_vocabulary feld:"stundenmerkmale" nennt alle Werte mit Erklärung und Regeln. Gib alle in facetten mit; die Merkmale wählen den Ablauf erklärbar, der Ansatz zählt bei ansatzVorschlaege.',
  'Methoden, Reihenfolge, Dauer und Kernkomponenten bleiben wie im Katalog. Kennzeichne, was übernommen und was von dir erzeugt ist. Wirkung nur mit Evidenzgrad und Geltung. Keine Namen, keine Diagnosen.'
].join('\n');
