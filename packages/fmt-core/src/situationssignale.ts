import type { Stundenwerte } from './elementgewichte.js';
import type { Scheme, SignalBedingung, Situationssignal } from './types.js';

/**
 * Situation signals (FMT 4.1): features of a request that the matcher reads from its text and fields, defined as data in
 * the scheme `situationssignal` of data/vocab.json. Until FMT 4.0 E8 they were regular expressions inside zuordnung.ts.
 * Methods refer to them through `anlass` (needs the signal) and `anlassUnpassend` (avoids it); exposition, kanal and
 * geraetearbeit values name the signals that block them (`gesperrtBei`).
 */

/** What a signal is evaluated against: one request at one chain step. */
export interface SignalKontext {
  /** Folded request text (lower case, no umlauts, ß as ss). */
  text: string;
  /** Request fields as given or read from the text. */
  felder: Readonly<Record<string, unknown>>;
  /** Subject area of the lesson ('' when unknown). */
  bereich: string;
  /** The chain contains a check step. */
  kettePruefung: boolean;
  /** The request asks for no equipment at all. */
  technikNichtGefragt: boolean;
  /** Knowledge types of the chain step being filled. */
  schrittWissensart: readonly string[];
  /** Lesson features, stated or read; without them only the other conditions count. */
  stunde?: Stundenwerte;
}

/** Signals of one request at one step; evaluated lazily, each at most once. */
export interface Signale {
  gilt(id: string): boolean;
  /** Lowest school class a holding signal stands for, or undefined when no class is named. */
  readonly klasse: number | undefined;
}

interface Kompiliert {
  id: string;
  /** The signal's own parts: all must hold. */
  eigen: KompilierteBedingung;
  /** Alternatives (`oder`): when present, one of them must hold as well. */
  alternativen: KompilierteBedingung[];
  klasse?: number;
}
interface KompilierteBedingung {
  muster?: RegExp;
  nichtMuster?: RegExp;
  b: SignalBedingung;
}

/**
 * Folds a pattern the way the request text is folded (umlauts without dots, ß as ss), so a pattern written with umlauts
 * matches. Until FMT 4.1 such patterns never matched (`verhütung`, `kreissäge`, `hörgerät`). Case is left alone: the
 * patterns are compiled case-insensitively, and lower-casing would turn escapes such as \S into \s.
 */
export const faltMuster = (muster: string) => muster.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');

const kompiliere = (b: SignalBedingung): KompilierteBedingung => ({
  b,
  ...(b.muster ? { muster: new RegExp(faltMuster(b.muster), 'i') } : {}),
  ...(b.nichtMuster ? { nichtMuster: new RegExp(faltMuster(b.nichtMuster), 'i') } : {})
});

const feldGilt = (wert: unknown, soll: string | boolean | number) => (Array.isArray(wert) ? wert.includes(soll) : wert === soll);

/** Whether the values carry at least half of the feature's weight: always for a stated value, for a read one from 50 %. */
function merkmalGilt(werte: Record<string, number> | undefined, soll: readonly string[]): boolean {
  const summe = Object.values(werte ?? {}).reduce((s, g) => s + g, 0);
  return summe > 0 && soll.reduce((s, w) => s + (werte?.[w] ?? 0), 0) >= summe / 2;
}

/**
 * Compiles the scheme `situationssignal` once. Throws when a signal refers to an unknown signal, so a data error fails
 * at load time instead of silently never matching.
 */
export function compileSituationssignale(schemes: readonly Scheme[]): (k: SignalKontext) => Signale {
  const werte = (schemes.find((s) => s.id === 'situationssignal')?.werte || []) as Situationssignal[];
  const signale = new Map<string, Kompiliert>(
    werte.map((w) => [w.id, { id: w.id, eigen: kompiliere(w), alternativen: (w.oder || []).map(kompiliere), klasse: w.klasse }])
  );
  for (const w of werte) {
    for (const ref of [w, ...(w.oder || [])].flatMap((b) => [...(b.alle || []), ...(b.keins || [])])) {
      if (!signale.has(ref)) throw new Error(`Situationssignal „${w.id}“ verweist auf unbekanntes Signal „${ref}“.`);
    }
  }

  return (k) => {
    const memo = new Map<string, boolean>();
    const bedingungGilt = (c: KompilierteBedingung): boolean => {
      const b = c.b;
      if (c.muster && !c.muster.test(k.text)) return false;
      if (c.nichtMuster && c.nichtMuster.test(k.text)) return false;
      if (b.bereich && !b.bereich.includes(k.bereich)) return false;
      if (b.raum && !b.raum.includes(String(k.felder.raum ?? ''))) return false;
      if (b.stufe && !b.stufe.includes(String(k.felder.bildungsstufe ?? ''))) return false;
      if (b.feld && !Object.entries(b.feld).every(([f, soll]) => feldGilt(k.felder[f], soll))) return false;
      if (b.zustand === 'kettePruefung' && !k.kettePruefung) return false;
      if (b.zustand === 'technikNichtGefragt' && !k.technikNichtGefragt) return false;
      if (b.schrittWissensart && !k.schrittWissensart.includes(b.schrittWissensart)) return false;
      if (b.merkmale && !Object.entries(b.merkmale).every(([m, soll]) => merkmalGilt(k.stunde?.[m], soll))) return false;
      if (b.alle && !b.alle.every(gilt)) return false;
      if (b.keins && b.keins.some(gilt)) return false;
      return true;
    };
    const gilt = (id: string): boolean => {
      const bekannt = memo.get(id);
      if (bekannt !== undefined) return bekannt;
      const s = signale.get(id);
      if (!s) throw new Error(`Unbekanntes Situationssignal „${id}“.`);
      memo.set(id, false); // guards against cycles in the data
      const ergebnis = bedingungGilt(s.eigen) && (!s.alternativen.length || s.alternativen.some(bedingungGilt));
      memo.set(id, ergebnis);
      return ergebnis;
    };
    let klasse: number | undefined;
    let klasseGelesen = false;
    return {
      gilt,
      get klasse() {
        if (!klasseGelesen) {
          klasseGelesen = true;
          for (const s of signale.values()) if (s.klasse != null && gilt(s.id)) klasse = klasse == null ? s.klasse : Math.min(klasse, s.klasse);
        }
        return klasse;
      }
    };
  };
}
