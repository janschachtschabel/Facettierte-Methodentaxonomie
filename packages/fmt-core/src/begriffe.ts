import type { FmtData, MatchFieldDef, Scheme, VocabValue } from './types.js';
import type { FmtMatcher } from './zuordnung.js';

/**
 * Term resolution (FMT 4.1): turns the words a client or a teacher uses into the codes of the request fields.
 * A KI client that talks to the MCP server knows "Klasse 7", "Beamer" or "Sekundarstufe I", not `sek1` or
 * `t-projektion`. Resolution compares a term with the code, label, alternative labels and matching URIs of the field's
 * vocabulary, and reads it with the same text rules as a free-text request (FmtMatcher.lesen), so a term means here what
 * it means in a request.
 */

export interface Begriff {
  begriff: string;
  /** Request field the term is meant for; without it every field is tried. */
  feld?: string;
}

export interface Kandidat {
  feld: string;
  wert: unknown;
  label?: string;
  definition?: string;
  /** How the term was matched: code, label, alternative label, URI of a matching concept, or the text rules. */
  weg: 'code' | 'bezeichnung' | 'alternativ' | 'uri' | 'text';
  /** The words that carried the match. */
  beleg: string;
}

export interface Aufloesung {
  begriff: string;
  feld?: string;
  /** eindeutig: one value per field; mehrdeutig: more than one value for a field; unbekannt: nothing matched. */
  status: 'eindeutig' | 'mehrdeutig' | 'unbekannt';
  kandidaten: Kandidat[];
  hinweis?: string;
}

const fold = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .trim();

const MATCH_KEYS = ['closeMatch', 'relatedMatch', 'broadMatch'] as const;
const alle = (s: Scheme): VocabValue[] => s.werte || (s.gruppen || []).flatMap((g) => g.werte);

/** Scheme whose values cover the field's codes most tightly (the field lists are built from the schemes). */
function schemaFuer(feld: MatchFieldDef, schemes: readonly Scheme[]): Map<string, VocabValue> | undefined {
  const codes = (feld.werte || []).map((w) => w.code);
  if (!codes.length) return undefined;
  let best: Map<string, VocabValue> | undefined;
  for (const s of schemes) {
    const m = new Map(alle(s).map((w) => [w.id, w]));
    if (codes.every((c) => m.has(c)) && (!best || m.size < best.size)) best = m;
  }
  return best;
}

export function createBegriffsaufloesung(data: Pick<FmtData, 'schemes'>, matcher: Pick<FmtMatcher, 'felder' | 'lesen'>) {
  const felder = matcher.felder();
  const nachName = new Map(felder.map((f) => [f.feld, f]));
  const codeFelder = felder.filter((f) => (f.typ === 'code' || f.typ === 'codes') && f.werte?.length);
  const werteVon = new Map(codeFelder.map((f) => [f.feld, schemaFuer(f, data.schemes)]));

  const beschreibe = (feld: string, wert: unknown): Pick<Kandidat, 'label' | 'definition'> => {
    if (typeof wert !== 'string') return {};
    const label = nachName.get(feld)?.werte?.find((w) => w.code === wert)?.label;
    const definition = werteVon.get(feld)?.get(wert)?.definition;
    return { ...(label ? { label } : {}), ...(definition ? { definition } : {}) };
  };

  /** Exact comparison with code, label, alternative labels and matching URIs. */
  const direkt = (begriff: string, feld: MatchFieldDef): Kandidat[] => {
    const f = fold(begriff);
    const out: Kandidat[] = [];
    for (const w of feld.werte || []) {
      const v = werteVon.get(feld.feld)?.get(w.code);
      const uris = v ? MATCH_KEYS.flatMap((k) => [v[k]].flat().filter((x): x is string => typeof x === 'string')) : [];
      const weg: Kandidat['weg'] | undefined =
        fold(w.code) === f
          ? 'code'
          : fold(w.label) === f
            ? 'bezeichnung'
            : (v?.alt || []).some((a) => fold(a) === f)
              ? 'alternativ'
              : uris.includes(begriff.trim())
                ? 'uri'
                : undefined;
      if (weg) out.push({ feld: feld.feld, wert: w.code, ...beschreibe(feld.feld, w.code), weg, beleg: begriff.trim() });
    }
    return out;
  };

  const aufloesen = ({ begriff, feld }: Begriff): Aufloesung => {
    const basis = { begriff, ...(feld ? { feld } : {}) };
    if (feld && !nachName.has(feld)) return { ...basis, status: 'unbekannt', kandidaten: [], hinweis: `Unbekanntes Feld „${feld}“.` };
    const ziel = feld ? [nachName.get(feld)!] : codeFelder;
    const kandidaten: Kandidat[] = ziel.flatMap((f) => direkt(begriff, f));
    for (const e of matcher.lesen(begriff).erkannt) {
      if (feld && e.feld !== feld) continue;
      if (kandidaten.some((k) => k.feld === e.feld && JSON.stringify(k.wert) === JSON.stringify(e.wert))) continue;
      kandidaten.push({ feld: e.feld, wert: e.wert, ...beschreibe(e.feld, e.wert), weg: 'text', beleg: e.beleg });
    }
    if (!kandidaten.length) return { ...basis, status: 'unbekannt', kandidaten };
    const jeFeld = new Map<string, Set<string>>();
    for (const k of kandidaten) jeFeld.set(k.feld, (jeFeld.get(k.feld) || new Set()).add(JSON.stringify(k.wert)));
    const mehrdeutig = [...jeFeld.values()].some((s) => s.size > 1);
    return { ...basis, status: mehrdeutig ? 'mehrdeutig' : 'eindeutig', kandidaten };
  };

  return {
    aufloesen: (begriffe: readonly Begriff[]): Aufloesung[] => begriffe.map(aufloesen),
    /**
     * Code for a value given as code, label, alternative label or URI of a matching concept; any other value is
     * returned unchanged so that the caller's own check reports it.
     */
    zuCode(feld: string, wert: unknown): unknown {
      const f = nachName.get(feld);
      if (!f || typeof wert !== 'string') return wert;
      const treffer = direkt(wert, f);
      return treffer.length === 1 ? treffer[0].wert : wert;
    }
  };
}

export type Begriffsaufloesung = ReturnType<typeof createBegriffsaufloesung>;
