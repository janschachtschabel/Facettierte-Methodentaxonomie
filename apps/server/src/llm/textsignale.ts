import { felderAusLesung, STUNDENLESER_ANFRAGEFELDER, type Lesung } from '../embeddings/stundenleser.js';
import { FmtRequestError, foldDe, liesLernhandlungen, mitTextsignalen, suchkern, ZIELART_NACH_HANDLUNG, ZUSATZMERKMALE, zielklauseln, type MatchRequest } from '@fmt/core';
import type { CatalogStore } from '../catalog-store.js';
import { mitFachAufgeloest } from '../kandidaten.js';
import type { TextmodellAnalyse } from '../embeddings/textmodell-index.js';
import type { TextmodellId } from '../embeddings/textmodell-profile.js';

/** Request field of the core ← vocabulary whose hits of the text model may fill it (scheme id, eingabe:<kategorie> or vokabular:<id>). */
export const TEXTMODELL_FELDER: Record<string, string> = {
  ansatz: 'ansatz',
  lernfunktion: 'lernfunktion',
  anleitung: 'anleitung',
  engagement: 'engagement',
  interaktion: 'interaktion',
  reichweite: 'reichweite',
  raumzeit: 'raumzeit',
  vorwissen: 'vorwissen',
  komplexitaet: 'komplexitaet',
  sprachniveau: 'sprachniveau',
  bildungsstufe: 'bildungsstufe',
  fachbereich: 'fachbereich',
  planungsprofil: 'planungsprofil',
  begleitziel: 'begleitziel',
  raum: 'raumtyp',
  fachausstattungArt: 'fachausstattungart',
  nachweis: 'nachweisform',
  handlung: 'eingabe:handlung',
  weltbezug: 'weltbezug',
  repraesentation: 'repraesentation',
  feedback: 'feedback',
  sequenz: 'sequenzlogik',
  rolle: 'agentenrolle',
  lernzielniveau: 'lernzielniveau'
};

/** The text model fills a field only above this similarity and this lead over the second value; satzweise: best sentence. */
export interface TextmodellSchwelle {
  score: number;
  abstand: number;
  satzweise?: boolean;
}

/**
 * Fields the text model may fill, with thresholds measured per model (similarities of two models are not comparable).
 * A field without an entry is never filled by the text model.
 */
export const TEXTMODELL_SCHWELLEN: Record<TextmodellId, Record<string, TextmodellSchwelle>> = {
  // Gemessen 2026-12-23 am Parameter-Gold (scripts/textmodell/schwellen.mts, docs/qualitaet/2026-12-23-textmodelle.md):
  // nur Felder, die auch in den nicht zur Wahl benutzten Fällen meist stimmen und besser treffen als der häufigste
  // Wert allein. Die früheren E5-Schwellen (elf Felder) trafen dort in 0 bis 33 % der Fälle.
  'arctic-embed-m-v2': {
    vorwissen: { score: 0.51, abstand: 0.02, satzweise: true },
    planungsprofil: { score: 0.01, abstand: 0.08 }
  },
  'moz-de-en': {
    vorwissen: { score: 0.56, abstand: 0.08, satzweise: true },
    planungsprofil: { score: 0.56, abstand: 0.05, satzweise: true }
  },
  'e5-small': {
    vorwissen: { score: 0.92, abstand: 0.01, satzweise: true },
    planungsprofil: { score: 0.87, abstand: 0.03, satzweise: true }
  }
};

const leer = (v: unknown) => v == null || v === '' || (Array.isArray(v) && !v.length);

/** Sentences and clauses of a text, encoded one by one for the fields that search per sentence. */
export const segmente = (t: string) =>
  t
    .split(/(?<=[.;!?])\s+|,\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);

export interface TextsignalEingang {
  text: string;
  /** Subject area and stage as the request states or the text names them. */
  fachbereich?: string;
  stufe?: string;
  /** What the core read from the text (matcher.lesen). */
  gelesen: Record<string, unknown>;
  /**
   * Zielart or zieltyp set by the caller (e.g. the user's LLM over MCP): then no rule and no own embedding runs. The
   * Stundenleser still fills the other fields unless the chain itself is given (measured 2026-12-25 with a given
   * Zielart: 70,5 → 74,0 % fitting chains).
   */
  vorgegeben?: boolean;
  /** Fields the request sets itself: the text model never fills them. */
  gesetzt?: Record<string, unknown>;
  /** Benchmark input: externally computed embedding scores (as in Test 300); the server's own text model is then not asked. */
  e5Zielart?: Array<[string, number]>;
  e5Methods?: Record<string, number>;
}

