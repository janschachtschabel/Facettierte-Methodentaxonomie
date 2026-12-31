import type { FastifyInstance, FastifyRequest } from 'fastify';
import { elementAngaben, elementKennung, systematikMerkmale, type ElementAngabe, type SystematikMerkmale } from '@fmt/core';
import type { CatalogStore } from './catalog-store.js';

/**
 * Merkmale der Elemente (Methoden, Großmethoden, Ansätze, Abläufe, Hilfen, Teilgruppen) für REST und MCP.
 * Die Merkmale der Methoden ordnen auch die Wahl (data/elementgewichte.json, elementgewichte.ts); hier nur die Anzeige. Ohne data/elementmerkmale.json gibt es sie nicht.
 */

const OHNE_DATEN = { fehler: 'Dieser Katalog enthält keine Merkmale der Elemente.' };

export function angabenZu(store: CatalogStore, eingabe: string): { element: string; hinweis: string; merkmale: ElementAngabe[] } | undefined {
  const daten = store.elementmerkmale;
  const element = daten && elementKennung(daten, eingabe, store.bundle.weiterleitungen);
  return element ? { element, hinweis: daten.hinweis, merkmale: elementAngaben(daten, element)! } : undefined;
}

/** Kurzform für Sprachmodelle: Klartext der Werte, leere Listen fehlen. */
export function angabenKurz(angaben: ElementAngabe[]) {
  return angaben.map(({ id, name, kern, moeglich, nicht }) => ({
    id,
    name,
    ...(kern.length ? { kern: kern.map((w) => w.label) } : {}),
    ...(moeglich.length ? { moeglich: moeglich.map((w) => w.label) } : {}),
    ...(nicht.length ? { nicht: nicht.map((w) => w.label) } : {})
  }));
}

/** Die Merkmale mit ihren Fragen; mit Suchwort nur die passenden, dann samt Werten. */
export function merkmalsliste(store: CatalogStore, suche?: string) {
  const daten = store.elementmerkmale;
  if (!daten) return OHNE_DATEN;
  const wort = suche?.toLowerCase();
  const merkmale = wort
    ? daten.merkmale.filter((m) => [m.id, m.name, m.frage].some((t) => t.toLowerCase().includes(wort)))
    : daten.merkmale.map(({ id, name, frage }) => ({ id, name, frage }));
  return { hinweis: `${daten.hinweis} Angaben zu einem Element: get_methods mit umfang "merkmale". Mit suche kommen die Werte dazu.`, merkmale };
}

/** Alle Parameter der Wahl: Merkmal, Belegung je Elementart, wo es wirkt, gemessener Einfluss (Systematik-Seite). */
export function systematikZu(store: CatalogStore): SystematikMerkmale {
  const b = store.bundle;
  return systematikMerkmale({
    elementmerkmale: store.elementmerkmale,
    kettenwerte: b.kettenwerte,
    ansatzwerte: b.ansatzwerte,
    methodenwerte: b.methodenwerte,
    elementwahl: b.elementwahl,
    einfluss: store.einfluss
  });
}

export function registriereElementmerkmale(app: FastifyInstance, store: CatalogStore): void {
  // Einmal gerechnet: die Daten ändern sich erst mit dem nächsten Start.
  let systematik: SystematikMerkmale | undefined;
  app.get('/api/systematik/merkmale', async () => (systematik ??= systematikZu(store)));
  app.get('/api/elementmerkmale', async (_req, reply) => {
    const daten = store.elementmerkmale;
    if (!daten) return reply.code(404).send(OHNE_DATEN);
    return { hinweis: daten.hinweis, merkmale: daten.merkmale, elemente: Object.keys(daten.elemente) };
  });
  app.get('/api/elementmerkmale/:element', async (req: FastifyRequest<{ Params: { element: string } }>, reply) => {
    return angabenZu(store, req.params.element) ?? reply.code(404).send({ fehler: `Zu „${req.params.element}“ gibt es keine Merkmale.` });
  });
}
