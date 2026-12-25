import { felderAusLesung } from './embeddings/stundenleser.js';
import {
  personenspanne,
  DIFF_MATRIX_PERSONAS,
  FMT_GUARDRAILS,
  PFLICHTANGABEN_NAMEN,
  TYP_LESEN_HINWEIS,
  einordnungInKetten,
  istHilfe,
  passungImArrangement,
  type Arrangement,
  type Baustein,
  type MatchRequest,
  suchkern
} from '@fmt/core';
import { kettenUebersicht, schemeValues, type CatalogStore } from './catalog-store.js';
import { ersatzHinweis, mitFachAufgeloest } from './kandidaten.js';
import { extractSubjectAndTopicFromText } from './routes/assistant.js';

/**
 * Answer builders REST and MCP share, so both give the same answer: search hits, the full entry, the classification,
 * the match and the replacements. The routes and tools only read input and send.
 */

/** Basis of an entry's evidence (methode, prinzip, programm), sorted, as get_methods compares it. */
export const evidenzBezugVon = (b: Baustein): string[] => [...new Set((b.evidenz || []).map((e) => e.evidenzBezug || 'methode'))].sort();

/**
 * One search hit (REST /methods, MCP search_methods): profile, needs, fit with its reasons, evidence and a short
 * placing in the chains (chain and step ids; get_methods gives the labels).
 */
export function methodenTreffer(store: CatalogStore, b: Baustein) {
  return {
    kennung: b.kennung,
    name: b.name,
    kurzbeschreibung: b.kurzbeschreibung,
    reichweite: b.reichweite,
    status: b.status,
    eintragsart: b.eintragsart || 'methode',
    ansatz: b.ansatz,
    dauerMin: b.dauerMin,
    dauerMax: b.dauerMax,
    gruppeMin: b.gruppeMin,
    gruppeMax: b.gruppeMax,
    /** Gruppengröße im Klartext; gruppeMax null heißt keine Obergrenze. */
    gruppengroesse: personenspanne(b.gruppeMin, b.gruppeMax),
    technik: b.technik,
    lernfunktion: b.lernfunktion,
    anleitung: b.anleitung,
    engagement: b.engagement,
    vorbedingung: b.vorbedingung,
    nachbedingung: b.nachbedingung,
    fachbereich: b.fachbereich || [],
    fachbereichUngeeignet: b.fachbereichUngeeignet || [],
    ...(b.faecher?.length ? { faecher: b.faecher } : {}),
    ungeeignetBeiStufe: b.ungeeignetBeiStufe || [],
    ungeeignetBeiVorwissen: b.ungeeignetBeiVorwissen || [],
    ...(b.eignungsgrund ? { eignungsgrund: b.eignungsgrund } : {}),
    raumbedarf: b.raumbedarf || [],
    ...(b.fachausstattungArt ? { fachausstattungArt: b.fachausstattungArt } : {}),
    schriftbedarf: b.schriftbedarf || [],
    ...(b.termineMin != null ? { termineMin: b.termineMin } : {}),
    evidenzgrad: store.search.bestGrade(b),
    evidenzBezug: evidenzBezugVon(b),
    einordnung: einordnungInKetten(b, store.bundle.ketten).map(({ kette, schritt }) => ({ kette, schritt }))
  };
}

/** The full entry (REST /methods/:kennung, MCP get_methods): entry kind, best evidence grade and the chain steps it can fill. */
export function methodenDetail(store: CatalogStore, b: Baustein) {
  return {
    ...b,
    eintragsart: b.eintragsart || 'methode',
    gruppengroesse: personenspanne(b.gruppeMin, b.gruppeMax),
    evidenzgrad: store.search.bestGrade(b),
    einordnung: einordnungInKetten(b, store.bundle.ketten),
    creator: store.bundle.creator,
    license: store.bundle.license,
    leitplankenHinweis: 'Hoch-inferente Facetten (A1, D1) sind Experteneinschätzungen; Evidenz gilt stets nur im angegebenen Geltungsbereich.'
  };
}

