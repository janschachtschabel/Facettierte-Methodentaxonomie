import { ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { DIFF_MATRIX_PERSONAS, FMT_GUARDRAILS, FMT_RULES, getDifferentiationMetaSummary, istHilfe, resolveKennung } from '@fmt/core';
import { differenzierungsMerkmale } from '../catalog-store.js';
import { facettenNeutral, ohneHerkunft } from '../herkunft.js';
import type { WerkzeugKontext } from './schema.js';

const json = (uri: URL, obj: unknown, mimeType = 'application/json') => ({ contents: [{ uri: uri.href, mimeType, text: JSON.stringify(obj, null, 2) }] });

/** Ressourcen: Katalogübersicht, Methode, Vokabular, Facetten (mit Regeln und Schemas) und Differenzierung. */
export function registriereRessourcen({ server, store }: WerkzeugKontext) {
  server.registerResource('catalog-summary', 'fmt://catalog/summary', { mimeType: 'application/json' }, async (uri) =>
    json(uri, {
      version: store.bundle.version,
      versionHash: store.bundle.versionHash,
      creator: store.bundle.creator,
      license: store.bundle.license,
      anzahl: store.bundle.bausteine.length,
      // Methoden und Hilfen getrennt gezählt (anzahl zählt beide), wie /api/meta.
      methoden: store.bundle.bausteine.filter((b) => !istHilfe(b)).length,
      hilfen: store.bundle.bausteine.filter(istHilfe).length,
      bausteine: store.bundle.bausteine.map((b) => ({
        kennung: b.kennung,
        name: b.name,
        eintragsart: b.eintragsart || 'methode',
        reichweite: b.reichweite,
        ansatz: b.ansatz,
        lernfunktion: b.lernfunktion,
        evidenzgrad: store.search.bestGrade(b)
      }))
    })
  );

  server.registerResource('differentiation-options', 'fmt://differentiation/options', { mimeType: 'application/json' }, async (uri) => {
    const { variables, gesperrteKategorien } = differenzierungsMerkmale(store.bundle);
    return json(uri, {
      ...getDifferentiationMetaSummary(),
      personas: DIFF_MATRIX_PERSONAS.map((p) => ({ id: p.id, name: p.name, description: p.description })),
      anpassungsvariablen: variables,
      gesperrteKategorien
    });
  });

  // Facettenregister und Anfragevertrag; dazu Kompositions- und Passungsregeln und die JSON-Schemas (früher eigene Ressourcen).
  server.registerResource('facets', 'fmt://facets', { mimeType: 'application/json' }, async (uri) =>
    json(uri, {
      version: store.fmt4.version,
      // Ohne Herkunftsfelder (frühere Fassungen, Migration), wie GET /api/facets ohne ?herkunft=1.
      facetten: facettenNeutral(store.fmt4.facetten, store.fmt4.vokabularVon),
      szenarioFacetten: facettenNeutral(store.fmt4.szenarioFacetten, store.fmt4.vokabularVon),
      anfragevertrag: ohneHerkunft(store.fmt4.anfragevertrag),
      regeln: FMT_RULES,
      passungsregeln: store.bundle.regeln,
      leitplanken: FMT_GUARDRAILS,
      schemas: { methode: JSON.parse(store.fmtSchemaJson), anfrage: JSON.parse(store.anfrageSchemaJson) }
    })
  );

  server.registerResource('method-detail', new ResourceTemplate('fmt://method/{kennung}', { list: undefined }), {}, async (uri, { kennung }) => {
    const id = resolveKennung(String(kennung), store.bundle.weiterleitungen);
    const ld = store.bausteineJsonld.get(id);
    return { contents: [{ uri: uri.href, mimeType: 'application/ld+json', text: ld || JSON.stringify({ fehler: 'Unbekannter Baustein.' }) }] };
  });

  server.registerResource('vocab', new ResourceTemplate('fmt://vocab/{id}', { list: undefined }), {}, async (uri, { id }) => {
    const v = store.vokabular.vokabular(decodeURIComponent(String(id)));
    return json(uri, v ?? { fehler: `Unbekanntes Vokabular „${String(id)}“ (Anfragefeld, Facetten-ID oder Vokabular-ID).` });
  });
}
