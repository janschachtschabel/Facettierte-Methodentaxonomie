import { z } from 'zod';
import { FMT_GUARDRAILS, KI_OPTIONALE_ANGABEN, KI_PFLICHTANGABEN } from '@fmt/core';
import { MAX_TEXT_CHARS } from '../routes/validation.js';
import type { WerkzeugKontext } from './schema.js';

const nachricht = (text: string) => ({ messages: [{ role: 'user' as const, content: { type: 'text' as const, text } }] });

/** Prompts: Szenario planen, Entwurf prüfen, Entwurf differenzieren; sie nennen die Werkzeuge mit ihren Argumenten. */
export function registrierePrompts({ server }: WerkzeugKontext) {
  server.registerPrompt(
    'design_learning_scenario',
    {
      description:
        'Leitet einen KI-Agent an, ein Lehr-/Lernszenario über die FMT-Werkzeuge zu planen: erst die fehlenden Pflichtangaben erfragen, dann planen, Annahmen nennen, Teilgruppen und WLO-OER einbeziehen.',
      argsSchema: {
        szenario: z.string().max(MAX_TEXT_CHARS).describe(`Was der Nutzer vorhat, in seinen Worten: am besten ${KI_PFLICHTANGABEN}; wenn bekannt ${KI_OPTIONALE_ANGABEN}`)
      }
    },
    async ({ szenario }) =>
      nachricht(
        `Plane ein Lehr-/Lernszenario für folgende Anfrage:\n\n"${szenario}"\n\n` +
          `Vorgehen (die Werkzeuge wählen die Methoden; du formulierst aus):\n` +
          `1. Rufe \`resolve_terms\` mit text auf. Lies pflichtangaben.fehlt: fehlt etwas (${KI_PFLICHTANGABEN}), stelle eine kurze Frage nach genau diesen Angaben und warte die Antwort ab. Frag nach Optionalem (${KI_OPTIONALE_ANGABEN}) nur, wenn es der Nutzer andeutet; kein Formular.\n` +
          `2. Hol mit \`describe_vocabulary\` feld "stundenmerkmale" das Merkmalsblatt und lies danach aus der Anfrage die neun Stundenmerkmale, den Ansatz (ansatzfamilie) und den Ablauf, den du selbst für passend hältst (kettennennung). Rufe \`plan_scenario\` mit text, den Kernfeldern (bildungsstufe, zeitMin, gruppe, raum …), den gelesenen Merkmalen und weiteren Angaben in facetten (z. B. fach, thema) und Teilgruppen als teilgruppen mit Anzahl und Merkmalen auf. Nenne pflichtangaben.angenommen dem Nutzer als Annahmen (Feld, Wert, Grund) und gib regelmeldungen mit ihrer Grundlage weiter.\n` +
          `3. teilgruppenMethoden, zusatzphasen, begleitstrang, ansatzVorschlaege (zwei didaktische Ansätze, die zu den Merkmalen passen) und grossformen (Formen für ein größer angelegtes Vorhaben, mit Gründen) sind Vorschläge: biete sie an, ändere den Ablauf nicht selbst. Für eine Teilgruppe hilft \`differentiate_plan\`. Steht kettenWahlKnapp auf true, passt der erste Eintrag von weitereKetten fast genauso gut. Trägt er genannt, ist es der Ablauf aus deiner kettennennung, während die Merkmale einen anderen gewählt haben. In beiden Fällen: nenne ihn als zweiten Ablauf mit seinen gruenden, falls vorhanden, und plane auf Wunsch mit zieltyp neu.\n` +
          `4. Suche bei Bedarf mit \`search_oer\` freie Materialien (immer die exakte \`wwwurl\` übernehmen) und nutze \`elaborate_plan\` (teil ausarbeitung oder material) für Entwurf und Material.\n` +
          `5. Will der Nutzer eine Methode tauschen, hol Kandidaten über \`check_plan\` mit pruefen ["ersatz"] und der Situation; wähle nie selbst eine Methode.\n` +
          `6. Beachte zwingend die FMT-Leitplanken:\n` +
          FMT_GUARDRAILS.map((g, i) => `   ${i + 1}. ${g}`).join('\n')
      )
  );

  server.registerPrompt(
    'audit_lesson_plan',
    {
      description: 'Prüft einen bestehenden Unterrichtsentwurf gegen die Kompositionsregeln (R-00 bis R-12) und die Passungsregeln und schlägt formal gültige Ersatzmethoden vor.',
      argsSchema: {
        entwurf: z.string().max(MAX_TEXT_CHARS).describe('Beschreibung oder JSON-LD eines Unterrichtsablaufs, mit Raum, Zeit, Gruppengröße und Teilgruppen, soweit bekannt')
      }
    },
    async ({ entwurf }) =>
      nachricht(
        `Analysiere folgenden Unterrichtsentwurf mit den FMT-Werkzeugen:\n\n${entwurf}\n\n` +
          `1. Ordne die Phasen mit \`search_methods\` Methoden des Katalogs zu. Fehlen Raum, Zeit, Gruppengröße oder Bildungsstufe, stelle eine kurze Frage danach.\n` +
          `2. Liegt ein Arrangement vor, prüfe es mit \`check_plan\` (Kompositionsregeln R-00 bis R-12); mit den Angaben der Stunde (Kernfelder, facetten) nennt es auch die regelmeldungen der Passungsregeln für die Methoden genau dieses Ablaufs.\n` +
          `3. Die Passungsregeln (Bedarf im Raum, Schrift, Zeit, Lehrende, Teilgruppen; fmt://facets) prüft auch \`plan_scenario\` mit den Angaben der Stunde: nenne ihre regelmeldungen und pflichtangaben.angenommen als Annahmen.\n` +
          `4. Ersatz nur über \`check_plan\` mit pruefen ["ersatz"], pfad und der Situation (raum, ohneSchrift, termine …).\n` +
          `Weise bei jeder Meldung ihre Grundlage aus (formal, [E], [S], [A]) und mache klar, dass ein gültiges Arrangement kein Qualitätsurteil über die Durchführung ist. Beschreibe Gruppen, keine einzelnen Lernenden.`
      )
  );

  server.registerPrompt(
    'adapt_lesson_differentiation',
    {
      description: 'Passt einen Unterrichtsentwurf oder eine einzelne Methode an heterogene Lernvoraussetzungen an (UDL, Zielkonflikte, Teilgruppen und Methodenkontext).',
      argsSchema: {
        szenario: z.string().max(MAX_TEXT_CHARS).describe('Beschreibung der geplanten Stunde, Aktivität oder Methode'),
        lerngruppe: z.string().max(MAX_TEXT_CHARS).describe('Beschreibung der Lerngruppe / Voraussetzungen (z. B. DaZ, ADHS, LRS, Leistungsstarke)')
      }
    },
    async ({ szenario, lerngruppe }) =>
      nachricht(
        `Differenziere folgendes Unterrichtsvorhaben praxistauglich und evidenztransparent:\n\n` +
          `Unterrichtsvorhaben: "${szenario}"\n` +
          `Lerngruppe: "${lerngruppe}"\n\n` +
          `Vorgehen:\n` +
          `1. Erfrage beim Nutzer, was noch fehlt: Teilgruppen mit Anzahl und Merkmalen (z. B. „5 DaZ“, „4 lesen noch nicht“, „2 können sich nicht frei bewegen“), den Raum und die Zahl der Lehrenden. Beschreibe Gruppen, keine einzelnen Lernenden; keine Namen, keine Diagnosen.\n` +
          `2. Rufe \`differentiate_plan\` mit \`text\` und \`lerngruppenText\` (oder \`teilgruppen\` mit \`ohneSchrift\`/\`ohneBewegung\`), dazu \`raum\`, facetten.lehrende und ggf. \`baustein\`, \`maxTechnik\` auf. Merkmals-IDs liefert \`describe_vocabulary\` mit feld "differenzierung".\n` +
          `3. Lies \`teilgruppenImpulse\` je Gruppe und Phase: \`antwort\` (passt, hilfe = die Methode bleibt und die Gruppe bekommt eine Hilfe, tausch = gleichwertige Methode) mit \`beleg\` (Merkmal, Grundlage, Quelle); jede Hilfe nennt unter \`abbau\`, wann sie entfällt. Steht \`ohneMethode: true\`, wurde keine Passung geprüft. \`teilgruppenMethoden\` und \`zusatzphasen\` sind Vorschläge, kein geänderter Plan.\n` +
          `4. Gib \`regelmeldungen\` mit ihrer Grundlage weiter. \`gesperrt\` nennt Merkmale ohne Beleg (z. B. Lerntypen); sie werden nicht ausgewertet, das ist kein Fehler.\n` +
          `5. Übernimm die zurückgegebene UDL-Basis, benenne Zielkonflikte offen mit ihrer Auflösungsstrategie und halte dich bei konkreten Methoden an \`methodenKontext.kernkomponente\`.\n` +
          `6. Trenne klar zwischen der heuristischen Binnendifferenzierungsmatrix (-100 bis +100 %) und empirischen FMT-Evidenzgraden (A–C).`
      )
  );
}
