import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  createBegriffsaufloesung,
  createMatcher,
  planungsDaten,
  createSearch,
  createSemanticClassifier,
  createValidator,
  detectMatrixTraitsFromText,
  type Arrangement,
  DIFF_MATRIX_VARIABLES,
  getPersonaValues,
  type Baustein,
  type Begriffsaufloesung,
  type CatalogBundle,
  type Elementmerkmale,
  type EinflussAuszug,
  type FmtData,
  type FmtMatcher,
  type FmtSearch,
  type FmtSemanticClassifier,
  type FmtValidator,
  type MatrixTraitDetectionResult,
  type ScaleHit,
  type ScaleName,
  type SemanticMethodHit,
  type DetectedSubject,
  type FmtSubjectDetector,
  createSubjectDetector
} from '@fmt/core';
import { KennungIndex, suchkern, fmt4, elementwahlAus } from '@fmt/core';
import { baueSuchkernBundle } from '@fmt/core/suchkern-laden';
import { loadModel2VecClassifier, type Model2VecClassifier } from './embeddings/model2vec.js';
import type { TextmodellIndex } from './embeddings/textmodell-index.js';
import { STUNDENLESER_SCHWELLE_STANDARD, type Stundenleser } from './embeddings/stundenleser.js';
import type { PhasentextModell } from './embeddings/phasentextmodell.js';
import type { TextmodellSchwelle } from './llm/textsignale.js';

export interface HybridTextClassification {
  engine: 'hybrid-model2vec' | 'hybrid-bm25-trigram';
  modelId: string | null;
  dauerMs: number;
  kriterien: Record<string, unknown>;
  erkannt: Array<{ feld: string; wert: unknown; beleg: string }>;
  offen: string[];
  skalen: Record<ScaleName, ScaleHit[]>;
  methodenVorschlaege: SemanticMethodHit[];
  matrixMerkmale: MatrixTraitDetectionResult;
  /** Subject named in the text with its OEH URI, or null. */
  fach: DetectedSubject | null;
}

export interface CatalogStore {
  bundle: CatalogBundle;
  bundleJson: string;
  etag: string;
  data: FmtData;
  /** Recognises school and university subjects (OEH vocabularies) in a text. */
  subjects: FmtSubjectDetector;
  validator: FmtValidator;
  search: FmtSearch;
  matcher: FmtMatcher;
  /** Turns a client's words ("Sekundarstufe I", "Beamer") into the codes of the request fields (FMT 4.1). */
  begriffe: Begriffsaufloesung;
  semantic: FmtSemanticClassifier;
  model2vec: Model2VecClassifier | null;
  /** Contextual embedding (moz-embeddings-de-en over ONNX by default), loaded after start when the model is there; else null. */
  textmodell: TextmodellIndex | null;
  /** Other thresholds than those measured for the loaded text model (TEXTMODELL_SCHWELLEN); null: the measured ones. */
  textmodellSchwellen: Record<string, TextmodellSchwelle> | null;
  /** Local reader of the Stundenmerkmale (embeddings/stundenleser.ts), loaded after start when the model is there; else null. */
  stundenleser: Stundenleser | null;
  /** Minimum probability for a read Stundenmerkmal to fill a request field (FMT_STUNDENLESER_SCHWELLE). */
  stundenleserSchwelle: number;
  /** Small model for the phase texts of the last builder step (embeddings/phasentextmodell.ts); null while missing or loading. */
  phasentextModell: PhasentextModell | null;
  classifyText: (text: string) => HybridTextClassification;
  blocksById: Map<string, Baustein>;
  exampleRegistry: Map<string, Arrangement>;
  vocabsTtl: Map<string, string>;
  /** Vokabular-Entwürfe (dist-data/vocabs/entwurf), nicht in Gebrauch. */
  vocabsEntwurfTtl: Map<string, string>;
  ontologieTtl: string;
  contextJsonld: string;
  fmtSchemaJson: string;
  anfrageSchemaJson: string;
  anfrageSchemaObj: Record<string, unknown>;
  katalogJsonld: string;
  bausteineJsonld: Map<string, string>;
  beispieleJsonld: Map<string, string>;
  /** Engine-Daten der Suche und Prüfungen (aus data/fmt4 abgeleitet), einmal beim Start aus dist-data/suchkern.data.json geladen. */
  suchkern: SuchkernStore;
  /** FMT 4.1 (data/fmt4: Facettenregister, Anfragevertrag, Profile, Vokabulare) aus dist-data/fmt4.data.json. */
  fmt4: fmt4.Fmt4Data;
  /** Werte je Anfragefeld, Facette oder Vokabular und nächste Treffer für unbekannte Eingaben (FMT 4.1). */
  vokabular: fmt4.Vokabulardienst;
  /** Ablaufmuster und didaktische Ansätze mit Klartext (aus dist-data/muster.data.json). */
  muster: fmt4.MusterAnsicht;
  /** Merkmale der Elemente (aus dist-data/elementmerkmale.data.json) für die Anzeige; die Wahl nutzt bundle.elementwahl. Fehlt ohne Datei. */
  elementmerkmale?: Elementmerkmale;
  /** Auszug der Einflussmessung (aus dist-data/einfluss.data.json) für die Systematik-Seite. Fehlt ohne Datei. */
  einfluss?: EinflussAuszug;
}

