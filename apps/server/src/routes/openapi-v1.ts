import { KACHEL_FELDER, WLO_BILDUNGSSTUFEN, WLO_EINORDNUNG, WLO_INHALTSTYPEN } from './oer.js';
import { WLO_PRO_PHASE } from '../wlo-plan.js';

/**
 * OpenAPI-Beschreibung eines Teils von /api/v1: die WLO-Suche, das Kachel-Format der WLO-Treffer und der Parameter
 * `wlo` von POST /api/v1/plan. Die übrigen Anfragefelder von /plan nennt GET /api/v1/fields; die Seite „API & MCP“
 * und das README beschreiben die weiteren Routen. GET /api/v1/openapi liefert diese Beschreibung.
 */

type Schema = Record<string, unknown>;
const json = (schema: Schema) => ({ 'application/json': { schema } });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const textListe = (description: string) => ({ type: 'array', items: { type: 'string' }, description });

/** Beispiel eines Treffers im Kachel-Format (auch auf der Seite „API & MCP“ und im README). */
export const KACHEL_BEISPIEL = {
  id: '5b1d0c2e-1f4a-4c55-9a51-3e0f6f7c2a10',
  titel: 'Brüche addieren und subtrahieren',
  beschreibung: 'Arbeitsblatt mit Aufgaben zum Addieren und Subtrahieren gleichnamiger und ungleichnamiger Brüche, mit Lösungen.',
  vorschaubild: 'https://redaktion.openeduhub.net/edu-sharing/preview?nodeId=5b1d0c2e-1f4a-4c55-9a51-3e0f6f7c2a10',
  schlagworte: ['Bruchrechnung', 'Addition', 'Subtraktion'],
  inhaltstyp: 'Arbeitsblatt',
  fach: ['Mathematik'],
  bildungsstufe: ['Sekundarstufe I'],
  lizenz: 'CC BY-SA 4.0',
  wwwurl: 'https://example.org/brueche-addieren',
  quelle: 'WirLernenOnline'
} as const;

const wloKachel: Schema = {
  type: 'object',
  description: 'Ein WLO-Treffer im Kachel-Format. Fehlt ein Wert in WLO, steht null bzw. eine leere Liste.',
  required: [...KACHEL_FELDER],
  properties: {
    id: { type: 'string', description: 'Knoten-ID in WirLernenOnline (ersatzweise Hash der wwwurl)' },
    titel: { type: 'string' },
    beschreibung: { type: ['string', 'null'], maxLength: 400, description: 'Ohne HTML, auf höchstens 400 Zeichen gekürzt' },
    vorschaubild: { type: ['string', 'null'], format: 'uri', description: 'https-Link zum Vorschaubild in WLO' },
    schlagworte: textListe('cclom:general_keyword'),
    inhaltstyp: { type: ['string', 'null'], description: 'Lernressourcentyp im Klartext (ccm:oeh_lrt_aggregated_DISPLAYNAME)' },
    fach: textListe('Fächer im Klartext (ccm:taxonid_DISPLAYNAME)'),
    bildungsstufe: textListe('Bildungsstufen im Klartext (ccm:educationalcontext_DISPLAYNAME)'),
    lizenz: { type: ['string', 'null'], description: 'Kürzel mit Version, z. B. „CC BY-SA 4.0“ (ccm:commonlicense_key, ccm:commonlicense_cc_version)' },
    wwwurl: { type: 'string', format: 'uri', description: 'Direkter Link zum Inhalt (bevorzugt ccm:wwwurl)' },
    quelle: { type: 'string', const: 'WirLernenOnline' }
  },
  example: KACHEL_BEISPIEL
};

const wloTreffer: Schema = {
  allOf: [
    ref('WloKachel'),
    {
      type: 'object',
      description: 'Bisherige Felder der Suche (bleiben für bestehende Aufrufer)',
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        url: { type: 'string' },
        wloRenderUrl: { type: ['string', 'null'] },
        previewUrl: { type: ['string', 'null'] },
        license: { type: ['string', 'null'] },
        resourceType: { type: ['string', 'null'] },
        educationalContext: { type: 'array', items: { type: 'string' } },
        keywords: { type: 'array', items: { type: 'string' } },
        source: { type: 'string', const: 'wlo' }
      }
    }
  ]
};

const wloParameter: Schema = {
  description: `Freiwillig, Voreinstellung aus. true oder { proPhase: n } (Voreinstellung ${WLO_PRO_PHASE.voreinstellung}, höchstens ${WLO_PRO_PHASE.max}): jede Zeile von methodenDetails bekommt wloTreffer mit bis zu n Treffern im Kachel-Format, gesucht mit Thema, Fach und Bildungsstufe des Plans und einem Inhaltstyp nach der Funktion der Phase.`,
  oneOf: [
    { type: 'boolean' },
    { type: 'object', additionalProperties: false, properties: { proPhase: { type: 'integer', minimum: 1, maximum: WLO_PRO_PHASE.max } } }
  ],
  example: { proPhase: 3 }
};

