/**
 * Merkmale der Elemente in der Wahl (evaluation/elementwahl/PLAN.md, 28.12.2026). Jedes Element hat in data/elementmerkmale.json
 * je Merkmal Werte, die zum Kern gehören, möglich sind (+) oder eher nicht passen (-). Passt ein Wert der Stunde zum Kern, zählt
 * das erste Gewicht des Merkmals ganz, zu „möglich“ halb; legt sich das Element anders fest oder schließt den Wert aus, zählt das
 * zweite. Die Gewichte (data/elementgewichte.json) gelten für alle Elemente einer Art gleich: So bekommt auch ein seltenes oder
 * neues Element einen Wert, und jeder Beitrag lässt sich nennen.
 */

export interface Elementgewichte {
  version: number;
  hinweis?: string;
  /** Je Art (methode) und Merkmal am Element: [Gewicht der Passung, Gewicht des Widerspruchs]. */
  arten: Record<string, Record<string, [number, number]>>;
}

/** Je Merkmal am Element die Werte der Stunde mit ihrem Gewicht (1 für eine Angabe, sonst die Wahrscheinlichkeit der Lesung). */
export type Stundenwerte = Record<string, Record<string, number>>;

/** Name eines Merkmals am Element, wenn es an der Stunde anders heißt, und abweichende Werte (wie evaluation/merkmale-elemente/nutzen.py). */
const NAME: Record<string, string> = { interaktion: 'wer-mit-wem', 'affektives-ziel': 'begleitziel', differenzierung: 'differenzierungsart' };
const WERT: Record<string, Record<string, string>> = {
  selbststaendigkeit: { mittel: 'geuebt', hoch: 'geuebt' },
  gruppenbildung: { 'leistung-tempo': 'nach-stand', interesse: 'nach-interesse' },
  differenzierungsart: { individuell: 'lernweg', keine: 'nichts' }
};
const OHNE = 'keine-angabe';

/**
 * Genannte Merkmale (Anfragefeld merkmale, Namen und Werte am Element oder an der Stunde) unter den Namen der Stunde, wie sie die
 * Ketten- und Ansatztabellen kennen. Steht ein Wert am Element für mehrere der Stunde („geuebt“ für „mittel“ und „hoch“), zählt
 * jeder anteilig.
 */
export function alsStundenmerkmale(merkmale: Record<string, unknown> | undefined): Stundenwerte {
  const out: Stundenwerte = {};
  const stunde = Object.fromEntries(Object.entries(NAME).map(([s, e]) => [e, s]));
  for (const [feld, wert] of Object.entries(merkmale ?? {})) {
    const name = stunde[feld] ?? feld;
    const amElement = NAME[name] ?? name;
    const werte = [wert].flat().filter((w): w is string => typeof w === 'string' && w !== '' && w !== OHNE);
    if (!werte.length) continue;
    const ziel: Record<string, number> = (out[name] = {});
    for (const w of werte) {
      const quellen = Object.entries(WERT[amElement] ?? {}).filter(([, e]) => e === w).map(([s]) => s);
      const alle = quellen.length ? quellen : [w];
      for (const q of alle) ziel[q] = (ziel[q] ?? 0) + 1 / alle.length / werte.length;
    }
  }
  return out;
}

