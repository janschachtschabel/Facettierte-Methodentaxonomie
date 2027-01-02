import type { Baustein, Scheme, VocabValue } from './types.js';
import type { Signale } from './situationssignale.js';

/**
 * Context malus (FMT 4.1): how much a method loses at one chain step because of its phase position, the situation of
 * the request and the methods already in the plan. A malus of 3.0 or more keeps the method out of the first choice.
 *
 * Moved out of zuordnung.ts (FMT 4.0 E3-E8, `phaseAndContextPenalty`). E8 named 58 methods by id and read the request
 * with 20 inline regular expressions; FMT 4.1 keeps that knowledge as data: method facets (einsatzposition, exposition,
 * familie, anlass, anlassUnpassend, kanal, mindestKlasse, schulgepraegt, geraetearbeit) and situation signals.
 * The generic rules below were already data driven in E8 and keep their wording and weights.
 */

/** Weights of the rules on fields without a vocabulary (coded values carry their own `gewicht`). */
export const KONTEXT_GEWICHT = {
  bereitsVerwendet: 3.2,
  stufeSek1: 4.0,
  stufeHoch: 3.0,
  mindestKlasse: 3.2,
  schulgepraegt: 3.2,
  mehrtaegigImKurzbudget: 3.5,
  motorikOhneKontext: 3.5,
  diskursInDerPraxis: 3.2,
  summativOhneTest: 3.2,
  klasse1: 3.2,
  schriftGering: 3.2,
  hoerenDarbietung: 3.5,
  monolith: 3.5,
  rechnerOhnePc: 3.5,
  digitalOhneTechnik: 3.5,
  fachfremdOhneAnker: 3.5,
  // 1.5 since 2027-01-02 (3.5 before): below the lock of 3, so a second presentation is no longer kept out of
  // the first choice. Ordering by value only feels the amount with schrittwahl.abzugImWert.
  doppelteInstruktion: 1.5
} as const;

/** Schemes whose values carry rule weights or blocking signals. */
const REGEL_SCHEMES = ['einsatzposition', 'exposition', 'methodenfamilie', 'kanal', 'geraetearbeit', 'situationssignal', 'bildungsstufe'] as const;
type RegelScheme = (typeof REGEL_SCHEMES)[number];

/** Lookup of rule values per scheme, built once per data set. */
export type RegelWerte = (scheme: RegelScheme, code: string) => VocabValue | undefined;

export function regelWerte(schemes: readonly Scheme[]): RegelWerte {
  const maps = new Map(
    REGEL_SCHEMES.map((id) => [id, new Map((schemes.find((s) => s.id === id)?.werte || []).map((w) => [w.id, w]))] as const)
  );
  return (scheme, code) => maps.get(scheme)?.get(code);
}

/** Everything the malus looks at for one method at one chain step. */
export interface MalusKontext {
  bildungsstufe: string;
  ohneInternet: boolean;
  /** Index of the chain step and number of steps. */
  idx: number;
  schritte: number;
  /** Methods already placed in this plan, and methods the request names. */
  verwendet: ReadonlySet<string>;
  genannt: ReadonlySet<string>;
  bausteine: ReadonlyMap<string, Baustein>;
  signale: Signale;
  /** Time budget of the lesson in minutes, or null. */
  budget: number | null;
  /** Subject area of the lesson ('' when unknown). */
  bereich: string;
  /** Whether a method is a presentation by the teacher. */
  darbietung: (b: Baustein) => boolean;
  werte: RegelWerte;
  /** Weight of a second teacher-led presentation, when it differs from the default. */
  doppelteInstruktion?: number;
  /** The step lies after the last main step, so closing methods are in place even if another closing step follows. */
  schlussphase?: boolean;
}

const HOHE_STUFEN = new Set(['sek2', 'berufsbildung', 'hochschule', 'erwachsenenbildung']);
const ERWACHSENE = new Set(['hochschule', 'erwachsenenbildung']);

