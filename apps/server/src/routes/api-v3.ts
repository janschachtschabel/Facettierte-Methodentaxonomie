import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { fmt3 } from '@fmt/core';
import type { CatalogStore } from '../catalog-store.js';
import { fmt3InterneMeldung, fmt3KennungHinweis, fmt3Typisierung, fmt3VertragErgaenzung } from '../fmt3-antworten.js';
import { beispieleHinweis, openapiBeschreibung, SUCHE_LIMIT_MAX, V3_KOERPER_MAX } from './openapi.js';
import { veraltetHeader } from './aliasse.js';

/** Fehlerobjekt nach fehler_3.0.schema.json. */
type V3Fehler = { fehler: 'EingabeFehler'; meldung: string; kategorie?: string };
const eingabeFehler = (meldung: string, kategorie?: string): V3Fehler =>
  kategorie !== undefined ? { fehler: 'EingabeFehler', meldung, kategorie } : { fehler: 'EingabeFehler', meldung };

const istObjekt = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Fehler vor dem Handler (Körper kein JSON, leer, __proto__-Schlüssel, zu groß) in der Form von fehler_3.0.schema.json:
 * 413 bleibt 413, 415 bleibt 415, alles andere, was der Aufrufer beheben kann (4xx), wird 422 wie jeder Eingabefehler.
 * Ausnahme 429: Das Ratenlimit ist kein Eingabefehler; Status und retry-after (vom Plugin gesetzt) bleiben, der Körper
 * hat die Form {fehler, meldung} wie die übrigen Nicht-Eingabefehler (500, 501).
 */
function v3Fehlerbehandlung(err: FastifyError, req: FastifyRequest, reply: FastifyReply) {
  const status = err.statusCode ?? 500;
  if (status === 429) {
    // errorResponseBuilder in app.ts liefert {statusCode, fehler: 'Zu viele Anfragen – bitte in … erneut versuchen.'}.
    const text = (err as unknown as { fehler?: unknown }).fehler;
    return reply.code(429).send({
      fehler: 'Zu viele Anfragen.',
      meldung: typeof text === 'string' ? text : 'Zu viele Anfragen – bitte später erneut versuchen.'
    });
  }
  if (status >= 500) {
    // Kurations- und Prüferfehler und alles Unerwartete: Einzelheiten nur ins Log, nach außen eine neutrale Meldung.
    req.log.error({ err }, 'FMT 3.0: interner Fehler');
    return reply.code(500).send({ fehler: 'Interner Fehler.', meldung: fmt3InterneMeldung(err) });
  }
  if (status === 413) return reply.code(413).send(eingabeFehler(`Eingabe: Körper zu groß (höchstens ${V3_KOERPER_MAX / 1024} kB)`));
  if (status === 415) return reply.code(415).send(eingabeFehler('Eingabe: erwartet wird application/json'));
  return reply.code(422).send(eingabeFehler(`Eingabe: Körper ist kein gültiges JSON-Objekt (${err.message})`));
}

/**
 * If-None-Match nach RFC 9110 (13.1.2): schwacher Vergleich, also W/"x" wie "x"; mehrere Werte durch Komma getrennt; * passt immer.
 */