/**
 * Classification of a free text (REST /classify, MCP resolve_terms (text)): scales, subject and topic, the required
 * details the text leaves open (with their readable names in the next step) and the guardrails.
 */
/**
 * What the Stundenleser reads from a text with p ≥ the server's threshold, all heads, for /api/classify and the MCP tool
 * resolve_terms. Information for the caller; planning uses only the measured fields (STUNDENLESER_ANFRAGEFELDER).
 */
async function merkmaleAusModell(store: CatalogStore, text: string) {
  if (!store.stundenleser) return undefined;
  const lesung = await store.stundenleser.lies(text);
  const felder = felderAusLesung(lesung, {}, store.stundenleserSchwelle, Object.keys(lesung));
  const p = (f: string) => Math.round(lesung[f].p * 1000) / 1000;
  return {
    modell: store.stundenleser.modelId,
    merkmale: Object.fromEntries(Object.entries(felder).map(([f, w]) => [f, Array.isArray(w) ? { werte: w, p: p(f) } : { wert: w, p: p(f) }])),
    hinweis: 'Vom lokalen Modell geschätzt, p ist die Wahrscheinlichkeit des stärksten Werts. Angaben des Nutzers gehen vor; Fach und Anleitungsgrad sind auf echten Plänen wenig verlässlich.'
  };
}

export async function klassifikationsAntwort(store: CatalogStore, text: string) {
  const extracted = extractSubjectAndTopicFromText(text);
  const cls = store.classifyText(text);
  // Required details the text leaves open (ask back) and the ones assumed (state them), as the matcher reads them.
  const pflichtangaben = store.matcher.zuordnen({ text }).pflichtangaben;
  const typ = store.matcher.lesen(text).typisierung;
  const weiter =
    cls.kriterien.modus === 'phase'
      ? 'plan_scenario (umfang: "kandidaten", modus: "phase") oder search_methods aufrufen'
      : 'plan_scenario mit den vorab erkannten Kriterien aufrufen';
  const fehlt = (pflichtangaben?.fehlt || []).map((f) => PFLICHTANGABEN_NAMEN[f]);
  const ausModell = await merkmaleAusModell(store, text);
  return {
    ...cls,
    ...(ausModell ? { merkmaleAusModell: ausModell } : {}),
    erkanntesFach: extracted.fach,
    erkanntesThema: extracted.thema,
    // Typisierung 3.2.9: Zweck und Ebene aus dem Text, nur für Filter und Hinweise (ändert keine Rangfolge).
    ...(typ && (typ.zwecke.length || typ.ebene) ? { typisierung: { ...typ, hinweis: TYP_LESEN_HINWEIS } } : {}),
    pflichtangaben,
    empfohlenerNaechsterSchritt: fehlt.length
      ? `Frage zuerst in einer kurzen Frage nach: ${fehlt.join(', ')}. Danach ${weiter}; nenne pflichtangaben.angenommen als Annahmen.`
      : `${weiter}; nenne pflichtangaben.angenommen als Annahmen.`,
    leitplanken: FMT_GUARDRAILS
  };
}

/**
 * Match of a request (REST /match, MCP plan_scenario (kandidaten)). In mode phase `limit` caps the proposals and
 * `vorschlaegeGesamt` counts all; without limit every proposal stays. With a text the answer names the subject and
 * topic read from it (erkanntesFach, erkanntesThema, as /classify) and the traits of the differentiation matrix.
 * Throws on a request the matcher rejects.
 */
