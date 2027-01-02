import type { CatalogBundle, FmtData, MatchRequest, MatchResult } from './types.js';
import type { FmtMatcher } from './zuordnung.js';

/**
 * What the Baukasten (core in the browser), the REST API and the MCP server must do alike to turn a text into the same
 * plan: read the same data, take over the same text signals and decide the same way between a whole flow and one phase.
 */

/** The data of the core from the delivered catalog bundle. A bundle cached by an older web app may lack newer parts. */
export function planungsDaten(bundle: CatalogBundle): FmtData {
  return {
    VERSION: bundle.version,
    NS: bundle.NS,
    creator: bundle.creator,
    license: bundle.license,
    licenseName: bundle.licenseName,
    repository: bundle.repository,
    schemes: bundle.schemes,
    facetten: bundle.facetten,
    wfelder: bundle.wfelder ?? [],
    arten: bundle.arten ?? [],
    merkmale: bundle.merkmale ?? [],
    ketten: bundle.ketten,
    kettenmodell: bundle.kettenmodell,
    methodenmodell: bundle.methodenmodell,
    kettenwerte: bundle.kettenwerte,
    ansatzwerte: bundle.ansatzwerte,
    ansatzfamilien: bundle.ansatzfamilien,
    methodenwerte: bundle.methodenwerte,
    phasenteil: bundle.phasenteil,
    phasenteilSf: bundle.phasenteilSf,
    schrittwerte: bundle.schrittwerte,
    elementwahl: bundle.elementwahl,
    stufendauern: bundle.stufendauern,
    offeneMerkmale: bundle.offeneMerkmale,
    regeln: bundle.regeln ?? [],
    // Without the subgroup table no row triggers.
    teilgruppen: bundle.teilgruppen ?? { merkmale: [], sonst: { antwort: 'hilfe', grundlage: 'U', wohin: '' }, gesperrt: [], gesperrtText: '', abbau: {}, neutral: [] },
    // Without the planning profiles the matcher names no profile.
    planungsprofile: bundle.planungsprofile ?? { kernfelder: [], profile: [] },
    bausteine: bundle.bausteine,
    beispiele: bundle.beispiele,
    faecher: bundle.faecher,
    weiterleitungen: bundle.weiterleitungen,
    wloMaterialrollen: bundle.wloMaterialrollen
  };
}

/** Signals of the server for one text (POST /api/text-signals). */
export interface TextsignaleEingang {
  text: string;
  /** Goal kind the verb rules read from the text. */
  zielart?: string;
  semanticScores?: Record<string, number>;
  /** Request fields a local model filled. */
  felder?: Record<string, unknown>;
  /** Methods whose learning action fits the one read from the text, best first. */
  bevorzugt?: string[];
  /** Features the reader read, each value with its probability (for the chain choice). */
  merkmalsverteilung?: Record<string, Record<string, number>>;
}

const leer = (v: unknown) => v == null || v === '' || (Array.isArray(v) && !v.length);

/**
 * Adds the signals to a request of the same text. A choice of the request always wins, and so does what the core reads
 * from the text (`ausText`), except the learning action, which the server's reader has already weighed against the text. A goal
 * kind from the verb rules counts as inferred (zielartAusText), one from the reader like a stated one.
 */
export function mitTextsignalen(req: MatchRequest, sig: TextsignaleEingang | null, ausText: Record<string, unknown>): MatchRequest {
  if (!sig || sig.text !== req.text) return req;
  const out: MatchRequest = { ...req };
  const o = out as Record<string, unknown>;
  const zielOffen = leer(req.zielart) && leer(req.zieltyp) && leer(ausText.zielart) && leer(ausText.zieltyp);
  for (const [feld, wert] of Object.entries(sig.felder ?? {})) {
    if (feld === 'zielart' ? !zielOffen : !leer(o[feld]) || (feld !== 'handlung' && !leer(ausText[feld]))) continue;
    o[feld] = wert;
  }
  if (sig.zielart && zielOffen && leer(out.zielart)) {
    out.zielart = sig.zielart;
    out.zielartAusText = true;
  }
  if (sig.semanticScores && !out.semanticScores) out.semanticScores = sig.semanticScores;
  if (sig.bevorzugt?.length && !out.bevorzugt?.length) out.bevorzugt = sig.bevorzugt;
  if (sig.merkmalsverteilung && !out.merkmalsverteilung && leer(req.zieltyp)) {
    // A value another language model read from the same text and the reader's distribution count half each: their errors
    // differ (PROTOKOLL.md, 26.12.2026: 82,3 % fitting chains instead of 78,7 % and 77,3 % alone). A chosen value wins.
    const ausText = (feld: string) => (Array.isArray(req.merkmaleAusText) ? req.merkmaleAusText.includes(feld) : req.merkmaleAusText === true);
    const offen = Object.entries(sig.merkmalsverteilung).flatMap(([feld, gelesen]): Array<[string, Record<string, number>]> => {
      const wert = (req as Record<string, unknown>)[feld];
      if (leer(wert)) return [[feld, gelesen]];
      if (!ausText(feld)) return [];
      const halb = Object.fromEntries(Object.entries(gelesen).map(([w, p]) => [w, p / 2]));
      // A feature with several values (didactic approach): each named one counts half.
      for (const w of new Set([wert].flat().map(String))) halb[w] = (halb[w] ?? 0) + 0.5;
      return [[feld, halb]];
    });
    if (offen.length) out.merkmalsverteilung = Object.fromEntries(offen);
  }
  return out;
}

