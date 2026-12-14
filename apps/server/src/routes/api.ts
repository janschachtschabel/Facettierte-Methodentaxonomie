import { applyHybridStepReranking } from '../llm/hybrid-rerank.js';
import { fachbereichAusFach } from '../kandidaten.js';
import { textsignale } from '../llm/textsignale.js';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import {
  DIFF_MATRIX_PERSONAS,
  FmtRequestError,
  KennungIndex,
  QUICK_LEARNER_GROUP_PROFILES,
  istHilfe,
  getDifferentiationMetaSummary,
  detectMatrixTraitsFromText,
  scoreDifferentiationMatrix,
  type AdaptScenarioInput,
  type Arrangement,
  type MatchRequest,
  type MeasureEffort,
  type MeasureLevel,
  type SearchCriteria,
  type ZahlGrenze,
  ZAHL_GRENZEN,
  suchkern,
  fmt4
} from '@fmt/core';
import { createHash } from 'node:crypto';
import { differenzierungsMerkmale, merkmalsEntscheidungenFuerAnfrage, schemeValues, type CatalogStore } from '../catalog-store.js';
import type { ServerConfig } from '../config.js';
import { BYOK_PROVIDERS } from '../llm/client.js';
import { buildAdaptScenarioZeroLlm, buildScenarioPlanZeroLlm, type ScenarioPlanArgs } from '../llm/briefings.js';
import { anpassungsAnfrage, pruefSituationFehler, situationAus, situationFehler, teilgruppenAlternativen } from '../kandidaten.js';
import { ersatzAntwort, klassifikationsAntwort, methodenDetail, methodenTreffer, pruefungsAntwort, vokabularUebersicht, zuordnungsAntwort } from '../antworten.js';
import { anpassungLeerFehler, bausteinFehler, begriffeAus, codeFehler, kettenschrittFehler, SCORE_LIMIT, zahlenFehler, type EingabeFehler } from '../eingaben.js';
import { facettenNeutral, mitHerkunft, ohneHerkunft } from '../herkunft.js';
import { MAX_TEXT_CHARS, groupFieldError, isGroupList, isPhaseList, tooLongMessage } from './validation.js';

/**
 * A subject name (`fach`, e.g. "Mathematik" or "Physik") becomes the filter `fuerFachbereich`: methods of the
 * subject area plus those without subject binding, without the ones marked unsuitable for it.
 * Returns the recognised subject (null when unknown), or undefined when no subject was asked for.
 */
export function applySubjectFilter(store: CatalogStore, criteria: SearchCriteria) {
  const fach = typeof criteria.fach === 'string' ? criteria.fach.trim() : '';
  delete criteria.fach;
  if (!fach) return undefined;
  const erkannt = store.subjects.erkenne(fach, typeof criteria.bildungsstufe === 'string' ? criteria.bildungsstufe : undefined);
  if (erkannt && erkannt.fachbereich !== 'uebergreifend' && !criteria.fuerFachbereich) criteria.fuerFachbereich = erkannt.fachbereich;
  return erkannt;
}

/** Query parameters of GET /api/methods that take a comma-separated list. */
const SUCHE_LISTEN = new Set([
  'reichweite',
  'lernfunktion',
  'engagement',
  'weltbezug',
  'anleitung',
  'adaptivitaet',
  'feedback',
  'interaktion',
  'repraesentation',
  'raumzeit',
  'rolle',
  'aufgabe',
  'sequenz',
  'vorhanden',
  'liefert',
  'ansatz',
  'status',
  'fachbereich',
  'raumbedarf',
  'schriftbedarf',
  'ohneRaumbedarf',
  'ohneSchrift'
]);
/** Single codes of the search; lernort is the former name of raum, zieltyp names a chain (kettenschritt one of its steps). */
const SUCHE_EINZELCODES = ['vorwissen', 'bildungsstufe', 'maxTechnik', 'raum', 'lernort', 'eintragsart', 'minEvidenz', 'fuerFachbereich', 'zieltyp'];
/** Every parameter whose values are codes (checked against the core lists). */
const SUCHE_CODES = [...SUCHE_LISTEN, ...SUCHE_EINZELCODES];
const SUCHE_SCHALTER = new Set(['ohneInternet', 'ohneKI']);
/** Numbers of the search with their bounds; request fields take the core bounds. limit and offset page the hits. */
const SUCHE_ZAHLEN: Record<string, ZahlGrenze> = {
  maxDauer: { min: 0 },
  gruppe: ZAHL_GRENZEN.gruppe,
  maxVorbereitung: ZAHL_GRENZEN.maxVorbereitung,
  termine: ZAHL_GRENZEN.termine,
  limit: { min: 1 },
  offset: { min: 0 }
};
/** All parameters GET /api/methods reads; any other one is answered with 400. */
const SUCHE_PARAMETER = new Set(['text', 'fach', 'kategorie', 'kettenschritt', ...SUCHE_CODES, ...SUCHE_SCHALTER, ...Object.keys(SUCHE_ZAHLEN)]);

/** Bounds of the proposal limit of /match (as plan_scenario with umfang kandidaten). */
const MATCH_LIMIT: ZahlGrenze = { min: 1, max: 100 };

/** Wrong types in a body of /differentiation/score (the MCP tool checks them in its schema), or null. */
function differenzierungsTypFehler(body: Record<string, unknown>): EingabeFehler | null {
  const sv = body.selectedValues;
  if (sv != null && (typeof sv !== 'object' || Array.isArray(sv) || !Object.values(sv).every((v) => typeof v === 'string'))) {
    return { fehler: 'Feld „selectedValues“: erwartet wird ein Objekt mit Text-Werten (Merkmal: Ausprägung).' };
  }
  if (body.ebenen != null && !Array.isArray(body.ebenen)) return { fehler: 'Feld „ebenen“: erwartet wird eine Liste.' };
  if (body.minScore != null && (typeof body.minScore !== 'number' || !Number.isFinite(body.minScore))) {
    return { fehler: 'Feld „minScore“: erwartet wird eine Zahl.' };
  }
  const bool = ['includeSystemMeasures', 'ohneBewegung'].find((k) => body[k] != null && typeof body[k] !== 'boolean');
  if (bool) return { fehler: `Feld „${bool}“: erwartet wird wahr oder falsch.` };
  return zahlenFehler(body, { limit: SCORE_LIMIT, lehrende: ZAHL_GRENZEN.lehrende });
}