/** A teacher-led presentation or instruction in the plenary. */
const plenumsInstruktion = (b: Baustein, darbietung: (b: Baustein) => boolean) =>
  darbietung(b) || ((b.ansatz || []).includes('instruktion') && b.lernfunktion.includes('erwerb') && (b.interaktion || []).includes('plenum-lehrergeleitet'));

export function kontextMalus(b: Baustein, k: MalusKontext): number {
  if (k.verwendet.has(b.kennung)) return KONTEXT_GEWICHT.bereitsVerwendet;
  if (k.genannt.has(b.kennung)) return 0;
  return malusAusDaten(b, k) + malusAusRegeln(b, k);
}

/**
 * Occasions that name a way of working. They cost their penalty but need not lock a method out (2027-01-02). Every other occasion
 * names an object, a subject, equipment, safety or participation, without which the method does not work at all.
 */
const ARBEITSWEISE: ReadonlySet<string> = new Set(['kreativ', 'kontroverse', 'debatte']);

/**
 * The part of the malus that keeps a method out whatever its value: safety, participation, level, equipment, time, subject,
 * movement without a motor context, grading nobody asked for, repetition.
 */
export function kontextSperre(b: Baustein, k: MalusKontext): number {
  if (k.verwendet.has(b.kennung)) return KONTEXT_GEWICHT.bereitsVerwendet;
  if (k.genannt.has(b.kennung)) return 0;
  return malusAusDaten(b, k, true) + malusAusRegeln(b, k, true);
}

/** Rules on the rule-knowledge facets: each value names its weight and the signals that block it. */
function malusAusDaten(b: Baustein, k: MalusKontext, nurSperre = false): number {
  let p = 0;
  const gewicht = (scheme: RegelScheme, code: string) => k.werte(scheme, code)?.gewicht ?? 0;
  if (!nurSperre) for (const c of b.einsatzposition || []) {
    if (c === 'einstieg' && k.idx > 0) p += gewicht('einsatzposition', c);
    if (c === 'abschluss' && k.idx < k.schritte - 1 && !k.schlussphase) p += gewicht('einsatzposition', c);
  }
  const gesperrt = (scheme: RegelScheme, codes: readonly string[] | undefined) => {
    for (const c of codes || []) {
      const w = k.werte(scheme, c);
      if (w?.gesperrtBei?.some((s) => k.signale.gilt(s))) p += w.gewicht ?? 0;
    }
  };
  gesperrt('exposition', b.exposition);
  gesperrt('kanal', b.kanal);
  gesperrt('geraetearbeit', b.geraetearbeit);
  if (!nurSperre) for (const f of b.familie || []) {
    if ([...k.verwendet].some((kennung) => kennung !== b.kennung && k.bausteine.get(kennung)?.familie?.includes(f))) p += gewicht('methodenfamilie', f);
  }
  const zaehlt = (s: string) => !nurSperre || !ARBEITSWEISE.has(s);
  for (const s of b.anlass || []) if (zaehlt(s) && !k.signale.gilt(s)) p += gewicht('situationssignal', s);
  for (const s of b.anlassUnpassend || []) if (zaehlt(s) && k.signale.gilt(s)) p += gewicht('situationssignal', s);
  if (b.mindestKlasse != null) {
    const klasse = k.signale.klasse ?? k.werte('bildungsstufe', k.bildungsstufe)?.klasseBis;
    if (klasse != null && klasse < b.mindestKlasse) p += KONTEXT_GEWICHT.mindestKlasse;
  }
  if (b.schulgepraegt && ERWACHSENE.has(k.bildungsstufe)) p += KONTEXT_GEWICHT.schulgepraegt;
  return p;
}