export interface Textsignale {
  /** Learning-goal kind inferred from the text, when the text names none. */
  zielart?: string;
  /** Semantic method scores (0 … 0.45) for the ranking. */
  semanticScores?: Record<string, number>;
  /** Request fields the text model filled because neither the request nor the text set them (thresholds per field). */
  felder?: Record<string, unknown>;
  /** The value and similarity behind each filled field. */
  treffer?: Record<string, [string, number]>;
  /** Methods whose learning action fits the one the text names (or the reader found), best first. */
  bevorzugt?: string[];
  /** Features the Stundenleser read, each value with its probability (for the chain choice). */
  merkmalsverteilung?: Record<string, Record<string, number>>;
  /** Everything the Stundenleser read, also what stays unused (below schwelle, or stated otherwise): for the control view of the Baukasten. */
  lesung?: { modell: string; schwelle: number; merkmale: Lesung };
  /** What the hints come from. */
  engine: 'textmodell' | 'extern' | 'model2vec' | 'regeln';
}

/** Fills empty request fields from the text model where a threshold allows it (best of whole text and, if asked, sentences). */
async function felderAusTextmodell(store: CatalogStore, e: TextsignalEingang, ganz: TextmodellAnalyse): Promise<Pick<Textsignale, 'felder' | 'treffer'>> {
  if (!store.textmodell) return {};
  const schwellen = Object.entries(store.textmodellSchwellen ?? TEXTMODELL_SCHWELLEN[store.textmodell.profil]).filter(([feld]) => TEXTMODELL_FELDER[feld]);
  if (!schwellen.length) return {};
  const satz = schwellen.some(([, s]) => s.satzweise) ? await Promise.all(segmente(e.text).map((t) => store.textmodell!.analyse(t))) : [];
  const typ = new Map(store.matcher.felder().map((f) => [f.feld, f.typ]));
  const felder: Record<string, unknown> = {};
  const treffer: Record<string, [string, number]> = {};
  for (const [feld, s] of schwellen) {
    if (!leer(e.gesetzt?.[feld]) || !leer(e.gelesen[feld])) continue;
    const schema = TEXTMODELL_FELDER[feld];
    const kandidaten = [ganz, ...(s.satzweise ? satz : [])].map((a) => a.werte[schema]).filter((h) => h?.length);
    const best = kandidaten.sort((a, b) => b[0][1] - a[0][1])[0];
    if (!best || best[0][1] < s.score || best[0][1] - (best[1]?.[1] ?? 0) < s.abstand) continue;
    // Hoersaal-Gate: das Textmodell darf 'hoersaal' nur bei explizitem Raum-/Vorlesungsbeleg setzen (nicht bei Online-Vorlesung oder blossem Hochschulkontext).
    if (
      feld === 'raum' &&
      best[0][0] === 'hoersaal' &&
      (!/\b(?:hörsaal|hoersaal|auditorium|vorlesungssaal|vorlesung|feste\s+bestuhlung)\b/i.test(e.text) ||
        /\bonline-?vorlesung\b/i.test(e.text))
    ) {
      continue;
    }
    felder[feld] = typ.get(feld) === 'codes' ? [best[0][0]] : best[0][0];
    treffer[feld] = best[0];
  }
  return Object.keys(felder).length ? { felder, treffer } : {};
}

/**
 * Methods whose learning action (FMT 3.0, F03) fits the stated one, in the order of the 3.2.8 search; empty without a
 * learning action. An unknown action is an input error. Only methods with zielpassung erfüllt count: the data names a
 * learning action for few methods, the others are not moved.
 */
