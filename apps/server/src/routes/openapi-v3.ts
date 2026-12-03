/**
 * OpenAPI-Beschreibung von /api/v3, angepasst aus api/openapi_3.0.yaml des Entwicklerpakets (data/fmt3/api):
 * Pfade unter /api/v3, alle Endpunkte von routes/api-v3.ts, die Schemas der Suche als Komponenten (aus data/fmt3/schemas).
 * GET /api/v3/openapi liefert sie; ein Test prüft, dass jeder beschriebene Pfad eine Route hat.
 */

/** Grenzen der Suche, die Route und Beschreibung teilen. */
export const SUCHE_LIMIT_MAX = 400;
export const V3_KOERPER_MAX = 100 * 1024;

type Schema = Record<string, unknown>;

const json = (schema: Schema) => ({ 'application/json': { schema } });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const fehler422 = { description: 'Eingabefehler (geschlossener Vertrag)', content: json(ref('Fehler')) };
const fehler413 = { description: `Körper größer als ${V3_KOERPER_MAX / 1024} kB`, content: json(ref('Fehler')) };
const fehler415 = { description: 'Content-Type ist nicht application/json', content: json(ref('Fehler')) };
const fehler429 = {
  description: 'Zu viele Anfragen (Ratenlimit je Adresse und Minute); Header retry-after nennt die Wartezeit',
  content: json({ type: 'object', required: ['fehler', 'meldung'], properties: { fehler: { type: 'string' }, meldung: { type: 'string' } } })
};
const ok = (description: string, schema: Schema = { type: 'object' }) => ({ '200': { description, content: json(schema) } });

/**
 * Hinweis zu GET /api/v3/beispiele (in OpenAPI und an jedem Beispiel): Die Antworten sind die des Pakets, berechnet auf dessen
 * Pilotkatalog; dieser Server sucht im vollständigen Katalog.
 */
export function beispieleHinweis(pilotVarianten: number[]): string {
  const umfang = pilotVarianten.length === 1 ? `Pilotkatalog mit ${pilotVarianten[0]} Varianten` : 'Pilotkatalog';
  return `Referenzantwort des Pakets (${umfang}); die Antwort dieses Servers auf dieselbe Eingabe kann abweichen.`;
}

/** Schema des Pakets ohne $schema und $id, damit es als Komponente eingebettet werden kann. */
function komponente(schema: Schema | undefined): Schema {
  if (!schema) return { type: 'object' };
  const { $schema: _s, $id: _i, ...rest } = schema;
  return rest;
}

