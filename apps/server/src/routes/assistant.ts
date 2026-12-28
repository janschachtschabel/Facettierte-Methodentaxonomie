import { anfrageMitSignalen, bevorzugtNachHandlung } from '../llm/textsignale.js';
import crypto from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { FMT_GUARDRAILS, differenzierungOhneKi, extractSubjectAndTopic, gestaltePhase, isRegularGroupId, lernendenSchritte, nenntAblauf, ohneEigeneNummer, phasenVorlage, suchkern, wiederkehrZeile, type Arrangement, type Entwurf, type MatchRequest, type Regelmeldung, type ValidationResult, type WiederkehrNode } from '@fmt/core';
import type { CatalogStore } from '../catalog-store.js';
import type { ServerConfig } from '../config.js';
import { LruTtlCache } from '../llm/cache.js';
import {
  ByokValidationError,
  callChatCompletion,
  callChatCompletionMitEnde,
  callChatCompletionStream,
  extractJsonObject,
  resolveLlmTarget,
  type LlmOverride
} from '../llm/client.js';
import {
  ausarbeitungZusammensetzen,
  buildDifferentiateBriefing,
  buildElaborateBriefing,
  buildMaterialBriefing,
  buildTranslateBriefing,
  translateSystemPrompt,
  translateUserPrompt,
  type DifferentiateBriefingPayload,
  type LlmBriefingPacket
} from '../llm/briefings.js';
import { profilRahmen } from '../llm/entwurf.js';
import { PHASENTEXT_MAX_WARTEND, phasentexteSchreiben } from '../llm/phasentexte.js';
import { InvalidRequestError, isMaterialGroupList } from './validation.js';
import { ARRANGEMENT_FEHLER, MATERIAL_TYPEN, entwurfFelderFehler, teilgruppenFehler } from '../eingaben.js';

export interface ThematicTableRow {
  key: string;
  orderLabel: string;
  phaseLabel: string;
  durationMin: number;
  methodId: string;
  methodName: string;
  methodProcedure: string;
  teacherAction: string;
  learnerAction: string;
  groupAdaptations: Record<string, string>;
  materialsAndOer: string;
  /** Distributed repetition (Wiederkehr node). */
  wiederkehr?: boolean;
  /** Minutes of the repetitions in later sessions: the row then counts 0 minutes in this plan (core wiederkehrZeile). */
  dauerAusserhalbMin?: number;
}

export interface ElaboratePayload {
  arrangement: Arrangement;
  thema?: string;
  fach?: string;
  didaktischerAnsatz?: string;
  akteure?: string;
  hinweise?: string;
  lernziele?: string;
  problemstellung?: string;
  differenzierung?: Array<{
    id?: string;
    gruppe: string;
    profil?: string;
    anzahl?: number;
    matrixMassnahmen?: string[];
  }>;
  /**
   * Subgroups the draft names under Lernvoraussetzungen: only those read from the request or passed in, without
   * matrix scores. Empty when the request names none; absent means `differenzierung` (elaborate, from the web app).
   */
  entwurfTeilgruppen?: Array<{ id?: string; gruppe: string; profil?: string; anzahl?: number }>;
  oerRessourcen?: Array<{
    stepKey?: string;
    titel: string;
    wwwurl?: string;
    url?: string;
    lizenz?: string | null;
    /** Art und Kurzbeschreibung, damit ein LLM das Material in die Phase einarbeiten kann. */
    inhaltstyp?: string;
    beschreibung?: string;
    notiz?: string;
  }>;
  materialien?: Array<{
    stepKey?: string;
    titel: string;
    typ?: string;
    kurzinhalt?: string;
  }>;
  phasen?: Array<{
    key: string;
    orderLabel: string;
    phaseLabel: string;
    durationMin: number;
    methodId: string;
    methodName: string;
    subgroupMethods?: Record<string, { methodId: string; methodName: string }>;
    /** Chain step the phase fills (read from the arrangement). */
    kettenschritt?: string;
    /** Distributed repetition (Wiederkehr node): never the check step or the closing step of the draft. */
    wiederkehr?: boolean;
    /** Minutes of the repetitions in later sessions (durationMin is then 0). */
    dauerAusserhalbMin?: number;
  }>;
  /** Bildungsstufe as code or label; read from the arrangement when absent. */
  bildungsstufe?: string;
  /** Planning profile (scheme planungsprofil); otherwise it follows from the Bildungsstufe. */
  planungsprofil?: string;
  /** The profile was assumed by the matcher (named under pflichtangaben.angenommen). */
  planungsprofilAngenommen?: boolean;
  /** Room as label, class size, larger unit, form of proof and the plan's notes, for the core fields. */
  raum?: string;
  anzahl?: number;
  einheit?: string;
  nachweis?: string;
  /** Whether the lesson or its result is graded; named in the core fields Rahmendaten and Lernerfolg. */
  bewertet?: boolean;
  hinweiseListe?: string[];
  /**
   * Rule messages of the plan (answer field regelmeldungen of /plan, plan_scenario): listed under Reflexion with
   * rule, effect and basis; a note in hinweiseListe with the same text is not listed again.
   */
  regelmeldungen?: Array<Pick<Regelmeldung, 'regel' | 'wirkung' | 'grundlage' | 'text'> & Partial<Pick<Regelmeldung, 'quelle' | 'baustein' | 'bausteine'>>>;
  /** Request text (company words choose the profile betrieb). */
  text?: string;
  /** Accompanying goals (codes of the scheme begleitziel or labels), for the core field Ziele (D3). */
  begleitziel?: string | string[];
  /** Accompanying strand the plan proposes (answer field begleitstrang of the plan), for the core field Ziele (D3). */
  begleitstrang?: Array<{ begleitziel: string; baustein?: string; name?: string; dauerMin: number }>;
}

export interface MaterialPayload {
  baustein: string;
  phaseLabel?: string;
  dauerMin?: number;
  fach?: string;
  thema?: string;
  bildungsstufe?: string;
  materialTyp?: string;
  /** 'schnell' und 'template' rufen nie ein Sprachmodell auf. */
  mode?: 'ki' | 'schnell' | 'template';
  gruppen?: Array<{ label: string; profile: string; count?: number; matrixMeasures?: string[] }>;
  hinweise?: string;
  /** Planning profile (scheme planungsprofil); otherwise it follows from the Bildungsstufe. */
  planungsprofil?: string;
}

function readByokHeaders(req: FastifyRequest, bodyObj?: Record<string, unknown> | null): LlmOverride {
  const h = req.headers;
  const headerStr = (name: string) => {
    const v = h[name];
    return typeof v === 'string' ? v : Array.isArray(v) ? v[0] : undefined;
  };
  const bodyBaseUrl =
    bodyObj && typeof bodyObj.baseUrl === 'string'
      ? bodyObj.baseUrl
      : bodyObj && typeof bodyObj.llmBaseUrl === 'string'
        ? bodyObj.llmBaseUrl
        : undefined;
  return {
    apiKey: headerStr('x-llm-api-key'),
    model: headerStr('x-llm-model'),
    provider: headerStr('x-llm-provider'),
    baseUrl: headerStr('x-llm-base-url') || headerStr('x-llm-endpoint') || bodyBaseUrl
  };
}

/** Subject and topic of a free-text request; the logic lives in @fmt/core so server and web agree. */
export const extractSubjectAndTopicFromText = extractSubjectAndTopic;

function collectUsedBlocks(node: unknown, out = new Set<string>()): Set<string> {
  if (!node || typeof node !== 'object') return out;
  const n = node as Record<string, unknown>;
  if (typeof n.baustein === 'string') out.add(n.baustein);
  if (Array.isArray(n.teile)) n.teile.forEach((x) => collectUsedBlocks(x, out));
  if (Array.isArray(n.begleitend)) n.begleitend.forEach((x) => collectUsedBlocks(x, out));
  if (Array.isArray(n.optionen)) n.optionen.forEach((x) => collectUsedBlocks(x, out));
  if (Array.isArray(n.belegung)) n.belegung.forEach((x) => collectUsedBlocks((x as { inhalt?: unknown }).inhalt, out));
  if (n.haupt) collectUsedBlocks(n.haupt, out);
  return out;
}