export function etagPasst(kopf: string | string[] | undefined, etag: string): boolean {
  if (kopf === undefined) return false;
  const werte = ([] as string[]).concat(kopf).flatMap((k) => k.split(','));
  const ohneW = (t: string) => t.trim().replace(/^W\//, '');
  return werte.some((w) => w.trim() === '*' || ohneW(w) === ohneW(etag));
}

/** Gemeinsame Optionen der POST-Endpunkte: 100 kB Körper und Fehler im 3.0-Format (auch für zu lange Texte, app.ts). */
const POST_OPTIONEN = { bodyLimit: V3_KOERPER_MAX, errorHandler: v3Fehlerbehandlung, config: { eingabefehler422: true } };

/** Frühere Pfade ohne gleich antwortende Entsprechung (aliasse.ts, VERALTET): Header Deprecation und Link. */
const veraltet = (nachfolger: string) => ({ onRequest: veraltetHeader(nachfolger) });

const DIFF_FELDER = ['anfrage', 'variante', 'anpassungen', 'verfuegbar'];

/**
 * Endpunkte von FMT 3.0 (D5): Katalogbündel, Eingabevertrag, Merkmale, Sichten, Vokabulare, Oberflächentexte, die
 * Methodendatenbank, Beispiele und OpenAPI; dazu Suche (POST /suche), Binnendifferenzierung (POST /differenzierung/pruefen)
 * der Baukasten (Komposition 3.1) und der Planungsauftrag (3.2). Eingabefehler: HTTP 422 mit Fehlerobjekt nach fehler_3.0.schema.json.
 */
export function registerApiV3Routes(app: FastifyInstance, store: CatalogStore) {
  const f3 = store.fmt3;
  const vokabulare = new Map(f3.data.vokabulare.map((v) => [v.id, v]));
  const methodenListe = f3.data.methoden.filter((m) => !m.aufgegangenIn).map((m) => ({
    kennung: m.kennung,
    name: m.name,
    suchfaehig: m.suchfaehig,
    suchstand: fmt3.suchstand(m),
    lernhandlungen: fmt3.lernhandlungen(m).map((l) => ({ handlung: l.handlung, label: fmt3.begriffLabel(l.handlung, f3.data), status: l.status })),
    aussagen: m.merkmale.length,
    kuration_offen: m.kuration_offen.length,
    // Typisierung 3.2.9 (Vorschlag einer KI): Art, Einsatzzwecke, Handlungsebene
    ...(f3.data.typisierung?.methoden[m.kennung]
      ? (({ klasse, zwecke, ebene, review }) => ({ typisierung: { klasse, zwecke, ebene, review, hinweis: 'Vorschlag einer KI, ungeprüft' } }))(
          f3.data.typisierung.methoden[m.kennung]
        )
      : {})
  }));

  // Wie /api/catalog: mit passendem v unveränderlich zwischenspeicherbar, sonst immer nachfragen (ETag).
  app.get('/api/bundle', async (req: FastifyRequest<{ Querystring: { v?: string } }>, reply) => {
    reply.header('ETag', f3.etag);
    const passt = typeof req.query?.v === 'string' && req.query.v === f3.versionHash;
    reply.header('Cache-Control', passt ? 'public, max-age=31536000, immutable' : 'public, no-cache');
    if (etagPasst(req.headers['if-none-match'], f3.etag)) return reply.code(304).send();
    return reply.type('application/json; charset=utf-8').send(f3.bundleJson);
  });

  // Klein und immer frisch: die Web-App holt hier die Prüfsumme und lädt das Bündel dann mit ?v=<Hash> (immutable).
  const version = { version: f3.bundle.version, versionHash: f3.versionHash, katalog: `/api/bundle?v=${f3.versionHash}` };
  app.get('/api/bundle/version', async (_req, reply) => {
    reply.header('Cache-Control', 'no-cache');
    return version;
  });

  app.get('/api/v3/vertrag', veraltet('/api/facets'), async () => f3.data.eingabevertrag);
  // Suche 3.2.8: was die Suchschicht über den Vertrag 3.0 hinaus annimmt (Lernort, Zweck, feine Handlungen, Verbindlichkeit).
  app.get('/api/v3/vertrag/ergaenzung', veraltet('/api/facets'), async () => fmt3VertragErgaenzung(f3));
  app.get('/api/v3/merkmale', veraltet('/api/facets'), async () => f3.data.merkmale);
  app.get('/api/v3/sichten', veraltet('/api/facets'), async () => f3.data.sichten);
  app.get('/api/v3/texte', veraltet('/api/facets'), async () => f3.data.uiTexte);

  app.get('/api/v3/vokabulare', veraltet('/api/vocabularies'), async () =>
    f3.data.vokabulare.map((v) => ({ id: v.id, label_de: v.label_de, begriffe: v.terms.length }))
  );
  app.get('/api/v3/vokabulare/:id', veraltet('/api/vocabularies'), async (req: FastifyRequest<{ Params: { id: string } }>, reply) => {
    const v = vokabulare.get(req.params.id);
    if (!v) return reply.code(404).send({ fehler: `Unbekanntes Vokabular „${req.params.id}“.`, erlaubt: [...vokabulare.keys()] });
    return v;
  });

  app.get('/api/v3/methoden', veraltet('/api/methods'), async () => methodenListe);
  app.get('/api/v3/methoden/:kennung', veraltet('/api/profiles/:kennung'), async (req: FastifyRequest<{ Params: { kennung: string } }>, reply) => {
    const m = f3.methodenById.get(req.params.kennung);
    if (!m) return reply.code(404).send({ fehler: `Unbekannte Methode „${req.params.kennung}“.` });
    // Frühere Kennung (aufgegangen oder umbenannt): Zielmethode mit angefragt und hinweis_kennung wie MCP get_methods.
    return m.kennung === req.params.kennung ? m : { ...m, ...fmt3KennungHinweis(m, req.params.kennung) };
  });

  // Die Referenzantworten stammen vom Pilotkatalog des Pakets (katalogstand.varianten), nicht von diesem Server.
  const pilotVarianten = [
    ...new Set(f3.data.beispiele.map((b) => (b.antwort as { katalogstand?: { varianten?: unknown } }).katalogstand?.varianten).filter((v) => typeof v === 'number'))
  ] as number[];
  const beispielHinweis = beispieleHinweis(pilotVarianten);
  const beispiele = f3.data.beispiele.map((b) => ({ ...b, hinweis: beispielHinweis }));
  app.get('/api/search/examples', async () => beispiele);

  // Typisierung der Planungsinstrumente 3.2.9: Vokabulare, Regel und Zuordnung, gefiltert nach klasse, zweck und ebene.
  app.get('/api/typisierung', async (req: FastifyRequest<{ Querystring: { klasse?: string; zweck?: string; ebene?: string } }>, reply) => {
    const q = req.query ?? {};
    const r = fmt3Typisierung(f3, { klasse: q.klasse || undefined, zweck: q.zweck || undefined, ebene: q.ebene || undefined });
    if (r.art === 'fehlt') return reply.code(503).send({ fehler: 'NichtVerfuegbar', meldung: 'Keine Typisierung geladen (Daten 3.2.9 fehlen).' });
    if (r.art === 'wert') {
      const { art: _art, ...fehler } = r;
      return reply.code(400).send(fehler);
    }
    return r;
  });

  const openapi = openapiBeschreibung({ schemas: f3.data.schemas, beispielHinweis, alleUngeprueft: f3.alleUngeprueft, version: store.fmt4.version });
  app.get('/api/openapi', async () => openapi);

  app.post(
    '/api/search',
    POST_OPTIONEN,
    async (req: FastifyRequest<{ Querystring: { modus?: unknown; limit?: unknown; vorlaeufig?: unknown; kern?: unknown } }>, reply) => {
      const q = req.query ?? {};
      // Standard: Suche 3.2.8 (Eingabe und Antwort nach suche_eingabe/suche_antwort_3.2.8); kern=3.0 nur der Kern 3.0.
      if (q.kern !== undefined && q.kern !== '3.0') return reply.code(422).send(eingabeFehler(`kern ${String(q.kern)} wird nicht angeboten (zulässig: 3.0)`, 'kern'));
      let modus: fmt3.Fmt3Modus = f3.modusStandard;
      if (q.modus !== undefined) {
        if (q.modus !== 'streng' && q.modus !== 'kuratiert') {
          return reply.code(422).send(eingabeFehler(`Modus ${String(q.modus)} wird nicht angeboten (zulässig: streng, kuratiert)`, 'modus'));
        }
        modus = q.modus;
      }
      let limit: number | undefined;
      if (q.limit !== undefined) {
        // Nur die kanonische Schreibweise einer ganzen Zahl (keine führende Null, kein Vorzeichen).
        limit = typeof q.limit === 'string' && /^[1-9]\d{0,3}$/.test(q.limit) ? Number(q.limit) : NaN;
        if (!(limit >= 1 && limit <= SUCHE_LIMIT_MAX)) {
          return reply.code(422).send(eingabeFehler(`limit muss eine ganze Zahl von 1 bis ${SUCHE_LIMIT_MAX} sein`, 'limit'));
        }
      }
      let antwort: fmt3.Fmt3Antwort;
      try {
        // vorlaeufig=1: Merkmale vorläufig verletzter Pflichten je Methode (Baukasten; Musterszenarien 2026-12-03, M3).
        const opt = q.vorlaeufig === '1' ? { vorlaeufig: true } : {};
        antwort = q.kern === '3.0' ? f3.suche.beantworten(req.body as fmt3.Fmt3Eingabe, modus, opt) : f3.suche32.sucheJson(req.body as fmt3.Fmt3Eingabe32, modus, opt);
      } catch (e) {
        if (e instanceof fmt3.Fmt3EingabeFehler) return reply.code(422).send(fmt3.fehlerAntwort(e));
        throw e;
      }
      // Das Antwortschema erlaubt weitere Felder auf oberster Ebene (kein additionalProperties: false), nicht aber in den Einträgen.
      if (limit !== undefined) return { ...antwort, liste: antwort.liste.slice(0, limit), liste_gesamt: antwort.liste.length };
      return antwort;
    }
  );

  app.post('/api/checks/differentiation', POST_OPTIONEN, async (req, reply) => {
    const b = req.body;
    if (!istObjekt(b)) return reply.code(422).send(eingabeFehler('Eingabe: Körper muss ein Objekt mit anfrage, variante und anpassungen sein'));
    const fremd = Object.keys(b).filter((k) => !DIFF_FELDER.includes(k));
    if (fremd.length) return reply.code(422).send(eingabeFehler(`Eingabe: unbekannte Felder ${fremd.join(', ')} (erlaubt: ${DIFF_FELDER.join(', ')})`));
    const fehlt = DIFF_FELDER.slice(0, 3).filter((k) => b[k] === undefined);
    if (fehlt.length) return reply.code(422).send(eingabeFehler(`Eingabe: es fehlt ${fehlt.join(', ')}`, fehlt[0]));
    try {
      return f3.differenzierung.pruefe(b.anfrage as never, b.variante as never, b.anpassungen as never, (b.verfuegbar ?? null) as never);
    } catch (e) {
      if (e instanceof fmt3.Fmt3DifferenzierungFehler) return reply.code(422).send(eingabeFehler(e.message));
      throw e;
    }
  });

  /**
   * Katalog für Plan und Auftrag: die Bausteine der Methodendatenbank, ergänzt oder ersetzt durch die mitgeschickten
   * (`bausteine`: Liste nach baustein_3.1.schema.json). Gibt einen Eingabefehler als Text zurück.
   */
  // Keine Kennung, die das Objekt selbst verändert (__proto__) oder verdeckt (Review PR 2).
  const RESERVIERT = new Set(['__proto__', 'constructor', 'prototype']);
  const katalogMit = (bausteine: unknown): fmt3.Katalog31 | string => {
    if (bausteine === undefined) return f3.katalog31;
    if (!Array.isArray(bausteine) || bausteine.some((x) => !istObjekt(x) || typeof x.id !== 'string' || !x.id || RESERVIERT.has(x.id)))
      return 'Eingabe: bausteine muss eine Liste von Bausteinen mit id sein';
    const k: fmt3.Katalog31 = { ...f3.katalog31 };
    for (const x of bausteine as Array<{ id: string }>) k[x.id] = x as never;
    return k;
  };
  const pruefeKoerper = (b: unknown, haupt: string) => {
    if (!istObjekt(b)) return `Eingabe: Körper muss ein Objekt mit ${haupt} sein`;
    const fremd = Object.keys(b).filter((k) => k !== haupt && k !== 'bausteine');
    if (fremd.length) return `Eingabe: unbekannte Felder ${fremd.join(', ')} (erlaubt: ${haupt}, bausteine)`;
    if (!istObjekt(b[haupt])) return `Eingabe: es fehlt ${haupt}`;
    return null;
  };

  // Komposition 3.1 (K1–K16): prüft einen Kompositionsplan (kompositionsplan_3.1.schema.json) gegen die Bausteine.
  app.post('/api/checks/plan', POST_OPTIONEN, async (req, reply) => {
    const b = req.body as Record<string, unknown>;
    const fehler = pruefeKoerper(b, 'plan');
    if (fehler) return reply.code(422).send(eingabeFehler(fehler));
    const katalog = katalogMit(b.bausteine);
    if (typeof katalog === 'string') return reply.code(422).send(eingabeFehler(katalog));
    try {
      return f3.komposition.oeffentlich(f3.komposition.pruefePlan(b.plan as never, katalog));
    } catch (e) {
      if (e instanceof fmt3.Fmt3KompositionFehler) return reply.code(422).send(eingabeFehler(e.message));
      throw e;
    }
  });

  // Planungsauftrag 3.2 (K17–K19): prüft einen Auftrag (planungsauftrag_3.2.schema.json).
  app.post('/api/checks/order', POST_OPTIONEN, async (req, reply) => {
    const b = req.body as Record<string, unknown>;
    const fehler = pruefeKoerper(b, 'auftrag');
    if (fehler) return reply.code(422).send(eingabeFehler(fehler));
    const katalog = katalogMit(b.bausteine);
    if (typeof katalog === 'string') return reply.code(422).send(eingabeFehler(katalog));
    try {
      return f3.auftrag.pruefeAuftrag(b.auftrag as never, katalog);
    } catch (e) {
      if (e instanceof fmt3.Fmt3KompositionFehler) return reply.code(422).send(eingabeFehler(e.message));
      throw e;
    }
  });
}