export function bevorzugtNachHandlung(store: CatalogStore, args: { handlung?: string; handlung2?: string }): string[] {
  const f3 = store.suchkern;
  for (const [feld, wert] of [['handlung', args.handlung], ['handlung2', args.handlung2]] as const) {
    if (wert != null && (typeof wert !== 'string' || !f3.suche.aktionen.has(wert))) {
      throw new FmtRequestError(`Feld „${feld}“: unbekannte Lernhandlung „${String(wert)}“. Erlaubt sind die Kennungen des Vokabulars actions (act.*), siehe describe_vocabulary mit feld "handlung".`);
    }
  }
  if (!args.handlung) {
    if (args.handlung2) throw new FmtRequestError('Feld „handlung2“: nur zusammen mit „handlung“.');
    return [];
  }
  const angaben: Record<string, unknown> = { handlung: args.handlung };
  if (args.handlung2 && args.handlung2 !== args.handlung) angaben.handlung2 = args.handlung2;
  return suchkern.bevorzugtAusSuche(f3.suche32.sucheJson({ id: 'plan', angaben } as never, 'streng'));
}

/** Goal-kind words of the free text, read clause by clause (textsignale). */
const PRODUKT_DANN_VERB = /\b(?:eigene[nrs]?\s+)?(?:fabel|brief|erzählung|bericht|essay|geschichte|gedicht|artikel|rede|plakat|poster|bild|zeichnung|zentralperspektive|skizze|collage|modell|prototyp|podcast|video|song|musikstück|standbild\w*|szene|programm|app|code)\b[^.?!]{0,45}\b(?:schreiben|verfassen|zeichnen|skizzieren|malen|gestalten|entwerfen|erstellen|komponier\w*|produzier\w*|drehen|bauen|entwickeln|programmier\w*|inszenier\w*|darstellen)\b/i;
const VERB_DANN_PRODUKT = /\b(?:schreiben|verfassen|zeichnen|skizzieren|malen|gestalten|entwerfen|erstellen|komponier\w*|produzier\w*|drehen|bauen|entwickeln|programmier\w*|inszenier\w*)\b[^.?!]{0,45}\b(?:eigene[nrs]?\s+)?(?:fabel|brief|erzählung|bericht|essay|geschichte|gedicht|plakat|poster|bild|zeichnung|zentralperspektive|skizze|collage|modell|prototyp|podcast|video|song|musikstück|standbild\w*|szene|programm|app|code)\b/i;
const URTEILEN_WORT = /\b(?:diskutier\w*|debattier\w*|argumentier\w*|dilemma\w*|stellung\s+bezieh\w*|pro\s+und\s+contra|kontrovers\w*|bewerten|beurteilen|streit\s+schlichten|ethisch\w*\s+(?:frage|konflikt|urteil))\b/i;
const BEWEGUNG_WORT = /\b(?:sägen|anreißen|feilen|löten|bohren|schweißen|hobeln|nähen|kochen|backen|knoten\s+und\s+stiche|turnen|klettern|balancieren|schwimmen|dribbeln|passen\s+und\s+fangen|werfen\s+und\s+fangen)\b/i;
const FORSCHEN_WORT = /\b(?:experiment\w*|versuch\w*\s+(?:durchführen|planen|bauen)|hypothese\w*|forschend\w*|forschungsfrage|phänomen\w*\s+untersuch\w*)\b/i;
const HANDLUNG_WORT = /\b(?:kundengespräch|beratungsgespräch|verkaufsgespräch|bewerbungsgespräch|konfliktgespräch|aufklärungsgespräch|lernfeld|arbeitsauftrag|fallbearbeitung|fallbesprechung|rollenspiel|dialoge?\s+(?:üben|führen|spielen)|patienten\s+aufklären)\b/i;
const GESTALTEN_WORT = /\b(?:gestalten|basteln|malen|töpfern|drucken|farbmischen|komponier\w*|aufsatz\s+schreiben|programmier\w*|scratch|entwerfen)\b/i;
const FAKTEN_WORT = /\b(?:vokabel\w*|wortschatz|fachbegriffe\s+(?:lernen|merken|wiederholen|abrufen)|auswendig|einprägen)\b/i;
const PROZEDUR_WORT = /\b(?:üben|einüben|trainier\w*|festigen|automatisier\w*|wiederholen\s+vor|rechenverfahren|prozentrechnung|bruchrechnung|dreisatz|gleichungen\s+lösen|formale\w*\s+(?:aussagen)?logik|mediation|sprachmittlung|schriftliche\s+(?:addition|subtraktion|multiplikation|division)|rechtschreibung|einmaleins|leseflüssigkeit|einkaufen\s+mit\s+bargeld)\b/i;
const KONZEPT_WORT = /\b(?:unterscheiden|verwechslungsgefahr|funktionsweise|aufbau\s+von|zusammenhang\s+zwischen|erkunden\s+und\s+verstehen|entdecken\s+und\s+überprüfen|spiegelachsen|symmetrie|instrumentenkunde)\b/i;

