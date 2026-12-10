/**
 * Trifft die Suche einen Eintrag? Jedes Wort der Suche muss in einem der Texte vorkommen (ohne Groß- und
 * Kleinschreibung); eine leere Suche trifft alles.
 */
export function trifftSuche(suche: string, ...texte: Array<string | null | undefined>): boolean {
  const woerter = suche.toLocaleLowerCase('de').split(/\s+/).filter(Boolean);
  if (!woerter.length) return true;
  const heu = texte.filter(Boolean).join(' ').toLocaleLowerCase('de');
  return woerter.every((w) => heu.includes(w));
}
