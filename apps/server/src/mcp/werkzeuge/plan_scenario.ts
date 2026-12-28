import { z } from 'zod';
import { suchkern, type MatchRequest } from '@fmt/core';
import { zuordnungsAntwort } from '../../antworten.js';
import { anfrageMitSignalen } from '../../llm/textsignale.js';
import { buildScenarioPlanZeroLlm } from '../../llm/briefings.js';
import { WLO_PRO_PHASE } from '../../wlo-plan.js';
import { MAX_TEXT_CHARS } from '../../routes/validation.js';
import {
  errorResult,
  facetten,
  fehlerResult,
  freierText,
  kernfelder,
  mitUebersetzt,
  normalFehler,
  normalisiereAnfrage,
  offen,
  teilgruppen,
  text,
  textResult,
  type WerkzeugKontext
} from '../schema.js';

/** Weitere Argumente (nicht im Schema gelistet; describe_vocabulary feld "plan_scenario"). */
const EIGENE = {
  limit: z.number().int().min(1).max(100).describe('umfang kandidaten: Höchstzahl der Vorschläge (Standard 10)'),
  lernziele: z.string().max(MAX_TEXT_CHARS).describe('Lernziele in eigenen Worten'),
  didaktischerAnsatz: z.string().max(MAX_TEXT_CHARS).describe('Didaktischer Ansatz in eigenen Worten'),
  includeWloOer: z.boolean().describe('Eine WLO-Liste für den ganzen Plan (wloOerRessourcen); je Phase: wlo'),
  gruppen: teilgruppen.describe('Früherer Name von teilgruppen'),
  merkmaleAusText: z
    .union([z.boolean(), z.array(z.string()).max(20)])
    .describe('Welche Stundenmerkmale, Zielart und Lernhandlung du aus dem Text gelesen hast (Standard alle; Liste der Felder; false: der Nutzer hat alle selbst genannt). Gelesenes zählt mit der Lesung des Servers je zur Hälfte')
};

export function registriere(ctx: WerkzeugKontext) {
  const { server, store } = ctx;
  ctx.argumente.set('plan_scenario', EIGENE);
  server.registerTool(
    'plan_scenario',
    {
      description:
        'Plant eine Stunde ohne Server-LLM: geprüfter Methodenablauf mit Methodendetails, Zeittabelle, Differenzierung, pflichtangaben (fehlt: kurz nachfragen; angenommen: als Annahme nennen) und regelmeldungen. ' +
        'Methoden, Reihenfolge und Dauer übernehmen. umfang voll: dazu Entwurf, llmBriefing, maschinenlesbar; kandidaten: Vorschläge für eine Phase oder einen Ablauf. Werte: describe_vocabulary.',
      inputSchema: offen({
        text: text('Unterrichtsvorhaben in eigenen Worten').optional(),
        ...kernfelder,
        facetten,
        merkmale: z
          .record(z.string().max(80), z.union([z.string().max(200), z.array(z.string().max(200)).max(20)]))
          .optional()
          .describe(
            'Weitere Merkmale der Stunde, die du aus dem Text liest, unter den Namen der Elementmerkmale (Liste und Werte: describe_vocabulary feld "elementmerkmale"), z. B. {"beurteilung":"selbst"}. Ordnen Methoden und Großformen, filtern nichts'
          ),
        teilgruppen,
        umfang: z.enum(['kompakt', 'voll', 'kandidaten']).optional().describe('kompakt (Standard; REST /plan antwortet ohne Angabe voll), voll oder kandidaten'),
        wlo: z
          .union([z.boolean(), z.object({ proPhase: z.number().int().min(1).max(WLO_PRO_PHASE.max).optional() }).strict()])
          .optional()
          .describe(`WLO-Material je Phase (Kacheln): true wählt 0 bis 2 aus, {proPhase ≤ ${WLO_PRO_PHASE.max}} gibt die Trefferliste`)
      })
    },
    async (args) => {
      const { umfang, teilgruppen: gruppen, wlo, ...rest } = args as Record<string, unknown> & { umfang?: string };
      const n = normalisiereAnfrage(store, rest, { eigene: EIGENE, zusatz: { fach: freierText }, ohne: ['text'] });
      if ('fehler' in n) return normalFehler(n);
      // The values come from the user's language model unless it says otherwise; the chain choice weighs them with the server's reading.
      const { limit, gruppen: alteGruppen, merkmaleAusText = true, ...eigene } = n.eigene as { limit?: number; gruppen?: unknown; merkmaleAusText?: boolean | string[] };
      const extra = mitUebersetzt(n.uebersetzt, n.hinweise);
      const t = typeof rest.text === 'string' ? rest.text : undefined;
      if (umfang === 'kandidaten') {
        if (gruppen || alteGruppen) return errorResult('Teilgruppen gelten nur für den Plan (umfang kompakt oder voll) und differentiate_plan.');
        try {
          // Dieselbe Antwort wie REST /api/match (gemeinsamer Baustein).
          const anfrage = await anfrageMitSignalen(store, { ...(t !== undefined ? { text: t, merkmaleAusText } : {}), ...n.anfrage } as MatchRequest);
          return textResult({ ...zuordnungsAntwort(store, anfrage, limit ?? 10), ...extra });
        } catch (e) {
          return errorResult(e instanceof Error ? e.message : 'Ungültige Anfrage.');
        }
      }
      if (!t?.trim()) return errorResult('Bitte ein Feld "text" mit dem Unterrichtsvorhaben übergeben.');
      try {
        const plan = await buildScenarioPlanZeroLlm(store, {
          ...n.anfrage,
          ...eigene,
          merkmaleAusText,
          text: t,
          ...(gruppen || alteGruppen ? { gruppen: (gruppen ?? alteGruppen) as never } : {}),
          ...(wlo !== undefined ? { wlo: wlo as never } : {}),
          umfang: umfang === 'voll' ? 'voll' : 'kompakt'
        } as never);
        return 'fehler' in plan && typeof plan.fehler === 'string' ? fehlerResult({ ...plan }) : textResult({ ...plan, ablaufvorlage: suchkern.SUCHKERN_ABLAUF_HINWEIS, ...extra });
      } catch (e) {
        return errorResult(e instanceof Error ? e.message : 'Szenarioplan fehlgeschlagen.');
      }
    }
  );
}
