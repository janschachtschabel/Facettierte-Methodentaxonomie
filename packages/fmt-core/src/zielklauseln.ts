/**
 * Goal clauses of a planning text: the parts that say what the learners are to learn (WLO-Realtest 2026-12-11).
 *
 * A goal kind read from the first matching word anywhere in the text let one word decide the whole lesson: "Mikroskopier-
 * material" in the equipment chose the movement chain, one "diskutieren" among four goals the judging chain. Here each
 * sentence or ";"-part outside the framing (equipment, materials, prior knowledge, group, notes) is one clause, and a
 * goal kind is what most clauses name.
 */

/** Parts that frame the lesson and name no goal ("Ausstattung: …", "Vorwissen: …"). */
const RAHMEN = /^\s*(?:ausstattung|material(?:ien)?|medien|raum|ort|vorwissen|vorkenntnisse|voraussetzung(?:en)?|lerngruppe|besonderheit(?:en)?|hinweis(?:e)?)\s*:/i;

/** The clauses of a text, framing parts left out; works on the original and on folded text alike. */
export function zielklauseln(text: string): string[] {
  const saetze = (text || '').split(/(?<=[.!?])\s+(?=\S)|\n+/);
  const out: string[] = [];
  for (const s of saetze) {
    if (RAHMEN.test(s)) continue;
    for (const teil of s.split(/;\s*/)) if (teil.trim()) out.push(teil.trim());
  }
  return out;
}

/**
 * The value most clauses name: each clause votes once, for the first rule (in rule order) that matches it.
 * Ties go to the rule that comes first. Returns null when no clause matches any rule.
 */
export function mehrheitDerKlauseln<T>(
  klauseln: string[],
  regeln: Array<[RegExp, T]>,
  schluessel: (wert: T) => string = (w) => String(w)
): { wert: T; stimmen: number; beleg: string } | null {
  const zaehler = new Map<string, { wert: T; stimmen: number; beleg: string; rang: number }>();
  for (const k of klauseln) {
    for (let i = 0; i < regeln.length; i++) {
      const m = regeln[i][0].exec(k);
      if (!m) continue;
      const key = schluessel(regeln[i][1]);
      const z = zaehler.get(key);
      if (z) {
        z.stimmen++;
        z.rang = Math.min(z.rang, i);
      } else zaehler.set(key, { wert: regeln[i][1], stimmen: 1, beleg: m[0].trim(), rang: i });
      break;
    }
  }
  let best: { wert: T; stimmen: number; beleg: string; rang: number } | null = null;
  for (const z of zaehler.values()) if (!best || z.stimmen > best.stimmen || (z.stimmen === best.stimmen && z.rang < best.rang)) best = z;
  return best ? { wert: best.wert, stimmen: best.stimmen, beleg: best.beleg } : null;
}