export interface SuchkernStore {
  data: suchkern.SuchkernData;
  /** Bündel für die Web-App (ohne operativ) und seine JSON-Form für GET /api/bundle. */
  bundle: suchkern.SuchkernBundle;
  bundleJson: string;
  /** sha256 des Bündels; ETag und Versionsparameter v von /api/bundle. */
  versionHash: string;
  etag: string;
  /** Methoden nach Kennung; frühere Kennungen (weiterleitungen.json) führen zur aktuellen Methode. */
  methodenById: Map<string, suchkern.Methode3>;
  /**
   * Methodensuche (D4), einmal beim Start gebaut aus dist-data: operative Varianten aus `data.methoden[].operativ`,
   * Vertrag und Aktionen aus `data`, Dokumenttexte aus den Bausteinen des Katalogbündels (nicht aus data/).
   */
  suche: suchkern.SuchkernSuche;
  /**
   * Suche 3.2.8 (Design 2026-12-04, E3): Schicht über dem Kern mit Katalog 3.2 (Methodendatenbank 3.2.7), Lernort, Zweck,
   * Verbindlichkeit und Gleichstand. Zustandslos; Profil und Namensnähe aus den Bausteinen des Katalogbündels.
   */
  suche32: suchkern.SuchkernSuche32;
  /** Standardmodus der Suche: kuratiert, sobald die Kuration geprüfte Aussagen enthält, sonst streng. */
  modusStandard: suchkern.SuchkernModus;
  /** Ob alle Katalogangaben ungeprüft sind (aus den Daten abgeleitet); nur dann sagen Texte „alles ungeprüft“. */
  alleUngeprueft: boolean;
  /** Binnendifferenzierung mit den Vokabularen actions und capabilities. */
  differenzierung: suchkern.Differenzierungspruefung;
  /** Komposition 3.1 (K1–K16) und Planungsauftrag 3.2 (K17–K19), zustandslos. */
  komposition: suchkern.Komposition31;
  auftrag: ReturnType<typeof suchkern.erstelleAuftrag32>;
  /** Bausteine der Methodendatenbank (Adapter baustein_aus_datenbank), Katalog für Plan- und Auftragsprüfung. */
  katalog31: suchkern.Katalog31;
  /** Operative Varianten nach variant_id mit ihrer Methode (Namen in der kompakten Suchantwort). */
  variantenById: Map<string, { methode: suchkern.Methode3; variante: suchkern.OperativeVariante }>;
  /** Bedingungen der operativen Varianten nach ihrer Kennung (Vorbehalte des Methodenkatalogs im Klartext). */
  bedingungen: Map<string, suchkern.OperativeBedingung>;
}