/** Werte der Stunde aus Angaben (Text oder Liste je Feld) und gelesenen Verteilungen; eine Angabe geht der Lesung vor. */
export function stundenwerte(angaben: Record<string, unknown>, verteilung: Record<string, Record<string, number>> = {}): Stundenwerte {
  const out: Stundenwerte = {};
  const setze = (feld: string, werte: Record<string, number>) => {
    const name = NAME[feld] ?? feld;
    const z: Record<string, number> = {};
    for (const [w, g] of Object.entries(werte)) if (w && w !== OHNE && g > 0) z[WERT[name]?.[w] ?? w] = (z[WERT[name]?.[w] ?? w] ?? 0) + g;
    if (Object.keys(z).length) out[name] = z;
  };
  for (const [feld, v] of Object.entries(verteilung)) setze(feld, v);
  for (const [feld, v] of Object.entries(angaben)) {
    const liste = (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string' && x !== '');
    if (liste.length) setze(feld, Object.fromEntries(liste.map((w) => [w, 1])));
  }
  return out;
}

/** (Passung, Widerspruch) eines Merkmals; gelesene Werte zählen anteilig, zusammen höchstens ganz. */
function passung(werte: Record<string, number>, element: readonly string[]): [number, number] {
  const kern = new Set(element.filter((w) => w[0] !== '+' && w[0] !== '-'));
  const moeglich = new Set(element.filter((w) => w[0] === '+').map((w) => w.slice(1)));
  const gegen = new Set(element.filter((w) => w[0] === '-').map((w) => w.slice(1)));
  const teiler = Math.max(1, Object.values(werte).reduce((s, g) => s + g, 0));
  let p = 0;
  let w = 0;
  for (const [wert, g] of Object.entries(werte)) {
    if (kern.has(wert)) p += g;
    else if (moeglich.has(wert)) p += 0.5 * g;
    else if (kern.size || gegen.has(wert)) w += g;
  }
  return [p / teiler, w / teiler];
}

export interface ElementGrund {
  merkmal: string;
  /** Wert der Stunde mit dem größten Anteil. */
  wert: string;
  beitrag: number;
}

function beitraege(gewichte: Record<string, [number, number]>, profil: Record<string, readonly string[]> | undefined, stunde: Stundenwerte): ElementGrund[] {
  if (!profil) return [];
  const out: ElementGrund[] = [];
  for (const [merkmal, [gp, gw]] of Object.entries(gewichte)) {
    const am = profil[merkmal];
    const werte = stunde[merkmal];
    if (!am?.length || !werte) continue;
    const [p, w] = passung(werte, am);
    const wert = Object.entries(werte).sort((a, b) => b[1] - a[1])[0][0];
    out.push({ merkmal, wert, beitrag: gp * p + gw * w });
  }
  return out;
}

/** Beitrag der Elementmerkmale zum Wert eines Elements; 0 ohne Profil. */
export function elementteil(gewichte: Record<string, [number, number]>, profil: Record<string, readonly string[]> | undefined, stunde: Stundenwerte): number {
  return beitraege(gewichte, profil, stunde).reduce((s, x) => s + x.beitrag, 0);
}

/** Bis zu `n` Merkmale, deren Passung am meisten für das Element spricht. */
export function elementGruende(
  gewichte: Record<string, [number, number]>,
  profil: Record<string, readonly string[]> | undefined,
  stunde: Stundenwerte,
  n = 3
): ElementGrund[] {
  return beitraege(gewichte, profil, stunde)
    .filter((x) => x.beitrag > 0)
    .sort((a, b) => b.beitrag - a.beitrag)
    .slice(0, n);
}

/** Was die Wahl zur Laufzeit braucht: Gewichte der Methoden, deren Profile in diesen Merkmalen und alle Merkmale mit ihren Werten. */
export interface Elementwahl {
  gewichte: Record<string, [number, number]>;
  /** Kennung der Methode → Merkmal → Werte (Kern ohne Zeichen, + möglich, - eher nicht); nur Merkmale mit Gewicht. */
  profile: Record<string, Record<string, string[]>>;
  /** Merkmal am Element → Name und Werte mit Bezeichnung (Anfragefeld merkmale, Gründe). */
  merkmale: Record<string, { name: string; werte: Record<string, string> }>;
  /** Dasselbe für die didaktischen Ansätze (Kennung ohne „approach.“), wenn data/elementgewichte.json sie gewichtet. */
  ansatz?: { gewichte: Record<string, [number, number]>; profile: Record<string, Record<string, string[]>> };
  /**
   * Die Hilfen (Maßnahmen der Binnendifferenzierung) mit allen ihren Merkmalen. Ohne Daten, an denen sich Gewichte lernen ließen, zählt jedes
   * Merkmal gleich: +1 für Passung, −1 für Widerspruch (Setzung, evaluation/merkmale-texte/HILFEN.md).
   */
  hilfe?: { gewichte: Record<string, [number, number]>; profile: Record<string, Record<string, string[]>> };
  /** Dasselbe für die Ketten (Kennung der Kette), wenn data/elementgewichte.json sie gewichtet. */
  kette?: { gewichte: Record<string, [number, number]>; profile: Record<string, Record<string, string[]>> };
}

interface ElementmerkmaleRoh {
  merkmale: Array<{ id: string; name: string; werte: Record<string, string> }>;
  elemente: Record<string, Record<string, string[]>>;
}

/** Gebaut aus data/elementmerkmale.json und data/elementgewichte.json (Katalogbündel, load-data). */
export function elementwahlAus(daten: ElementmerkmaleRoh, gewichte: Elementgewichte): Elementwahl {
  const teil = (art: string) => {
    const g = gewichte.arten[art] ?? {};
    const profile: Elementwahl['profile'] = {};
    for (const [id, angaben] of Object.entries(daten.elemente)) {
      if (!id.startsWith(`${art}:`)) continue;
      const p = Object.fromEntries(Object.entries(angaben).filter(([m, w]) => Object.hasOwn(g, m) && w.length));
      if (Object.keys(p).length) profile[id.slice(art.length + 1)] = p;
    }
    return { gewichte: g, profile };
  };
  const merkmale = Object.fromEntries(daten.merkmale.map((m) => [m.id, { name: m.name, werte: m.werte }]));
  return {
    ...teil('methode'),
    merkmale,
    ...(gewichte.arten.ansatz ? { ansatz: teil('ansatz') } : {}),
    ...(gewichte.arten.kette ? { kette: teil('kette') } : {}),
    hilfe: hilfen(daten)
  };
}

function hilfen(daten: ElementmerkmaleRoh): NonNullable<Elementwahl['hilfe']> {
  const profile: Record<string, Record<string, string[]>> = {};
  const gewichte: Record<string, [number, number]> = {};
  for (const [id, angaben] of Object.entries(daten.elemente)) {
    if (!id.startsWith('hilfe:')) continue;
    const p = Object.fromEntries(Object.entries(angaben).filter(([, w]) => w.length));
    for (const m of Object.keys(p)) gewichte[m] = [1, -1];
    if (Object.keys(p).length) profile[id.slice('hilfe:'.length)] = p;
  }
  return { gewichte, profile };
}

/** Passung einer Hilfe (Kennung der Maßnahme) zu den Merkmalen der Stunde; 0 ohne Profil. */
export function hilfePassung(e: Elementwahl | undefined, stunde: Stundenwerte): (id: string) => number {
  const h = e?.hilfe;
  return (id) => (h ? elementteil(h.gewichte, h.profile[id], stunde) : 0);
}

/** Name eines Merkmals am Element zu einem Namen an der Stunde (oder er selbst). */
export const merkmalAmElement = (feld: string) => NAME[feld] ?? feld;
/** Wert eines Merkmals der Stunde, wie er am Element heißt. */
export const wertAmElement = (feld: string, wert: string) => WERT[merkmalAmElement(feld)]?.[wert] ?? wert;

/** Fehlertext für das Anfragefeld merkmale ({Merkmal: Wert oder Werte}) oder null. */
export function merkmaleFehler(e: Elementwahl, wert: unknown): string | null {
  if (!wert || typeof wert !== 'object' || Array.isArray(wert)) return 'Feld „merkmale“: erwartet wird ein Objekt {Merkmal: Wert oder Liste von Werten}.';
  for (const [feld, v] of Object.entries(wert)) {
    const name = merkmalAmElement(feld);
    const m = e.merkmale[name];
    if (!m) return `Feld „merkmale“: unbekanntes Merkmal „${feld}“. Die Liste nennt GET /api/elementmerkmale oder describe_vocabulary.`;
    const liste = Array.isArray(v) ? v : [v];
    for (const w of liste) {
      if (typeof w !== 'string') return `Feld „merkmale.${feld}“: erwartet wird ein Wert oder eine Liste von Werten.`;
      if (w !== OHNE && !Object.hasOwn(m.werte, WERT[name]?.[w] ?? w))
        return `Feld „merkmale.${feld}“: unbekannter Wert „${w}“. Erlaubt: ${Object.keys(m.werte).join(', ')}.`;
    }
  }
  return null;
}
