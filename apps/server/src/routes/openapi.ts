import { KACHEL_FELDER, WLO_BILDUNGSSTUFEN, WLO_EINORDNUNG, WLO_INHALTSTYPEN } from './oer.js';
import { PHASENMATERIAL_ALTERNATIVEN, PHASENMATERIAL_MAX } from '@fmt/core';
import { WLO_PRO_PHASE } from '../wlo-plan.js';
import { PHASENMATERIAL_PHASEN_MAX } from './phasenmaterial.js';

/**
 * OpenAPI-Beschreibung der REST-API unter /api (eine Beschreibung für alle Pfade; früher /api/v1/openapi und
 * /api/v3/openapi). Ausführlich beschrieben sind die WLO-Suche mit dem Kachel-Format, der Parameter `wlo` von POST /api/plan,
 * die Suche nach Lernhandlung und die Prüfpfade (Schemas aus data/fmt4/suche/schemas als Komponenten); die übrigen Pfade
 * stehen mit einer Zusammenfassung darin. GET /api/openapi liefert sie; ein Test prüft, dass jeder Pfad eine Route hat.
 * Die früheren Pfade (aliasse.ts: Weiterleitungen und beendete Pfade) stehen nicht darin.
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
  description: `Freiwillig, Voreinstellung aus. true wählt automatisch: Material nur für Phasen, deren Methode welches zum Thema braucht, in der Regel eines, höchstens ${PHASENMATERIAL_MAX}, jedes nur einmal je Plan; leere Phasen nennen wloGrund, und das Material steht auch in thematischeTabelle und llmBriefing. { proPhase: n } (Voreinstellung ${WLO_PRO_PHASE.voreinstellung}, höchstens ${WLO_PRO_PHASE.max}) gibt stattdessen für jede Phase bis zu n Treffer der Suche. Gesucht wird mit Thema, Fach und Bildungsstufe des Plans, Treffer der Materialart der Methode stehen vorn; beides im Feld wloTreffer im Kachel-Format.`,
  oneOf: [
    { type: 'boolean' },
    { type: 'object', additionalProperties: false, properties: { proPhase: { type: 'integer', minimum: 1, maximum: WLO_PRO_PHASE.max } } }
  ],
  example: true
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
        auswahl: { type: 'string', enum: ['automatisch', 'liste'], description: 'automatisch bei wlo: true, liste bei wlo: { proPhase }' },
        phasen: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              phase: { type: 'string' },
              inhaltstyp: { type: ['string', 'null'], enum: [...WLO_INHALTSTYPEN, null], description: 'Wichtigster Inhaltstyp des Vorrangs' },
              inhaltstypen: { type: 'array', items: { type: 'string', enum: [...WLO_INHALTSTYPEN] }, description: 'Inhaltstypen, deren Treffer vorn stehen (kein Filter)' },
              herkunft: { type: ['string', 'null'], enum: ['methode', 'phase', null], description: 'Materialrolle der Methode oder Bezeichnung der Phase' }
            }
          }
        }
      }
    },
    fehler: { type: 'string' }
  }
};

const fehlerText = { type: 'object', required: ['fehler'], properties: { fehler: { type: 'string' } } };

/** Grenzen der Suche, die Route und Beschreibung teilen. */
export const SUCHE_LIMIT_MAX = 1000;
export const V3_KOERPER_MAX = 100 * 1024;


const fehler422 = { description: 'Eingabefehler (geschlossener Vertrag)', content: json(ref('Fehler')) };
const fehler413 = { description: `Körper größer als ${V3_KOERPER_MAX / 1024} kB`, content: json(ref('Fehler')) };
const fehler415 = { description: 'Content-Type ist nicht application/json', content: json(ref('Fehler')) };
const fehler429 = {
  description: 'Zu viele Anfragen (Ratenlimit je Adresse und Minute); Header retry-after nennt die Wartezeit',
  content: json({ type: 'object', required: ['fehler', 'meldung'], properties: { fehler: { type: 'string' }, meldung: { type: 'string' } } })
};
const ok = (description: string, schema: Schema = { type: 'object' }) => ({ '200': { description, content: json(schema) } });