const PHASENWORT = '(?:Stunden)?einstieg|Eröffnung|Warm-?up|Aufwärmen|Sicherung|Abschluss|Ausstieg|Stundenabschluss|Reflexion';
/** Phase words that, opening the text with a colon ("Einstieg: …", "Abschluss: …"), ask for one phase. */
const PHASE_AM_ANFANG = new RegExp(`^\\s*(${PHASENWORT})\\s*:`, 'i');
/**
 * Without the colon only words that are hardly ever a topic ("Einstieg Chemie Klasse 8", not "Einstieg ins Fotografieren" or
 * "Sicherung der Stromversorgung"), and the wish for a single method ("eine Methode für Mathe Klasse 7").
 */
const PHASE_ERSTES_WORT = /^\s*(?:kurzer\s+)?((?:Stunden)?einstieg|Stundenabschluss|Warm-?up)\s+(?!(?:ins?|und)(?![\p{L}]))/iu;
const EINE_METHODE = /^\s*(?:(?:ich\s+)?(?:suche|brauche)\s+)?(eine\s+(?:\p{L}+\s+)?Methode)\s+(?:für|zu|zum|zur)(?![\p{L}])/iu;
/** "Ich suche eine Methode für den Einstieg", "brauche Ideen für einen kurzen Abschluss". */
const PHASE_GESUCHT = new RegExp(
  `(?<![\\p{L}])(?:suche|suchen|brauche|brauchen|benötige|methoden?|ideen?|vorschl[äa]ge?)(?![\\p{L}])[^.:;!?\\n]{0,40}?(?<![\\p{L}])(?:für|als|zu|zum|zur)\\s+(?:(?:de[nrm]|die|das|eine[nrm]?|eine)\\s+)?(?:kurzen?\\s+|schnellen?\\s+)?(${PHASENWORT})(?![\\p{L}])`,
  'iu'
);

/** An open step that only stays open for lack of minutes: every exclusion is "braucht mindestens N min" above the frame. */
function zeitAusschluss(grund: string, budget: number): boolean {
  const teil = /Ausgeschlossen: (.*?)\.?$/.exec(grund)?.[1];
  if (!teil) return false;
  const gruende = teil.split(/;\s*/).filter(Boolean);
  return (
    gruende.length > 0 &&
    gruende.every((g) => {
      const m = /^braucht mindestens (\d+) min/.exec(g);
      return m != null && Number(m[1]) > budget;
    })
  );
}

export interface GeplanterAblauf {
  /** A whole flow, or proposals for one phase. */
  ergebnis: MatchResult;
  /** Why only one phase: asked for by a word of the text, or too little time for the shortest flow. */
  phase?: { grund: 'wort' | 'zeit'; wort?: string; budget?: number; zeitAngenommen: boolean; kuerzesterMin?: number; ablauf: MatchResult };
  /** Chain assumed because the request led to none. */
  angenommenerZieltyp?: string;
}

/**
 * Plans a whole flow; methods for one phase only when the text asks for one phase or the time holds no flow. A request
 * that sets modus "phase" itself keeps it. `ansatz`: approaches the caller read from the text (default: the core's reading).
 */
export function planeAblauf(matcher: FmtMatcher, anfrage: MatchRequest, ansatz?: readonly string[]): GeplanterAblauf {
  if (anfrage.modus === 'phase') return { ergebnis: matcher.zuordnen(anfrage) };
  const req: MatchRequest = { ...anfrage, modus: 'ablauf' };
  const text = typeof req.text === 'string' ? req.text : '';
  let ablauf = matcher.zuordnen(req);
  let angenommenerZieltyp: string | undefined;
  if (ablauf.modus !== 'ablauf' || !ablauf.arrangement) {
    const gelesen = ansatz ?? matcher.lesen(text).kriterien.ansatz;
    const liste = Array.isArray(gelesen) ? gelesen : [];
    angenommenerZieltyp = liste.includes('forschend') ? 'fuenf-e' : liste.includes('uebung') ? 'prozedur' : 'konzeptaufbau';
    ablauf = matcher.zuordnen({ ...req, zieltyp: angenommenerZieltyp });
  }
  const mitZieltyp = angenommenerZieltyp ? { angenommenerZieltyp } : {};
  if (ablauf.modus !== 'ablauf') return { ergebnis: ablauf, ...mitZieltyp };
  const wort = [PHASE_AM_ANFANG, PHASE_ERSTES_WORT, PHASE_GESUCHT, EINE_METHODE].map((re) => re.exec(text)?.[1]).find(Boolean);
  const budget = typeof ablauf.kriterien.zeitMin === 'number' ? ablauf.kriterien.zeitMin : undefined;
  // Also too short when a step stays open for lack of time: a plan that leaves out what does not fit is no plan for this
  // frame (a short lesson drops its closing reflection, so the rest may fit in minutes only by staying open).
  const zuKurz =
    budget != null &&
    ((ablauf.pruefung?.dauerMin ?? 0) > budget ||
      (ablauf.pruefung?.gueltig === false &&
        (ablauf.offenGruende || []).some((o) => /^Zeit reicht nicht/.test(o.grund) || zeitAusschluss(o.grund, budget))));
  if (wort || zuKurz) {
    const phase = matcher.zuordnen({ ...req, modus: 'phase' });
    if (phase.modus === 'phase' && phase.vorschlaege.length) {
      return {
        ergebnis: phase,
        phase: {
          grund: wort ? 'wort' : 'zeit',
          ...(wort ? { wort } : {}),
          ...(budget != null ? { budget } : {}),
          // Without a stated time the budget is the assumed lesson, never the request's time.
          zeitAngenommen: (ablauf.pflichtangaben?.angenommen || []).some((x) => x.feld === 'zeit'),
          ...(ablauf.pruefung ? { kuerzesterMin: ablauf.pruefung.dauerMin } : {}),
          ablauf
        },
        ...mitZieltyp
      };
    }
  }
  return { ergebnis: ablauf, ...mitZieltyp };
}