/** Generic rules on the classic facets (unchanged from E8 except that they read signals instead of inline patterns). */
function malusAusRegeln(b: Baustein, k: MalusKontext, nurSperre = false): number {
  const s = k.signale;
  const schrift = b.schriftbedarf || [];
  const liestUndSchreibt = schrift.includes('liest') && schrift.includes('schreibt');
  let p = 0;
  // A method marked unsuitable for the level does not leak into Sek I or the higher levels.
  if (k.bildungsstufe === 'sek1' && (b.ungeeignetBeiStufe || []).includes('sek1')) p += KONTEXT_GEWICHT.stufeSek1;
  if (HOHE_STUFEN.has(k.bildungsstufe) && ((b.ungeeignetBeiStufe || []).includes('hochschule') || (b.ungeeignetBeiStufe || []).includes('erwachsenenbildung'))) {
    p += KONTEXT_GEWICHT.stufeHoch;
  }
  if (
    k.budget != null &&
    k.budget <= 120 &&
    ((b.termineMin ?? 1) >= 2 || ((b.raumzeit || []).includes('asynchron') && !(b.raumzeit || []).includes('synchron')))
  ) {
    p += KONTEXT_GEWICHT.mehrtaegigImKurzbudget;
  }
  const motorisch = s.gilt('praktisch-motorisch');
  if (!motorisch && (b.aufgabe || []).includes('psychomotorik') && !(b.fachbereich || []).includes('uebergreifend')) p += KONTEXT_GEWICHT.motorikOhneKontext;
  if (
    !nurSperre &&
    s.gilt('praxis-handwerk') &&
    (b.ansatz || []).includes('diskurs') &&
    !(b.aufgabe || []).includes('psychomotorik') &&
    !b.lernfunktion.includes('anwendung')
  ) {
    p += KONTEXT_GEWICHT.diskursInDerPraxis;
  }
  if (!s.gilt('test') && (b.feedback || []).includes('summativ')) p += KONTEXT_GEWICHT.summativOhneTest;
  if (s.klasse === 1 && ((b.lernfunktion[0] === 'diagnose' && b.dauerMin >= 15) || liestUndSchreibt)) p += KONTEXT_GEWICHT.klasse1;
  if (s.gilt('schrift-gering') && schrift.includes('schreibt') && b.dauerMin >= 15) p += KONTEXT_GEWICHT.schriftGering;
  // Methods with an auditory channel already lose through their `kanal` value; this covers the other presentations.
  if (s.gilt('hoerbeeintraechtigung') && k.darbietung(b) && !(b.kanal || []).includes('auditiv')) p += KONTEXT_GEWICHT.hoerenDarbietung;
  if (k.budget != null && k.schritte >= 2 && b.dauerMin > Math.round(k.budget * 0.75)) p += KONTEXT_GEWICHT.monolith;
  if (s.gilt('kein-pc') && b.fachausstattungArt === 'rechner') p += KONTEXT_GEWICHT.rechnerOhnePc;
  // Digital polling, AI or internet tools only when the request asks for equipment and is online.
  if ((s.gilt('technik-nicht-gefragt') || s.gilt('kein-pc') || k.ohneInternet) && (Boolean(b.internet) || (b.ansatz || []).includes('digital-ki'))) {
    p += KONTEXT_GEWICHT.digitalOhneTechnik;
  }
  // A method bound to one area (e.g. only nawi-technik) needs that area or a word that anchors it in the request.
  const fb = b.fachbereich || [];
  if (fb.length === 1 && fb[0] !== k.bereich && hatFachanker(k, fb[0]) && !s.gilt(`fachanker-${fb[0]}`)) p += KONTEXT_GEWICHT.fachfremdOhneAnker;
  // A second teacher-led presentation block in one lesson costs a penalty. Demonstrations in practical or motor lessons are exempt:
  // showing and correcting a movement twice is the method there, not a second lecture (FMT 4.1).
  const motorikVormachen = (b.aufgabe || []).includes('psychomotorik');
  if (!nurSperre && plenumsInstruktion(b, k.darbietung) && !motorikVormachen) {
    const schonDa = [...k.verwendet].some((kennung) => {
      const ub = k.bausteine.get(kennung);
      return Boolean(ub && plenumsInstruktion(ub, k.darbietung));
    });
    if (schonDa) p += k.doppelteInstruktion ?? KONTEXT_GEWICHT.doppelteInstruktion;
  }
  return p;
}

/** Whether the data define an anchor signal for the area (only such areas get the rule). */
const hatFachanker = (k: MalusKontext, bereich: string) => k.werte('situationssignal', `fachanker-${bereich}`) != null;
