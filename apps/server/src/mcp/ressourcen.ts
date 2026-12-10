import { ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { DIFF_MATRIX_PERSONAS, FMT_GUARDRAILS, FMT_RULES, getDifferentiationMetaSummary, istHilfe, resolveKennung } from '@fmt/core';
import { differenzierungsMerkmale } from '../catalog-store.js';
import { facettenNeutral, ohneHerkunft } from '../herkunft.js';
import type { WerkzeugKontext } from './schema.js';
import { PRO_SEITE_MAX } from './werkzeuge/describe_vocabulary.js';

/** Kompaktes JSON wie die Werkzeugantworten: Einrückung macht die Ressource größer und sagt einem Modell nichts. */
const json = (uri: URL, obj: unknown, mimeType = 'application/json') => ({ contents: [{ uri: uri.href, mimeType, text: JSON.stringify(obj) }] });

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

  // Ablaufmuster und didaktische Ansätze (wie GET /api/ablaufmuster und /api/ansaetze): erklären, nach welchem Muster ein Plan gebaut ist.
  server.registerResource('sequence-patterns', 'fmt://sequence-patterns', { mimeType: 'application/json' }, async (uri) =>
    json(uri, { regeln: store.muster.regeln, muster: store.muster.muster })
  );
  server.registerResource('approaches', 'fmt://approaches', { mimeType: 'application/json' }, async (uri) =>
    json(uri, { arten: store.muster.arten, ansaetze: store.muster.ansaetze })
  );

  // Facettenregister und Anfragevertrag; dazu Kompositions- und Passungsregeln und die JSON-Schemas (früher eigene Ressourcen).
  server.registerResource('facets', 'fmt://facets', { mimeType: 'application/json' }, async (uri) =>
    json(uri, {
      version: store.fmt4.version,
      // Ohne Herkunftsfelder (frühere Fassungen, Migration), wie GET /api/facets ohne ?herkunft=1.
      facetten: facettenNeutral(store.fmt4.facetten, store.fmt4.vokabularVon),
      szenarioFacetten: facettenNeutral(store.fmt4.szenarioFacetten, store.fmt4.vokabularVon),
      anfragevertrag: ohneHerkunft(store.fmt4.anfragevertrag),
      szenarioVorgesehen: store.fmt4.szenarioVorgesehen ?? [],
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
    const name = decodeURIComponent(String(id));
    const v = store.vokabular.vokabular(name);
    if (!v) return json(uri, { fehler: `Unbekanntes Vokabular „${String(id)}“ (Anfragefeld, Facetten-ID oder Vokabular-ID).`, vorschlaege: store.vokabular.naechsteVokabulare(name, 3) });
    // Große Vokabulare (Fächer, Lernhandlungen) nur mit der ersten Seite; weitere über describe_vocabulary.
    if (v.gesamt <= PRO_SEITE_MAX) return json(uri, v);
    return json(uri, {
      ...store.vokabular.vokabular(name, { proSeite: PRO_SEITE_MAX }),
      hinweis: `Erste ${PRO_SEITE_MAX} von ${v.gesamt} Werten; weitere mit describe_vocabulary (feld "${name}", seite, suche).`
    });
  });
}