export function extractScheduledPhases(
  store: CatalogStore,
  arrangement: Arrangement
): NonNullable<ElaboratePayload['phasen']> {
  const chain = arrangement.zieltyp
    ? store.bundle.ketten.find((k) => k.id === arrangement.zieltyp)
    : undefined;
  const stepLabelById = new Map((chain?.schritte || []).map((s) => [s.id, s.label]));
  const funktionLabel = new Map((store.bundle.schemes.find((s) => s.id === 'lernfunktion')?.werte || []).map((w) => [w.id, w.label]));
  const rows: NonNullable<ElaboratePayload['phasen']> = [];

  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    const n = node as Record<string, unknown>;
    const typ = n.typ;
    if (typ === 'Sequenz' && Array.isArray(n.teile)) {
      n.teile.forEach(visit);
      return;
    }
    if (typ === 'Einsatz' && typeof n.baustein === 'string') {
      const b = store.blocksById.get(n.baustein);
      const idx = rows.length;
      const stepId = typeof n.kettenschritt === 'string' ? n.kettenschritt : undefined;
      const phaseLabel =
        (stepId && stepLabelById.get(stepId)) ||
        (typeof n.titel === 'string' && n.titel.trim()) ||
        // A step without chain step (a named method placed in its own phase) is named after its learning function.
        funktionLabel.get(b?.lernfunktion?.[0] ?? '') ||
        `Phase ${idx + 1}`;
      const durationMin =
        typeof n.dauerMin === 'number' && Number.isFinite(n.dauerMin)
          ? n.dauerMin
          : (b?.dauerMin ?? 15);
      rows.push({
        key: `step-${idx}`,
        orderLabel: String(idx + 1),
        phaseLabel,
        durationMin,
        methodId: n.baustein,
        methodName: b?.name || n.baustein,
        ...(stepId ? { kettenschritt: stepId } : {})
      });
      return;
    }
    if (typ === 'Wiederkehr' && typeof n.baustein === 'string') {
      const b = store.blocksById.get(n.baustein);
      const idx = rows.length;
      // Label and minutes from the core: repetitions in later sessions count 0 minutes in this plan.
      const zeile = wiederkehrZeile(n as unknown as WiederkehrNode, b);
      rows.push({
        key: `step-${idx}`,
        orderLabel: String(idx + 1),
        phaseLabel: zeile.phaseLabel,
        durationMin: zeile.durationMin,
        methodId: n.baustein,
        methodName: b?.name || n.baustein,
        wiederkehr: true,
        ...(zeile.dauerAusserhalbMin != null ? { dauerAusserhalbMin: zeile.dauerAusserhalbMin } : {})
      });
      return;
    }
    if (typ === 'Schleife' && Array.isArray(n.teile)) {
      n.teile.forEach(visit);
      return;
    }
    if (typ === 'Parallel') {
      if (n.haupt) visit(n.haupt);
      return;
    }
    if (typ === 'Wahl' && Array.isArray(n.optionen) && n.optionen.length) {
      visit(n.optionen[0]);
    }
  };

  visit(arrangement.ablauf);
  return rows;
}

export function buildDeterministicThematicTable(
  store: CatalogStore,
  payload: ElaboratePayload
): ThematicTableRow[] {
  const thema = payload.thema?.trim() || payload.arrangement.name;
  const groups = payload.differenzierung || [];
  const oers = payload.oerRessourcen || [];
  const mats = payload.materialien || [];

  const phaseList: NonNullable<ElaboratePayload['phasen']> = payload.phasen?.length
    ? payload.phasen
    : extractScheduledPhases(store, payload.arrangement);

  return phaseList.map((p) => {
    const b = store.blocksById.get(p.methodId);
    const stepOers = oers.filter((o) => !o.stepKey || o.stepKey === p.key);
    const stepMats = mats.filter((m) => !m.stepKey || m.stepKey === p.key);
    // Sofort-Ausarbeitung aus dem Kern: alle Schritte, Rollen und Zeiten, dieselben Texte wie im Baukasten.
    const text = b
      ? gestaltePhase(
          b,
          // Nur ausdrücklich dieser Phase zugeordnetes Material, keine Liste für den ganzen Plan.
          { thema: payload.thema, dauerMin: p.durationMin, eingesetzt: stepOers.filter((o) => o.stepKey).map((o) => o.titel) },
          phasenVorlage(store.bundle, b.kennung)
        )
      : {
          methodProcedure: `Durchführung nach „${p.methodName}“.`,
          teacherAction: `Leitet „${p.methodName}“ an.`,
          learnerAction: `Arbeiten nach „${p.methodName}“.`,
          material: ''
        };

    const groupAdaptations: Record<string, string> = {};
    for (const g of groups) {
      const gKey = g.id || g.gruppe;
      const alt = p.subgroupMethods?.[gKey];
      if (alt) {
        groupAdaptations[gKey] = `Alternative Methode: ${alt.methodName} zum Thema „${thema}“ (${g.profil || 'Teilgruppe'}).`;
      } else {
        groupAdaptations[gKey] =
          differenzierungOhneKi(b, { profile: g.profil, matrixMeasures: g.matrixMassnahmen }) ||
          (g.profil ? `Anpassung an die Gruppe: ${g.profil}.` : 'Arbeitet nach dem Ablauf der Phase.');
      }
    }

    const matParts: string[] = [];
    if (stepMats.length) {
      matParts.push(stepMats.map((m) => `Material: ${m.titel}`).join(' · '));
    }
    if (stepOers.length) {
      matParts.push(
        stepOers
          .map((o) => {
            const href = o.wwwurl || o.url || '';
            return `WLO-OER: ${o.titel}${href ? ` (${href})` : ''}`;
          })
          .join(' · ')
      );
    }
    if (text.material) matParts.push(text.material);

    return {
      key: p.key,
      orderLabel: p.orderLabel,
      phaseLabel: p.phaseLabel,
      durationMin: p.durationMin,
      methodId: p.methodId,
      methodName: p.methodName,
      methodProcedure: text.methodProcedure,
      teacherAction: text.teacherAction,
      learnerAction: text.learnerAction,
      groupAdaptations,
      materialsAndOer: matParts.join(' | ') || 'Kein besonderes Material',
      ...(p.wiederkehr ? { wiederkehr: true } : {}),
      ...(p.dauerAusserhalbMin != null ? { dauerAusserhalbMin: p.dauerAusserhalbMin } : {})
    };
  });
}

const sharedElaborateCache = new LruTtlCache<{ ausarbeitung: string; thematischeTabelle: ThematicTableRow[] }>(
  120,
  30 * 60 * 1000
);
const sharedMaterialCache = new LruTtlCache<string>(120, 30 * 60 * 1000);

const hashKey = (parts: unknown[]) =>
  crypto.createHash('sha256').update(JSON.stringify(parts)).digest('hex');

/** Hinweis, wenn ohne Sprachmodell geantwortet wird, weil keines verbunden ist. */
export const OHNE_LLM_HINWEIS =
  'Kein Sprachmodell verbunden: Sofort-Fassung aus der Methodendatenbank. Aufgaben und Fachinhalte zum Thema ergänzt ein eigenes Sprachmodell (KI-Einstellungen oder llmBriefing über /api/assistant/briefing).';

/** Betriebsarten, die nie ein Sprachmodell aufrufen („template“ ist der frühere Name beim Material). */
const istSchnell = (mode: unknown) => mode === 'schnell' || mode === 'template';
/** Die Ausarbeitung kennt dazu „briefing“ (Sofort-Fassung mit Prompt-Paket). */
const istSchnelleAusarbeitung = (mode: unknown) => istSchnell(mode) || mode === 'briefing';

const PHASENTEXT_FEHLT = 'Das Phasentext-Modell ist auf diesem Server nicht geladen (FMT_PHASENTEXT_DIR, FMT_PHASENTEXT_REPO). Die Sofort-Ausarbeitung (mode "schnell") geht ohne.';
const PHASENTEXT_AUSGELASTET = 'Das Phasentext-Modell ist gerade ausgelastet. Bitte in einer Minute erneut versuchen.';

/** The assigned material stays in the plan even if the model leaves it out: title and link are added to the material cell. */
function mitMaterial(body: ElaboratePayload, key: string, zelle: string): string {
  return (body.oerRessourcen || [])
    .filter((o) => o.stepKey === key)
    .reduce((z, o) => {
      const link = o.wwwurl || o.url;
      return z.includes(link || o.titel) ? z : `${z} · ${o.titel}${link ? ` (${link})` : ''}`;
    }, zelle);
}