export function zuordnungsAntwort(store: CatalogStore, anfrage: MatchRequest, limit?: number) {
  const t0 = process.hrtime.bigint();
  const full = store.matcher.zuordnen(mitFachAufgeloest(store, anfrage));
  const res =
    full.modus === 'phase'
      ? {
          ...full,
          vorschlaege: limit != null ? full.vorschlaege.slice(0, limit) : full.vorschlaege,
          vorschlaegeGesamt: full.vorschlaege.length,
          ...(limit != null ? { limit } : {})
        }
      : full;
  const text = typeof anfrage.text === 'string' ? anfrage.text.trim() : '';
  const gelesen = text ? extractSubjectAndTopicFromText(text) : undefined;
  const extra = gelesen
    ? {
        erkanntesFach: gelesen.fach,
        erkanntesThema: gelesen.thema,
        // Former MCP field, kept for old clients (the match result has no topic of its own).
        thema: gelesen.thema,
        erkannteMatrixMerkmale: store.classifyText(text).matrixMerkmale
      }
    : {};
  const dauerMs = Math.round(Number(process.hrtime.bigint() - t0) / 1e4) / 100;
  // A sequence is an unchecked template (rule K9, D5); proposals for one phase are no sequence.
  return { ...res, dauerMs, ...extra, leitplanken: FMT_GUARDRAILS, ...(res.modus === 'phase' ? {} : { ablaufvorlage: suchkern.SUCHKERN_ABLAUF_HINWEIS }) };
}

/**
 * Replacements at a path (REST /replacements, MCP check_plan (ersatz)): candidates with their needs and the methods
 * left out with the reason of the core check. Throws on a path that names no method.
 */
export function ersatzAntwort(store: CatalogStore, arrangement: Arrangement, pfad: string, situation?: MatchRequest) {
  const { kandidaten, ausgeschlossen } = store.search.ersatzPruefung(arrangement, pfad, store.exampleRegistry, situation);
  return {
    pfad,
    hinweis: ersatzHinweis(situation),
    ...(situation ? { situation } : {}),
    kandidaten,
    ausgeschlossen: ausgeschlossen.slice(0, ERSATZ_AUSGESCHLOSSEN_MAX),
    ausgeschlossenGesamt: ausgeschlossen.length
  };
}

/**
 * Check of an arrangement (REST /validate, MCP check_plan): the composition rules R-00 to R-12 as before;
 * with a situation (request fields, fach resolved as in /match) also the fit rules for the methods of the flow
 * (core passungImArrangement), in the shape of the regelmeldungen of /match and /plan. Throws on a malformed arrangement.
 */
export function pruefungsAntwort(store: CatalogStore, arrangement: Arrangement, situation?: Record<string, unknown>) {
  const res = store.validator.validate(arrangement, store.exampleRegistry);
  if (!situation) return res;
  return { ...res, regelmeldungen: passungImArrangement(arrangement, mitFachAufgeloest(store, situation as MatchRequest), store.bundle) };
}

/** Most methods left out that a replacement answer lists; ausgeschlossenGesamt counts all. */
export const ERSATZ_AUSGESCHLOSSEN_MAX = 20;

/**
 * Vocabularies and rule sets of the catalogue (REST /meta, MCP describe_vocabulary (katalog)): W fields, kinds and traits of the
 * grid, chains, fit rules, planning profiles, the subgroup table, room types, goal kinds, the personas of the
 * differentiation matrix, the request fields of the core and the number of methods and helps.
 */
export function vokabularUebersicht(store: CatalogStore) {
  const b = store.bundle;
  return {
    // Methods and helps counted apart.
    methoden: b.bausteine.filter((x) => !istHilfe(x)).length,
    hilfen: b.bausteine.filter(istHilfe).length,
    wfelder: b.wfelder,
    arten: b.arten,
    merkmale: b.merkmale,
    // Function chains with their steps and the knowledge type each step binds (data/ketten.json).
    ketten: kettenUebersicht(b),
    // Fit rules (data/regeln.json): what each rule checks, its text, W fields, effect and basis.
    regeln: b.regeln,
    // Planning profiles (data/planungsprofile.json): core fields, terms and modules per profile.
    planungsprofile: b.planungsprofile,
    // Table "Tausch oder Hilfe" for subgroups (data/teilgruppen.json).
    teilgruppen: b.teilgruppen,
    raumtypen: schemeValues(b, 'raumtyp'),
    zielarten: schemeValues(b, 'zielart'),
    differenzierungsPersonas: DIFF_MATRIX_PERSONAS.map((p) => ({ id: p.id, name: p.name, description: p.description })),
    anfrageFelder: store.matcher.felder()
  };
}
