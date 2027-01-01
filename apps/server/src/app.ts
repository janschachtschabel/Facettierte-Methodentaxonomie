import type { TextmodellIndex } from './embeddings/textmodell-index.js';
import fs from 'node:fs';
import path from 'node:path';
import Fastify, { type FastifyInstance } from 'fastify';
import compress from '@fastify/compress';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import { loadCatalogStore, type CatalogStore } from './catalog-store.js';
import { loadConfig, type ServerConfig } from './config.js';
import { registerApiRoutes } from './routes/api.js';
import { registerApiV3Routes } from './routes/api-v3.js';
import { registerLinkedDataRoutes } from './routes/linked-data.js';
import { registerAssistantRoutes } from './routes/assistant.js';
import { oehDisciplinesForFachbereich } from '@fmt/core';
import { wloInhaltstypenFuerMethode } from '@fmt/core';
import { registerOerRoutes, setWloAreaLookup, setWloSubjectLookup } from './routes/oer.js';
import { registerPhasenmaterialRoute } from './routes/phasenmaterial.js';
import { registerMcpHttpRoutes } from './mcp/http.js';
import { registerContactRoutes } from './routes/contact.js';
import { findTooLongString, tooLongMessage } from './routes/validation.js';
import { erfasseRouten, registriereAliasse } from './routes/aliasse.js';
import type { Stundenleser } from './embeddings/stundenleser.js';
import type { PhasentextModell } from './embeddings/phasentextmodell.js';
import { ladeModelle } from './embeddings/modelle-laden.js';

/** The only request fields that reach the log. */
export function requestLogFields(req: { method?: string; url?: string }) {
  return { method: req.method, url: (req.url || '').split('?')[0] };
}

export interface BuildAppOptions {
  distDataDir: string;
  webDistDir?: string;
  config?: ServerConfig;
  logger?: boolean;
  /** Ziel der Logzeilen (Standard: stdout); z. B. für Tests. */
  logStream?: NodeJS.WritableStream;
  /** The text model index to use instead of loading the model in the background (tests); null turns the text model off. */
  textmodell?: TextmodellIndex | null;
  /** Stundenmerkmal reader to use instead of loading it in the background (tests); null turns it off. */
  stundenleser?: Stundenleser | null;
  /** Given (also null): used instead of loading the phase-text model, for tests. */
  phasentextModell?: PhasentextModell | null;
}