export async function elaborateScenarioCore(
  store: CatalogStore,
  config: ServerConfig,
  override: LlmOverride,
  body: ElaboratePayload
): Promise<{
  quelle: 'llm' | 'deterministisch';
  gecacht: boolean;
  pruefung: ValidationResult;
  ausarbeitung: string;
  thematischeTabelle: ThematicTableRow[];
  /** Draft with the seven core fields in the terms of the planning profile (from the deterministic table). */
  entwurf?: Entwurf;
  meta?: {
    teilprompts: number;
    erfolgreich: number;
    fehlgeschlagen: number;
    /** Answers that stopped at the token limit (their part keeps the checked content). */
    abgeschnitten: number;
    dauerMs: number;
    /** Each call with its time: the slowest one sets the waiting time. */
    teile: Array<{ art: 'rahmen' | 'phasen'; ms: number; ok: boolean }>;
  };
}> {
  const startedAt = Date.now();
  const pruefung = store.validator.validate(body.arrangement, store.exampleRegistry);

  // Draft with the seven core fields; the same prompts as the briefing for the caller's own LLM (guardrails, terms).
  const briefing = buildElaborateBriefing(store, body);
  const entwurf = briefing.entwurf;
  const fallbackTable = briefing.fallbackTable;
  const target = resolveLlmTarget(config, override);
  if (!target) {
    return {
      quelle: 'deterministisch',
      gecacht: false,
      pruefung,
      ausarbeitung: briefing.fallbackMarkdown,
      thematischeTabelle: fallbackTable,
      entwurf
    };
  }

  const cacheKey = hashKey([
    'elaborate-v8',
    store.bundle.versionHash,
    target.model,
    body.bildungsstufe || '',
    body.planungsprofil || '',
    body.planungsprofilAngenommen || false,
    body.raum || '',
    body.anzahl ?? null,
    body.einheit || '',
    body.nachweis || '',
    body.bewertet ?? null,
    body.hinweiseListe || null,
    body.regelmeldungen || null,
    body.begleitziel || null,
    body.begleitstrang || null,
    body.text || '',
    body.thema || '',
    body.fach || '',
    body.didaktischerAnsatz || '',
    body.akteure || '',
    body.lernziele || '',
    body.problemstellung || '',
    body.hinweise || '',
    body.differenzierung || null,
    body.oerRessourcen || null,
    body.materialien || null,
    body.phasen || null,
    body.arrangement
  ]);

  if (!target.isByok) {
    const cached = sharedElaborateCache.get(cacheKey);
    if (cached) {
      return { quelle: 'llm', gecacht: true, pruefung, ...cached, entwurf };
    }
  }

  const subTimeoutMs = Math.max(config.llmTimeoutMs, 60000);
  const optionen = (p: { jsonMode: boolean; maxTokens: number }) => ({
    jsonMode: p.jsonMode,
    maxTokens: p.maxTokens,
    timeoutMs: subTimeoutMs,
    reasoningEffort: config.llmReasoningEffort
  });
  /** One call with its time, so that meta names the slowest part. */
  const timed = async (art: 'rahmen' | 'phasen', p: { systemPrompt: string; userPrompt: string; jsonMode: boolean; maxTokens: number }) => {
    const t0 = Date.now();
    try {
      const r = await callChatCompletionMitEnde(
        target,
        [
          { role: 'system', content: p.systemPrompt },
          { role: 'user', content: p.userPrompt }
        ],
        optionen(p)
      );
      return { ...r, art, ms: Date.now() - t0 };
    } catch (e) {
      throw Object.assign(e instanceof Error ? e : new Error(String(e)), { art, ms: Date.now() - t0 });
    }
  };

  // All calls at once: the short core-field text and the phase batches (at most MAX_TABLE_BATCHES, two phases each).
  // No call writes the whole draft again; the Verlaufsplan is put together from the phase rows.
  const [rahmenSettled, ...batchSettled] = await Promise.allSettled([
    timed('rahmen', briefing.rahmenPrompt),
    ...briefing.tableBatches.map((b) => timed('phasen', b.prompt))
  ]);

  type LlmRow = {
    key?: string;
    methodProcedure?: string;
    teacherAction?: string;
    learnerAction?: string;
    groupAdaptations?: Record<string, string>;
    materialsAndOer?: string;
  };
  const llmRowsByKey = new Map<string, LlmRow>();
  let succeeded = 0;
  let failed = 0;
  let abgeschnitten = 0;
  let firstError: Error | null = null;
  const teile: Array<{ art: 'rahmen' | 'phasen'; ms: number; ok: boolean }> = [];
  const fehler = (reason: unknown) => {
    failed++;
    const err = reason instanceof Error ? reason : new Error(String(reason));
    if (!firstError) firstError = err;
    const r = reason as { art?: 'rahmen' | 'phasen'; ms?: number };
    if (r?.art) teile.push({ art: r.art, ms: r.ms ?? 0, ok: false });
  };

  for (const res of batchSettled) {
    if (res.status === 'rejected') {
      fehler(res.reason);
      continue;
    }
    const parsed = extractJsonObject(res.value.content) as { thematischeTabelle?: LlmRow[] } | null;
    const rows = Array.isArray(parsed?.thematischeTabelle) ? parsed!.thematischeTabelle : [];
    const gueltig = rows.filter((r) => r && typeof r.key === 'string' && r.key.trim());
    if (!gueltig.length) {
      // Cut off or not JSON: the phases keep their checked rows.
      failed++;
      if (res.value.abgeschnitten) abgeschnitten++;
      if (!firstError) firstError = new Error('Die KI-Antwort für einen Phasenabschnitt war kein gültiges JSON.');
      teile.push({ art: 'phasen', ms: res.value.ms, ok: false });
      continue;
    }
    succeeded++;
    teile.push({ art: 'phasen', ms: res.value.ms, ok: true });
    for (const r of gueltig) llmRowsByKey.set(r.key!.trim(), r);
  }

  let rahmenText: string | null = null;
  let rahmenAbgeschnitten = false;
  if (rahmenSettled.status === 'fulfilled' && rahmenSettled.value.content.trim()) {
    succeeded++;
    rahmenText = rahmenSettled.value.content.trim();
    rahmenAbgeschnitten = rahmenSettled.value.abgeschnitten;
    if (rahmenAbgeschnitten) abgeschnitten++;
    teile.push({ art: 'rahmen', ms: rahmenSettled.value.ms, ok: true });
  } else if (rahmenSettled.status === 'rejected') {
    fehler(rahmenSettled.reason);
  } else {
    failed++;
    teile.push({ art: 'rahmen', ms: rahmenSettled.value.ms, ok: false });
  }

  if (succeeded === 0) {
    throw firstError || new Error('KI-Ausgestaltung fehlgeschlagen.');
  }

  const text = (v: unknown, base: string) => (typeof v === 'string' && v.trim() ? v.trim() : base);
  const mergedTable: ThematicTableRow[] = fallbackTable.map((baseRow) => {
    const match = llmRowsByKey.get(baseRow.key);
    if (!match) return baseRow;
    const mergedGroups: Record<string, string> = { ...baseRow.groupAdaptations };
    if (match.groupAdaptations && typeof match.groupAdaptations === 'object') {
      for (const [gk, gv] of Object.entries(match.groupAdaptations)) {
        if (typeof gv === 'string' && gv.trim()) mergedGroups[gk] = gv.trim();
      }
    }
    return {
      ...baseRow,
      methodProcedure: text(match.methodProcedure, baseRow.methodProcedure),
      teacherAction: text(match.teacherAction, baseRow.teacherAction),
      learnerAction: text(match.learnerAction, baseRow.learnerAction),
      groupAdaptations: mergedGroups,
      materialsAndOer: mitMaterial(body, baseRow.key, text(match.materialsAndOer, baseRow.materialsAndOer))
    };
  });

  const ausarbeitung = ausarbeitungZusammensetzen(store, body, pruefung, mergedTable, rahmenText, rahmenAbgeschnitten);

  const meta = {
    teilprompts: 1 + briefing.tableBatches.length,
    erfolgreich: succeeded,
    fehlgeschlagen: failed,
    abgeschnitten,
    dauerMs: Date.now() - startedAt,
    teile
  };
  const result = { ausarbeitung, thematischeTabelle: mergedTable };
  if (!target.isByok && failed === 0 && abgeschnitten === 0) sharedElaborateCache.set(cacheKey, result);
  return { quelle: 'llm', gecacht: false, pruefung, ...result, entwurf, meta };
}

