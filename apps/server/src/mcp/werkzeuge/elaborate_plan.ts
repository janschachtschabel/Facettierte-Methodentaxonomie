import { z } from 'zod';
import { FMT_GUARDRAILS, suchkern, type Arrangement } from '@fmt/core';
import { schemeValues } from '../../catalog-store.js';
import { ARRANGEMENT_FEHLER, MATERIAL_TYPEN, REGEL_GRUNDLAGEN, REGEL_WIRKUNGEN, REGELMELDUNGEN_MAX, regelmeldungenFehler } from '../../eingaben.js';
import { elaborateScenarioCore, generateMaterialCore } from '../../routes/assistant.js';
import { buildElaborateBriefing, buildMaterialBriefing } from '../../llm/briefings.js';
import { PHASENTEXT_MAX_WARTEND, phasentexteSchreiben } from '../../llm/phasentexte.js';
import { LLM_BUDGET_EXCEEDED, serverLlmBudget } from '../../llm/budget.js';
import { MAX_TEXT_CHARS } from '../../routes/validation.js';
import { errorResult, facetten, mitUebersetzt, normalFehler, normalisiereAnfrage, offen, plan, text, textResult, type WerkzeugKontext } from '../schema.js';

const kurz = z.string().max(MAX_TEXT_CHARS);
const liste = <T extends z.ZodTypeAny>(x: T, max = 100) => z.array(x).max(max);

/** Weitere Argumente der Ausarbeitung (wie REST /api/assistant/elaborate). */
const AUSARBEITUNG = {
  arrangement: plan.describe('Früherer Name von plan'),
  fach: kurz,
  didaktischerAnsatz: kurz,
  akteure: kurz,
  lernziele: kurz,
  problemstellung: kurz,
  hinweise: kurz,
  raum: kurz.describe('Raumtyp-Code oder Bezeichnung (Rahmendaten)'),
  anzahl: z.number().int().min(1).describe('Gruppengröße (Rahmendaten)'),
  nachweis: kurz.describe('Code (schriftlich, muendlich, praktisch, produkt) oder Text'),
  hinweiseListe: liste(kurz, 50).describe('hinweise aus plan_scenario'),
  regelmeldungen: liste(
    z.object({
      regel: z.string().min(1).max(MAX_TEXT_CHARS),
      wirkung: z.enum(REGEL_WIRKUNGEN),
      grundlage: z.enum(REGEL_GRUNDLAGEN),
      quelle: kurz.optional(),
      text: z.string().min(1).max(MAX_TEXT_CHARS),
      baustein: kurz.optional(),
      bausteine: liste(kurz, 50).optional()
    }),
    REGELMELDUNGEN_MAX
  ).describe('regelmeldungen aus plan_scenario, unverändert'),
  planungsprofilAngenommen: z.boolean(),
  begleitstrang: liste(z.object({ begleitziel: kurz, baustein: kurz.optional(), name: kurz.optional(), dauerMin: z.number().int().min(1) })).describe(
    'begleitstrang aus plan_scenario'
  ),
  oerRessourcen: liste(
    z
      .object({
        stepKey: kurz.optional(),
        titel: kurz,
        wwwurl: kurz.optional(),
        url: kurz.optional(),
        lizenz: kurz.nullable().optional(),
        notiz: kurz.optional(),
        inhaltstyp: kurz.optional(),
        beschreibung: kurz.optional()
      })
      .refine((o) => Boolean(o.wwwurl || o.url), { message: 'Feld „oerRessourcen“: je Eintrag wwwurl oder url angeben.' })
  ).describe('OER je Phase (stepKey) mit titel und wwwurl aus search_oer'),
  entwurfTeilgruppen: liste(z.object({ id: kurz.optional(), gruppe: kurz, profil: kurz.optional(), anzahl: z.number().int().min(1).optional() }), 50),
  differenzierung: liste(
    z.object({ id: kurz.optional(), gruppe: kurz, profil: kurz.optional(), anzahl: z.number().int().min(1).optional(), matrixMassnahmen: liste(kurz, 50).optional() }),
    50
  ).describe('Teilgruppen mit Maßnahmen aus differentiate_plan'),
  phasen: liste(
    z.object({
      key: kurz,
      orderLabel: kurz,
      phaseLabel: kurz,
      durationMin: z.number().int().min(0),
      methodId: kurz,
      methodName: kurz,
      subgroupMethods: z.record(kurz, z.object({ methodId: kurz, methodName: kurz })).optional(),
      kettenschritt: kurz.optional(),
      wiederkehr: z.boolean().optional()
    })
  ),
  materialien: liste(z.object({ stepKey: kurz.optional(), titel: kurz, typ: kurz.optional(), kurzinhalt: kurz.optional() })),
  useServerLlm: z.boolean().describe('true: Server-LLM statt llmBriefing (nur wenn ausdrücklich gewünscht)'),
  phasentextModell: z.boolean().describe('true: Ablauf je Phase vom kleinen Phasentext-Modell des Servers (ohne LLM, etwa 2 s je Phase)')
};

