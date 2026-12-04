/**
 * OpenAPI-Beschreibung von /api/v3, angepasst aus api/openapi_3.2.yaml des Entwicklerpakets (data/fmt3/api):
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
      title: 'FMT 3.2 Methodensuche, Binnendifferenzierung und Baukasten (REST /api/v3)',
      version: '3.2.9',
      description:
        'Suche 3.2.8 (Kern 3.0 mit Suchschicht 3.2: Lernort, Zweck, Verbindlichkeit, Gleichstand) mit Zusageklassen nach dem Eingabevertrag 3.0 und seiner Ergänzung 3.2, Binnendifferenzierung (E50/F50) und die Daten der ' +
        'Taxonomie. Stufe 2: POST /api/v3/baukasten/pruefen prüft einen Kompositionsplan (Komposition 3.1, K1–K16), ' +
        'POST /api/v3/auftrag/pruefen einen Planungsauftrag (3.2, K17–K19); beide geben keine Planzusage. Keine Aussage über Lernwirksamkeit; ' +
        (alleUngeprueft ? 'alle Katalogangaben sind derzeit ungeprüft. ' : 'den Prüfstand der Katalogangaben nennt jeder Eintrag (datengrundlage). ') +
        'Eingabefehler: HTTP 422 mit Fehlerobjekt.'
    },
    paths: {
      '/api/v3/suche': {
        post: {
          summary: 'Methodensuche mit Zusageklassen (Suche 3.2.8; mit kern=3.0 der Kern 3.0 allein)',
          parameters: [
            {
              name: 'kern',
              in: 'query',
              required: false,
              description: 'Ohne Angabe die Suche 3.2.8 (Eingabe nach suche_eingabe_3.2.8, Antwort nach suche_antwort_3.2.8). 3.0: der Kern 3.0 allein (Eingabe und Antwort nach eingabe_3.0/antwort_3.0). Andere Werte: 422.',
              schema: { type: 'string', enum: ['3.0'] }
            },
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
          requestBody: { required: true, content: json({ oneOf: [ref('Eingabe'), ref('Eingabe30')] }) },
          responses: {
            ...ok('Liste oder Rückfrage (Antwort der Suche unverändert; mit limit zusätzlich liste_gesamt)', { oneOf: [ref('Antwort'), ref('Antwort30')] }),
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
          summary: 'Kompositionsplan prüfen (Komposition 3.1, Regeln K1–K16)',
          description:
            'plan nach kompositionsplan_3.1.schema.json. Ohne bausteine gilt die Methodendatenbank (Adapter baustein_aus_datenbank, alles ungeprüft); ' +
            'mitgeschickte Bausteine (baustein_3.1.schema.json) ergänzen oder ersetzen sie. Antwort nach baukasten_antwort_3.1.schema.json.',
          requestBody: {
            required: true,
            content: json({
              type: 'object',
              required: ['plan'],
              properties: { plan: { type: 'object' }, bausteine: { type: 'array', items: { type: 'object' } } }
            })
          },
          responses: { ...ok('Befunde, Zeitplan und Zusagegrenze (baukasten_antwort_3.1)'), '413': fehler413, '415': fehler415, '422': fehler422, '429': fehler429 }
        }
      },
      '/api/v3/auftrag/pruefen': {
        post: {
          summary: 'Planungsauftrag prüfen (Auftrag 3.2, Regeln K17–K19)',
          description:
            'auftrag nach planungsauftrag_3.2.schema.json, bausteine wie bei /api/v3/baukasten/pruefen. Antwort nach auftrag_antwort_3.2.schema.json.',
          requestBody: {
            required: true,
            content: json({
              type: 'object',
              required: ['auftrag'],
              properties: { auftrag: { type: 'object' }, bausteine: { type: 'array', items: { type: 'object' } } }
            })
          },
          responses: { ...ok('Befunde des Auftrags (auftrag_antwort_3.2)'), '413': fehler413, '415': fehler415, '422': fehler422, '429': fehler429 }
        }
      },
      '/api/v3/beispiele': {
        get: {
          summary: 'Die sieben Beispielanfragen des Pakets mit Referenzantwort',
          description: `${beispielHinweis} Jedes Beispiel nennt das im Feld hinweis.`,
          responses: ok('Liste {id, name, eingabe, antwort, hinweis}', { type: 'array' })
        }
      },
      '/api/v3/typisierung': {
        get: {
          summary: 'Typisierung der Planungsinstrumente 3.2.9: Art, Einsatzzweck, Handlungsebene (Vorschlag einer KI, ungeprüft)',
          description:
            'Vokabulare (instrument_classes, instrument_purposes, action_levels, sequence_approaches, design_problems), Entscheidungsregel und die Zuordnung der Methoden. Ein Zweckfilter trifft jeden der ein bis drei Zwecke. Die Typisierung ändert die Rangfolge der Suche nicht.',
          parameters: [
            { name: 'klasse', in: 'query', required: false, schema: { type: 'string' }, description: 'z. B. klasse.geruest' },
            { name: 'zweck', in: 'query', required: false, schema: { type: 'string' }, description: 'Oberzweck, z. B. zweck.einstieg' },
            { name: 'ebene', in: 'query', required: false, schema: { type: 'string' }, description: 'z. B. ebene.stunde' }
          ],
          responses: {
            ...ok('{version, hinweis, entscheidungsregel, vokabulare, anzahl, methoden[{kennung, name, klasse, zwecke, ebene, ansatz?}]}'),
            '400': { description: 'unbekannter Filterwert: {fehler: "EingabeFehler", meldung, kategorie, erlaubt}' },
            '503': { description: 'Typisierung nicht geladen' }
          }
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
      '/api/v3/vertrag/ergaenzung': {
        get: { summary: 'Ergänzung 3.2 des Eingabevertrags (Lernort, Zweck, feine Handlungen, Rangfolge) und Verbindlichkeit der Suche 3.2.8', responses: ok('suche/vertrag_3.2_ergaenzung_3.2.6.json mit suche_version und verbindlichkeit') }
      },
      '/api/v3/merkmale': { get: { summary: 'Merkmale F01–F55', responses: ok('taxonomie/merkmale_3.2.json (attributes)', { type: 'array' }) } },
      '/api/v3/sichten': { get: { summary: 'Sechs Sichten mit W-Fragen und Zuordnung der Merkmale', responses: ok('taxonomie/sichten_3.2.json') } },
      '/api/v3/texte': { get: { summary: 'Verbindliche Oberflächentexte', responses: ok('regeln/ui_texte_3.1.json') } },
      '/api/v3/vokabulare': { get: { summary: 'Übersicht der 54 Vokabulare', responses: ok('Liste {id, label_de, begriffe}', { type: 'array' }) } },
      '/api/v3/vokabulare/{id}': {
        get: {
          summary: 'Ein Vokabular',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', enum: vokabulare } }],
          responses: { ...ok('vokabulare/<id>_3.x.json'), '404': { description: 'unbekanntes Vokabular' } }
        }
      },
      '/api/v3/methoden': { get: { summary: 'Methodendatenbank 3.2.7 (Übersicht)', responses: ok('Liste {kennung, name, suchfaehig (Feld aus 3.0), suchstand (Lernhandlung nach den Aussagen 3.2.7: pilot, vorlaeufig, vorschlag, keine, nein), lernhandlungen, aussagen, kuration_offen}', { type: 'array' }) } },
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
        Eingabe: komponente(schemas['suche_eingabe_3.2.8.schema.json']),
        Antwort: komponente(schemas['suche_antwort_3.2.8.schema.json']),
        Eingabe30: komponente(schemas['eingabe_3.0.schema.json']),
        Antwort30: komponente(schemas['antwort_3.0.schema.json']),
        Fehler: komponente(schemas['fehler_3.0.schema.json'])
      }
    }
  };
}
