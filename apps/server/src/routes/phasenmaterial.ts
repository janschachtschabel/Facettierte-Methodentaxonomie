import type { FastifyInstance } from 'fastify';
import type { ServerConfig } from '../config.js';
import type { CatalogStore } from '../catalog-store.js';
import { WLO_EINORDNUNG } from './oer.js';
import { wloMaterialFuerPhasen } from '../wlo-plan.js';

/** So viele Phasen nimmt eine Anfrage höchstens an. */
export const PHASENMATERIAL_PHASEN_MAX = 40;

const FEHLER = `Feld „phasen“: erwartet wird eine Liste mit 1 bis ${PHASENMATERIAL_PHASEN_MAX} Einträgen { key, methode }.`;

const wort = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Liest die Phasen der Anfrage; null, wenn die Liste unlesbar ist. */
function lesePhasen(v: unknown): Array<{ key: string; methodId: string }> | null {
  if (!Array.isArray(v) || !v.length || v.length > PHASENMATERIAL_PHASEN_MAX) return null;
  const out: Array<{ key: string; methodId: string }> = [];
  for (const p of v as Array<{ key?: unknown; methode?: unknown } | null>) {
    const key = wort(p?.key);
    const methodId = wort(p?.methode);
    if (!key || !methodId) return null;
    out.push({ key, methodId });
  }
  return out;
}

/**
 * Automatische Materialvorschläge für die Phasen eines vorhandenen Plans (Baukasten und API). Dieselbe Auswahl wie
 * `wlo: true` von /api/plan und plan_scenario.
 */
export function registerPhasenmaterialRoute(app: FastifyInstance, config: ServerConfig, store: CatalogStore) {
  app.post(
    '/api/oer/phasenmaterial',
    { config: { rateLimit: { max: Math.max(20, config.llmRateLimitPerMin), timeWindow: '1 minute' } } },
    async (req, reply) => {
      const body = req.body as Record<string, unknown> | null;
      const phasen = lesePhasen(body?.phasen);
      if (!phasen) return reply.code(400).send({ fehler: FEHLER });
      const thema = wort(body?.thema).slice(0, 300);
      if (!thema) return reply.code(400).send({ fehler: 'Bitte ein Thema angeben.' });
      const vergeben = Array.isArray(body?.vergeben) ? body.vergeben.filter((x): x is string => typeof x === 'string').slice(0, 200) : [];
      const r = await wloMaterialFuerPhasen(
        store.bundle,
        phasen,
        {
          thema,
          fach: wort(body?.fach) || undefined,
          fachbereich: wort(body?.fachbereich) || undefined,
          bildungsstufe: wort(body?.bildungsstufe) || undefined,
          nurOffeneLizenz: Boolean(body?.nurOffeneLizenz)
        },
        { vergeben }
      );
      if (r.fehler) {
        req.log.warn({ fehler: r.fehler }, 'Materialvorschläge fehlgeschlagen');
        return reply.code(502).send({ fehler: 'WirLernenOnline ist gerade nicht erreichbar. Versuch es später noch einmal oder ergänze einen eigenen Link.' });
      }
      return reply.send({ quelle: 'WirLernenOnline', einordnung: WLO_EINORDNUNG, suchbegriff: r.suchbegriff, phasen: r.phasen });
    }
  );
}