export async function generateMaterialCore(
  store: CatalogStore,
  config: ServerConfig,
  override: LlmOverride,
  body: MaterialPayload,
  /** When given, the language model answer is streamed and each piece of text goes here. */
  onDelta?: (text: string) => void
): Promise<{
  quelle: 'llm' | 'deterministisch';
  gecacht: boolean;
  material: string;
  baustein: string;
  llmBriefing?: LlmBriefingPacket;
}> {
  const methodId = typeof body.baustein === 'string' ? body.baustein.trim() : '';
  const block = store.blocksById.get(methodId);
  if (!block) {
    throw new InvalidRequestError('Bitte einen gültigen FMT-Methodenbaustein auswählen.');
  }
  if (body.gruppen != null && !isMaterialGroupList(body.gruppen)) {
    throw new InvalidRequestError('Feld „gruppen“: erwartet wird eine Liste von Objekten mit label.');
  }

  const materialTyp = body.materialTyp || 'arbeitsblatt';
  const target = istSchnell(body.mode) ? null : resolveLlmTarget(config, override);
  if (!target) {
    const fachLabel = body.fach?.trim() || 'Unterricht';
    const themaLabel = body.thema?.trim() || block.name;
    const dauer = body.dauerMin || block.dauerMin;
    // No silent default: without a Bildungsstufe the template says so; the planning profile names the learners.
    const rahmen = profilRahmen(store, { planungsprofil: body.planungsprofil, bildungsstufe: body.bildungsstufe });
    const stufe = rahmen.stufe;
    const steps = (block.durchfuehrung || []).map(ohneEigeneNummer);
    // Auf Blättern für Lernende stehen nur Schritte, in denen sie selbst etwas tun.
    const eigeneSchritte = lernendenSchritte(block.durchfuehrung || [], phasenVorlage(store.bundle, block.kennung)).map(ohneEigeneNummer);
    const cores = (block.kernkomponente || []).map((k) => k.name);
    const risks = block.qualitaetsrisiko || [];

    const typeHeading: Record<(typeof MATERIAL_TYPEN)[number], string> = {
      arbeitsblatt: 'Gestuftes Arbeitsblatt',
      infoblatt: 'Strukturiertes Infoblatt',
      quiz: 'Kurz-Quiz / Abruftest (ohne Notendruck)',
      checkliste: 'Schritt-für-Schritt-Checkliste',
      versuchsanleitung: 'Beobachtungs- & Versuchsanleitung',
      diskussionskarten: 'Diskussions- & Impulskarten',
      glossar: 'Fachbegriffs-Glossar & Satzstarter'
    };

    const bodySections: string[] = [];
    if (materialTyp === 'versuchsanleitung') {
      bodySections.push(
        '## 1. Fragestellung & eigene Vorhersage',
        `- **Leitfrage zum Thema „${themaLabel}“:** _[Konkrete Beobachtungs- oder Forschungsfrage ergänzen]_`,
        '- **Meine Vorhersage vor dem Versuch:** Ich vermute, dass ________________________, weil ________________________.',
        '',
        '## 2. Materialien & Durchführung',
        ...(block.material?.length ? [`- **Benötigtes Material:** ${block.material.join(', ')}`] : []),
        ...steps.map((s, i) => `${i + 1}. ${s}`),
        '',
        '## 3. Beobachtung & Erklärung',
        '| Beobachtung / Messwert | Vergleich mit Vorhersage | Fachliche Erklärung |',
        '|---|---|---|',
        '| | | |',
        '| | | |'
      );
    } else if (materialTyp === 'quiz') {
      bodySections.push(
        '## Abruf- & Diagnosefragen (ohne Notendruck)',
        `Bearbeite die Fragen zu **${themaLabel}** zunächst allein aus dem Gedächtnis (ca. ${Math.min(10, dauer)} min).`,
        '',
        `1. **Basisfrage (AFB I):** Nenne zwei zentrale Merkmale oder Begriffe zu „${themaLabel}“.`,
        `2. **Verständnisfrage (AFB II):** Erkläre in eigenen Worten den Zusammenhang bei „${themaLabel}“ anhand eines Beispiels.`,
        `3. **Typische Fehlvorstellung prüfen (AFB II):** Prüfe folgende Aussage auf Richtigkeit und begründe kurz: _[Typische Fehlvorstellung zu ${themaLabel} einfügen]_`,
        `4. **Transferfrage (AFB III):** Übertrage das Prinzip auf eine neue Alltagssituation.`,
        '',
        '## Selbstcheck & Musterlösung (für die Auswertung)',
        '- **Abgleich:** Markiere sichere Antworten (✓) und offene Punkte (?) für die nächste Wiederholung.'
      );
    } else if (materialTyp === 'checkliste') {
      bodySections.push(
        `## Schritt-für-Schritt-Checkliste (${block.name})`,
        ...eigeneSchritte.map((s) => `- [ ] ${s}`),
        ...cores.map((c) => `- [ ] Qualitätskriterium beachtet: **${c}**`),
        '',
        '## Abschluss-Check',
        `- [ ] Ich kann die Kernaussage zu **${themaLabel}** in 2 Sätzen erklären.`,
        '- [ ] Offene Frage für die Sicherungsphase notiert: ________________________'
      );
    } else if (materialTyp === 'diskussionskarten') {
      bodySections.push(
        `## Impuls- & Rollenkarten zu „${themaLabel}“`,
        '> **Karte 1 – Pro / Befürwortung:** Sammle 2 sachliche Argumente und ein konkretes Beispiel für die These.',
        '> **Karte 2 – Contra / Einwand:** Formuliere 2 begründete Gegenargumente oder Risiken.',
        '> **Karte 3 – Praxis / Alltag:** Zeige, wie sich das Thema im Alltag oder in der Region auswirkt.',
        '> **Karte 4 – Moderation & Zusammenfassung:** Achte auf faire Redezeit und fasse am Ende die stärksten Punkte zusammen.',
        '',
        '## Gesprächsablauf',
        ...steps.map((s, i) => `${i + 1}. ${s}`)
      );
    } else if (materialTyp === 'glossar') {
      bodySections.push(
        `## Fachbegriffs-Glossar zu „${themaLabel}“`,
        '| Fachbegriff | Erklärung in eigenen Worten | Beispiel / Skizze |',
        '|---|---|---|',
        `| _Begriff 1 (${themaLabel})_ | | |`,
        '| _Begriff 2_ | | |',
        '| _Begriff 3_ | | |',
        '',
        '## Sprachsensible Satzstarter',
        '- *„Mir fällt bei … auf, dass …“*',
        '- *„Ich vermute …, weil …“*',
        '- *„Im Vergleich zu … zeigt sich, dass …“*',
        '- *„Zusammenfassend lässt sich sagen, dass …“*'
      );
    } else if (materialTyp === 'infoblatt') {
      bodySections.push(
        `## Kernkonzepte zu „${themaLabel}“`,
        `- **Leitidee (${fachLabel}):** _[Zentrale Erklärung oder Definition zu „${themaLabel}“ ergänzen]_`,
        `- **Warum ist das wichtig?** ${block.problem || 'Hilft, fachliche Zusammenhänge sicher zu durchdringen.'}`,
        '',
        '## Leitfragen zum Verstehen',
        ...steps.slice(0, 3).map((s, i) => `${i + 1}. ${s} *(bezogen auf ${themaLabel})*`),
        '',
        '## Merksatz & Beispiel',
        `> **Merke:** _[Prägnanter Merksatz oder Formel zu „${themaLabel}“]_`
      );
    } else {
      // Gestuftes Arbeitsblatt (default)
      bodySections.push(
        `## Arbeitsauftrag (${block.name} am Thema „${themaLabel}“)`,
        ...eigeneSchritte.map((s, i) => `${i + 1}. ${s}`),
        '',
        '## Gestufte Aufgaben',
        `- **★ Basis (Einstieg & Sicherung):** Nutze die Vorlage / Satzstarter und bearbeite den ersten Teilauftrag zu *${themaLabel}*.`,
        `- **★★ Regel (Kernanforderung):** Bearbeite die Hauptaufgabe zu *${themaLabel}* vollständig und begründe deinen Lösungsweg.`,
        `- **★★★ Vertiefung (Transfer):** Übertrage dein Ergebnis auf ein neues Alltagsbeispiel oder prüfe einen möglichen Denkfehler.`
      );
    }

    const template = [
      `# ${typeHeading[materialTyp as (typeof MATERIAL_TYPEN)[number]] || materialTyp}: ${fachLabel} – ${themaLabel}`,
      '',
      `**Methode:** ${block.name} · **Phase:** ${body.phaseLabel || 'Unterrichtsphase'} · **Dauer:** ${dauer} min · **Zielgruppe:** ${stufe} · ${rahmen.begriffe.lernende}`,
      ...(body.hinweise ? ['', `> **Zusatzauftrag:** ${body.hinweise}`] : []),
      '',
      ...bodySections,
      '',
      ...(body.gruppen?.length
        ? [
            '## Binnendifferenzierung (aus Matrix)',
            ...body.gruppen.map(
              (g) =>
                `- **${g.label}${g.count ? ` (${g.count} Pers.)` : ''}:** ${g.matrixMeasures?.slice(0, 3).join('; ') || g.profile}`
            ),
            ''
          ]
        : []),
      `## Hinweise ${rahmen.begriffe.fuerLehrende} (FMT-Katalog)`,
      ...cores.map((c) => `- **Kernkomponente:** ${c}`),
      ...risks.map((r) => `- **Qualitätsrisiko im Blick behalten:** ${r}`),
      '',
      '_Struktur-Vorlage ohne LLM erzeugt (sofort bearbeitbar & isoliert druckbar) · FMT · CC BY 4.0_'
    ].join('\n');
    const briefing = buildMaterialBriefing(store, body);
    return {
      quelle: 'deterministisch',
      gecacht: false,
      material: template,
      baustein: block.name,
      llmBriefing: briefing.llmBriefing
    };
  }

  const cacheKey = hashKey([
    'material-v2',
    store.bundle.versionHash,
    target.model,
    methodId,
    materialTyp,
    body.fach || '',
    body.thema || '',
    body.bildungsstufe || '',
    body.planungsprofil || '',
    body.dauerMin || block.dauerMin,
    body.gruppen || [],
    body.hinweise || ''
  ]);
  const materialRahmen = profilRahmen(store, { planungsprofil: body.planungsprofil, bildungsstufe: body.bildungsstufe });

  if (!target.isByok) {
    const cached = sharedMaterialCache.get(cacheKey);
    if (cached) {
      return { quelle: 'llm', gecacht: true, material: cached, baustein: block.name };
    }
  }

  const systemPrompt =
    'Du erstellst direkt im Unterricht einsetzbares, druckfertiges Lehrmaterial (klares deutsches Markdown) auf Basis einer konkreten FMT-Unterrichtsmethode.\n' +
    'STRUKTUR:\n' +
    '1. **Kopfzeile** (Titel, Fach, Thema, Methode, Zeitrahmen)\n' +
    '2. **Klare Arbeitsaufträge / Inhalt** – exakt passend zur gewählten FMT-Methode und deren Durchführungsschritten\n' +
    '3. **Binnendifferenzierung** – sofern Lerngruppen und Matrix-Maßnahmen übergeben wurden, kennzeichne Hilfen (★ Basis / Satzstarter) und Erweiterungen (★★★ Vertiefung)\n' +
    '4. **Erwartungshorizont / Lehrkraft-Hinweise** (kurze Musterlösungen & typische Fehlvorstellungen)\n' +
    'Erfinde keine falschen Quellen-URLs.';

  const userPrompt =
    `MATERIALTYP: ${materialTyp}\n` +
    `Fach: ${body.fach || 'nicht angegeben'} · Thema: ${body.thema || 'nicht angegeben'} · Bildungsstufe: ${materialRahmen.stufe}\n` +
    `${materialRahmen.zeile}\n` +
    `Phase: ${body.phaseLabel || 'Unterrichtsphase'} · Dauer: ${body.dauerMin || block.dauerMin} min\n` +
    (body.hinweise ? `Zusätzliche Hinweise: ${body.hinweise}\n` : '') +
    (body.gruppen?.length ? `\nAktive Lerngruppen & Binnendifferenzierung:\n${JSON.stringify(body.gruppen, null, 2)}\n` : '') +
    `\nFMT-Methode:\n${JSON.stringify(
      {
        name: block.name,
        kurzbeschreibung: block.kurzbeschreibung,
        durchfuehrung: block.durchfuehrung,
        material: block.material,
        kernkomponente: block.kernkomponente.map((k) => k.name),
        qualitaetsrisiko: block.qualitaetsrisiko
      },
      null,
      2
    )}`;

  const nachrichten = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user' as const, content: userPrompt }
  ];
  const optionen = {
    jsonMode: false,
    maxTokens: 5000,
    timeoutMs: Math.max(config.llmTimeoutMs, 60000),
    reasoningEffort: config.llmReasoningEffort
  };
  const material = onDelta
    ? (await callChatCompletionStream(target, nachrichten, optionen, onDelta)).content
    : await callChatCompletion(target, nachrichten, optionen);
  if (!target.isByok) sharedMaterialCache.set(cacheKey, material);
  return { quelle: 'llm', gecacht: false, material, baustein: block.name };
}