/**
 * Stundenmerkmale from the local reader (Kettenfix 2026-12-17): with three or more of them the engine chooses the chain
 * by its value table (data/kettenwerte.json), as it does when the user's LLM sets them. Fields the request or the text model set stay.
 */
async function felderAusStundenleser(
  store: CatalogStore,
  e: TextsignalEingang,
  schonGefuellt: Record<string, unknown>
): Promise<Pick<Textsignale, 'felder' | 'treffer' | 'lesung' | 'merkmalsverteilung'>> {
  const lesung = await store.stundenleser!.lies(e.text);
  const gesetzt = { ...schonGefuellt, ...(e.gesetzt ?? {}), ...(e.gelesen.zielart ? { zielart: e.gelesen.zielart } : {}) };
  const felder = felderAusLesung(lesung, gesetzt, store.stundenleserSchwelle, STUNDENLESER_ANFRAGEFELDER);
  // A learning action the search core does not know stays out (the model's classes come from older data).
  if (felder.handlung && !store.suchkern.suche.aktionen.has(String(felder.handlung))) delete felder.handlung;
  const treffer: Record<string, [string, number]> = {};
  const gerundet = (p: number) => Math.round(p * 1000) / 1000;
  for (const f of Object.keys(felder)) treffer[f] = [lesung[f].wert, gerundet(lesung[f].p)];
  // The approach counts for the chain only: it fills no request field, because it would also filter and rank the methods.
  // All other heads go along as well: under the names of the element features they order methods and large forms
  // (elementgewichte.ts), without filtering anything.
  const verteilung = [...new Set([...STUNDENLESER_ANFRAGEFELDER, ...ZUSATZMERKMALE, ...Object.keys(lesung)])].filter((f) => lesung[f]?.verteilung).map(
    (f) => [f, Object.fromEntries(Object.entries(lesung[f].verteilung!).map(([w, p]) => [w, gerundet(p)]))] as const
  );
  // The distribution goes out once, as merkmalsverteilung.
  const ohneVerteilung = ({ wert, p, werte }: Lesung[string]) => ({ wert, p: gerundet(p), ...(werte ? { werte } : {}) });
  return {
    ...(Object.keys(felder).length ? { felder, treffer } : {}),
    lesung: {
      modell: store.stundenleser!.modelId,
      schwelle: store.stundenleserSchwelle,
      merkmale: Object.fromEntries(Object.entries(lesung).map(([f, l]) => [f, ohneVerteilung(l)]))
    },
    ...(verteilung.length ? { merkmalsverteilung: Object.fromEntries(verteilung) } : {})
  };
}

/**
 * Signals from a free text beyond what the core reads: the learning-goal kind from verb rules, then from a
 * contextual embedding (the text model, else Model2Vec), and method scores from the text model. One place for the plan (REST, MCP) and the
 * Baukasten (POST /api/text-signals), so both read a text the same way.
 */