export function openapiV3(schemas: Record<string, Schema>, vokabulare: string[], beispielHinweis = beispieleHinweis([]), alleUngeprueft = true) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'FMT 3.0 Methodensuche, Binnendifferenzierung und Baukasten (REST /api/v3)',
      version: '3.0.0',
      description:
        'Suche (Stufe 1) mit Zusageklassen nach dem Eingabevertrag 3.0, Binnendifferenzierung (E50/F50) und die Daten der ' +
        'Taxonomie. Stufe 2 (Komposition) ist spezifiziert (regeln/baukasten_regeln_3.0.json), aber nicht umgesetzt; ' +
        'POST /api/v3/baukasten/pruefen antwortet bis dahin mit 501. Keine Aussage über Lernwirksamkeit; ' +
        (alleUngeprueft ? 'alle Katalogangaben sind derzeit ungeprüft. ' : 'den Prüfstand der Katalogangaben nennt jeder Eintrag (datengrundlage). ') +
        'Eingabefehler: HTTP 422 mit Fehlerobjekt.'
    },
    paths: {
      '/api/v3/suche': {
        post: {
          summary: 'Methodensuche mit Zusageklassen',
          parameters: [
            {
              name: 'modus',
              in: 'query',
              required: false,
              description: 'streng oder kuratiert; Standard kuratiert, sobald geprüfte Aussagen vorliegen, sonst streng. pilot gibt es nicht (422).',
              schema: { type: 'string', enum: ['streng', 'kuratiert'] }
            },
            {
              name: 'limit',
              in: 'query',
              required: false,
              description: `Kürzt nur liste auf die ersten n Einträge (1…${SUCHE_LIMIT_MAX}, ganze Zahl ohne führende Null); die Antwort nennt dann liste_gesamt (Anzahl vor dem Kürzen).`,
              schema: { type: 'integer', minimum: 1, maximum: SUCHE_LIMIT_MAX }
            }
          ],
          requestBody: { required: true, content: json(ref('Eingabe')) },
          responses: {
            ...ok('Liste oder Rückfrage (Antwort des Kerns unverändert; mit limit zusätzlich liste_gesamt)', ref('Antwort')),
            '413': fehler413,
            '415': fehler415,
            '422': fehler422,
            '429': fehler429
          }
        }
      },
      '/api/v3/differenzierung/pruefen': {
        post: {
          summary: 'Binnendifferenzierung prüfen (E50/F50)',
          requestBody: {
            required: true,
            content: json({
              type: 'object',
              required: ['anfrage', 'variante', 'anpassungen'],
              properties: {
                anfrage: { type: 'object', description: 'anzahl, handlungen, pruefbezug, teilgruppen (Anzahl und Bedarf cap.*), ueberlappungen' },
                variante: { type: 'object', description: 'variant_id, handlungen, braucht' },
                anpassungen: { type: 'array', items: { type: 'object' } },
                verfuegbar: { type: 'object', additionalProperties: { type: 'integer' } }
              }
            })
          },
          responses: {
            ...ok('Befunde je Anpassung und Teilgruppe, Ressourcenkonflikte und Zusagegrenze'),
            '413': fehler413,
            '415': fehler415,
            '422': fehler422,
            '429': fehler429
          }
        }
      },
      '/api/v3/baukasten/pruefen': {
        post: {
          summary: 'Plan prüfen (Stufe 2)',
          requestBody: { required: false, content: json({ type: 'object', description: 'composition_3.0.schema.json' }) },
          responses: {
            '501': {
              description: 'noch nicht umgesetzt; Abnahmekriterien in regeln/baukasten_regeln_3.0.json. Für Anpassungen je Teilgruppe: /api/v3/differenzierung/pruefen'
            }
          }
        }
      },
      '/api/v3/beispiele': {
        get: {
          summary: 'Die sieben Beispielanfragen des Pakets mit Referenzantwort',
          description: `${beispielHinweis} Jedes Beispiel nennt das im Feld hinweis.`,
          responses: ok('Liste {id, name, eingabe, antwort, hinweis}', { type: 'array' })
        }
      },
      '/api/v3/katalog': {
        get: {
          summary: 'Bündel FMT 3.0 für die Web-App (ohne operative Projektion); ETag, mit ?v=<Hash> unveränderlich',
          parameters: [{ name: 'v', in: 'query', required: false, schema: { type: 'string' } }],
          responses: { ...ok('Bündel'), '304': { description: 'unverändert (If-None-Match, schwacher Vergleich: W/"…" zählt wie "…")' } }
        }
      },
      '/api/v3/version': {
        get: {
          summary: 'Version und Prüfsumme (SHA-256) des Bündels; mit katalog (Pfad mit ?v=<Hash>, unveränderlich zwischenspeicherbar)',
          responses: ok('{version, versionHash, katalog}')
        }
      },
      '/api/v3/vertrag': { get: { summary: 'Eingabevertrag 3.0', responses: ok('regeln/eingabevertrag_3.0.json') } },
      '/api/v3/merkmale': { get: { summary: 'Merkmale F01–F55', responses: ok('taxonomie/merkmale_3.0.json (attributes)', { type: 'array' }) } },
      '/api/v3/sichten': { get: { summary: 'Sechs Sichten mit W-Fragen und Zuordnung der Merkmale', responses: ok('taxonomie/sichten_3.0.json') } },
      '/api/v3/texte': { get: { summary: 'Verbindliche Oberflächentexte', responses: ok('regeln/ui_texte_3.0.json') } },
      '/api/v3/vokabulare': { get: { summary: 'Übersicht der 36 Vokabulare', responses: ok('Liste {id, label_de, begriffe}', { type: 'array' }) } },
      '/api/v3/vokabulare/{id}': {
        get: {
          summary: 'Ein Vokabular',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', enum: vokabulare } }],
          responses: { ...ok('vokabulare/<id>_3.0.json'), '404': { description: 'unbekanntes Vokabular' } }
        }
      },
      '/api/v3/methoden': { get: { summary: 'Methodendatenbank 3.0 (Übersicht)', responses: ok('Liste {kennung, name, suchfaehig, lernhandlungen, aussagen, kuration_offen}', { type: 'array' }) } },
      '/api/v3/methoden/{kennung}': {
        get: {
          summary: 'Eine Methode mit ihren 3.0-Aussagen; frühere Kennungen führen zur aktuellen Methode',
          parameters: [{ name: 'kennung', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            ...ok('methoden/<kennung>.json; bei einer früheren Kennung zusätzlich angefragt (die angefragte Kennung) und hinweis_kennung (Klartext)', {
              type: 'object',
              properties: {
                kennung: { type: 'string' },
                angefragt: { type: 'string', description: 'nur bei einer früheren Kennung: die angefragte Kennung' },
                hinweis_kennung: { type: 'string', description: 'nur bei einer früheren Kennung: „<angefragt>“ ist in „<kennung>“ aufgegangen oder umbenannt.' }
              }
            }),
            '404': { description: 'unbekannte Methode' }
          }
        }
      },
      '/api/v3/openapi': { get: { summary: 'Diese Beschreibung', responses: ok('OpenAPI 3.1') } }
    },
    components: {
      schemas: {
        Eingabe: komponente(schemas['eingabe_3.0.schema.json']),
        Antwort: komponente(schemas['antwort_3.0.schema.json']),
        Fehler: komponente(schemas['fehler_3.0.schema.json'])
      }
    }
  };
}
