/**
 * Höchstens eine offene Rückfrage auf der Arbeitsfläche (Paket 7). Vorrang: die Lernhandlung (ohne sie prüft die
 * Methodensuche nichts), dann die nächste Rückfrage der Methodensuche (naechste_frage, wörtlich), dann die erste fehlende
 * Pflichtangabe des Vorschlags. Weitere Fragen erscheinen erst, wenn diese beantwortet ist.
 */

export type EineRueckfrage =
  | { art: 'handlung'; frage: string }
  | { art: 'suche'; merkmal: string; frage: string; haeltOffen?: number }
  | { art: 'pflicht'; feld: string; frage: string };

/** Die Teile des Suchzustands, die die Auswahl braucht. */
export type SucheKurz =
  | { art: 'aus' | 'leer' | 'laedt' | 'fehler' | 'eingabefehler' }
  | { art: 'rueckfrage'; frage: string; antwort?: { merkmal?: string } }
  | { art: 'liste'; antwort: { naechste_frage?: { merkmal: string; frage: string; haelt_offen?: number } | null } };

export function eineRueckfrage(opts: {
  /** Die 3.0-Daten sind geladen (sonst gibt es keine Lernhandlung zu fragen). */
  suchkern: boolean;
  handlung: string;
  /** Rückfrage nach der Lernhandlung, wörtlich aus ui_texte.rueckfragen.actions. */
  handlungsFrage: string;
  suche: SucheKurz;
  fehlt: Array<{ feld: string; label: string }>;
}): EineRueckfrage | null {
  if (opts.suchkern && !opts.handlung) return { art: 'handlung', frage: opts.handlungsFrage };
  const s = opts.suche;
  if (s.art === 'liste' && s.antwort.naechste_frage) {
    const nf = s.antwort.naechste_frage;
    return { art: 'suche', merkmal: nf.merkmal, frage: nf.frage, ...(nf.haelt_offen !== undefined ? { haeltOffen: nf.haelt_offen } : {}) };
  }
  if (s.art === 'rueckfrage') return { art: 'suche', merkmal: s.antwort?.merkmal ?? 'actions', frage: s.frage };
  const f = opts.fehlt[0];
  if (f) return { art: 'pflicht', feld: f.feld, frage: `Fehlt noch: ${f.label}` };
  return null;
}

/** Zusageklassen der geplanten Methoden: die häufigste wird einmal genannt, am Block stehen nur Abweichungen. */
export function klassenUebersicht(klassen: Array<string | undefined>): { haeufigste?: string; alleGleich: boolean; geprueft: number } {
  const da = klassen.filter((k): k is string => Boolean(k));
  if (!da.length) return { alleGleich: false, geprueft: 0 };
  const zahl = new Map<string, number>();
  for (const k of da) zahl.set(k, (zahl.get(k) ?? 0) + 1);
  const [haeufigste] = [...zahl.entries()].sort((a, b) => b[1] - a[1])[0];
  return { haeufigste, alleGleich: zahl.size === 1 && da.length === klassen.length, geprueft: da.length };
}

/** Die Teile einer Planantwort, aus denen das Angebot „Aus deinem Text übernehmen“ liest. */
export interface AusTextQuelle {
  kriterien?: Record<string, unknown>;
  pflichtangaben?: { fehlt: readonly string[]; angenommen: ReadonlyArray<{ feld: string }> };
}

/**
 * Zahlen, die der Text wirklich nennt: Klassengröße und Zeit aus den Kriterien der Planantwort, aber nur, wenn das Feld
 * weder unter pflichtangaben.fehlt noch unter pflichtangaben.angenommen steht (eine angenommene Zeit wie „Keine
 * Zeitangabe: eine Stunde von 45 Minuten angenommen“ ist keine Angabe aus dem Text).
 */
export function ausTextWerte(res: AusTextQuelle | null | undefined): { gruppe?: number; zeitMin?: number } {
  if (!res) return {};
  const offen = new Set([...(res.pflichtangaben?.fehlt ?? []), ...(res.pflichtangaben?.angenommen ?? []).map((a) => a.feld)]);
  const zahl = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : undefined);
  const gruppe = offen.has('anzahl') || offen.has('gruppe') ? undefined : zahl(res.kriterien?.gruppe);
  const zeitMin = offen.has('zeit') || offen.has('zeitMin') ? undefined : zahl(res.kriterien?.zeitMin);
  return { ...(gruppe ? { gruppe } : {}), ...(zeitMin ? { zeitMin } : {}) };
}

/** Rückfragen nach Teilnehmerzahl oder Zeit: nur dort steht das Angebot aus dem Text anstelle von „Jetzt angeben“. */
const ANGEBOT_MERKMALE = new Set(['participants', 'available_time_seconds', 'anzahl', 'zeit']);
export const angebotStattSprung = (merkmal: string) => ANGEBOT_MERKMALE.has(merkmal);
