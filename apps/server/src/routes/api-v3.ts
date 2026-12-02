import type { FastifyInstance, FastifyRequest } from 'fastify';
import { fmt3 } from '@fmt/core';
import type { CatalogStore } from '../catalog-store.js';

/**
 * Statische Endpunkte von FMT 3.0 (D5): Katalogbündel, Eingabevertrag, Merkmale, Sichten, Vokabulare, Oberflächentexte
 * und die Methodendatenbank. Suche und Differenzierung kommen in eigenen Routen hinzu.
 */
export function registerApiV3Routes(app: FastifyInstance, store: CatalogStore) {
  const f3 = store.fmt3;
  const vokabulare = new Map(f3.data.vokabulare.map((v) => [v.id, v]));
  const methodenListe = f3.data.methoden.map((m) => ({
    kennung: m.kennung,
    name: m.name,
    suchfaehig: m.suchfaehig,
    lernhandlungen: fmt3.lernhandlungen(m).map((l) => ({ handlung: l.handlung, label: fmt3.begriffLabel(l.handlung, f3.data), status: l.status })),
    aussagen: m.merkmale.length,
    kuration_offen: m.kuration_offen.length
  }));

  // Wie /api/v1/catalog: mit passendem v unveränderlich zwischenspeicherbar, sonst immer nachfragen (ETag).
  app.get('/api/v3/katalog', async (req: FastifyRequest<{ Querystring: { v?: string } }>, reply) => {
    reply.header('ETag', f3.etag);
    const passt = typeof req.query?.v === 'string' && req.query.v === f3.versionHash;
    reply.header('Cache-Control', passt ? 'public, max-age=31536000, immutable' : 'public, no-cache');
    if (req.headers['if-none-match'] === f3.etag) return reply.code(304).send();
    return reply.type('application/json; charset=utf-8').send(f3.bundleJson);
  });

  app.get('/api/v3/vertrag', async () => f3.data.eingabevertrag);
  app.get('/api/v3/merkmale', async () => f3.data.merkmale);
  app.get('/api/v3/sichten', async () => f3.data.sichten);
  app.get('/api/v3/texte', async () => f3.data.uiTexte);

  app.get('/api/v3/vokabulare', async () =>
    f3.data.vokabulare.map((v) => ({ id: v.id, label_de: v.label_de, begriffe: v.terms.length }))
  );
  app.get('/api/v3/vokabulare/:id', async (req: FastifyRequest<{ Params: { id: string } }>, reply) => {
    const v = vokabulare.get(req.params.id);
    if (!v) return reply.code(404).send({ fehler: `Unbekanntes Vokabular „${req.params.id}“.`, erlaubt: [...vokabulare.keys()] });
    return v;
  });

  app.get('/api/v3/methoden', async () => methodenListe);
  app.get('/api/v3/methoden/:kennung', async (req: FastifyRequest<{ Params: { kennung: string } }>, reply) => {
    const m = f3.methodenById.get(req.params.kennung);
    if (!m) return reply.code(404).send({ fehler: `Unbekannte Methode „${req.params.kennung}“.` });
    return m;
  });
}
