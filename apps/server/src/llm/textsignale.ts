import type { CatalogStore } from '../catalog-store.js';

export interface TextsignalEingang {
  text: string;
  /** Subject area and stage as the request states or the text names them. */
  fachbereich?: string;
  stufe?: string;
  /** What the core read from the text (matcher.lesen). */
  gelesen: Record<string, unknown>;
  /** Zielart or zieltyp set by the caller (e.g. the user's LLM over MCP): then no rule and no own embedding runs. */
  vorgegeben?: boolean;
  /** Benchmark input: externally computed E5 scores (as in Test 300); the server's own E5 is then not asked. */
  e5Zielart?: Array<[string, number]>;
  e5Methods?: Record<string, number>;
}

export interface Textsignale {
  /** Learning-goal kind inferred from the text, when the text names none. */
  zielart?: string;
  /** Semantic method scores (0 … 0.45) for the ranking. */
  semanticScores?: Record<string, number>;
  /** What the hints come from. */
  engine: 'e5' | 'extern' | 'model2vec' | 'regeln';
}

/**
 * Signals from a free text beyond what the core reads: the learning-goal kind from verb rules, then from a
 * contextual embedding (E5, else Model2Vec), and method scores from E5. One place for the plan (REST, MCP) and the
 * Baukasten (POST /api/v1/textsignale), so both read a text the same way.
 */
export async function textsignale(store: CatalogStore, e: TextsignalEingang): Promise<Textsignale> {
  const t = e.text;
  if (!t.trim()) return { engine: 'regeln' };
  const extern = Boolean(e.e5Zielart?.length || (e.e5Methods && Object.keys(e.e5Methods).length));
  const e5 = !extern && !e.vorgegeben && store.e5 ? await store.e5.analyse(t) : null;
  const extZielart = e.e5Zielart ?? e5?.zielart;
  const extMethods = e.e5Methods ?? e5?.methods;
  const engine: Textsignale['engine'] = extern ? 'extern' : e5 ? 'e5' : store.model2vec ? 'model2vec' : 'regeln';
  let zielart: string | undefined;
  if (!e.vorgegeben && !e.gelesen.zielart && !e.gelesen.zieltyp) {
    const fb = e.fachbereich || (e.gelesen.fachbereich as string | undefined) || '';
    const isPhysContext = fb === 'sport' || /\b(?:sporthalle|hallenbad|schwimm|werkstatt|werkraum|lehrküche|küche|sägen|löten|bohren|feilen|schweißen|nähen|kochen|backen|balancieren|klettern|turnen)\b/i.test(t);
    let inferred: string | undefined;
    if (/\b(?:diskutier\w*|debattier\w*|argumentier\w*|dilemma\w*|stellung\s+bezieh\w*|pro\s+und\s+contra|kontrovers\w*|bewerten|beurteilen|streit\s+schlichten|ethisch\w*\s+(?:frage|konflikt|urteil))\b/i.test(t)) {
      inferred = 'urteilen';
    } else if (/\b(?:experiment\w*|versuch\w*\s+(?:durchführen|planen|bauen)|hypothese\w*|forschend\w*|forschungsfrage|phänomen\w*\s+untersuch\w*)\b/i.test(t) && !/\blaplace|zufallsversuch\b/i.test(t)) {
      inferred = 'problemloesen';
    } else if (/\b(?:kundengespräch|beratungsgespräch|verkaufsgespräch|bewerbungsgespräch|konfliktgespräch|aufklärungsgespräch|lernfeld|arbeitsauftrag|fallbearbeitung|fallbesprechung|rollenspiel|dialoge?\s+(?:üben|führen|spielen)|patienten\s+aufklären)\b/i.test(t)) {
      inferred = 'handlung';
    } else if (/\b(?:gestalten|basteln|malen|töpfern|drucken|farbmischen|komponier\w*|aufsatz\s+schreiben|geschichte\s+schreiben|gedicht\s+schreiben|plakat\s+erstellen|podcast|video\s+(?:drehen|erstellen|produzieren)|programmier\w*|scratch|app\s+entwickeln|entwerfen)\b/i.test(t)) {
      inferred = 'gestalten';
    } else if (/\b(?:vokabel\w*|wortschatz|fachbegriffe\s+(?:lernen|merken|wiederholen|abrufen)|auswendig|einprägen)\b/i.test(t)) {
      inferred = 'fakten';
    } else if (/\b(?:üben|einüben|trainier\w*|festigen|automatisier\w*|wiederholen\s+vor|rechenverfahren|schriftliche\s+(?:addition|subtraktion|multiplikation|division)|rechtschreibung|einmaleins|leseflüssigkeit)\b/i.test(t) && fb !== 'gesellschaft') {
      inferred = 'prozeduren';
    } else if (extZielart?.length) {
      const isHandlungContext = e.stufe === 'berufsbildung' || e.stufe === 'erwachsenenbildung' || fb === 'beruf-praxis' || fb === 'sprachen';
      const allowedByFb = (code: string): boolean => {
        if (!isPhysContext && (code === 'bewegung' || code === 'kondition')) return false;
        if (!isHandlungContext && code === 'handlung') return false;
        if (fb === 'gesellschaft' && (code === 'prozeduren' || code === 'fakten')) return false;
        if (fb === 'aesthetik' && (code === 'prozeduren' || code === 'fakten')) return false;
        if (fb === 'nawi-technik' && code === 'fakten') return false;
        return true;
      };
      const filtered = extZielart.filter(([code]) => allowedByFb(code));
      const top = filtered[0];
      const second = filtered[1];
      const needMargin = top?.[0] === 'fakten' ? 0.018 : 0.004;
      if (top && (!second || top[1] - second[1] >= needMargin)) {
        inferred = top[0];
      } else if (top?.[0] === 'fakten' && second && second[1] >= 0.815) {
        inferred = second[0];
      }
    } else if (store.model2vec) {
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
  return { ...(zielart ? { zielart } : {}), ...(semanticScores ? { semanticScores } : {}), engine };
}