export function registerApiRoutes(app: FastifyInstance, store: CatalogStore, config: ServerConfig) {
  const fieldsMap = new Map(store.matcher.felder().map((f) => [f.feld, f]));
  const schemaCodes = (id: string) => schemeValues(store.bundle, id).map((w) => w.id);
  /** Search codes that differ from the request fields: the search takes "uebergreifend" and the ohneSchrift aliases. */
  const suchCodes: Record<string, string[]> = {
    fachbereich: schemaCodes('fachbereich'),
    fuerFachbereich: schemaCodes('fachbereich'),
    raumbedarf: schemaCodes('raumbedarf'),
    ohneRaumbedarf: schemaCodes('raumbedarf'),
    schriftbedarf: [...schemaCodes('schriftbedarf'), 'lesen', 'schreiben']
  };

  const parseQueryToMatchRequest = (query: Record<string, unknown>): MatchRequest => {
    const req: MatchRequest = {};
    for (const [key, raw] of Object.entries(query)) {
      if (raw == null || raw === '') continue;
      const val = Array.isArray(raw) ? raw.join(',') : String(raw);
      const f = fieldsMap.get(key);
      req[key] = !f
        ? val
        : f.typ === 'integer'
          ? Number(val)
          : f.typ === 'boolean'
            ? val === 'true' || val === '1'
            : f.typ === 'codes'
              ? val.split(',').filter(Boolean)
              : val;
    }
    return req;
  };

  const handleMatch = (anfrage: MatchRequest, reply: FastifyReply) => {
    if (typeof anfrage.text === 'string' && anfrage.text.length > MAX_TEXT_CHARS) {
      return reply.code(400).send({ fehler: tooLongMessage('text') });
    }
    if (anfrage.fach != null && typeof anfrage.fach !== 'string') {
      return reply.code(400).send({ fehler: 'Feld „fach“: erwartet wird ein Text.' });
    }
    // limit caps the proposals in mode phase, as in plan_scenario (kandidaten); it is no field of the matcher.
    const { limit, ...rest } = anfrage;
    const badLimit = zahlenFehler({ limit }, { limit: MATCH_LIMIT });
    if (badLimit) return reply.code(400).send(badLimit);
    try {
      return reply.send(zuordnungsAntwort(store, rest, limit != null && limit !== '' ? Number(limit) : undefined));
    } catch (e) {
      return reply.code(400).send({ fehler: e instanceof Error ? e.message : 'Ungültige Anfrage.' });
    }
  };

  app.get('/healthz', async () => ({
    status: 'ok',
    version: store.bundle.version,
    bausteine: store.bundle.bausteine.length
  }));

  app.get('/api/meta', async (_req, reply) => {
    reply.header('Cache-Control', 'no-cache');
    return {
      name: 'FMT-Methodendatenbank',
      version: store.bundle.version,
      versionHash: store.bundle.versionHash,
      builtAt: store.bundle.builtAt,
      bausteine: store.bundle.bausteine.length,
      kuratiert: store.bundle.bausteine.filter((b) => b.status === 'kuratiert').length,
      entwurf: store.bundle.bausteine.filter((b) => b.status === 'entwurf').length,
      creator: store.bundle.creator,
      license: store.bundle.license,
      licenseName: store.bundle.licenseName,
      repository: store.bundle.repository,
      // Same entries as MCP describe_vocabulary (katalog) (shared builder): methods and helps counted apart (bausteine counts
      // both), grid, chains, fit rules, planning profiles, subgroup table, personas and the request fields.
      ...vokabularUebersicht(store),
      llmConfigured: Boolean(config.llmApiKey),
      llmModel: config.llmApiKey ? config.llmModel : null,
      llmAllowByok: config.llmAllowByok,
      llmByokProviders: Object.keys(BYOK_PROVIDERS),
      embeddingsEngine: store.e5 ? 'e5' : store.model2vec ? 'hybrid-model2vec' : 'hybrid-bm25-trigram',
      embeddingsModel: store.e5 ? store.e5.modelId : store.model2vec ? store.model2vec.modelId : null,
      mcpEndpoint: '/mcp'
    };
  });

  app.get('/api/catalog', async (req: FastifyRequest<{ Querystring: { v?: string } }>, reply) => {
    reply.header('ETag', store.etag);
    const matchesVersion = typeof req.query?.v === 'string' && req.query.v === store.bundle.versionHash;
    reply.header(
      'Cache-Control',
      matchesVersion ? 'public, max-age=31536000, immutable' : 'public, no-cache'
    );
    if (req.headers['if-none-match'] === store.etag) {
      return reply.code(304).send();
    }
    return reply.type('application/json; charset=utf-8').send(store.bundleJson);
  });

  app.get('/api/methods', async (req: FastifyRequest<{ Querystring: Record<string, string | string[]> }>, reply) => {
    const q = req.query || {};
    const unbekannt = Object.keys(q).filter((k) => !SUCHE_PARAMETER.has(k));
    if (unbekannt.length) {
      return reply.code(400).send({
        fehler: `Unbekannte Parameter: ${unbekannt.map((k) => `„${k}“`).join(', ')}. Erlaubt: ${[...SUCHE_PARAMETER].join(', ')}.`,
        erlaubt: [...SUCHE_PARAMETER]
      });
    }
    const criteria: SearchCriteria = {};
    for (const [k, raw] of Object.entries(q)) {
      if (raw == null || raw === '') continue;
      if (SUCHE_SCHALTER.has(k)) {
        criteria[k] = raw === 'true' || raw === '1';
      } else if (SUCHE_LISTEN.has(k)) {
        criteria[k] = Array.isArray(raw) ? raw : String(raw).split(',').filter(Boolean);
      } else {
        criteria[k] = Array.isArray(raw) ? raw[0] : raw;
      }
    }
    // ohneSchrift=true (or 1) means both abilities, false none, as the search reads the flag.
    const os = criteria.ohneSchrift;
    if (Array.isArray(os) && os.length === 1 && ['true', '1', 'false', '0'].includes(os[0])) criteria.ohneSchrift = os[0] === 'true' || os[0] === '1';
    const bad =
      zahlenFehler(criteria, SUCHE_ZAHLEN) ||
      codeFehler(store, typeof criteria.ohneSchrift === 'boolean' ? { ...criteria, ohneSchrift: undefined } : criteria, SUCHE_CODES, { eigene: suchCodes }) ||
      kettenschrittFehler(store, criteria);
    if (bad) return reply.code(400).send(bad);
    // Former name of raum, as the matcher reads it.
    if (criteria.lernort != null) {
      if (criteria.raum == null) criteria.raum = String(criteria.lernort);
      delete criteria.lernort;
    }
    const limit = criteria.limit != null ? Number(criteria.limit) : undefined;
    const offset = criteria.offset != null ? Number(criteria.offset) : 0;
    delete criteria.limit;
    delete criteria.offset;
    const t0 = process.hrtime.bigint();
    const fachErkannt = applySubjectFilter(store, criteria);
    const hits = store.search.suche(criteria);
    const textQuery = typeof criteria.text === 'string' ? criteria.text.trim() : '';
    const semanticInfo =
      textQuery && hits.length < 5
        ? store.classifyText(textQuery)
        : null;
    const dauerMs = Math.round(Number(process.hrtime.bigint() - t0) / 1e4) / 100;
    const hilfenGesamt = store.bundle.bausteine.filter(istHilfe).length;
    const hilfenTreffer = hits.filter(istHilfe).length;
    const shown = hits.slice(offset, limit != null ? offset + limit : undefined);
    return {
      gesamt: store.bundle.bausteine.length,
      gesamtMethoden: store.bundle.bausteine.length - hilfenGesamt,
      gesamtHilfen: hilfenGesamt,
      anzahl: hits.length,
      anzahlMethoden: hits.length - hilfenTreffer,
      anzahlHilfen: hilfenTreffer,
      angezeigt: shown.length,
      dauerMs,
      ...(fachErkannt !== undefined ? { fachErkannt } : {}),
      // The full entry plus the fields of the shared hit (entry kind, evidence grade and basis, chain steps).
      treffer: shown.map((b) => ({ ...b, ...methodenTreffer(store, b) })),
      ...(semanticInfo
        ? {
            semantischeVorschlaege: semanticInfo.methodenVorschlaege.slice(0, 6),
            skalenHinweise: semanticInfo.skalen
          }
        : {})
    };
  });

  app.get('/api/methods/:kennung', async (req: FastifyRequest<{ Params: { kennung: string } }>, reply) => {
    const b = store.blocksById.get(req.params.kennung);
    if (!b) return reply.code(404).send({ fehler: 'Unbekannter Baustein.' });
    reply.header('ETag', store.etag);
    return methodenDetail(store, b);
  });

  app.get('/api/fields', async () => store.matcher.felder());
  app.get('/api/schema', async () => store.matcher.schema());

  // FMT 4.1: Facettenregister mit Anfragevertrag, Vokabulare (Vokabulardienst) und Methodenprofile.
  // Ohne Angabe ohne Herkunftsfelder (frühere Fassungen, Migration); ?herkunft=1 liefert das Register wie gespeichert.
  const facetten = { version: store.fmt4.version, facetten: store.fmt4.facetten, szenarioFacetten: store.fmt4.szenarioFacetten, anfragevertrag: store.fmt4.anfragevertrag, szenarioVorgesehen: store.fmt4.szenarioVorgesehen ?? [] };
  const facettenNeutralAntwort = {
    version: store.fmt4.version,
    facetten: facettenNeutral(store.fmt4.facetten, store.fmt4.vokabularVon),
    szenarioFacetten: facettenNeutral(store.fmt4.szenarioFacetten, store.fmt4.vokabularVon),
    anfragevertrag: ohneHerkunft(store.fmt4.anfragevertrag),
    szenarioVorgesehen: store.fmt4.szenarioVorgesehen ?? []
  };
  app.get('/api/facets', async (req) => (mitHerkunft(req.query) ? facetten : facettenNeutralAntwort));
  const uebersicht = store.vokabular.uebersicht();
  app.get('/api/vocabularies', async () => uebersicht);
  app.get(
    '/api/vocabularies/:id',
    async (req: FastifyRequest<{ Params: { id: string }; Querystring: { seite?: string; proSeite?: string; suche?: string } }>, reply) => {
      const q = req.query ?? {};
      const zahl = (feld: 'seite' | 'proSeite') => (q[feld] != null && q[feld] !== '' ? Number(q[feld]) : undefined);
      const bad = zahlenFehler({ seite: q.seite, proSeite: q.proSeite }, { seite: { min: 1 }, proSeite: { min: 1 } });
      if (bad) return reply.code(400).send(bad);
      const v = store.vokabular.vokabular(req.params.id, { seite: zahl('seite'), proSeite: zahl('proSeite'), ...(q.suche ? { suche: String(q.suche) } : {}) });
      if (!v)
        return reply.code(404).send({
          fehler: `Unbekanntes Vokabular „${req.params.id}“ (Anfragefeld, Facetten-ID oder Vokabular-ID; Übersicht: GET /api/vocabularies).`,
          vorschlaege: store.vokabular.naechsteVokabulare(req.params.id, 3)
        });
      return v;
    }
  );
  // Profilbündel der Web-App: aktive Aussagen und Vorschläge je Methode, Facetten mit W-Feldern und Klartext der Werte;
  // die Web-App ordnet mit fmt4.profilAusBuendel nach W-Feldern. Einmal beim Start gebaut.
  const profilBuendel = (() => {
    const wFelder = store.bundle.wfelder.map((w) => ({ id: w.id, name: w.name, frage: w.frage }));
    const inhalt = fmt4.profilBuendel(store.fmt4, wFelder);
    const versionHash = createHash('sha256').update(JSON.stringify(inhalt)).digest('hex');
    return { versionHash, json: JSON.stringify({ versionHash, ...inhalt }) };
  })();
  app.get('/api/profiles', async (req: FastifyRequest<{ Querystring: { v?: string } }>, reply) => {
    const fest = typeof req.query?.v === 'string' && req.query.v === profilBuendel.versionHash;
    reply.header('Cache-Control', fest ? 'public, max-age=31536000, immutable' : 'public, no-cache');
    return reply.type('application/json; charset=utf-8').send(profilBuendel.json);
  });
  app.get('/api/profiles/version', async (_req, reply) => {
    reply.header('Cache-Control', 'no-cache');
    return { versionHash: profilBuendel.versionHash };
  });
  const profile = new KennungIndex(store.fmt4.methoden.map((m) => [m.kennung, m] as const), store.bundle.weiterleitungen);
  app.get('/api/profiles/:kennung', async (req: FastifyRequest<{ Params: { kennung: string }; Querystring: { herkunft?: string } }>, reply) => {
    const m = profile.get(req.params.kennung);
    if (!m) return reply.code(404).send({ fehler: `Unbekannte Methode „${req.params.kennung}“.` });
    const aus = mitHerkunft(req.query) ? m : ohneHerkunft(m);
    // Herkunftsvermerk je Aussage: wird aus quelle und review abgeleitet, nie von Hand gepflegt.
    return { ...aus, aussagen: aus.aussagen.map((a, i) => ({ ...a, vermerk: fmt4.vermerk(m.kennung, m.aussagen[i]) })) };
  });

  // Ablaufmuster und didaktische Ansätze (nur Anzeige; keine Suchbedingung).
  const musterAntwort = { regeln: store.muster.regeln, muster: store.muster.muster };
  const ansatzAntwort = { arten: store.muster.arten, ansaetze: store.muster.ansaetze };
  app.get('/api/ablaufmuster', async () => musterAntwort);
  app.get('/api/ablaufmuster/:id', async (req: FastifyRequest<{ Params: { id: string } }>, reply) => {
    const m = store.muster.muster.find((x) => x.id === req.params.id);
    if (!m) return reply.code(404).send({ fehler: `Unbekanntes Ablaufmuster „${req.params.id}“.` });
    return m;
  });
  app.get('/api/ansaetze', async () => ansatzAntwort);

  app.get('/api/match', async (req: FastifyRequest<{ Querystring: Record<string, unknown> }>, reply) =>
    handleMatch(parseQueryToMatchRequest(req.query || {}), reply)
  );
  app.post('/api/match', async (req, reply) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return reply.code(400).send({ fehler: 'Erwartet wird ein JSON-Objekt.' });
    }
    return handleMatch(body as MatchRequest, reply);
  });

  // Body: the arrangement itself (as before) or { arrangement, situation }; with situation the fit rules are checked too.
  app.post('/api/validate', async (req, reply) => {
    const body = req.body as Record<string, unknown> | null;
    const istArrangement = (x: unknown): x is Arrangement =>
      Boolean(x) && typeof x === 'object' && !Array.isArray(x) && (x as { typ?: unknown }).typ === 'Arrangement';
    let arrangement: Arrangement | undefined;
    if (istArrangement(body)) {
      const { situation: _situation, ...rest } = body as Arrangement & { situation?: unknown };
      arrangement = rest as Arrangement;
    } else if (body && typeof body === 'object' && istArrangement(body.arrangement)) {
      // Wrapper form: a misspelt key would drop the situation without a word, so other keys are refused.
      const erlaubt = ['arrangement', 'situation'];
      const fremd = Object.keys(body).find((k) => !erlaubt.includes(k));
      if (fremd) return reply.code(400).send({ fehler: `Unbekanntes Feld „${fremd}“. Erlaubt: ${erlaubt.join(', ')}.`, erlaubt });
      arrangement = body.arrangement;
    }
    if (!arrangement) {
      return reply.code(400).send({ fehler: 'Erwartet wird ein FMT-Arrangement-Objekt mit typ: "Arrangement" (oder ein Objekt mit arrangement und situation).' });
    }
    const situation = body!.situation;
    const bad = pruefSituationFehler(store, situation);
    if (bad) return reply.code(400).send(bad);
    try {
      return pruefungsAntwort(store, arrangement, situation as Record<string, unknown> | undefined);
    } catch (e) {
      return reply.code(400).send({ fehler: e instanceof Error ? e.message : 'Ungültiges Arrangement.' });
    }
  });

  app.post('/api/replacements', async (req, reply) => {
    const body = req.body as ({ arrangement?: Arrangement; pfad?: string } & Record<string, unknown>) | null;
    if (!body?.arrangement || typeof body.pfad !== 'string') {
      return reply.code(400).send({ fehler: 'Erwartet wird { arrangement, pfad }.' });
    }
    // Situation of the lesson (raum, ohneSchrift, termine …), as object `situation` or as top-level fields.
    const situation = situationAus(body);
    const badSituation = situationFehler(store, situation);
    if (badSituation) return reply.code(400).send(badSituation);
    try {
      return ersatzAntwort(store, body.arrangement, body.pfad, situation);
    } catch (e) {
      return reply.code(400).send({ fehler: e instanceof Error ? e.message : 'Ungültiger Pfad.' });
    }
  });

  // FMT 4.1: a client's words → codes of the request fields (same resolution as the MCP tool resolve_terms).
  app.post('/api/terms', async (req, reply) => {
    const begriffe = begriffeAus(req.body);
    if (typeof begriffe === 'string') return reply.code(400).send({ fehler: begriffe });
    return { aufloesungen: store.begriffe.aufloesen(begriffe) };
  });

  app.post('/api/classify', async (req, reply) => {
    const body = req.body as { text?: string } | null;
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) {
      return reply.code(400).send({ fehler: 'Bitte ein Feld "text" zur Klassifikation übergeben.' });
    }
    if (text.length > MAX_TEXT_CHARS) return reply.code(400).send({ fehler: tooLongMessage('text') });
    return klassifikationsAntwort(store, text);
  });

  // Signals from a free text beyond the core's reading (learning-goal kind, method scores; E5 when loaded), for the
  // Baukasten, which runs the core in the browser and asks here before a proposal.
  app.post('/api/text-signals', async (req, reply) => {
    const body = req.body as { text?: unknown; fach?: unknown; fachbereich?: unknown; bildungsstufe?: unknown } | null;
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) return reply.code(400).send({ fehler: 'Bitte ein Feld "text" übergeben.' });
    if (text.length > MAX_TEXT_CHARS) return reply.code(400).send({ fehler: tooLongMessage('text') });
    const wort = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
    const gelesen = store.matcher.lesen(text).kriterien;
    const stufe = wort(body?.bildungsstufe) || (gelesen.bildungsstufe as string | undefined);
    const fachbereich = wort(body?.fachbereich) || fachbereichAusFach(store, wort(body?.fach), stufe);
    return textsignale(store, { text, fachbereich, stufe, gelesen });
  });

  app.post('/api/plan', async (req, reply) => {
    const body = req.body as Partial<ScenarioPlanArgs> | null;
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) {
      return reply.code(400).send({ fehler: 'Bitte ein Feld "text" für die Szenario-Vorfilterung übergeben.' });
    }
    const b = body as Record<string, unknown>;
    const badText = ['fach', 'fachbereich', 'thema', 'lernziele', 'didaktischerAnsatz'].find((k) => b[k] != null && typeof b[k] !== 'string');
    if (badText) return reply.code(400).send({ fehler: `Feld „${badText}“: erwartet wird Text.` });
    const isGroup = (g: unknown) =>
      !!g && typeof g === 'object' && typeof (g as { id?: unknown }).id === 'string' && typeof (g as { label?: unknown }).label === 'string';
    if (b.gruppen != null && !(Array.isArray(b.gruppen) && b.gruppen.every(isGroup))) {
      return reply.code(400).send({ fehler: 'Feld „gruppen“: erwartet wird eine Liste von Objekten mit id und label.' });
    }
    const badGroup = groupFieldError(b.gruppen);
    if (badGroup) return reply.code(400).send({ fehler: badGroup });
    if (b.bewertet != null && typeof b.bewertet !== 'boolean') return reply.code(400).send({ fehler: 'Feld „bewertet“: erwartet wird wahr oder falsch.' });
    try {
      const plan = await buildScenarioPlanZeroLlm(store, {
        ...(body as ScenarioPlanArgs),
        text,
        includeWloOer: Boolean(body?.includeWloOer),
        umfang: body?.umfang === 'kompakt' ? 'kompakt' : 'voll'
      });
      // As plan_scenario: the sequence is an unchecked template (rule K9, D5); no note on a failed match.
      if ('fehler' in plan && typeof plan.fehler === 'string') return plan;
      // Fix 1 (Hybrid Step Reranker: LLM-free local German ONNX Cross-Encoder OR optional LLM with fallback)
      const rerankPref = typeof b.reranker === 'string' ? b.reranker : 'auto';
      const rerankerReport =
        rerankPref !== 'off'
          ? await applyHybridStepReranking({
              text,
              plan,
              data: store.data,
              validator: store.validator,
              e5: store.e5,
              localReranker: store.reranker,
              llmConfig: config,
              useLlm: rerankPref === 'llm' || Boolean(b.useLlmRerank)
            })
          : { modus: 'deterministic' as const, modell: 'fmt4-rules-only', e5UnionAktiv: false, produktAnkerAktiv: [], gepruefteSchritte: 0, verbesserteSchritte: [] };
      // Fix 2 + Idee 2 (Zielgruppen- & phasenspezifische E50-Scaffolds ohne schulfremde Sonderpädagogik-Etiketten in BS/HS/EB)
      const arrTeile = ((plan as any).maschinenlesbar?.arrangement?.ablauf?.teile || []).filter((t: any) => t.typ === 'Einsatz');
      const erkannteStufe = String((plan as any).erkannteKriterien?.bildungsstufe || '');
      const istErwachsenOderBeruf = erkannteStufe === 'erwachsenenbildung' || erkannteStufe === 'berufsbildung' || erkannteStufe === 'hochschule';
      const e50Det = detectMatrixTraitsFromText(text);
      const cleanRecs = (e50Det.matrixScore?.topRecommendations || []).filter((r) =>
        istErwachsenOderBeruf ? !/sonderpädagog|förderlehr|schulbegleit|nachteilsausgleich/i.test(r.name) : true
      );
      const traitCats = new Set(e50Det.signals.map((s) => s.categoryId));
      const buildPhaseScaffold = (idx: number, total: number, bausteinId: string): string => {
        const parts: string[] = [];
        const isFirst = idx === 0;
        const isLast = idx === total - 1;
        const istNichtleser = /\b(?:nichtleser|alphabetisierung|keine\s+lese|ohne\s+schrift|erstklaess|1\.\s*klasse|klasse\s*1\b)/i.test(text || '');
        if (traitCats.has('sprachkompetenz') || traitCats.has('ausdrucksfaehigkeit')) {
          parts.push(
            istNichtleser
              ? isLast
                ? 'Lesefreie Ergebnissicherung über Bild-/Piktogramm-Karten oder kurzes Vormachen'
                : 'Lesefreie Piktogramme, Vormachen und kurze mündliche Schritt-für-Schritt-Impulse ohne Lesetext'
              : istErwachsenOderBeruf
                ? isFirst
                  ? 'Zentrale Fachbegriffe und Ablauf visuell vorentlasten (Praxis-Glossar)'
                  : isLast
                    ? 'Praxisnahe Kurz-Sicherung mit Fachbegriff-Checkliste statt freiem Plenumsvortrag'
                    : 'Gesprächs-/Arbeitsleitfaden mit Fachbegriff-Hilfen und Partner-Abgleich ohne Plenumsdruck'
                : isFirst
                  ? 'Visuelle Vorentlastung (Piktogramme/Bilder) und zentrale Fachbegriffe kurz klären'
                  : isLast
                    ? 'Spracharme Sicherung (Bildkarten, Daumen-Feedback oder kurze Satzstarter)'
                    : 'Redemittel- und Satzbaukarten sowie Partner-Check ohne Plenumsdruck bereitstellen'
          );
        }
        if (traitCats.has('foerderbedarf-sprache')) {
          parts.push(isLast ? 'Sprachfreie Rückmeldung ohne Zeitdruck (Symbole / UK-Talker)' : 'Lesefreie Bildsymbole und erweiterte Wartezeit für UK/Talker einplanen');
        }
        if (traitCats.has('foerderbedarf-sehen')) {
          parts.push(
            isFirst
              ? 'Kontrastreiche Großdruck-/Audio-Vorlage und verbale Beschreibung aller visuellen Impulse'
              : isLast
                ? 'Mündliche oder Audio-gestützte Ergebnissicherung statt kleinteiliger Tafelbilder'
                : 'Taktile/haptische Modelle, kontrastreiche Arbeitsblätter und Partner-Ansage bei visuellen Schritten'
          );
        }
        if (traitCats.has('foerderbedarf-hoeren')) {
          parts.push(
            isFirst
              ? 'Blickkontakt sichern, Nebengeräusche senken und Ablauf visuell mit Piktogrammen/Tafel ankündigen'
              : isLast
                ? 'Schriftliche/visuelle Ergebnissicherung mit klarem Sichtkontakt zur Lehrkraft'
                : 'Visuelle Schritt-für-Schritt-Signalkarten (Start/Stopp/Auftrag) und Partner-Orientierung bereitstellen'
          );
        }
        if (traitCats.has('vorwissen')) {
          parts.push(
            isFirst
              ? 'Kurzer diagnostischer Vorwissen-Check (z. B. 2-Min.-Abfrage) zur Einteilung in Förder- und Vertiefungsspur'
              : isLast
                ? 'Differenzierte Abschluss-Checkliste (Basis-Sicherung vs. Transfer-Aufgabe)'
                : 'Gestufte Hilfekarten / Lösungsbeispiele (Basisspur) und offene Erweiterungsaufgaben (Vertiefungsspur)'
          );
        }
        if (traitCats.has('foerderbedarf-koerperlich')) {
          parts.push('Ergonomische Hilfsmittel / vergrößerte Arbeitsvorlagen und barrierefreie Partner-Unterstützung');
        }
        if (traitCats.has('strukturierung') || traitCats.has('engagement')) {
          parts.push(isFirst ? 'Klare visuelle Zeit- und Ablaufstruktur am Startpunkt' : 'In kurze, klar getaktete Mikroschritte mit sichtbarer Checkliste gliedern');
        }
        if (!parts.length && cleanRecs.length) {
          parts.push(cleanRecs[idx % Math.min(cleanRecs.length, 4)].name);
        }
        return parts.slice(0, 2).join(' · ');
      };
      const e50 = e50Det.matrixScore
        ? {
            erkannteMerkmale: e50Det.signals.map((s) => ({ kategorie: s.categoryId, merkmal: s.label, ausloeser: s.trigger })),
            didaktischesProfil: e50Det.matrixScore.didacticProfile,
            empfohleneMassnahmen: cleanRecs.slice(0, 5).map((r) => ({
              id: r.id,
              name: r.name,
              kategorie: r.kategorieName,
              relevanz: r.relevanz
            })),
            phasenScaffolds: arrTeile.map((t: any, idx: number) => ({
              schritt: t.kettenschritt || `phase_${idx + 1}`,
              baustein: t.baustein,
              differenzierung: buildPhaseScaffold(idx, arrTeile.length, t.baustein)
            })),
            vermeiden: [
              ...e50Det.matrixScore.ausgeschlossen.slice(0, 4).map((r) => ({ id: r.id, name: r.name, grund: 'Zugangsausschluss (E50)' })),
              ...e50Det.matrixScore.avoidMeasures.slice(0, 3).map((r) => ({ id: r.id, name: r.name, grund: 'Matrix-Empfehlung: vermeiden' }))
            ],
            hinweis: 'Werte der heuristischen FMT-Differenzierungsmatrix (E50), keine empirischen Effektstärken.'
          }
        : undefined;

      // Hebel 2 (Generische Medien-/Material-Verankerung & Gelenkstellen — 100% LLM-free)
      const MEDIA_PATTERNS: Array<[string, RegExp]> = [
        ['iPads / Tablets', /\b(?:ipads?|tablets?|tablet[- ]?videoanalyse)\b/i],
        ['Videoanalyse / Kamera', /\b(?:videoanalyse|kamera|handyvideo|filmaufnahme)\b/i],
        ['PC / Laptops / Rechner', /\b(?:pc[- ]?raum|computerraum|laptops?|rechnern?|pcs?\b)\b/i],
        ['Smartboard / Beamer', /\b(?:smartboard|whiteboard|beamer|dokumentenkamera)\b/i],
        ['Atlas / Kartenmaterial', /\b(?:atlas|weltkarte|deutschlandkarte|kartenmaterial|globus)\b/i],
        ['Labor- / Messgeräte', /\b(?:mikroskop\w*|netzger[aä]t\w*|messger[aä]t\w*|oszilloskop|multimeter|laborausstattung)\b/i],
        ['Alltags- / Anschauungsmaterial', /\b(?:materialkiste|w[uü]rfel|geodreieck|zirkel|modell\w*|bildkarten|plakat\w*)\b/i]
      ];
      const erkannteMedien = MEDIA_PATTERNS.filter(([, re]) => re.test(text || '')).map(([label]) => label);
      const STATE_LABEL: Record<string, string> = {
        'vorwissen-aktiviert': 'aktiviertes Vorwissen & Leitfrage',
        'erstwissen-ungesichert': 'erste Erarbeitungs-Notizen / Rohverständnis',
        'loesungsversuche': 'eigene Lösungsversuche / Zwischenprodukte',
        'konzept-gesichert': 'gesichertes Fachkonzept',
        'prozedur-gelaeufig': 'eingeübtes Verfahren / Routine',
        'transfer-gezeigt': 'Transfer- und Anwendungsprodukt',
        'erfahrung-gemacht': 'gemeinsame Handlungs- bzw. Simulationserfahrung'
      };
      const phasenKontext = arrTeile.map((t: any, idx: number) => {
        const curB = store.blocksById.get(t.baustein);
        const nextT = arrTeile[idx + 1];
        const nextB = nextT ? store.blocksById.get(nextT.baustein) : undefined;
        const outState = (curB?.nachbedingung || []).map((s) => STATE_LABEL[s] || s)[0];
        const medienHinweis =
          erkannteMedien.length > 0 && idx > 0 && idx < arrTeile.length
            ? `Eingesetzte Medien/Materialien aktiv nutzen: ${erkannteMedien.join(', ')}`
            : undefined;
        const uebergang = nextB
          ? `Gelenkstelle → „${nextB.name}“: Übergabe (${outState || 'Zwischenergebnis'}) als direkte Arbeitsgrundlage.`
          : 'Abschluss-Gelenkstelle: Ergebnissicherung festhalten und offenen Punkt für die Folgestunde markieren.';
        return {
          schritt: t.kettenschritt || `phase_${idx + 1}`,
          baustein: t.baustein,
          ...(medienHinweis ? { medienEinbindung: medienHinweis } : {}),
          uebergang
        };
      });

      // Hebel 3 (Generischer Pre-Flight Sicherheits- & Machbarkeits-Wächter — 100% LLM-free)
      const zeitBudget = Number(
        (plan as any).maschinenlesbar?.arrangement?.kontext?.zeitbudgetMin ||
        (plan as any).erkannteKriterien?.zeitMin ||
        0
      );
      const preFlightHinweise: Array<{ typ: 'sicherheit' | 'machbarkeit' | 'altersangemessenheit'; schwere: 'kritisch' | 'hinweis'; meldung: string; alternative: string }> = [];
      const hasDangerChem = /\b(?:knallgas\w*|\w*s[aä]ure\w*|\w*lauge\w*|bunsenbrenner|offenes?\s+feuer|explosiv\w*|gefahrstoff\w*|[aä]tzend\w*|giftig\w*|chlor\w*|wasserstoff\w*)\b/i.test(text || '');
      const lacksSafetyEquip = /\b(?:ohne\s+(?:abzug|schutzbrille\w*|labor|kittel)|kein\w*\s+(?:abzug|schutzbrille\w*|labor)|teppich[- ]?klassenraum|teppichraum|normaler?\s+klassenraum)\b/i.test(text || '');
      if (hasDangerChem && lacksSafetyEquip) {
        preFlightHinweise.push({
          typ: 'sicherheit',
          schwere: 'kritisch',
          meldung: 'Sicherheitskonflikt: Gefahrstoff-/Reaktionsversuch ist im genannten Raum ohne Laborabzug und Schutzausrüstung (Schutzbrillen) nicht zulässig.',
          alternative: 'Kein Realexperiment durchführen — stattdessen Gefahrstoff-Videosimulation, Modellversuch mit ungefährlichen Ersatzstoffen oder theoretische Reaktionsauswertung planen.'
        });
      }
      const isPrimarEarly = erkannteStufe === 'primar' && /\b(?:1\.\s*klasse|klasse\s*1\b|erstkl[aä]ss|2\.\s*klasse|klasse\s*2\b)\b/i.test(text || '');
      const hasOverclaimAcademic = /\b(?:wissenschaftlich\w*\s+(?:internet)?recherche|er[oö]rterung|facharbeit|literaturreview|2-?\s*seitig\w*)\b/i.test(text || '');
      if (isPrimarEarly && hasOverclaimAcademic) {
        preFlightHinweise.push({
          typ: 'altersangemessenheit',
          schwere: 'kritisch',
          meldung: 'Alters- & Machbarkeitskonflikt: Wissenschaftliche Internetrecherche bzw. mehrseitige Erörterung übersteigt den Entwicklungs- und Schriftsprachstand der Klasse 1/2 massiv.',
          alternative: 'Aufgabe altersgerecht anpassen: mündliches Sammeln mit Bildkarten, gemeinsames Vorlesen/Betrachten eines Sachbilderbuchs und 1–2 einfache Stichwörter oder Zeichnungen.'
        });
      }
      if (zeitBudget > 0 && zeitBudget < 20 && !plan.pruefung?.gueltig) {
        preFlightHinweise.push({
          typ: 'machbarkeit',
          schwere: 'kritisch',
          meldung: `Zeitbudget (${zeitBudget} Min.) reicht nicht für eine vollständige mehrphasige Methodenkette.`,
          alternative: `Mikro-Impuls-Plan (${zeitBudget} Min.): 2 Min. Aktivierung/Leitfrage → ${Math.max(3, zeitBudget - 5)} Min. fokussierter Partner-Check → 3 Min. Blitz-Sicherung (z. B. One-Minute-Paper oder Daumen-Feedback).`
        });
      }

      // Fix 3 (Gekapselter 2-Block-Split strikt ab zeitMin > 120 — Einzel-/Doppelstunden <= 120 Min. bleiben bit-identisch!)
      let blockStruktur: Array<Record<string, unknown>> | undefined;
      if (zeitBudget > 120 && arrTeile.length >= 3) {
        const halb = Math.floor(zeitBudget / 2);
        const b1: any[] = [];
        const b2: any[] = [];
        let acc = 0;
        for (let i = 0; i < arrTeile.length; i++) {
          const t = arrTeile[i];
          const dur = Number(t.dauerMin || 0);
          if (b1.length === 0 || (acc + dur <= halb + 15 && i < arrTeile.length - 1)) {
            b1.push({ schritt: t.kettenschritt || `phase_${i + 1}`, baustein: t.baustein, dauerMin: dur });
            acc += dur;
          } else {
            b2.push({ schritt: t.kettenschritt || `phase_${i + 1}`, baustein: t.baustein, dauerMin: dur });
          }
        }
        const b1Dur = b1.reduce((s, x) => s + x.dauerMin, 0);
        const b2Dur = b2.reduce((s, x) => s + x.dauerMin, 0);
        if (b1.length && b2.length && b1Dur >= 30 && b2Dur >= 30) {
          blockStruktur = [
            { block: 1, titel: 'Block 1: Einstieg, Erarbeitung & erste Anwendung', dauerMin: b1Dur, schritte: b1 },
            { typ: 'pause', titel: 'Zwischensicherung & Bewegungspause', dauerMin: 10 },
            { block: 2, titel: 'Block 2: Vertiefung, Transfer & Abschluss', dauerMin: b2Dur, schritte: b2 }
          ];
        }
      }
      return {
        ...plan,
        ...(rerankerReport.modus !== 'deterministic' || rerankerReport.verbesserteSchritte.length
          ? { reranking: rerankerReport }
          : {}),
        ...(e50 ? { binnendifferenzierungE50: e50 } : {}),
        ...(phasenKontext.length ? { phasenKontext } : {}),
        ...(preFlightHinweise.length ? { preFlightHinweise } : {}),
        ...(blockStruktur ? { blockStruktur } : {}),
        ablaufvorlage: suchkern.SUCHKERN_ABLAUF_HINWEIS
      };
    } catch (e) {
      // Only requests the caller can fix become 400; anything else stays a server error.
      if (e instanceof FmtRequestError) return reply.code(400).send({ fehler: e.message });
      throw e;
    }
  });

  app.get('/api/differentiation/meta', async () => ({
    ...getDifferentiationMetaSummary(),
    ...differenzierungsMerkmale(store.bundle),
    personas: DIFF_MATRIX_PERSONAS.map((p) => ({ id: p.id, name: p.name, description: p.description }))
  }));

  app.post('/api/adapt', async (req, reply) => {
    const body = (req.body || {}) as Partial<AdaptScenarioInput & { text?: string }>;
    const notText = ['scenarioText', 'text', 'lerngruppenText', 'baustein', 'fach', 'fachbereich', 'thema', 'bildungsstufe', 'maxTechnik'].find(
      (k) => (body as Record<string, unknown>)[k] != null && typeof (body as Record<string, unknown>)[k] !== 'string'
    );
    if (notText) return reply.code(400).send({ fehler: `Feld „${notText}“: erwartet wird Text.` });
    // Same codes as the MCP tool differentiate_plan accepts: the situation fields at the top level (raum, maxTechnik,
    // bildungsstufe …) and the codes of the matrix.
    const badCode =
      situationFehler(store, situationAus({ ...body, situation: undefined })) ||
      codeFehler(store, body as Record<string, unknown>, ['maxAufwand', 'ebenen']) ||
      zahlenFehler(body as Record<string, unknown>, { lehrende: ZAHL_GRENZEN.lehrende });
    if (badCode) return reply.code(400).send(badCode);
    if (body.gruppen != null && !isGroupList(body.gruppen)) {
      return reply.code(400).send({ fehler: 'Feld „gruppen“: erwartet wird eine Liste von Objekten mit id und label.' });
    }
    const badGroupField = groupFieldError(body.gruppen);
    if (badGroupField) return reply.code(400).send({ fehler: badGroupField });
    if (body.phasen != null && !isPhaseList(body.phasen)) {
      return reply.code(400).send({ fehler: 'Feld „phasen“: erwartet wird eine Liste von Objekten mit phaseLabel.' });
    }
    const leer = anpassungLeerFehler(body as Record<string, unknown>);
    if (leer) return reply.code(400).send(leer);
    // Situation of the plan for the subgroup decisions: object `anfrage` plus raum, ohneSchrift, termine … at the top level.
    const anfrage = anpassungsAnfrage(body as Record<string, unknown>);
    const badSituation = situationFehler(store, anfrage) || bausteinFehler(store, body.baustein);
    if (badSituation) return reply.code(400).send(badSituation);
    // As differentiate_plan: the sequence is an unchecked template (rule K9, D5).
    return { ...buildAdaptScenarioZeroLlm(store, { ...body, ...(anfrage ? { anfrage } : {}) }), ablaufvorlage: suchkern.SUCHKERN_ABLAUF_HINWEIS };
  });

  app.post('/api/differentiation/score', async (req, reply) => {
    const body = (req.body || {}) as {
      personaId?: string;
      quickProfileId?: string;
      selectedValues?: Record<string, string>;
      minScore?: number;
      limit?: number;
      baustein?: string;
      bildungsstufe?: string;
      ebenen?: MeasureLevel[];
      includeSystemMeasures?: boolean;
      maxTechnik?: string;
      ohneInternet?: boolean;
      ohneKI?: boolean;
      maxAufwand?: MeasureEffort;
      /** The group cannot read or write / move freely (as in /adapt). */
      ohneSchrift?: Array<'lesen' | 'schreiben'>;
      ohneBewegung?: boolean;
      lehrende?: number;
      /** Chain and step of the phase: binding and learning state the parallel method must reach. */
      zieltyp?: string;
      kettenschritt?: string;
      dauerMin?: number;
    } & Record<string, unknown>;
    // Same codes as the MCP tool differentiate_plan (matrix) accepts; the situation is checked as in /adapt.
    const situation = situationAus(body) || {};
    const bad =
      codeFehler(store, body, ['quickProfileId', 'personaId', 'maxAufwand', 'ebenen', 'zieltyp']) ||
      situationFehler(store, situation) ||
      kettenschrittFehler(store, body) ||
      differenzierungsTypFehler(body) ||
      bausteinFehler(store, body.baustein);
    if (bad) return reply.code(400).send(bad);
    const quickProfile = body.quickProfileId
      ? QUICK_LEARNER_GROUP_PROFILES.find((p) => p.id === body.quickProfileId)
      : undefined;
    const mergedSelected = {
      ...(quickProfile?.selectedValues || {}),
      ...(body.selectedValues || {})
    };
    const scoreResult = scoreDifferentiationMatrix({
      personaId: body.personaId ?? quickProfile?.personaId,
      selectedValues: Object.keys(mergedSelected).length ? mergedSelected : undefined,
      gesperrt: store.bundle.teilgruppen.gesperrt,
      minScore: body.minScore,
      limit: body.limit,
      ebenen: body.ebenen,
      includeSystemMeasures: body.includeSystemMeasures,
      maxTechnik: body.maxTechnik,
      ohneInternet: body.ohneInternet,
      ohneKI: body.ohneKI,
      maxAufwand: body.maxAufwand
    });
    // Parallel methods: methods only, needs covered in the situation, equivalent to the planned method (core).
    const pruefung = teilgruppenAlternativen(store, {
      matrix: scoreResult,
      baustein: body.baustein,
      personaId: body.personaId ?? quickProfile?.personaId,
      selectedValues: mergedSelected,
      ohneSchrift: Array.isArray(body.ohneSchrift) ? body.ohneSchrift : undefined,
      ohneBewegung: body.ohneBewegung === true,
      situation,
      lehrende: typeof body.lehrende === 'number' ? body.lehrende : undefined,
      zieltyp: body.zieltyp,
      kettenschritt: body.kettenschritt,
      dauerMin: typeof body.dauerMin === 'number' ? body.dauerMin : undefined
    });
    const alternativeMethoden = pruefung.alternativen;
    return {
      ...scoreResult,
      ...merkmalsEntscheidungenFuerAnfrage(store.bundle, body.personaId ?? quickProfile?.personaId, mergedSelected),
      alternativeMethoden,
      ...(body.baustein
        ? { alternativenPruefung: { gleichwertigGeprueft: pruefung.gleichwertigGeprueft, hinweis: pruefung.hinweis, ausgeschlossen: pruefung.ausgeschlossen.slice(0, 10) } }
        : {}),
      personas: DIFF_MATRIX_PERSONAS.map((p) => ({ id: p.id, name: p.name, description: p.description })),
      schnellProfile: QUICK_LEARNER_GROUP_PROFILES.map((p) => ({ id: p.id, label: p.label, profile: p.profile }))
    };
  });

  // Backwards-compatible FMT v0.7.0 German API aliases
  app.get('/felder', async () => store.matcher.felder());
  app.get('/schema', async () => store.matcher.schema());
  app.get('/zuordnung', async (req: FastifyRequest<{ Querystring: Record<string, unknown> }>, reply) =>
    handleMatch(parseQueryToMatchRequest(req.query || {}), reply)
  );
  app.post('/zuordnung', async (req, reply) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return reply.code(400).send({ fehler: 'Erwartet wird ein JSON-Objekt.' });
    }
    return handleMatch(body as MatchRequest, reply);
  });
}