export async function textsignale(store: CatalogStore, e: TextsignalEingang): Promise<Textsignale> {
  const t = e.text;
  if (!t.trim()) return { engine: 'regeln' };
  const extern = Boolean(e.e5Zielart?.length || (e.e5Methods && Object.keys(e.e5Methods).length));
  const textmodell = !extern && !e.vorgegeben && store.textmodell ? await store.textmodell.analyse(t) : null;
  // E5 guesses the goal kind only from outside (the user's LLM via e5Zielart): the server's own whole-text guess chose
  // worse chains in the WLO sets (dev 184 → 169/278 fitting, blind 15:19 against without it, 2026-12-12).
  const extZielart = e.e5Zielart;
  const extMethods = e.e5Methods ?? textmodell?.methods;
  const engine: Textsignale['engine'] = extern ? 'extern' : textmodell ? 'textmodell' : store.model2vec ? 'model2vec' : 'regeln';
  let zielart: string | undefined;
  if (!e.vorgegeben && !e.gelesen.zielart && !e.gelesen.zieltyp) {
    const fb = e.fachbereich || (e.gelesen.fachbereich as string | undefined) || '';
    const isPhysContext = fb === 'sport' || /\b(?:sporthalle|hallenbad|schwimm|werkstatt|werkraum|lehrküche|küche|sägen|löten|bohren|feilen|schweißen|nähen|kochen|backen|balancieren|klettern|turnen|feuerwehr|knoten\s+und\s+stiche|erste\s+hilfe)\b/i.test(t);
    const istProduktionspaar = (k: string): boolean =>
      PRODUKT_DANN_VERB.test(k) || VERB_DANN_PRODUKT.test(k);
    // Each clause outside the framing votes for the first rule it matches; the goal kind most clauses name wins
    // (WLO-Realtest 2026-12-11: one "diskutieren" among four goals had chosen the judging chain).
    const regeln: Array<[(k: string) => boolean, string]> = [
      [(k) => URTEILEN_WORT.test(k), 'urteilen'],
      [(k) => isPhysContext && BEWEGUNG_WORT.test(k), 'bewegung'],
      [(k) => FORSCHEN_WORT.test(k) && !/\blaplace|zufallsversuch\b/i.test(k), 'problemloesen'],
      [(k) => HANDLUNG_WORT.test(k), 'handlung'],
      [(k) => istProduktionspaar(k) || GESTALTEN_WORT.test(k), 'gestalten'],
      [(k) => FAKTEN_WORT.test(k), 'fakten'],
      [(k) => fb !== 'gesellschaft' && PROZEDUR_WORT.test(k), 'prozeduren'],
      [(k) => KONZEPT_WORT.test(k), 'konzepte']
    ];
    const nachHandlung = (k: string): string | undefined => {
      const h = liesLernhandlungen(foldDe(k))[0];
      const z = h ? ZIELART_NACH_HANDLUNG[h.handlung]?.zielart : undefined;
      return z === 'bewegung' && !isPhysContext ? undefined : z;
    };
    const stimmen = new Map<string, { n: number; rang: number }>();
    for (const k of zielklauseln(t)) {
      const i = regeln.findIndex(([passt]) => passt(k));
      // A clause without a goal-kind word votes by what the learners do in it ("erklären" → concepts, "gestalten" → making).
      const code = i >= 0 ? regeln[i][1] : nachHandlung(k);
      if (!code) continue;
      const rang = i >= 0 ? i : regeln.length;
      const z = stimmen.get(code) || { n: 0, rang };
      z.n++;
      z.rang = Math.min(z.rang, rang);
      stimmen.set(code, z);
    }
    let inferred: string | undefined = [...stimmen.entries()].sort((x, y) => y[1].n - x[1].n || x[1].rang - y[1].rang)[0]?.[0];
    if (!inferred && extZielart?.length) {
      const isHandlungContext = e.stufe === 'berufsbildung' || e.stufe === 'erwachsenenbildung' || fb === 'beruf-praxis' || fb === 'sprachen';
      const allowedByFb = (code: string): boolean => {
        if (!isPhysContext && (code === 'bewegung' || code === 'kondition')) return false;
        if (!isHandlungContext && code === 'handlung') return false;
        if (fb === 'gesellschaft' && (code === 'prozeduren' || code === 'fakten')) return false;
        if (fb === 'aesthetik' && (code === 'prozeduren' || code === 'fakten')) return false;
        if (fb === 'nawi-technik' && code === 'fakten') return false;
        if (fb === 'mathe-informatik' && code === 'urteilen') return false;
        return true;
      };
      const filtered = extZielart.filter(([code]) => allowedByFb(code));
      const top = filtered[0];
      const second = filtered[1];
      const isStrictZielart = top?.[0] === 'urteilen' || top?.[0] === 'gestalten' || top?.[0] === 'fakten';
      const needMargin = isStrictZielart ? 0.016 : top?.[0] === 'problemloesen' ? 0.012 : 0.005;
      const minScore = isStrictZielart ? 0.835 : 0.80;
      if (top && top[1] >= minScore && (!second || top[1] - second[1] >= needMargin)) {
        inferred = top[0];
      } else if (isStrictZielart && second && second[1] >= 0.815 && second[0] !== 'urteilen' && second[0] !== 'gestalten') {
        inferred = second[0];
      }
    } else if (!inferred && store.model2vec && !textmodell) {
      const zHits = store.model2vec.classifyZielart(t).filter((h) => isPhysContext || (h.code !== 'bewegung' && h.code !== 'kondition'));
      const top = zHits[0];
      const second = zHits[1];
      if (top && top.score >= 0.38 && (!second || top.score - second.score >= 0.05)) {
        inferred = top.code;
      }
    }
    zielart = inferred;
  }
  let semanticScores: Record<string, number> | undefined;
  if (extMethods && Object.keys(extMethods).length) {
    const entries = Object.entries(extMethods).sort((a, b) => b[1] - a[1]);
    const topScore = entries[0]?.[1] ?? 1;
    const minScore = Math.max(topScore - 0.035, entries[Math.min(14, entries.length - 1)]?.[1] ?? 0);
    const span = Math.max(0.005, topScore - minScore);
    const norm: Record<string, number> = {};
    for (const [k, sc] of entries.slice(0, 15)) {
      if (sc >= minScore) norm[k] = Math.round(((sc - minScore) / span) * 45) / 100;
    }
    semanticScores = norm;
  }
  const ausTextmodell = textmodell ? await felderAusTextmodell(store, e, textmodell) : {};
  // Also for a stated chain: its features choose the methods (Methodenwerte); mitTextsignalen keeps goal kind and chain.
  const ausLeser = !extern && store.stundenleser ? await felderAusStundenleser(store, e, ausTextmodell.felder ?? {}) : ({} as Pick<Textsignale, 'felder' | 'treffer' | 'lesung' | 'merkmalsverteilung'>);
  const felder = { ...(ausTextmodell.felder ?? {}), ...(ausLeser.felder ?? {}) };
  const treffer = { ...(ausTextmodell.treffer ?? {}), ...(ausLeser.treffer ?? {}) };
  // The reader's learning action goes before the one the core reads from the text (as measured, Bericht 3.13). A stated one
  // (gesetzt) is the caller's business.
  const bekannt = (x: unknown) => (typeof x === 'string' && store.suchkern.suche.aktionen.has(x) ? x : undefined);
  const ausText = { handlung: bekannt(e.gelesen.handlung), handlung2: bekannt(e.gelesen.handlung) && bekannt(e.gelesen.handlung2) };
  const bevorzugt =
    leer(e.gesetzt?.handlung) && leer(e.gesetzt?.bevorzugt) ? bevorzugtNachHandlung(store, bekannt(felder.handlung) ? { handlung: bekannt(felder.handlung) } : ausText) : [];
  return {
    ...(zielart ? { zielart } : {}),
    ...(bevorzugt.length ? { bevorzugt } : {}),
    ...(semanticScores ? { semanticScores } : {}),
    ...(Object.keys(felder).length ? { felder, treffer } : {}),
    ...(ausLeser.merkmalsverteilung ? { merkmalsverteilung: ausLeser.merkmalsverteilung } : {}),
    ...(ausLeser.lesung ? { lesung: ausLeser.lesung } : {}),
    engine
  };
}

/**
 * The request of a direct match (REST /api/match, MCP umfang "kandidaten", the translate route) with the text signals the
 * plan uses, so every way without a language model chooses the same chain and methods. Stated fields win, a stated chain
 * too. A request for one phase or without a text stays as it is.
 */
export async function anfrageMitSignalen(store: CatalogStore, roh: MatchRequest): Promise<MatchRequest> {
  const text = typeof roh.text === 'string' ? roh.text : '';
  if (!text.trim()) return roh;
  const anfrage = mitFachAufgeloest(store, roh);
  if (store.matcher.zuordnen(anfrage).modus !== 'ablauf') return roh;
  const gelesen = store.matcher.lesen(text).kriterien;
  const signale = await textsignale(store, {
    text,
    fachbereich: anfrage.fachbereich as string | undefined,
    stufe: (anfrage.bildungsstufe ?? gelesen.bildungsstufe) as string | undefined,
    gelesen,
    vorgegeben: !leer(anfrage.zielart) || !leer(anfrage.zieltyp),
    gesetzt: anfrage as unknown as Record<string, unknown>
  });
  return mitTextsignalen(anfrage, { text, ...signale }, gelesen);
}