export async function buildApp(options: BuildAppOptions): Promise<FastifyInstance & { fmtStore: CatalogStore }> {
  const config = options.config ?? loadConfig();
  const store = loadCatalogStore(options.distDataDir);
  // In the background: the server answers at once and uses each model as soon as it is ready.
  void ladeModelle(store, options.distDataDir, { textmodell: options.textmodell, stundenleser: options.stundenleser, phasentextModell: options.phasentextModell });

  const trustProxy =
    typeof config.trustProxy === 'number'
      ? (_address: string, hop: number) => hop < (config.trustProxy as number)
      : Boolean(config.trustProxy);

  const app = Fastify({
    // Request logs without IP address, port or headers (data minimisation, see the privacy page).
    logger: options.logger
      ? { serializers: { req: requestLogFields }, ...(options.logStream ? { stream: options.logStream } : {}) }
      : false,
    trustProxy,
    bodyLimit: 128 * 1024
  }) as unknown as FastifyInstance & { fmtStore: CatalogStore };

  app.fmtStore = store;
  // Vor allen Plugins: die Aliasse der früheren Pfade übernehmen die Optionen der neuen Route.
  erfasseRouten(app);

  await app.register(cors, {
    origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map((s) => s.trim()),
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Mcp-Session-Id', 'X-LLM-Api-Key', 'X-LLM-Model', 'X-LLM-Provider'],
    // Browser lesen sonst nur die Standard-Header: Deprecation und Link nennen bei früheren Pfaden den neuen, Mcp-Session-Id die Sitzung.
    exposedHeaders: ['Deprecation', 'Link', 'Mcp-Session-Id']
  });

  // Code-Audit 1.1.2027: every answer forbids content sniffing, and links out of the app pass on only the origin
  // (plan texts can sit in URLs of the app). A route may set its own values (the preview image sets its CSP).
  app.addHook('onSend', async (_req, reply) => {
    if (!reply.hasHeader('X-Content-Type-Options')) reply.header('X-Content-Type-Options', 'nosniff');
    if (!reply.hasHeader('Referrer-Policy')) reply.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  });

  await app.register(compress, { global: true, threshold: 1024 });

  // Compute endpoints without their own (LLM) limit get a generous per-IP limit. Must be added before the
  // rate-limit plugin so that the plugin's own onRoute hook already sees the injected config.
  const isComputeRoute = (url: string, methods: string[]) =>
    (url.startsWith('/api/') || url === '/zuordnung') && (methods.includes('POST') || url === '/api/match' || url === '/zuordnung');
  app.addHook('onRoute', (route) => {
    const methods = ([] as string[]).concat(route.method as string | string[]);
    const cfg = (route.config ?? {}) as { rateLimit?: unknown };
    if (cfg.rateLimit === undefined && isComputeRoute(route.url, methods)) {
      route.config = { ...cfg, rateLimit: { max: config.apiRateLimitPerMin, timeWindow: '1 minute' } };
    }
  });

  await app.register(rateLimit, {
    global: false,
    errorResponseBuilder: (_req, ctx) => ({
      statusCode: ctx.statusCode,
      fehler: `Zu viele Anfragen – bitte in ${ctx.after} erneut versuchen.`
    })
  });

  // No free-text string in a JSON body may exceed MAX_TEXT_CHARS (MCP checks this per tool schema).
  app.addHook('preHandler', async (req, reply) => {
    if (req.method !== 'POST' || !(req.url.startsWith('/api/') || req.url.startsWith('/zuordnung'))) return;
    const field = findTooLongString(req.body);
    if (!field) return;
    // Such- und Prüfpfade (früher /api/v3): jeder Eingabefehler ist 422 mit Fehlerobjekt nach fehler_3.0.schema.json.
    if (req.routeOptions.config?.eingabefehler422) return reply.code(422).send({ fehler: 'EingabeFehler', meldung: tooLongMessage(field) });
    return reply.code(400).send({ fehler: tooLongMessage(field) });
  });

  registerApiRoutes(app, store, config);
  registerApiV3Routes(app, store);
  registerLinkedDataRoutes(app, store);
  registerAssistantRoutes(app, store, config);
  setWloSubjectLookup((name) => store.subjects.schulfachUri(name));
  setWloAreaLookup((fachbereich) => oehDisciplinesForFachbereich(store.bundle.faecher, fachbereich).map((f) => f.uri));
  registerOerRoutes(app, config, (kennung) => wloInhaltstypenFuerMethode(store.data, kennung));
  registerPhasenmaterialRoute(app, config, store);
  registerContactRoutes(app, config.impressum);
  registerMcpHttpRoutes(app, store, config);
  registriereAliasse(app);

  const webDir = options.webDistDir;
  if (webDir && fs.existsSync(path.join(webDir, 'index.html'))) {
    const indexHtml = fs.readFileSync(path.join(webDir, 'index.html'), 'utf8');

    await app.register(fastifyStatic, {
      root: webDir,
      prefix: '/',
      index: ['index.html'],
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.header('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (filePath.endsWith('index.html')) {
          res.header('Cache-Control', 'no-cache');
        }
      }
    });

    app.setNotFoundHandler((req, reply) => {
      if (
        req.method === 'GET' &&
        !req.url.startsWith('/api/') &&
        !req.url.startsWith('/mcp') &&
        !req.url.startsWith('/vocabs/') &&
        !req.url.startsWith('/vocab/') &&
        !req.url.startsWith('/bausteine/') &&
        !req.url.startsWith('/baustein/') &&
        !req.url.startsWith('/beispiele/') &&
        !req.url.startsWith('/schema/')
      ) {
        return reply.type('text/html; charset=utf-8').header('Cache-Control', 'no-cache').send(indexHtml);
      }
      return reply.code(404).send({ fehler: 'Nicht gefunden.' });
    });
  }

  return app;
}