/**
 * Hinweis zu GET /api/search/examples (in OpenAPI und an jedem Beispiel): Die Antworten sind die des Pakets, berechnet auf dessen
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

/** Kurzer Eintrag für einen Pfad, den README und die Seite „API & MCP“ ausführlich beschreiben. */
const kurz = (summary: string, extra: Schema = {}) => ({ summary, responses: ok('Antwort (JSON)'), ...extra });
const pfadParameter = (name: string) => ({ name, in: 'path', required: true, schema: { type: 'string' } });
const abfrage = (name: string, description: string, schema: Schema = { type: 'string' }) => ({ name, in: 'query', required: false, description, schema });

export interface OpenapiOptionen {
  /** Schemas des Pakets (data/fmt4/suche/schemas) für die Suche und die Prüfpfade. */
  schemas: Record<string, Schema>;
  beispielHinweis?: string;
  alleUngeprueft?: boolean;
  /** Version des Datenkerns (FMT 4.1). */
  version: string;
}

export function openapiBeschreibung({ schemas, beispielHinweis = beispieleHinweis([]), alleUngeprueft = true, version }: OpenapiOptionen) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'FMT REST-API',
      version,
      description:
        'Methodendatenbank, Planung ohne LLM, Suche nach Lernhandlung, Prüfung von Plan, Auftrag und Binnendifferenzierung, ' +
        'Vokabulare und Facetten. Frühere Pfade unter /api/v1 antworten bis auf Weiteres gleich (Header Deprecation, Link), die unter /api/v3 mit 410 und einem Verweis auf den Ersatz. ' +
        'Keine Aussage über Lernwirksamkeit; ' +
        (alleUngeprueft ? 'alle Katalogangaben sind derzeit ungeprüft. ' : 'den Prüfstand der Katalogangaben nennt jeder Eintrag (datengrundlage). ') +
        'Eingabefehler der Suche und der Prüfpfade: HTTP 422 mit Fehlerobjekt, sonst 400 mit {fehler}. ' +
        WLO_EINORDNUNG
    },
    paths: {
      '/api/meta': { get: kurz('Name, Version, Zählungen, Vokabularübersicht und LLM-Einstellungen') },
      '/api/catalog': { get: kurz('Katalogbündel (ETag; mit ?v=<Hash> unveränderlich)', { parameters: [abfrage('v', 'versionHash aus /api/meta')] }) },
      '/api/methods': { get: kurz('Methoden suchen und filtern (Parameter wie die Anfragefelder, dazu limit und offset)') },
      '/api/methods/{kennung}': { get: kurz('Eine Methode mit Einordnung', { parameters: [pfadParameter('kennung')] }) },
      '/api/profiles': {
        get: kurz('Alle Methodenprofile kompakt: W-Felder, Facetten mit Klartext der Werte, aktive Aussagen und Vorschläge je Methode (mit ?v=<Hash> unveränderlich)', {
          parameters: [abfrage('v', 'versionHash aus /api/profiles/version')]
        })
      },
      '/api/profiles/version': { get: kurz('versionHash des Profilbündels') },
      '/api/profiles/{kennung}': {
        get: kurz('Methodenprofil (Aussagen je Facette, Beschreibung, Ausführung, Quellen)', {
          parameters: [pfadParameter('kennung'), abfrage('herkunft', '1: mit Herkunftsfeldern (provenienz, kuration, $schema)')],
          responses: { ...ok('Profil'), '404': { description: 'unbekannte Methode', content: json(fehlerText) } }
        })
      },
      '/api/ablaufmuster': { get: kurz('Ablaufmuster: Pflichtschritte mit Lernfunktion, Lernzustand und Zeitanteil, Nachweis, Varianten, Ansätze; imBaukasten nennt die Muster, die der Baukasten nutzt') },
      '/api/ablaufmuster/{id}': {
        get: kurz('Ein Ablaufmuster', {
          parameters: [pfadParameter('id')],
          responses: { ...ok('Ablaufmuster'), '404': { description: 'unbekanntes Ablaufmuster', content: json(fehlerText) } }
        })
      },
      '/api/ansaetze': { get: kurz('Didaktische Ansätze nach Art (Ansatzfamilie, Querschnittsprinzip, Bildungsaufgabe, Rahmen) mit Mustern und Beispielmethoden') },
      '/api/fields': { get: kurz('Anfragefelder mit Typ und Werten') },
      '/api/schema': { get: kurz('JSON-Schema der Anfrage') },
      '/api/facets': {
        get: kurz('Facettenregister (Methoden- und Szenariofacetten) und Anfragevertrag; vokabular nennt die Vokabular-ID', {
          parameters: [abfrage('herkunft', '1: Register wie gespeichert, mit Herkunftsfeldern (legacy)')]
        })
      },
      '/api/stundenmerkmale': { get: kurz('Merkmalsblatt für Sprachmodelle: neun Kernmerkmale der Ablaufwahl und didaktischer Ansatz mit allen Werten, Erklärungen und Leseregeln') },
      '/api/elementmerkmale': { get: kurz('Merkmale der Elemente mit Fragen und Werten, dazu die Kennungen aller Elemente mit Angaben (von Sprachmodellen bestimmt; die Merkmale der Methoden ordnen auch die Wahl, Anfragefeld merkmale)') },
      '/api/systematik/merkmale': {
        get: kurz('Alle Parameter der Wahl: je Merkmal Frage, Gruppe, ob die Stunde es hat, Belegung je Elementart, in welcher Wahl es wirkt (Tabelle oder Elementteil) und der gemessene Einfluss (Anteil der Fälle, in denen die erste Wahl ohne das Merkmal wechselt)')
      },
      '/api/elementmerkmale/{element}': {
        get: kurz('Merkmale eines Elements: was zum Kern gehört, möglich ist oder eher nicht dazugehört (z. B. methode:abc-liste, ansatz:spielbasiert; Methoden auch ohne Vorsilbe)', {
          parameters: [pfadParameter('element')],
          responses: { ...ok('{element, hinweis, merkmale[{id, name, frage, gruppe, facette?, kern, moeglich, nicht}]}'), '404': { description: 'keine Angaben zu diesem Element', content: json(fehlerText) } }
        })
      },
      '/api/vocabularies': { get: kurz('Übersicht: Anfragefelder und Facetten mit Vokabular-ID und Anzahl der Werte') },
      '/api/vocabularies/{id}': {
        get: kurz('Werte eines Vokabulars mit Bezeichnung, Definition, altLabels und Verweisen (id: Anfragefeld, Facetten-ID oder Vokabular-ID)', {
          parameters: [
            pfadParameter('id'),
            abfrage('suche', 'Nur Werte, deren Code, Bezeichnung, altLabel oder Definition den Text enthält'),
            abfrage('seite', 'Seite ab 1', { type: 'integer', minimum: 1 }),
            abfrage('proSeite', 'Werte je Seite (ohne Angabe alle)', { type: 'integer', minimum: 1 })
          ],
          responses: { ...ok('{id, label, definition?, quelle, werte[{code, label, definition?, altLabels, verweise}], gesamt, seite, proSeite?}'), '404': { description: 'unbekanntes Vokabular', content: json(fehlerText) } }
        })
      },
      '/api/terms': { post: kurz('Begriffe (Bezeichnung, altLabel, URI, Wörter der Anfrage) zu Codes der Anfragefelder') },
      '/api/match': { get: kurz('Zuordnung: Methoden zur Anfrage oder geprüfter Ablauf'), post: kurz('Zuordnung: Methoden zur Anfrage oder geprüfter Ablauf') },
      '/api/classify': { post: kurz('Freitext lesen: erkannte Felder, offene Angaben, semantische Vorschläge') },
      '/api/text-signals': { post: kurz('Textsignale für den Baukasten') },
      '/api/validate': { post: kurz('Arrangement gegen die Passungsregeln prüfen') },
      '/api/replacements': { post: kurz('Ersatzmethoden für einen Schritt eines Arrangements') },
      '/api/adapt': { post: kurz('Plan an Teilgruppen anpassen') },
      '/api/differentiation/meta': { get: kurz('Optionen der Differenzierungsmatrix') },
      '/api/differentiation/score': { post: kurz('Maßnahmen der Differenzierungsmatrix bewerten') },
      '/api/assistant/translate': { post: kurz('Freitext mit LLM in Anfragefelder übersetzen') },
      '/api/assistant/briefing': { post: kurz('Arbeitsauftrag (Briefing) für ein externes LLM; task translate-auswerten liest dessen Antwort (payload text, antwort) wie /api/assistant/translate') },
      '/api/assistant/elaborate': { post: kurz('Plan ausarbeiten: mode "schnell" sofort und ohne LLM, mode "modell" mit dem kleinen Phasentext-Modell (ohne LLM, 503 ohne Modell), sonst mit LLM (ohne Schlüssel die Sofort-Fassung mit hinweis)') },
      '/api/assistant/phasentexte': { post: kurz('Wie elaborate mit mode "modell", Fortschritt als NDJSON: start (phasen, schaetzungMs), phase je Phase (text, restMs), ende (Ausarbeitung) oder fehler; 503 ohne Modell') },
      '/api/assistant/differentiate': { post: kurz('Differenzierung je Phase und Gruppe: mode "schnell" aus der Matrix ohne LLM, sonst mit LLM (ohne Schlüssel die Sofort-Fassung)') },
      '/api/assistant/material': { post: kurz('Material für eine Phase: mode "schnell" als Vorlage ohne LLM, sonst mit LLM') },
      '/api/oer/vorschau': { get: kurz('Vorschaubild eines WLO-Treffers über diesen Server', { parameters: [abfrage('u', 'Adresse des Vorschaubilds in WLO')] }) },
      '/api/contact/address': { get: kurz('Adresse des Impressums') },
      '/api/openapi': { get: kurz('Diese Beschreibung') },
      '/api/oer/wlo-search': {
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
                inhaltstyp: { type: 'string', enum: [...WLO_INHALTSTYPEN], description: 'Filtert auf einen Inhaltstyp (wird bei zu wenig Treffern gelockert)' },
                methode: { type: 'string', description: 'Kennung der Methode; Treffer der Materialart, die sie braucht, stehen vorn, andere bleiben (ohne inhaltstyp)' },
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
                  hinweis: { type: 'string', description: 'Welche Filter die Suche für mehr Treffer gelockert hat und ob sie nach Materialart vorsortiert hat' },
                  vorrang: {
                    type: 'object',
                    description: 'Nur mit methode: Inhaltstypen der Materialrolle und wie viele Treffer davon in der Liste stehen',
                    properties: { inhaltstypen: { type: 'array', items: { type: 'string' } }, treffer: { type: 'integer' } }
                  },
                  einordnung: { type: 'string', const: WLO_EINORDNUNG },
                  anzahl: { type: 'integer' },
                  ergebnisse: { type: 'array', items: ref('WloTreffer') }
                }
              })
            },
            '400': { description: 'Kein Suchbegriff', content: json(fehlerText) },
            '502': { description: 'WirLernenOnline nicht erreichbar oder zu langsam', content: json(fehlerText) }
          }
        }
      },
      '/api/oer/phasenmaterial': {
        post: {
          summary: 'Material aus WirLernenOnline für die Phasen eines Plans auswählen; Phasen ohne Bedarf bleiben leer',
          requestBody: {
            required: true,
            content: json({
              type: 'object',
              required: ['phasen', 'thema'],
              properties: {
                phasen: {
                  type: 'array',
                  minItems: 1,
                  maxItems: PHASENMATERIAL_PHASEN_MAX,
                  items: {
                    type: 'object',
                    required: ['key', 'methode'],
                    properties: { key: { type: 'string', description: 'Eigener Schlüssel der Phase' }, methode: { type: 'string', description: 'Kennung der Methode' } }
                  }
                },
                thema: { type: 'string' },
                fach: { type: 'string' },
                fachbereich: { type: 'string' },
                bildungsstufe: { type: 'string', enum: [...WLO_BILDUNGSSTUFEN] },
                nurOffeneLizenz: { type: 'boolean' },
                vergeben: { type: 'array', items: { type: 'string' }, description: 'Links, die im Plan schon vorkommen und nicht noch einmal vorgeschlagen werden' }
              },
              example: { thema: 'Bruchrechnung', fach: 'Mathematik', bildungsstufe: 'sek1', phasen: [{ key: '1', methode: 'erklaervideo' }, { key: '2', methode: 'blitzlicht' }] }
            })
          },
          responses: {
            '200': {
              description: `Je Phase bis zu ${PHASENMATERIAL_MAX} Materialien, in der Regel eines, oder der Grund, warum keines vorgeschlagen wird`,
              content: json({
                type: 'object',
                required: ['quelle', 'einordnung', 'phasen'],
                properties: {
                  quelle: { type: 'string', const: 'WirLernenOnline' },
                  einordnung: { type: 'string', const: WLO_EINORDNUNG },
                  suchbegriff: { type: 'string' },
                  phasen: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['key', 'material', 'alternativen'],
                      properties: {
                        key: { type: 'string' },
                        material: { type: 'array', items: ref('WloTreffer'), maxItems: PHASENMATERIAL_MAX },
                        alternativen: { type: 'array', items: ref('WloTreffer'), maxItems: PHASENMATERIAL_ALTERNATIVEN, description: 'Die nächstbesten Treffer zum Austauschen' },
                        luecke: { type: 'string', enum: ['kein-bedarf', 'kein-treffer', 'unsicher', 'kein-thema'] },
                        grund: { type: 'string', description: 'luecke in Worten' },
                        fehler: { type: 'string', description: 'Nur wenn die Suche dieser Phase scheiterte, andere aber gelangen' }
                      }
                    }
                  }
                }
              })
            },
            '400': { description: 'Phasen oder Thema fehlen oder sind unlesbar', content: json(fehlerText) },
            '502': { description: 'WirLernenOnline nicht erreichbar oder zu langsam', content: json(fehlerText) }
          }
        }
      },
      '/api/plan': {
        post: {
          summary: 'Plan ohne LLM; mit wlo zusätzlich WLO-Inhalte je Phase',
          requestBody: {
            required: true,
            content: json({
              type: 'object',
              required: ['text'],
              description: 'Hier nur text, umfang und wlo; alle weiteren Anfragefelder nennt GET /api/fields.',
              properties: {
                text: { type: 'string' },
                umfang: { type: 'string', enum: ['kompakt', 'voll'], description: 'Ohne Angabe voll' },
                wlo: wloParameter,
                includeWloOer: { type: 'boolean', description: 'Älter: eine Liste von WLO-Treffern für den ganzen Plan (wloOerRessourcen)' }
              },
              example: { text: 'Mathematik Klasse 6, Bruchrechnung, 45 Minuten', wlo: true }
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
                        wloGrund: { type: 'string', description: 'Nur bei wlo: true und leerer Phase: warum kein Material vorgeschlagen wird' },
                        wloFehler: { type: 'string', description: 'Nur wenn die Suche dieser Phase scheiterte, andere aber gelangen' }
                      }
                    }
                  },
                  wlo: ref('WloPlanBlock')
                }
              })
            },
            '400': { description: 'Unlesbare Anfrage, z. B. wlo: { proPhase: 7 }', content: json(fehlerText) }
          }
        }
      },
      '/api/search': {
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
      '/api/checks/differentiation': {
        post: {
          summary: 'Anpassungen für Teilgruppen prüfen (Binnendifferenzierung)',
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
      '/api/checks/plan': {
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
      '/api/checks/order': {
        post: {
          summary: 'Planungsauftrag prüfen (Auftrag 3.2, Regeln K17–K19)',
          description:
            'auftrag nach planungsauftrag_3.2.schema.json, bausteine wie bei /api/checks/plan. Antwort nach auftrag_antwort_3.2.schema.json. ' +
            'Eine Angabe kontext nennt { facette, wert } mit einer ID aus dem Facettenregister (GET /api/facets, auch vorgesehene Szenariofacetten); ' +
            'die frühere Form { merkmal: F01–F55, wert } gilt weiter.',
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
      '/api/search/examples': {
        get: {
          summary: 'Die sieben Beispielanfragen des Pakets mit Referenzantwort',
          description: `${beispielHinweis} Jedes Beispiel nennt das im Feld hinweis.`,
          responses: ok('Liste {id, name, eingabe, antwort, hinweis}', { type: 'array' })
        }
      },
      '/api/typisierung': {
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
      '/api/bundle': {
        get: {
          summary: 'Methodenbündel der Web-App (ohne operative Projektion); ETag, mit ?v=<Hash> unveränderlich',
          parameters: [{ name: 'v', in: 'query', required: false, schema: { type: 'string' } }],
          responses: { ...ok('Bündel'), '304': { description: 'unverändert (If-None-Match, schwacher Vergleich: W/"…" zählt wie "…")' } }
        }
      },
      '/api/bundle/version': {
        get: {
          summary: 'Version und Prüfsumme (SHA-256) des Bündels; mit katalog (Pfad mit ?v=<Hash>, unveränderlich zwischenspeicherbar)',
          responses: ok('{version, versionHash, katalog}')
        }
      }
    },
    components: {
      schemas: {
        WloKachel: wloKachel,
        WloTreffer: wloTreffer,
        WloPlanBlock: wloPlanBlock,
        FehlerText: fehlerText,
        Eingabe: komponente(schemas['suche_eingabe_3.2.8.schema.json']),
        Antwort: komponente(schemas['suche_antwort_3.2.8.schema.json']),
        Eingabe30: komponente(schemas['eingabe_3.0.schema.json']),
        Antwort30: komponente(schemas['antwort_3.0.schema.json']),
        Fehler: komponente(schemas['fehler_3.0.schema.json'])
      }
    }
  };
}
