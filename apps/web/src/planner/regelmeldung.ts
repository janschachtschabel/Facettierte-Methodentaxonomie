import { grundlageKlartext, regelName, type Baustein, type Passungsregel, type Regelmeldung } from '@fmt/core';

// Rule names and the basis in plain German come from the core (single source for the app and the server's draft).
export { grundlageKlartext, regelName } from '@fmt/core';

/** Small line under a rule message: "Regel: … · Grundlage: belegt (Quelle)" or "… · Grundlage: Setzung". */
export function regelZeile(m: Regelmeldung, regeln: Passungsregel[] = []): string {
  return `Regel: ${regelName(m.regel, regeln)} · Grundlage: ${grundlageKlartext(m)}`;
}

/**
 * Rule messages for the methods in the arrangement (in arrangement order).
 * A message about one method stays while that method is in the arrangement. A message about several methods
 * (bausteine, e.g. the safety note) stays while any of them is there: it moves to the first one present and its text
 * is built anew from the rule with up to three of those methods, so it never names a method that is not in the plan
 * (and never reads "Unter den Vorschlägen …").
 */
export function meldungenImAblauf(meldungen: Regelmeldung[], imAblauf: Baustein[], regeln: Passungsregel[] = []): Regelmeldung[] {
  const da = new Set(imAblauf.map((b) => b.kennung));
  return meldungen.flatMap((m) => {
    if (m.bausteine?.length) {
      const vorhanden = imAblauf.filter((b) => m.bausteine!.includes(b.kennung));
      if (!vorhanden.length) return [];
      // All named methods still there: the message is current (the core built it for this flow, M7 names the source of danger).
      if (vorhanden.length === m.bausteine.length) return [{ ...m, baustein: vorhanden[0].kennung }];
      const vorlage = regeln.find((r) => r.id === m.regel)?.text;
      // Keep what the core said after each name (e.g. „mit Fachausstattung“, M7).
      const zusatz = (name: string) => {
        const i = m.text.indexOf(name);
        const rest = i < 0 ? '' : m.text.slice(i + name.length);
        const z = /^ (mit Fachausstattung|draußen|mit Bewegung|im Fachraum)\b/.exec(rest);
        return z ? ` ${z[1]}` : '';
      };
      const namen = vorhanden.slice(0, 3).map((b) => `${b.name}${zusatz(b.name)}`);
      const aufzaehlung = namen.length > 1 ? `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}` : namen[0];
      const text = vorlage && vorlage.includes('{methode}') ? vorlage.replace(/\{methode\}/g, aufzaehlung) : m.text;
      return [{ ...m, baustein: vorhanden[0].kennung, bausteine: vorhanden.map((b) => b.kennung), text }];
    }
    return !m.baustein || da.has(m.baustein) ? [m] : [];
  });
}
