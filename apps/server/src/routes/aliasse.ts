import type { FastifyInstance, FastifyReply, FastifyRequest, HTTPMethods, RouteOptions } from 'fastify';

/**
 * Neutrale REST-Pfade unter /api und ihre früheren Namen. Jeder Handler wird einmal unter dem neuen Pfad registriert;
 * der alte Pfad hängt denselben Handler mit denselben Optionen ein (kein Redirect, damit POST-Clients nicht brechen)
 * und antwortet zusätzlich mit `Deprecation: true` und `Link: <neuer Pfad>; rel="successor-version"`.
 * Die Tabelle ist die Quelle für docs/api/weiterleitungen.md und den Test api-pfade.
 */

declare module 'fastify' {
  interface FastifyContextConfig {
    /** Such- und Prüfpfade (früher /api/v3): Eingabefehler als 422 mit Fehlerobjekt nach fehler_3.0.schema.json. */
    eingabefehler422?: boolean;
  }
}

export type Methode = 'GET' | 'POST';

export interface Weiterleitung {
  alt: string;
  neu: string;
  methode: Methode;
}

/** Frühere Pfade (v1, v3) → neue Pfade; beide antworten gleich. */
export const WEITERLEITUNGEN: readonly Weiterleitung[] = [
  { alt: '/api/v1/meta', neu: '/api/meta', methode: 'GET' },
  { alt: '/api/v1/catalog', neu: '/api/catalog', methode: 'GET' },
  { alt: '/api/v1/methods', neu: '/api/methods', methode: 'GET' },
  { alt: '/api/v1/methods/:kennung', neu: '/api/methods/:kennung', methode: 'GET' },
  { alt: '/api/v1/fields', neu: '/api/fields', methode: 'GET' },
  { alt: '/api/v1/schema', neu: '/api/schema', methode: 'GET' },
  { alt: '/api/v1/openapi', neu: '/api/openapi', methode: 'GET' },
  { alt: '/api/v1/match', neu: '/api/match', methode: 'GET' },
  { alt: '/api/v1/match', neu: '/api/match', methode: 'POST' },
  { alt: '/api/v1/validate', neu: '/api/validate', methode: 'POST' },
  { alt: '/api/v1/replacements', neu: '/api/replacements', methode: 'POST' },
  { alt: '/api/v1/begriffe', neu: '/api/terms', methode: 'POST' },
  { alt: '/api/v1/classify', neu: '/api/classify', methode: 'POST' },
  { alt: '/api/v1/textsignale', neu: '/api/text-signals', methode: 'POST' },
  { alt: '/api/v1/plan', neu: '/api/plan', methode: 'POST' },
  { alt: '/api/v1/adapt', neu: '/api/adapt', methode: 'POST' },
  { alt: '/api/v1/differentiation/meta', neu: '/api/differentiation/meta', methode: 'GET' },
  { alt: '/api/v1/differentiation/score', neu: '/api/differentiation/score', methode: 'POST' },
  { alt: '/api/v1/assistant/translate', neu: '/api/assistant/translate', methode: 'POST' },
  { alt: '/api/v1/assistant/briefing', neu: '/api/assistant/briefing', methode: 'POST' },
  { alt: '/api/v1/assistant/elaborate', neu: '/api/assistant/elaborate', methode: 'POST' },
  { alt: '/api/v1/assistant/differentiate', neu: '/api/assistant/differentiate', methode: 'POST' },
  { alt: '/api/v1/assistant/material', neu: '/api/assistant/material', methode: 'POST' },
  { alt: '/api/v1/oer/vorschau', neu: '/api/oer/vorschau', methode: 'GET' },
  { alt: '/api/v1/oer/wlo-search', neu: '/api/oer/wlo-search', methode: 'POST' },
  { alt: '/api/v1/kontakt/adresse', neu: '/api/contact/address', methode: 'GET' },
  { alt: '/api/v3/openapi', neu: '/api/openapi', methode: 'GET' },
  { alt: '/api/v3/katalog', neu: '/api/bundle', methode: 'GET' },
  { alt: '/api/v3/version', neu: '/api/bundle/version', methode: 'GET' },
  { alt: '/api/v3/typisierung', neu: '/api/typisierung', methode: 'GET' },
  { alt: '/api/v3/beispiele', neu: '/api/search/examples', methode: 'GET' },
  { alt: '/api/v3/suche', neu: '/api/search', methode: 'POST' },
  { alt: '/api/v3/differenzierung/pruefen', neu: '/api/checks/differentiation', methode: 'POST' },
  { alt: '/api/v3/baukasten/pruefen', neu: '/api/checks/plan', methode: 'POST' },
  { alt: '/api/v3/auftrag/pruefen', neu: '/api/checks/order', methode: 'POST' }
];