/**
 * Lädt die Engine-Daten aus dist-data/suchkern.data.json (geschrieben von build-artefacts aus data/fmt4). `bausteine` sind die
 * Bausteine des Katalogbündels; die Suche liest daraus Kurzbeschreibung und Durchführung für die Textnähe.
 */
export function loadSuchkernStore(
  distDataDir: string,
  weiterleitungen: Record<string, string> | undefined,
  bausteine: ReadonlyArray<{ kennung: string } & suchkern.Baustein32>,
  facetten?: readonly string[]
): SuchkernStore {
  const data = JSON.parse(fs.readFileSync(path.join(distDataDir, 'suchkern.data.json'), 'utf8')) as suchkern.SuchkernData;
  const bundle = baueSuchkernBundle(data);
  const bundleJson = JSON.stringify(bundle);
  const versionHash = crypto.createHash('sha256').update(bundleJson).digest('hex');
  const bausteinById = new Map(bausteine.map((b) => [b.kennung, b] as const));
  const variantenById = new Map<string, { methode: suchkern.Methode3; variante: suchkern.OperativeVariante }>();
  const bedingungen = new Map<string, suchkern.OperativeBedingung>();
  for (const methode of data.methoden) {
    for (const variante of methode.operativ ?? []) {
      variantenById.set(variante.variant_id, { methode, variante });
      for (const r of variante.requirements) bedingungen.set(r.id, r);
    }
  }
  const begriffe = (id: string) => (data.vokabulare.find((v) => v.id === id)?.terms ?? []).map((t) => t.id);
  const kompDaten = { aktionen: begriffe('actions'), faehigkeiten: begriffe('capabilities'), lernfunktionen: begriffe('legacy_learning_functions') };
  const komposition = suchkern.erstelleKomposition31(kompDaten);
  return {
    data,
    bundle,
    bundleJson,
    versionHash,
    etag: `"${versionHash}"`,
    // Aufgegangene Methoden (Zusammenführungen) haben kein Profil; ihre Kennung führt über weiterleitungen zur behaltenen.
    methodenById: new KennungIndex(
      data.methoden.map((m) => [m.kennung, m] as const),
      weiterleitungen
    ),
    suche: suchkern.erstelleSuche(suchkern.suchdatenAusSuchkern(data, (k) => bausteinById.get(k) as never)),
    suche32: suchkern.erstelleSuche32(data, (k) => bausteinById.get(k)),
    modusStandard: suchkern.hatGepruefteAussagen(data.kuratiert) ? 'kuratiert' : 'streng',
    alleUngeprueft: suchkern.katalogAlleUngeprueft(data),
    differenzierung: suchkern.erstelleDifferenzierungspruefung({ aktionen: begriffe('actions'), faehigkeiten: begriffe('capabilities') }),
    komposition,
    auftrag: suchkern.erstelleAuftrag32({ ...kompDaten, ...(facetten ? { facetten } : {}) }),
    katalog31: komposition.bausteineAusDatenbank({ methoden: data.methoden } as never),
    variantenById,
    bedingungen
  };
}

/** Codes and labels of one vocabulary (flat or grouped), as /api/meta and the MCP tool describe_vocabulary (katalog) give them. */
export function schemeValues(bundle: CatalogBundle, id: string): { id: string; label: string }[] {
  const s = bundle.schemes.find((x) => x.id === id);
  const werte = s?.werte || (s?.gruppen || []).flatMap((g) => g.werte);
  return werte.map((w) => ({ id: w.id, label: w.label }));
}

/** Function chains with their steps and the knowledge type each step binds (data/ketten.json), for /meta and MCP. */
export function kettenUebersicht(bundle: CatalogBundle) {
  return bundle.ketten.map((k) => ({
    id: k.id,
    label: k.label,
    ...(k.zielart ? { zielart: k.zielart } : {}),
    ...(k.ansatz ? { ansatz: k.ansatz } : {}),
    schritte: k.schritte.map((st) => ({
      id: st.id,
      label: st.label,
      funktion: st.funktion,
      ziel: st.ziel,
      ...(st.rolle ? { rolle: st.rolle } : {}),
      ...(st.wissensart?.length ? { wissensart: st.wissensart } : {})
    }))
  }));
}