export function registerAssistantRoutes(app: FastifyInstance, store: CatalogStore, config: ServerConfig) {
  const ajv = new Ajv2020({ strict: false, validateFormats: false, allErrors: true });
  const validateAnfrage = ajv.compile(store.anfrageSchemaObj);
  const translateCache = new LruTtlCache<{ anfrage: MatchRequest; vomModell: string[]; weggelassen: string[] }>(config.llmCacheMax, config.llmCacheTtlMs);
  const diffCache = new LruTtlCache<Record<string, Array<{ groupId: string; groupLabel: string; measure: string }>>>(
    config.llmCacheMax,
    config.llmCacheTtlMs
  );

  const rateLimitConfig = { rateLimit: { max: config.llmRateLimitPerMin, timeWindow: '1 minute' } };
  /**
   * Für Routen mit schnellem Modus: Anfragen ohne Sprachmodell zählen getrennt und nach der Grenze der übrigen API. Nur für
   * Routen, die denselben Test (ohneLlm) vor jedem Aufruf des Sprachmodells anwenden; sonst umginge mode das LLM-Limit.
   */
  const limitMitSchnell = (ohneLlm: (mode: unknown) => boolean) => {
    const schnell = (req: FastifyRequest) => ohneLlm((req.body as { mode?: unknown } | null | undefined)?.mode);
    return {
      rateLimit: {
        // Nach dem Lesen des Bodys, weil mode darin steht.
        hook: 'preHandler' as const,
        max: (req: FastifyRequest) => (schnell(req) ? config.apiRateLimitPerMin : config.llmRateLimitPerMin),
        keyGenerator: (req: FastifyRequest) => (schnell(req) ? `${req.ip}:schnell` : req.ip),
        timeWindow: '1 minute'
      }
    };
  };

  // Request fields a caller may send next to the text (all of matcher.felder() except text).
  const anfrageFelder = store.matcher.felder().map((f) => f.feld).filter((f) => f !== 'text');
  /** Structured fields of a body (they win over what the text or the language model reads); a German error when invalid. */
  const festgelegteFelder = (body: Record<string, unknown> | null | undefined): { felder: Record<string, unknown>; fehler?: string } => {
    const felder: Record<string, unknown> = {};
    for (const f of anfrageFelder) {
      const v = body?.[f];
      if (v !== undefined && v !== null && v !== '') felder[f] = v;
    }
    if (Object.keys(felder).length && !validateAnfrage(felder)) {
      const e = validateAnfrage.errors?.[0];
      const feld = e?.instancePath?.split('/').filter(Boolean)[0];
      return { felder, fehler: `Feld „${feld || 'Anfrage'}“: ${feld ? 'unbekannter oder ungültiger Wert' : 'ungültig'}.` };
    }
    return { felder };
  };

  /**
   * What of a language model's answer the request takes: unknown fields and invented codes cost only themselves, not the
   * whole answer; weggelassen names them.
   */
  const gueltigeFelder = (antwort: Record<string, unknown>): { felder: Record<string, unknown>; weggelassen: string[] } => {
    const felder: Record<string, unknown> = {};
    const weggelassen: string[] = [];
    const gilt = (feld: string, wert: unknown) =>
      validateAnfrage({ [feld]: wert }) && (!/^handlung2?$/.test(feld) || store.suchkern.suche.aktionen.has(String(wert)));
    for (const [feld, wert] of Object.entries(antwort)) {
      if (feld === 'text' || wert == null || wert === '') continue;
      if (gilt(feld, wert)) {
        felder[feld] = wert;
        continue;
      }
      weggelassen.push(feld);
      const rest = Array.isArray(wert) ? wert.filter((x) => gilt(feld, [x])) : [];
      if (rest.length) felder[feld] = rest;
    }
    return { felder, weggelassen };
  };

  /** Request and features read by the model from its answer, or null when it holds no more valid than invented fields. */
  const anfrageAusAntwort = (text: string, antwort: Record<string, unknown>, festgelegt: Record<string, unknown>) => {
    const { felder, weggelassen } = gueltigeFelder(antwort);
    if (Object.keys(felder).length <= weggelassen.length) return null;
    // A chain the model names on its own would overrule the features it read, and fits far less often
    // (evaluation/ansaetze/app-auftrag/LIESMICH.md: 74,5 % instead of 87,5 % of 200 lessons). Only a chain the text asks for counts.
    const genannt = store.bundle.ketten.find((k) => k.id === felder.zieltyp);
    if (genannt && !nenntAblauf(text, genannt)) {
      delete felder.zieltyp;
      if (!felder.modus && !felder.lernfunktion && !felder.liefert) felder.modus = 'ablauf';
    }
    // The text stays in the request, so the matcher reads it exactly as in the rule path (named methods,
    // negations, topic, subgroups). The LLM fields are explicit fields and take precedence over that reading.
    const base: Record<string, unknown> = { ...felder, ...festgelegt, text };
    const merged: Record<string, unknown> = { ...base };
    if (!merged.modus && (merged.zieltyp || merged.zielart) && !merged.lernfunktion && !merged.liefert) merged.modus = 'ablauf';
    const anfrage = (validateAnfrage(merged) ? merged : base) as MatchRequest;
    // As in /api/plan: the learning action (stated, or as the language model read it) orders the methods of each step.
    const handlung = typeof anfrage.handlung === 'string' && store.suchkern.suche.aktionen.has(anfrage.handlung) ? anfrage.handlung : undefined;
    const handlung2 = typeof anfrage.handlung2 === 'string' && store.suchkern.suche.aktionen.has(anfrage.handlung2) ? anfrage.handlung2 : undefined;
    if (handlung && !anfrage.bevorzugt?.length) anfrage.bevorzugt = bevorzugtNachHandlung(store, { handlung, handlung2 });
    // What the language model read counts next to the local reader; what the caller set (festgelegt) wins.
    return { anfrage, vomModell: Object.keys(felder).filter((k) => !(k in festgelegt)), weggelassen };
  };

  /** Answer of the translation (server and browser path): the local reader fills what the language model left open. */
  const uebersetzungsAntwort = async (text: string, u: { anfrage: MatchRequest; vomModell: string[]; weggelassen: string[] }, gecacht: boolean) => {
    const { fach, thema } = extractSubjectAndTopicFromText(text);
    return {
      quelle: 'llm',
      gecacht,
      erkanntesFach: fach,
      erkanntesThema: thema,
      anfrage: u.anfrage,
      ...(u.weggelassen.length ? { weggelassen: u.weggelassen } : {}),
      ergebnis: store.matcher.zuordnen(await anfrageMitSignalen(store, { ...u.anfrage, merkmaleAusText: u.vomModell })),
      leitplanken: FMT_GUARDRAILS
    };
  };

  /** Answer without a language model: the rules read the text, the set fields win. */
  const regelAntwort = async (text: string, festgelegt: Record<string, unknown>, hinweis: string) => {
    const { fach, thema } = extractSubjectAndTopicFromText(text);
    const ergebnis = store.matcher.zuordnen(await anfrageMitSignalen(store, { ...festgelegt, text } as MatchRequest));
    return {
      quelle: 'regeln-fallback',
      gecacht: false,
      hinweis,
      erkanntesFach: fach,
      erkanntesThema: thema,
      anfrage: { ...ergebnis.kriterien, ...festgelegt },
      ergebnis,
      leitplanken: FMT_GUARDRAILS
    };
  };
  const OHNE_GUELTIGES_FELD = 'LLM-Ausgabe entsprach nicht dem FMT-Schema – Regel-Zuordnung als Fallback genutzt.';

  app.post('/api/assistant/translate', { config: rateLimitConfig }, async (req, reply) => {
    const body = req.body as ({ text?: string } & Record<string, unknown>) | null;
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) return reply.code(400).send({ fehler: 'Bitte ein Szenario im Feld „text“ angeben.' });
    if (text.length > 4000) return reply.code(400).send({ fehler: 'Eingabetext zu lang (max. 4000 Zeichen).' });
    // Structured fields (e.g. the completions of the Baukasten) are merged with the text; they always win.
    const { felder: festgelegt, fehler: feldFehler } = festgelegteFelder(body);
    if (feldFehler) return reply.code(400).send({ fehler: feldFehler });

    let target;
    try {
      target = resolveLlmTarget(config, readByokHeaders(req, body as Record<string, unknown> | null));
    } catch (e) {
      if (e instanceof ByokValidationError) return reply.code(400).send({ fehler: e.message });
      throw e;
    }

    const fallback = async (hinweis: string) => reply.send(await regelAntwort(text, festgelegt, hinweis));

    if (!target) {
      return fallback('Kein LLM-API-Key konfiguriert – deterministische Regel-Zuordnung wurde direkt ausgeführt.');
    }

    const cacheKey = hashKey(['translate', store.bundle.versionHash, target.model, text.toLowerCase(), festgelegt]);
    if (!target.isByok) {
      const cached = translateCache.get(cacheKey);
      if (cached) return reply.send(await uebersetzungsAntwort(text, cached, true));
    }

    const systemPrompt = translateSystemPrompt(store);

    try {
      const raw = await callChatCompletion(
        target,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: translateUserPrompt(text, festgelegt) }
        ],
        {
          jsonMode: true,
          maxTokens: 1600,
          timeoutMs: config.llmTimeoutMs,
          reasoningEffort: config.llmReasoningEffort
        }
      );
      const parsed = extractJsonObject(raw);
      if (!parsed) return fallback('LLM-Antwort enthielt kein gültiges JSON – Regel-Zuordnung als Fallback genutzt.');
      const uebersetzung = anfrageAusAntwort(text, parsed, festgelegt);
      if (!uebersetzung) return fallback(OHNE_GUELTIGES_FELD);
      const antwort = await uebersetzungsAntwort(text, uebersetzung, false);
      if (!target.isByok) translateCache.set(cacheKey, uebersetzung);
      return reply.send(antwort);
    } catch (e) {
      req.log.warn({ model: target.model, err: e instanceof Error ? e.message : String(e) }, 'LLM translate failed; using rule fallback');
      return fallback('LLM derzeit nicht erreichbar – deterministische Regel-Zuordnung als Fallback genutzt.');
    }
  });

  // Ultra-fast Zero-LLM Briefing endpoint (<2 ms): prepares verified FMT prompts & deterministic
  // fallbacks so external API callers OR the Web App's Browser-Direct OpenAI-compatible client can
  // execute the LLM call directly against the user's own LLM without routing keys through the server.
  app.post('/api/assistant/briefing', async (req, reply) => {
    const t0 = process.hrtime.bigint();
    const body = req.body as {
      task?: 'translate' | 'translate-auswerten' | 'elaborate' | 'elaborate-zusammensetzen' | 'differentiate' | 'material';
      payload?: Record<string, unknown>;
    } | null;
    const task = body?.task;
    const payload = (body?.payload || {}) as Record<string, unknown>;
    const ms = () => Math.round(Number(process.hrtime.bigint() - t0) / 1e4) / 100;

    try {
      if (task === 'translate') {
        const text = typeof payload.text === 'string' ? payload.text.trim() : '';
        if (!text) return reply.code(400).send({ fehler: 'Bitte payload.text übergeben.' });
        const { felder: festgelegtB, fehler: feldFehlerB } = festgelegteFelder(payload);
        if (feldFehlerB) return reply.code(400).send({ fehler: feldFehlerB });
        const b = buildTranslateBriefing(store, text, festgelegtB);
        return reply.send({ task, dauerMs: ms(), ...b, leitplanken: FMT_GUARDRAILS });
      }
      if (task === 'translate-auswerten') {
        // Direct browser connection: the browser asked the model itself; its answer is read exactly as in /translate.
        const text = typeof payload.text === 'string' ? payload.text.trim() : '';
        const antwort = payload.antwort;
        if (!text) return reply.code(400).send({ fehler: 'Bitte payload.text übergeben.' });
        if (!antwort || typeof antwort !== 'object' || Array.isArray(antwort)) {
          return reply.code(400).send({ fehler: 'Bitte die Antwort des Sprachmodells als Objekt in payload.antwort übergeben.' });
        }
        const { felder: festgelegt, fehler } = festgelegteFelder(payload);
        if (fehler) return reply.code(400).send({ fehler });
        const u = anfrageAusAntwort(text, antwort as Record<string, unknown>, festgelegt);
        return reply.send(u ? await uebersetzungsAntwort(text, u, false) : await regelAntwort(text, festgelegt, OHNE_GUELTIGES_FELD));
      }
      if (task === 'elaborate') {
        const p = payload as unknown as ElaboratePayload;
        if (!p?.arrangement || p.arrangement.typ !== 'Arrangement') {
          return reply.code(400).send({ fehler: 'Bitte ein gültiges payload.arrangement übergeben.' });
        }
        const badField = entwurfFelderFehler(store, payload);
        if (badField) return reply.code(400).send(badField);
        const b = buildElaborateBriefing(store, p);
        return reply.send({ task, dauerMs: ms(), ...b, leitplanken: FMT_GUARDRAILS });
      }
      if (task === 'elaborate-zusammensetzen') {
        // Direct browser connection: the browser ran rahmenPrompt and tableBatches itself; the server puts the draft together.
        const p = payload as unknown as ElaboratePayload & { zeilen?: ThematicTableRow[]; rahmenText?: string; abgeschnitten?: boolean };
        if (!p?.arrangement || p.arrangement.typ !== 'Arrangement') {
          return reply.code(400).send({ fehler: 'Bitte ein gültiges payload.arrangement übergeben.' });
        }
        const badField = entwurfFelderFehler(store, payload);
        if (badField) return reply.code(400).send(badField);
        const pruefung = store.validator.validate(p.arrangement, store.exampleRegistry);
        const basis = buildElaborateBriefing(store, p).fallbackTable;
        // Only the text fields of known phases come from the browser; time, method and order stay checked.
        const vonBrowser = new Map((Array.isArray(p.zeilen) ? p.zeilen : []).filter((z) => z && typeof z.key === 'string').map((z) => [z.key, z]));
        const t = (v: unknown, b: string) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 4000) : b);
        const zeilen = basis.map((b) => {
          const z = vonBrowser.get(b.key);
          if (!z) return b;
          const gruppen: Record<string, string> = { ...b.groupAdaptations };
          for (const [k, v] of Object.entries(z.groupAdaptations || {})) if (typeof v === 'string' && v.trim()) gruppen[k] = v.trim().slice(0, 2000);
          return {
            ...b,
            methodProcedure: t(z.methodProcedure, b.methodProcedure),
            teacherAction: t(z.teacherAction, b.teacherAction),
            learnerAction: t(z.learnerAction, b.learnerAction),
            groupAdaptations: gruppen,
            materialsAndOer: mitMaterial(p, b.key, t(z.materialsAndOer, b.materialsAndOer))
          };
        });
        const rahmenText = typeof p.rahmenText === 'string' ? p.rahmenText.slice(0, 40000) : null;
        const ausarbeitung = ausarbeitungZusammensetzen(store, p, pruefung, zeilen, rahmenText, p.abgeschnitten === true);
        return reply.send({ task, dauerMs: ms(), ausarbeitung, thematischeTabelle: zeilen });
      }
      if (task === 'differentiate') {
        const p = payload as unknown as DifferentiateBriefingPayload;
        if (!Array.isArray(p?.phases) || !p.phases.length || !Array.isArray(p?.gruppen) || !p.gruppen.length) {
          return reply.code(400).send({ fehler: 'Bitte payload.phases und payload.gruppen übergeben.' });
        }
        const b = buildDifferentiateBriefing(store, p);
        return reply.send({ task, dauerMs: ms(), ...b, leitplanken: FMT_GUARDRAILS });
      }
      if (task === 'material') {
        const p = payload as unknown as MaterialPayload;
        const badField = entwurfFelderFehler(store, payload);
        if (badField) return reply.code(400).send(badField);
        const mat = await generateMaterialCore(store, config, {}, { ...p, mode: 'template' });
        const b = buildMaterialBriefing(store, p);
        return reply.send({
          task,
          dauerMs: ms(),
          fallbackMaterial: mat.material,
          ...b,
          leitplanken: FMT_GUARDRAILS
        });
      }
      return reply.code(400).send({
        fehler: 'Unbekannter task. Erlaubt: translate, translate-auswerten, elaborate, elaborate-zusammensetzen, differentiate, material.'
      });
    } catch (e) {
      return reply.code(400).send({ fehler: e instanceof Error ? e.message : 'Briefing konnte nicht erstellt werden.' });
    }
  });

  app.post('/api/assistant/elaborate', { config: limitMitSchnell(istSchnelleAusarbeitung) }, async (req, reply) => {
    const body = req.body as (Partial<ElaboratePayload> & { mode?: 'ki' | 'schnell' | 'briefing' | 'modell' }) | null;
    if (!body?.arrangement || body.arrangement.typ !== 'Arrangement') {
      return reply.code(400).send({ fehler: ARRANGEMENT_FEHLER });
    }
    // Codes (planungsprofil, bildungsstufe, begleitziel), anzahl and bewertet, as the MCP tool elaborate_plan checks them.
    const badField = entwurfFelderFehler(store, body as Record<string, unknown>);
    if (badField) return reply.code(400).send(badField);

    /** Answer without a language model; the prompt packet goes along only when asked for (mode "briefing"). */
    const sofort = (extra: { hinweis?: string; mitBriefing?: boolean } = {}) => {
      const b = buildElaborateBriefing(store, body as ElaboratePayload);
      return reply.send({
        quelle: 'deterministisch',
        gecacht: false,
        ...(extra.hinweis ? { hinweis: extra.hinweis } : {}),
        pruefung: b.pruefung,
        ausarbeitung: b.fallbackMarkdown,
        thematischeTabelle: b.fallbackTable,
        entwurf: b.entwurf,
        ...(extra.mitBriefing ? { llmBriefing: b.llmBriefing, tableBatches: b.tableBatches } : {}),
        leitplanken: FMT_GUARDRAILS,
        // As elaborate_plan: the sequence is an unchecked template (rule K9, D5).
        ablaufvorlage: suchkern.SUCHKERN_ABLAUF_HINWEIS
      });
    };
    if (body.mode === 'briefing') return sofort({ mitBriefing: true });
    if (istSchnelleAusarbeitung(body.mode)) return sofort();
    if (body.mode === 'modell') {
      const modell = store.phasentextModell;
      if (!modell) return reply.code(503).send({ fehler: PHASENTEXT_FEHLT });
      if (modell.warteschlange.wartend >= PHASENTEXT_MAX_WARTEND) return reply.code(503).send({ fehler: PHASENTEXT_AUSGELASTET });
      const res = await phasentexteSchreiben(store, body as ElaboratePayload, modell);
      return reply.send({ ...res, leitplanken: FMT_GUARDRAILS, ablaufvorlage: suchkern.SUCHKERN_ABLAUF_HINWEIS });
    }

    const override = readByokHeaders(req, body as Record<string, unknown> | null);
    let target;
    try {
      target = resolveLlmTarget(config, override);
    } catch (e) {
      if (e instanceof ByokValidationError) return reply.code(400).send({ fehler: e.message });
      throw e;
    }

    if (!target) return sofort({ hinweis: OHNE_LLM_HINWEIS });

    try {
      const res = await elaborateScenarioCore(store, config, override, body as ElaboratePayload);
      return reply.send({ ...res, leitplanken: FMT_GUARDRAILS, ablaufvorlage: suchkern.SUCHKERN_ABLAUF_HINWEIS });
    } catch (e) {
      return reply.code(502).send({
        fehler: e instanceof Error ? e.message : 'LLM-Ausgestaltung fehlgeschlagen.'
      });
    }
  });

  app.post('/api/assistant/differentiate', { config: limitMitSchnell(istSchnell) }, async (req, reply) => {
    const body = req.body as {
      phases?: Array<{ key: string; phaseLabel: string; methodId: string; durationMin: number }>;
      gruppen?: Array<{ id: string; label: string; profile: string; count?: number; matrixMeasures?: string[] }>;
      fach?: string;
      thema?: string;
      bildungsstufe?: string;
      hinweise?: string;
      mode?: 'ki' | 'schnell';
    } | null;

    const phases = Array.isArray(body?.phases) ? body!.phases.slice(0, 20) : [];
    const gruppen = Array.isArray(body?.gruppen) ? body!.gruppen.slice(0, 6) : [];
    if (!phases.length || !gruppen.length) {
      return reply.code(400).send({ fehler: 'Bitte Phasen und mindestens eine Lerngruppe übergeben.' });
    }
    if (!phases.every((p) => p && typeof p === 'object' && typeof p.key === 'string')) {
      return reply.code(400).send({ fehler: 'Feld „phases“: erwartet wird eine Liste von Objekten mit key und methodId.' });
    }
    const badGruppe = teilgruppenFehler(gruppen, 'gruppen', 'profile', 'matrixMeasures');
    if (badGruppe) return reply.code(400).send(badGruppe);

    /** Measures of the matrix with their implementation hint, per phase and group; groups without a reading stay out. */
    const sofort = (hinweis?: string) =>
      reply.send({
        quelle: 'deterministisch',
        gecacht: false,
        ...(hinweis ? { hinweis } : {}),
        vorschlaege: Object.fromEntries(
          phases.map((p) => [
            p.key,
            gruppen
              .filter((g) => !isRegularGroupId(g.id))
              .map((g) => ({ groupId: g.id, groupLabel: g.label, measure: differenzierungOhneKi(store.blocksById.get(p.methodId), g) }))
              .filter((x) => x.measure)
          ])
        ),
        leitplanken: FMT_GUARDRAILS
      });
    if (istSchnell(body?.mode)) return sofort();

    let target;
    try {
      target = resolveLlmTarget(config, readByokHeaders(req, body as Record<string, unknown> | null));
    } catch (e) {
      if (e instanceof ByokValidationError) return reply.code(400).send({ fehler: e.message });
      throw e;
    }

    if (!target) return sofort(OHNE_LLM_HINWEIS);

    const enrichedPhases = phases.map((p) => {
      const b = store.blocksById.get(p.methodId);
      return {
        key: p.key,
        phaseLabel: p.phaseLabel,
        durationMin: p.durationMin,
        methodId: p.methodId,
        methodName: b?.name || p.methodId,
        anleitung: b?.anleitung || [],
        adaptivitaet: b?.adaptivitaet || [],
        durchfuehrung: b?.durchfuehrung || [],
        variante: b?.variante || []
      };
    });

    const cacheKey = hashKey([
      'diff-v2',
      store.bundle.versionHash,
      target.model,
      body?.fach || '',
      body?.thema || '',
      body?.bildungsstufe || '',
      body?.hinweise || '',
      gruppen,
      enrichedPhases.map((p) => [p.key, p.methodId, p.durationMin])
    ]);

    if (!target.isByok) {
      const cached = diffCache.get(cacheKey);
      if (cached) {
        return reply.send({ quelle: 'llm', gecacht: true, vorschlaege: cached, leitplanken: FMT_GUARDRAILS });
      }
    }

    const systemPrompt =
      'Du bist ein Experte für Binnendifferenzierung (Binnendifferenzierungsmatrix) und die Facettierte Methodentaxonomie (FMT). ' +
      'Erstelle für jede übergebene Unterrichtsphase und jede Lerngruppe eine knappe, konkret umsetzbare, themenspezifische Differenzierungsmaßnahme (1–2 Sätze) unter Berücksichtigung der berechneten Matrix-Empfehlungen und Gruppengröße.\n' +
      'Antworte AUSSCHLIESSLICH mit gültigem JSON im Format:\n' +
      '{ "phasen": { "<phase.key>": [ { "groupId": "<group.id>", "groupLabel": "<group.label>", "measure": "<konkrete Maßnahme>" } ] } }\n' +
      'Verwende exakt die übergebenen phase.key- und group.id-Werte. Erfinde keine neuen Methoden.';

    const userPrompt =
      `Fach: ${body?.fach || 'nicht angegeben'}, Thema: ${body?.thema || 'nicht angegeben'}, Bildungsstufe: ${body?.bildungsstufe || 'nicht angegeben'}.\n` +
      (body?.hinweise ? `Hinweise: ${body.hinweise}\n` : '') +
      `\nLerngruppen inkl. Matrix-Top-Empfehlungen:\n${JSON.stringify(gruppen, null, 2)}\n\n` +
      `Unterrichtsphasen mit FMT-Methoden:\n${JSON.stringify(enrichedPhases, null, 2)}`;

    try {
      const raw = await callChatCompletion(
        target,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        {
          jsonMode: true,
          maxTokens: 4500,
          timeoutMs: Math.max(config.llmTimeoutMs, 60000),
          reasoningEffort: config.llmReasoningEffort
        }
      );
      const parsed = extractJsonObject(raw) as {
        phasen?: Record<string, Array<{ groupId?: string; groupLabel?: string; measure?: string }>>;
      } | null;
      if (!parsed?.phasen || typeof parsed.phasen !== 'object') {
        return reply.code(502).send({ fehler: 'KI-Differenzierung enthielt kein gültiges JSON-Format.' });
      }
      const clean: Record<string, Array<{ groupId: string; groupLabel: string; measure: string }>> = {};
      for (const p of phases) {
        const list = Array.isArray(parsed.phasen[p.key]) ? parsed.phasen[p.key] : [];
        clean[p.key] = list
          .filter((x) => x && typeof x.measure === 'string' && x.measure.trim())
          .map((x) => {
            const g = gruppen.find((gr) => gr.id === x.groupId);
            return {
              groupId: g?.id || String(x.groupId || 'gruppe'),
              groupLabel: g?.label || String(x.groupLabel || 'Lerngruppe'),
              measure: x.measure!.trim()
            };
          });
      }
      if (!target.isByok) diffCache.set(cacheKey, clean);
      return reply.send({ quelle: 'llm', gecacht: false, vorschlaege: clean, leitplanken: FMT_GUARDRAILS });
    } catch (e) {
      return reply.code(502).send({
        fehler: e instanceof Error ? e.message : 'KI-Differenzierung fehlgeschlagen.'
      });
    }
  });

  app.post('/api/assistant/material', { config: limitMitSchnell(istSchnell) }, async (req, reply) => {
    const body = req.body as Partial<MaterialPayload> | null;
    const methodId = typeof body?.baustein === 'string' ? body.baustein.trim() : '';
    if (!store.blocksById.has(methodId)) {
      return reply.code(400).send({ fehler: 'Bitte einen gültigen FMT-Methodenbaustein auswählen.' });
    }
    // materialTyp, planungsprofil and bildungsstufe, as the MCP tool elaborate_plan (material) checks them.
    const badField = entwurfFelderFehler(store, body as Record<string, unknown>);
    if (badField) return reply.code(400).send(badField);

    const override = readByokHeaders(req, body as Record<string, unknown> | null);
    try {
      // Works both with LLM (fully elaborated tasks) AND without LLM (structured print-ready FMT template!)
      const res = await generateMaterialCore(store, config, override, body as MaterialPayload);
      return reply.send({ ...res, leitplanken: FMT_GUARDRAILS });
    } catch (e) {
      if (e instanceof ByokValidationError || e instanceof InvalidRequestError) return reply.code(400).send({ fehler: e.message });
      return reply.code(502).send({
        fehler: e instanceof Error ? e.message : 'Materialgenerierung fehlgeschlagen.'
      });
    }
  });

  // Phase texts from the small local model (no language model): NDJSON lines {typ:'start',phasen,schaetzungMs}, one
  // {typ:'phase',key,nr,von,text,restMs} per phase, then {typ:'ende', …draft} or {typ:'fehler',fehler}. 503 without the model.
  app.post('/api/assistant/phasentexte', { config: rateLimitConfig }, async (req, reply) => {
    const body = req.body as Partial<ElaboratePayload> | null;
    if (!body?.arrangement || body.arrangement.typ !== 'Arrangement') {
      return reply.code(400).send({ fehler: ARRANGEMENT_FEHLER });
    }
    const badField = entwurfFelderFehler(store, body as Record<string, unknown>);
    if (badField) return reply.code(400).send(badField);
    const modell = store.phasentextModell;
    if (!modell) return reply.code(503).send({ fehler: PHASENTEXT_FEHLT });
    if (modell.warteschlange.wartend >= PHASENTEXT_MAX_WARTEND) return reply.code(503).send({ fehler: PHASENTEXT_AUSGELASTET });

    const schonGesetzt = reply.getHeaders() as Record<string, string | number | string[]>;
    reply.hijack();
    const raw = reply.raw;
    raw.writeHead(200, {
      ...schonGesetzt,
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no'
    });
    const schreibe = (o: Record<string, unknown>) => raw.write(`${JSON.stringify(o)}\n`);
    try {
      const res = await phasentexteSchreiben(store, body as ElaboratePayload, modell, schreibe);
      schreibe({ typ: 'ende', ...res, leitplanken: FMT_GUARDRAILS });
    } catch (e) {
      req.log.error(e);
      schreibe({ typ: 'fehler', fehler: e instanceof Error ? e.message : 'Phasentexte konnten nicht geschrieben werden.' });
    }
    raw.end();
  });

  // Same as /api/assistant/material, but the text arrives while the model writes it (NDJSON lines:
  // {typ:'text',text} …, then {typ:'ende', …result} or {typ:'fehler',fehler}). Input errors stay a 400 JSON answer.
  app.post('/api/assistant/material/stream', { config: limitMitSchnell(istSchnell) }, async (req, reply) => {
    const body = req.body as Partial<MaterialPayload> | null;
    const methodId = typeof body?.baustein === 'string' ? body.baustein.trim() : '';
    if (!store.blocksById.has(methodId)) {
      return reply.code(400).send({ fehler: 'Bitte einen gültigen FMT-Methodenbaustein auswählen.' });
    }
    const badField = entwurfFelderFehler(store, body as Record<string, unknown>);
    if (badField) return reply.code(400).send(badField);
    if (body?.gruppen != null && !isMaterialGroupList(body.gruppen)) {
      return reply.code(400).send({ fehler: 'Feld „gruppen“: erwartet wird eine Liste von Objekten mit label.' });
    }
    const override = readByokHeaders(req, body as Record<string, unknown> | null);
    try {
      if (!istSchnell(body?.mode)) resolveLlmTarget(config, override);
    } catch (e) {
      if (e instanceof ByokValidationError) return reply.code(400).send({ fehler: e.message });
      throw e;
    }

    // Headers set so far (CORS, rate limit) go along; hijack would drop them otherwise.
    const schonGesetzt = reply.getHeaders() as Record<string, string | number | string[]>;
    reply.hijack();
    const raw = reply.raw;
    raw.writeHead(200, {
      ...schonGesetzt,
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no'
    });
    const schreibe = (o: Record<string, unknown>) => raw.write(`${JSON.stringify(o)}\n`);
    try {
      const res = await generateMaterialCore(store, config, override, body as MaterialPayload, (text) =>
        schreibe({ typ: 'text', text })
      );
      schreibe({ typ: 'ende', ...res, leitplanken: FMT_GUARDRAILS });
    } catch (e) {
      schreibe({ typ: 'fehler', fehler: e instanceof Error ? e.message : 'Materialgenerierung fehlgeschlagen.' });
    }
    raw.end();
  });
}