/**
 * Frühere Pfade ohne gleich antwortende Entsprechung (Daten der FMT-3-Taxonomie): Sie antworten bis zum Umzug (PR 3)
 * wie bisher, mit `Deprecation: true` und einem Link auf den Pfad, der ihren Inhalt jetzt trägt.
 */
export const VERALTET: readonly Weiterleitung[] = [
  { alt: '/api/v3/vertrag', neu: '/api/facets', methode: 'GET' },
  { alt: '/api/v3/vertrag/ergaenzung', neu: '/api/facets', methode: 'GET' },
  { alt: '/api/v3/merkmale', neu: '/api/facets', methode: 'GET' },
  { alt: '/api/v3/sichten', neu: '/api/facets', methode: 'GET' },
  { alt: '/api/v3/texte', neu: '/api/facets', methode: 'GET' },
  { alt: '/api/v3/vokabulare', neu: '/api/vocabularies', methode: 'GET' },
  { alt: '/api/v3/vokabulare/:id', neu: '/api/vocabularies', methode: 'GET' },
  { alt: '/api/v3/methoden', neu: '/api/methods', methode: 'GET' },
  { alt: '/api/v3/methoden/:kennung', neu: '/api/profiles/:kennung', methode: 'GET' }
];

/** Optionen einer Route, die ein Alias übernimmt (alles außer Methode und Pfad). */
const UEBERNOMMEN = [
  'handler',
  'schema',
  'config',
  'bodyLimit',
  'errorHandler',
  'logLevel',
  'constraints',
  'onRequest',
  'preParsing',
  'preValidation',
  'preHandler',
  'preSerialization',
  'onSend',
  'onResponse',
  'onError',
  'onTimeout'
] as const;

const erfasst = new WeakMap<FastifyInstance, Map<string, RouteOptions>>();

/**
 * Merkt sich jede Route (das Optionsobjekt selbst, das die onRoute-Hooks der Plugins noch ergänzen). Vor allen Plugins
 * aufrufen, damit jede Route erfasst wird.
 */
export function erfasseRouten(app: FastifyInstance) {
  const routen = new Map<string, RouteOptions>();
  erfasst.set(app, routen);
  app.addHook('onRoute', (r) => {
    for (const m of ([] as string[]).concat(r.method as string | string[])) routen.set(`${m} ${r.url}`, r as RouteOptions);
  });
}

/** Alle registrierten Routen als „METHODE /pfad“ (für Tests). */
export function registrierteRouten(app: FastifyInstance): string[] {
  return [...(erfasst.get(app)?.keys() ?? [])];
}

/** Pfad mit eingesetzten Parametern (/api/methods/:kennung → /api/methods/think-pair-share). */
const einsetzen = (pfad: string, params: unknown) =>
  pfad.replace(/:([A-Za-z0-9_]+)/g, (_, name: string) => encodeURIComponent(String((params as Record<string, unknown> | undefined)?.[name] ?? `:${name}`)));

/** Hook, der die Header eines früheren Pfads setzt. */
export function veraltetHeader(neu: string) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    reply.header('Deprecation', 'true');
    reply.header('Link', `<${einsetzen(neu, req.params)}>; rel="successor-version"`);
  };
}

/** Hängt den Handler von `neuerPfad` zusätzlich unter `alterPfad` ein, mit den Headern eines früheren Pfads. */
export function alias(app: FastifyInstance, alterPfad: string, neuerPfad: string, methode: Methode) {
  const r = erfasst.get(app)?.get(`${methode} ${neuerPfad}`) as unknown as Record<string, unknown> | undefined;
  if (!r) throw new Error(`Alias ${methode} ${alterPfad}: keine Route ${neuerPfad}`);
  const o: Record<string, unknown> = {};
  for (const k of UEBERNOMMEN) if (r[k] !== undefined) o[k] = Array.isArray(r[k]) ? [...(r[k] as unknown[])] : r[k];
  // Die Hooks der neuen Route samt Ratenlimit (schon von dessen onRoute-Hook eingehängt) gelten auch hier: alter und neuer
  // Pfad teilen sich so einen Zähler. rateLimit: false verhindert einen zweiten, eigenen Zähler für den Alias.
  // Typ ohne Modulerweiterung von @fastify/rate-limit (die Web-Tests lesen diese Datei mit eigenem tsconfig).
  const config = { ...((r.config as Record<string, unknown> | undefined) ?? {}), rateLimit: false as const };
  const eigene = ([] as unknown[]).concat(r.onRequest ?? []);
  app.route({ ...(o as unknown as RouteOptions), method: methode as HTTPMethods, url: alterPfad, config: config as never, onRequest: [veraltetHeader(neuerPfad), ...eigene] as never });
}

/** Alle Aliasse der Tabelle; nach dem Registrieren der Routen aufrufen. */
export function registriereAliasse(app: FastifyInstance) {
  for (const w of WEITERLEITUNGEN) alias(app, w.alt, w.neu, w.methode);
}