/**
 * What the table "Tausch oder Hilfe" provides for one matrix value, with basis and source. This is no answer for a
 * plan: a swap row swaps only when the planned method sets off the row's reason and adapts to nobody (`bedingung`).
 */
export interface MerkmalsAntwort {
  vorgesehen: 'tausch' | 'hilfe' | 'passt';
  /** When the provision applies (swap rows only). */
  bedingung?: string;
  merkmal?: string;
  richtung?: string;
  wohin?: string;
  grundlage?: string;
  quelle?: string;
}

/** Swap rows: a non-formal one swaps only for a method that sets off its reason and is only uniform (B3). */
const BEDINGUNG_TAUSCH = 'nur wenn die Methode den Grund auslöst und nur uniform ist';
const BEDINGUNG_FORMAL = 'nur wenn die Methode den Grund auslöst';
const FORMALE_RICHTUNGEN = new Set(['ohne-lesen', 'ohne-schreiben', 'ohne-bewegung']);

/** Row of teilgruppen.json that covers a matrix value; neutral values fit, unnamed ones get the default help. */
export function merkmalsAntwort(bundle: CatalogBundle, wert: string): MerkmalsAntwort {
  const t = bundle.teilgruppen;
  if (t.neutral.includes(wert)) return { vorgesehen: 'passt' };
  const m = t.merkmale.find((x) => x.auspraegungen.includes(wert));
  if (!m) return { vorgesehen: t.sonst.antwort, wohin: t.sonst.wohin, grundlage: t.sonst.grundlage };
  const bedingung = m.antwort !== 'tausch' ? undefined : m.richtung && FORMALE_RICHTUNGEN.has(m.richtung) ? BEDINGUNG_FORMAL : BEDINGUNG_TAUSCH;
  return {
    vorgesehen: m.antwort,
    ...(bedingung ? { bedingung } : {}),
    merkmal: m.id,
    ...(m.richtung ? { richtung: m.richtung } : {}),
    wohin: m.wohin,
    grundlage: m.grundlage,
    ...(m.quelle ? { quelle: m.quelle } : {})
  };
}

/**
 * Matrix variables without the blocked categories (teilgruppen.json); every value says whether the subgroup gets
 * a swap or a help, with basis and source. The blocked categories are listed with the reason.
 */
export function differenzierungsMerkmale(bundle: CatalogBundle, oberkategorie?: string) {
  const t = bundle.teilgruppen;
  const needle = oberkategorie?.toLowerCase();
  const variables = DIFF_MATRIX_VARIABLES.filter((v) => !needle || v.id === oberkategorie || v.name.toLowerCase().includes(needle))
    .map((v) => ({
      ...v,
      kategorien: v.kategorien
        .filter((k) => !t.gesperrt.includes(k.id))
        .map((k) => ({ ...k, auspraegungen: k.auspraegungen.map((a) => ({ ...a, teilgruppe: merkmalsAntwort(bundle, a.id) })) }))
    }))
    .filter((v) => v.kategorien.length > 0);
  const gesperrteKategorien = DIFF_MATRIX_VARIABLES.flatMap((v) => v.kategorien)
    .filter((k) => t.gesperrt.includes(k.id))
    .map((k) => ({ id: k.id, name: k.name, text: t.gesperrtText }));
  return { variables, gesperrteKategorien };
}

/** Per selected value the answer of the table, and the blocked categories of the request (no error, only the text). */
export function merkmalsEntscheidungen(bundle: CatalogBundle, selectedValues: Record<string, string>) {
  const t = bundle.teilgruppen;
  const merkmale = Object.entries(selectedValues)
    .filter(([kategorie, wert]) => !t.gesperrt.includes(kategorie) && !t.neutral.includes(wert))
    .map(([kategorie, wert]) => ({ kategorie, wert, ...merkmalsAntwort(bundle, wert) }));
  const gesperrt = Object.keys(selectedValues)
    .filter((kategorie) => t.gesperrt.includes(kategorie))
    .map((kategorie) => ({ kategorie, text: t.gesperrtText }));
  return { merkmale, gesperrt };
}