const wloPlanBlock: Schema = {
  type: 'object',
  description: 'Nur mit dem Parameter wlo. Ist WLO nicht erreichbar, steht fehler hier und keine Phase trägt wloTreffer; der Plan kommt trotzdem.',
  required: ['quelle', 'einordnung', 'suchangaben'],
  properties: {
    quelle: { type: 'string', const: 'WirLernenOnline' },
    einordnung: { type: 'string', const: WLO_EINORDNUNG },
    suchangaben: {
      type: 'object',
      properties: {
        suchbegriff: { type: 'string', description: 'Aus dem Thema des Plans (nie nur der Methodenname)' },
        fach: { type: ['string', 'null'] },
        fachbereich: { type: ['string', 'null'] },
        bildungsstufe: { type: ['string', 'null'] },
        proPhase: { type: 'integer' },
        phasen: {
          type: 'array',
          items: { type: 'object', properties: { phase: { type: 'string' }, inhaltstyp: { type: ['string', 'null'], enum: [...WLO_INHALTSTYPEN, null] } } }
        }
      }
    },
    fehler: { type: 'string' }
  }
};

const fehler = { type: 'object', required: ['fehler'], properties: { fehler: { type: 'string' } } };

export function openapiV1() {
  return {
    openapi: '3.1.0',
    info: {
      title: 'FMT REST /api/v1: WLO-Inhalte im Kachel-Format',
      version: '1.0.0',
      description:
        'Teilbeschreibung von /api/v1: die Live-Suche auf WirLernenOnline (redaktion.openeduhub.net) und WLO-Inhalte je Phase ' +
        'eines Plans (Parameter wlo von POST /api/v1/plan). Die weiteren Anfragefelder von /plan liefert GET /api/v1/fields. ' +
        WLO_EINORDNUNG
    },
    paths: {
      '/api/v1/oer/wlo-search': {
        post: {
          summary: 'Live-Suche auf WirLernenOnline; Treffer im Kachel-Format',
          requestBody: {
            required: true,
            content: json({
              type: 'object',
              description: 'query oder fach ist nötig',
              properties: {
                query: { type: 'string', description: 'Suchbegriff oder Thema' },
                fach: { type: 'string', description: 'Fachname, z. B. Mathematik' },
                fachbereich: { type: 'string', description: 'FMT-Fachbereich; ohne erkanntes Fach filtert die Suche nach allen OEH-Fächern des Bereichs' },
                bildungsstufe: { type: 'string', enum: [...WLO_BILDUNGSSTUFEN] },
                inhaltstyp: { type: 'string', enum: [...WLO_INHALTSTYPEN] },
                nurOffeneLizenz: { type: 'boolean' },
                maxItems: { type: 'integer', minimum: 1, maximum: 16 }
              },
              example: { query: 'Bruchrechnung', fach: 'Mathematik', bildungsstufe: 'sek1', maxItems: 6 }
            })
          },
          responses: {
            '200': {
              description: 'Treffer',
              content: json({
                type: 'object',
                required: ['quelle', 'einordnung', 'anzahl', 'ergebnisse'],
                properties: {
                  quelle: { type: 'string', const: 'wlo' },
                  instanz: { type: 'string' },
                  gecacht: { type: 'boolean' },
                  suchbegriff: { type: 'string' },
                  fachfilter: { type: 'object' },
                  hinweis: { type: 'string', description: 'Welche Filter die Suche für mehr Treffer gelockert hat' },
                  einordnung: { type: 'string', const: WLO_EINORDNUNG },
                  anzahl: { type: 'integer' },
                  ergebnisse: { type: 'array', items: ref('WloTreffer') }
                }
              })
            },
            '400': { description: 'Kein Suchbegriff', content: json(fehler) },
            '502': { description: 'WirLernenOnline nicht erreichbar oder zu langsam', content: json(fehler) }
          }
        }
      },
      '/api/v1/plan': {
        post: {
          summary: 'Plan ohne LLM; mit wlo zusätzlich WLO-Inhalte je Phase',
          requestBody: {
            required: true,
            content: json({
              type: 'object',
              required: ['text'],
              description: 'Hier nur text, umfang und wlo; alle weiteren Anfragefelder nennt GET /api/v1/fields.',
              properties: {
                text: { type: 'string' },
                umfang: { type: 'string', enum: ['kompakt', 'voll'], description: 'Ohne Angabe voll' },
                wlo: wloParameter,
                includeWloOer: { type: 'boolean', description: 'Älter: eine Liste von WLO-Treffern für den ganzen Plan (wloOerRessourcen)' }
              },
              example: { text: 'Mathematik Klasse 6, Bruchrechnung, 45 Minuten', wlo: { proPhase: 3 } }
            })
          },
          responses: {
            '200': {
              description: 'Plan; mit wlo trägt jede Zeile von methodenDetails wloTreffer, dazu der Block wlo',
              content: json({
                type: 'object',
                properties: {
                  methodenDetails: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        phase: { type: 'string' },
                        kennung: { type: 'string' },
                        wloTreffer: { type: 'array', items: ref('WloKachel'), maxItems: WLO_PRO_PHASE.max },
                        wloFehler: { type: 'string', description: 'Nur wenn die Suche dieser Phase scheiterte, andere aber gelangen' }
                      }
                    }
                  },
                  wlo: ref('WloPlanBlock')
                }
              })
            },
            '400': { description: 'Unlesbare Anfrage, z. B. wlo: { proPhase: 7 }', content: json(fehler) }
          }
        }
      }
    },
    components: {
      schemas: {
        WloKachel: wloKachel,
        WloTreffer: wloTreffer,
        WloPlanBlock: wloPlanBlock,
        Fehler: fehler
      }
    }
  };
}