/** Weitere Argumente des Materials (wie REST /api/assistant/material). */
const MATERIAL = {
  baustein: kurz.describe('Kennung der Methode (oder phase)'),
  fach: kurz,
  phaseLabel: kurz,
  dauerMin: z.number().int().min(1),
  materialTyp: z.enum(MATERIAL_TYPEN),
  hinweise: kurz,
  gruppen: liste(z.object({ label: kurz, profile: kurz, count: z.number().int().min(1).optional(), matrixMeasures: liste(kurz, 20).optional() }), 8).describe(
    'Lerngruppen mit Hilfen (keine Einzelnen)'
  ),
  useServerLlm: z.boolean()
};

export function registriere(ctx: WerkzeugKontext) {
  const { server, store, config } = ctx;
  ctx.argumente.set('elaborate_plan', { ...AUSARBEITUNG, ...MATERIAL });
  /** Bezeichnung eines Codes; anderer Text bleibt. */
  const labelOf = (scheme: string, v: string) => schemeValues(store.bundle, scheme).find((w) => w.id === v)?.label || v;
  server.registerTool(
    'elaborate_plan',
    {
      description:
        'Arbeitet einen Plan ohne Server-LLM aus. ausarbeitung (Standard): Verlaufstabelle und Entwurf mit sieben Kernfeldern, R-00..R-12 geprüft, dazu llmBriefing zum Ausformulieren. ' +
        'material: druckfertige Vorlage (Arbeitsblatt, Quiz …) zur Methode oder Hilfe der phase mit llmBriefing. Kennzeichne, was du erzeugst. Weitere Argumente: describe_vocabulary feld "elaborate_plan".',
      inputSchema: offen({
        plan: plan.optional().describe('Arrangement aus plan_scenario (maschinenlesbar.arrangement)'),
        teil: z.enum(['ausarbeitung', 'material']).optional().describe('ausarbeitung (Standard) oder material'),
        phase: z.string().max(200).optional().describe('material: Kennung der Methode der Phase'),
        text: text('Text der Anfrage').optional(),
        facetten
      })
    },
    async (args) => {
      const { teil = 'ausarbeitung', plan: p, phase, ...rest } = args as Record<string, unknown> & { teil?: string; phase?: string };
      const material = teil === 'material';
      const n = normalisiereAnfrage(store, material ? (({ text: _t, ...x }) => x)(rest) : rest, { eigene: material ? MATERIAL : AUSARBEITUNG, ohne: ['text'] });
      if ('fehler' in n) return normalFehler(n);
      const e = n.eigene as Record<string, unknown>;
      const extra = mitUebersetzt(n.uebersetzt, n.hinweise);
      const budget = () => serverLlmBudget(config).tryTake();
      const t0 = process.hrtime.bigint();
      const dauer = () => Math.round(Number(process.hrtime.bigint() - t0) / 1e4) / 100;

      if (material) {
        const baustein = ((e.baustein as string | undefined) ?? phase ?? '').trim();
        if (!baustein) return errorResult('Feld „phase“: Kennung der Methode angeben.');
        const margs = { ...n.anfrage, ...e, baustein, materialTyp: (e.materialTyp as string | undefined) ?? 'arbeitsblatt' } as never as Parameters<typeof buildMaterialBriefing>[1];
        try {
          const mode = e.useServerLlm && config.llmApiKey ? 'ki' : 'template';
          // Eingabe prüfen, bevor ein Platz des Server-LLM verbraucht wird.
          if (mode === 'ki' && !store.blocksById.has(baustein)) return errorResult('Bitte einen gültigen FMT-Methodenbaustein auswählen.');
          if (mode === 'ki' && !budget()) return errorResult(LLM_BUDGET_EXCEEDED);
          const res = await generateMaterialCore(store, config, {}, { ...(margs as object), mode } as never);
          const briefing = buildMaterialBriefing(store, margs);
          return textResult({ ...res, dauerMs: dauer(), llmBriefing: res.llmBriefing || briefing.llmBriefing, leitplanken: FMT_GUARDRAILS, ...extra });
        } catch (err) {
          return errorResult(err instanceof Error ? err.message : 'Materialgenerierung fehlgeschlagen.');
        }
      }

      const arrangement = (p ?? e.arrangement) as { typ?: unknown } | undefined;
      // Dieselbe Prüfung wie REST /api/assistant/elaborate, vor beiden Wegen.
      if (!arrangement || arrangement.typ !== 'Arrangement') return errorResult(ARRANGEMENT_FEHLER);
      const badMeldung = regelmeldungenFehler(e.regelmeldungen);
      if (badMeldung) return errorResult(badMeldung.fehler);
      try {
        const payload = {
          ...n.anfrage,
          ...e,
          ...(rest.text !== undefined ? { text: rest.text } : {}),
          arrangement: arrangement as unknown as Arrangement,
          // Codes werden zu den Bezeichnungen, die der Entwurf nennt; freier Text bleibt.
          raum: e.raum ? labelOf('raumtyp', e.raum as string) : undefined,
          nachweis: e.nachweis ? labelOf('nachweisform', e.nachweis as string) : undefined
        } as never as Parameters<typeof buildElaborateBriefing>[1];
        if (e.useServerLlm && config.llmApiKey) {
          if (!budget()) return errorResult(LLM_BUDGET_EXCEEDED);
          const res = await elaborateScenarioCore(store, config, {}, payload);
          return textResult({ ...res, leitplanken: FMT_GUARDRAILS, ablaufvorlage: suchkern.SUCHKERN_ABLAUF_HINWEIS, ...extra });
        }
        const briefing = buildElaborateBriefing(store, payload);
        const modell = e.phasentextModell ? store.phasentextModell : null;
        if (modell && modell.warteschlange.wartend < PHASENTEXT_MAX_WARTEND) {
          const res = await phasentexteSchreiben(store, payload, modell);
          return textResult({ ...res, dauerMs: dauer(), llmBriefing: briefing.llmBriefing, leitplanken: FMT_GUARDRAILS, ablaufvorlage: suchkern.SUCHKERN_ABLAUF_HINWEIS, ...extra });
        }
        const ohneModell = e.phasentextModell
          ? { hinweis: modell ? 'Das Phasentext-Modell ist gerade ausgelastet: Sofort-Fassung.' : 'Das Phasentext-Modell ist auf diesem Server nicht geladen: Sofort-Fassung.' }
          : {};
        return textResult({
          quelle: 'deterministisch',
          ...ohneModell,
          dauerMs: dauer(),
          pruefung: briefing.pruefung,
          ausarbeitung: briefing.fallbackMarkdown,
          thematischeTabelle: briefing.fallbackTable,
          entwurf: briefing.entwurf,
          llmBriefing: briefing.llmBriefing,
          leitplanken: FMT_GUARDRAILS,
          ablaufvorlage: suchkern.SUCHKERN_ABLAUF_HINWEIS,
          ...extra
        });
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : 'Ausarbeitung fehlgeschlagen.');
      }
    }
  );
}