/** Decision per value of a score request: persona and values count, only the values named by the caller can be reported as blocked. */
export function merkmalsEntscheidungenFuerAnfrage(bundle: CatalogBundle, personaId: string | undefined, selectedValues: Record<string, string>) {
  const alle = merkmalsEntscheidungen(bundle, { ...(personaId ? getPersonaValues(personaId) : {}), ...selectedValues });
  return { merkmale: alle.merkmale, gesperrt: alle.gesperrt.filter((g) => g.kategorie in selectedValues) };
}

export function loadCatalogStore(distDataDir: string): CatalogStore {
  const read = (rel: string) => fs.readFileSync(path.join(distDataDir, rel), 'utf8');
  const bundleJson = read('catalog.bundle.json');
  const bundle = JSON.parse(bundleJson) as CatalogBundle;
  const etag = `"${bundle.versionHash}"`;
  // FMT_KETTENMODELL: "aus" plant ohne gelernte Kettenwahl (nur Regeln), ein Dateipfad lädt ein anderes Modell
  // (Messungen, z. B. ein Holdout-Modell). Ohne Angabe gilt das Modell aus dem Katalog (data/kettenmodell.json).
  const kmEinstellung = process.env.FMT_KETTENMODELL;
  if (kmEinstellung === 'aus') bundle.kettenmodell = undefined;
  else if (kmEinstellung) bundle.kettenmodell = JSON.parse(fs.readFileSync(kmEinstellung, 'utf8'));
  // FMT_METHODENMODELL: "aus" ordnet Methoden je Schritt ohne gelerntes Modell, ein Dateipfad lädt ein anderes.
  const mmEinstellung = process.env.FMT_METHODENMODELL;
  if (mmEinstellung === 'aus') bundle.methodenmodell = undefined;
  else if (mmEinstellung) bundle.methodenmodell = JSON.parse(fs.readFileSync(mmEinstellung, 'utf8'));

  // FMT_KETTENWERTE: "aus" wählt die Kette ohne Stundenmerkmale, ein Dateipfad lädt eine andere Gewichtstabelle.
  const kwEinstellung = process.env.FMT_KETTENWERTE;
  if (kwEinstellung === 'aus') bundle.kettenwerte = undefined;
  else if (kwEinstellung) bundle.kettenwerte = JSON.parse(fs.readFileSync(kwEinstellung, 'utf8'));
  // FMT_ANSATZWERTE: "aus" schlägt keine didaktischen Ansätze vor, ein Dateipfad lädt eine andere Gewichtstabelle.
  const awEinstellung = process.env.FMT_ANSATZWERTE;
  if (awEinstellung === 'aus') bundle.ansatzwerte = undefined;
  else if (awEinstellung) bundle.ansatzwerte = JSON.parse(fs.readFileSync(awEinstellung, 'utf8'));
  // FMT_METHODENWERTE: "aus" ordnet Methoden ohne Stundenmerkmale, ein Dateipfad lädt eine andere Gewichtstabelle.
  const mwEinstellung = process.env.FMT_METHODENWERTE;
  if (mwEinstellung === 'aus') bundle.methodenwerte = undefined;
  else if (mwEinstellung) bundle.methodenwerte = JSON.parse(fs.readFileSync(mwEinstellung, 'utf8'));
  // FMT_MERKMALFAKTOREN: "aus" gewichtet alle Stundenmerkmale gleich (data/merkmalfaktoren.json steckt im Katalog in methodenwerte).
  if (process.env.FMT_MERKMALFAKTOREN === 'aus' && bundle.methodenwerte) bundle.methodenwerte = { ...bundle.methodenwerte, merkmalFaktoren: undefined };
  // FMT_ELEMENTGEWICHTE: "aus" ordnet ohne die Merkmale der Methoden, ein Dateipfad lädt andere Gewichte (Profile aus elementmerkmale.data.json).
  const ewEinstellung = process.env.FMT_ELEMENTGEWICHTE;
  if (ewEinstellung === 'aus') bundle.elementwahl = undefined;
  else if (ewEinstellung)
    bundle.elementwahl = elementwahlAus(JSON.parse(read('elementmerkmale.data.json')), JSON.parse(fs.readFileSync(ewEinstellung, 'utf8')));

  const data: FmtData = planungsDaten(bundle);

  const subjects = createSubjectDetector(data.faecher);
  const validator = createValidator(data);
  const search = createSearch(data, validator);
  const matcher = createMatcher(data, validator);
  const begriffe = createBegriffsaufloesung(data, matcher);
  const semantic = createSemanticClassifier(data);

  // Auto-load optional local Model2Vec static embeddings (e.g. JanSchachtschabel/m2v-qwen3-4b-256-edu)
  let model2vec: Model2VecClassifier | null = null;
  const candidateM2vDir =
    process.env.FMT_M2V_MODEL_DIR || path.resolve(distDataDir, '..', 'models', 'm2v-qwen3-4b-256-edu');
  if (candidateM2vDir && process.env.FMT_M2V_MODEL_DIR !== 'none') {
    try {
      model2vec = loadModel2VecClassifier(candidateM2vDir, data);
    } catch {
      model2vec = null;
    }
  }

  const scales: ScaleName[] = ['ansatz', 'lernfunktion', 'anleitung', 'engagement', 'interaktion', 'reichweite'];
  const classifyText = (text: string): HybridTextClassification => {
    const t0 = Date.now();
    const parsed = matcher.lesen(text);
    const bmRes = semantic.classifyScales(text);
    const m2vRes = model2vec ? model2vec.classifyScales(text) : null;

    // Ensemble BM25+Trigram with Model2Vec when local model is loaded (best of lexical + semantic recall!)
    const skalen = {} as Record<ScaleName, ScaleHit[]>;
    for (const s of scales) {
      if (!m2vRes) {
        skalen[s] = bmRes.scales[s];
        continue;
      }
      const fused = new Map<string, { code: string; label: string; score: number }>();
      for (const h of bmRes.scales[s]) {
        fused.set(h.code, { code: h.code, label: h.label, score: h.score * 0.55 });
      }
      for (const h of m2vRes.scales[s]) {
        const prev = fused.get(h.code);
        if (prev) prev.score += h.score * 0.65;
        else fused.set(h.code, { code: h.code, label: h.label, score: h.score * 0.65 });
      }
      skalen[s] = [...fused.values()]
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((x) => ({ ...x, score: Math.round(Math.min(1, x.score) * 100) / 100 }));
    }

    // Fuse top method suggestions
    const bmMethods = semantic.rankMethods(text, 10);
    let methodenVorschlaege = bmMethods.slice(0, 8);
    if (model2vec) {
      const m2vMethods = model2vec.rankMethods(text, 10);
      const fusedM = new Map<string, SemanticMethodHit>();
      for (const m of bmMethods) fusedM.set(m.kennung, { ...m, score: m.score * 0.55 });
      for (const m of m2vMethods) {
        const prev = fusedM.get(m.kennung);
        if (prev) prev.score += m.score * 0.65;
        else fusedM.set(m.kennung, { ...m, score: m.score * 0.65 });
      }
      methodenVorschlaege = [...fusedM.values()]
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
        .map((x) => ({ ...x, score: Math.round(Math.min(1, x.score) * 100) / 100 }));
    }

    const matrixMerkmale = detectMatrixTraitsFromText(text);
    return {
      engine: model2vec ? 'hybrid-model2vec' : 'hybrid-bm25-trigram',
      modelId: model2vec ? model2vec.modelId : null,
      dauerMs: Date.now() - t0,
      kriterien: parsed.kriterien,
      erkannt: parsed.erkannt,
      offen: parsed.offen,
      skalen,
      methodenVorschlaege,
      matrixMerkmale,
      fach: parsed.fach ?? null
    };
  };

  // Former ids of merged or renamed methods answer with the current method.
  const blocksById: Map<string, Baustein> = new KennungIndex(
    bundle.bausteine.map((b) => [b.kennung, b] as const),
    bundle.weiterleitungen
  );
  const exampleRegistry = new Map<string, Arrangement>(
    bundle.beispiele.filter((a) => Boolean(a['@id'])).map((a) => [a['@id']!, a])
  );

  const vocabsTtl = new Map<string, string>();
  for (const f of fs.readdirSync(path.join(distDataDir, 'vocabs'))) {
    if (f.endsWith('.ttl')) vocabsTtl.set(f.slice(0, -4), read(path.join('vocabs', f)));
  }
  const vocabsEntwurfTtl = new Map<string, string>();
  const entwurfDir = path.join(distDataDir, 'vocabs', 'entwurf');
  if (fs.existsSync(entwurfDir)) {
    for (const f of fs.readdirSync(entwurfDir)) {
      if (f.endsWith('.ttl')) vocabsEntwurfTtl.set(f.slice(0, -4), read(path.join('vocabs', 'entwurf', f)));
    }
  }

  const bausteineJsonld = new Map<string, string>();
  for (const f of fs.readdirSync(path.join(distDataDir, 'bausteine'))) {
    if (f.endsWith('.jsonld') && f !== 'katalog.jsonld') {
      bausteineJsonld.set(f.slice(0, -7), read(path.join('bausteine', f)));
    }
  }

  const beispieleJsonld = new Map<string, string>();
  for (const f of fs.readdirSync(path.join(distDataDir, 'beispiele'))) {
    if (f.endsWith('.jsonld')) {
      beispieleJsonld.set(f.slice(0, -7), read(path.join('beispiele', f)));
    }
  }

  const anfrageSchemaJson = read('anfrage.schema.json');
  const daten4 = JSON.parse(read('fmt4.data.json')) as fmt4.Fmt4Data;

  return {
    bundle,
    bundleJson,
    etag,
    data,
    validator,
    search,
    matcher,
    begriffe,
    semantic,
    subjects,
    model2vec,
    textmodell: null,
    textmodellSchwellen: null,
    stundenleser: null,
    stundenleserSchwelle: STUNDENLESER_SCHWELLE_STANDARD,
    phasentextModell: null,
    classifyText,
    blocksById,
    exampleRegistry,
    vocabsTtl,
    vocabsEntwurfTtl,
    ontologieTtl: read('ontologie.ttl'),
    contextJsonld: read('context.jsonld'),
    fmtSchemaJson: read('fmt.schema.json'),
    anfrageSchemaJson,
    anfrageSchemaObj: JSON.parse(anfrageSchemaJson) as Record<string, unknown>,
    katalogJsonld: read(path.join('bausteine', 'katalog.jsonld')),
    suchkern: loadSuchkernStore(distDataDir, bundle.weiterleitungen, bundle.bausteine, fmt4.facettenIds(daten4)),
    fmt4: daten4,
    vokabular: fmt4.createVokabulardienst(daten4, begriffe),
    muster: fmt4.musterAnsicht(JSON.parse(read('muster.data.json')) as fmt4.MusterRegister, {
      label: (schema, code) => {
        const sch = bundle.schemes.find((x) => x.id === schema);
        return (sch?.werte || (sch?.gruppen || []).flatMap((g) => g.werte)).find((w) => w.id === code)?.label;
      },
      methodeName: (kennung) => blocksById.get(kennung)?.name
    }),
    ...(fs.existsSync(path.join(distDataDir, 'elementmerkmale.data.json')) ? { elementmerkmale: JSON.parse(read('elementmerkmale.data.json')) as Elementmerkmale } : {}),
    ...(fs.existsSync(path.join(distDataDir, 'einfluss.data.json')) ? { einfluss: JSON.parse(read('einfluss.data.json')) as EinflussAuszug } : {}),
    bausteineJsonld,
    beispieleJsonld
  };
}
