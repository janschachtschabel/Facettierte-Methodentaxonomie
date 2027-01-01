import { istHilfe } from './eintragsart.js';
import type { FmtData } from './types.js';
import { foldDe } from './semantic.js';

export interface MethodMention {
  kennung: string;
  /** Folded alias that matched, e.g. "experiment". */
  alias: string;
  /** The match is the method's own main name, not a synonym. */
  main: boolean;
  /** The entry is a help (eintragsart 'hilfe'): it supports learners inside a method and is never a phase. */
  hilfe?: true;
}

export interface FmtMentionDetector {
  detect(text: string): MethodMention[];
}

interface AliasEntry {
  kennung: string;
  words: string[];
  /** The alias is the method's own main name (wins over a synonym of another method). */
  main: boolean;
}

const MIN_SINGLE = 6; // single-word aliases shorter than this are everyday words ("Quiz", "Test")
const MIN_COMPOUND_TAIL = 9; // "experiment" may end a compound ("Schülerexperimente"); short aliases may not
const GENERIC_TAIL = new Set(['methode', 'diskussion', 'technik', 'runde', 'verfahren', 'activity', 'modell', 'prinzip']);
// Everyday words that are a synonym of one specific method in the catalogue but usually mean something broader.
const AMBIGUOUS = new Set(['vortrag', 'diskussion', 'ubung', 'projekt', 'prasentation', 'feedback', 'gesprach', 'vorlesen', 'spielform', 'gruppenarbeit', 'partnerarbeit', 'einzelarbeit', 'kontroverse']);
/**
 * Names of watching a film that also name making one: „Die Lernenden erstellen ein Erklärvideo“ is a product, not the method
 * Erklärvideo. A verb of making within three words before or after the name rules the mention out.
 */
const SELBST_GEMACHT = new Set(['erklarvideo', 'erklarfilm', 'lernvideo']);
const HERSTELLEN = /^(?:erstell|dreh|produzier|gestalt|entwerf|entwirf|entwickel|aufnehm|herstell|filmen|schneid|selbst|eigene)/;
const INFLECTION = /^(?:e|en|er|es|s|n|ern|ens)?$/;
// Leading adjectives that teachers usually leave out („Offenes Stationenlernen“ is called „Stationenlernen“).
const LEADING_ADJECTIVE = /^(?:offen|strukturiert|klassisch|geleitet|frei|digital|kollaborativ|kooperativ|gemeinsam|dialogisch|kreativ)(?:e|er|es|en)?$/;

const tokens = (s: string) =>
  foldDe(s)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

/** Detects catalogue methods a teacher names in free text, by main name or synonym. */
export function createMentionDetector(data: FmtData): FmtMentionDetector {
  const byAlias = new Map<string, AliasEntry[]>();
  const hilfen = new Set(data.bausteine.filter(istHilfe).map((b) => b.kennung));
  const add = (kennung: string, raw: string, main: boolean) => {
    const words = tokens(raw);
    if (!words.length) return;
    if (words.length === 1 && words[0].length < MIN_SINGLE) return;
    if (words.length === 1 && !main && AMBIGUOUS.has(words[0])) return;
    const key = words.join(' ');
    const list = byAlias.get(key) || [];
    if (!list.some((e) => e.kennung === kennung)) list.push({ kennung, words, main });
    byAlias.set(key, list);
    // "Fishbowl-Diskussion" and "Placemat-Methode" are usually just called "Fishbowl" and "Placemat".
    if (words.length > 1 && GENERIC_TAIL.has(words[words.length - 1])) add(kennung, words.slice(0, -1).join(' '), main);
  };
  for (const b of data.bausteine) {
    const paren = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(b.name);
    const main = paren ? paren[1] : b.name;
    add(b.kennung, main, true);
    // The core of a two-word name after a leading adjective, as a synonym; only long cores (compounds), so that
    // „Kooperatives Lernen“ or „Freier Abruf“ do not turn the everyday words „Lernen“ or „Abruf“ into a mention.
    const mainWords = tokens(main);
    if (mainWords.length === 2 && LEADING_ADJECTIVE.test(mainWords[0]) && mainWords[1].length >= MIN_COMPOUND_TAIL) add(b.kennung, mainWords[1], false);
    // "Vokabeltest / Schriftliche Kurzkontrolle" is called by either part (as a synonym: a part may be an everyday word).
    if (main.includes(' / ')) main.split(' / ').forEach((part) => add(b.kennung, part, false));
    if (paren) add(b.kennung, paren[2], false);
    for (const alt of b.alternativname || []) add(b.kennung, alt, false);
  }
  // An alias shared by several methods is only usable when exactly one of them carries it as main name.
  const aliases: AliasEntry[] = [];
  for (const list of byAlias.values()) {
    const mains = list.filter((e) => e.main);
    if (list.length === 1) aliases.push(list[0]);
    else if (mains.length === 1) aliases.push(mains[0]);
  }
  // Longer aliases first, so "Demonstrationsexperiment" is consumed before "Experiment" can match its tail.
  aliases.sort((a, b) => b.words.join(' ').length - a.words.join(' ').length);

  const matchesWord = (token: string, alias: string, allowTail: boolean): boolean => {
    if (token.startsWith(alias) && INFLECTION.test(token.slice(alias.length))) return true;
    if (!allowTail || alias.length < MIN_COMPOUND_TAIL) return false;
    const at = token.lastIndexOf(alias);
    return at > 0 && INFLECTION.test(token.slice(at + alias.length));
  };

  return {
    detect(text: string): MethodMention[] {
      const toks = tokens(text || '');
      const taken = new Array<boolean>(toks.length).fill(false);
      const found: Array<{ at: number; mention: MethodMention }> = [];
      for (const entry of aliases) {
        const n = entry.words.length;
        for (let i = 0; i + n <= toks.length; i++) {
          if (taken.slice(i, i + n).some(Boolean)) continue;
          const hit = entry.words.every((w, j) =>
            j === n - 1 ? matchesWord(toks[i + j], w, n === 1) : toks[i + j] === w
          );
          if (!hit) continue;
          if (n === 1 && SELBST_GEMACHT.has(entry.words[0]) && toks.slice(Math.max(0, i - 3), i + 4).some((w) => HERSTELLEN.test(w))) continue;
          for (let j = 0; j < n; j++) taken[i + j] = true;
          if (!found.some((f) => f.mention.kennung === entry.kennung)) {
            const mention: MethodMention = { kennung: entry.kennung, alias: entry.words.join(' '), main: entry.main };
            if (hilfen.has(entry.kennung)) mention.hilfe = true;
            found.push({ at: i, mention });
          }
        }
      }
      return found.sort((a, b) => a.at - b.at).map((f) => f.mention);
    }
  };
}

/**
 * Ähnliche Ausdrücke (Jan, 1.1.2027): Sie sprechen für eine Methode, nennen sie aber nicht. Anders als ein Name sind sie kein
 * fester Wunsch, sondern nur ein Zuschlag auf den Wert der Methode (schrittwahl.hinweisGewicht). Ein Ausdruck ist eine Folge von
 * Wortanfängen (gefaltet, ohne Umlautpunkte) mit höchstens zwei Wörtern dazwischen; „*“ am Anfang findet auch das Ende einer
 * Zusammensetzung. Quelle: Lückenanalyse an WLO-Trainingsbeiträgen (evaluation/methodenwahl/schrittwahl/luecken/ausdruecke.json).
 * Nicht aufgenommen, weil die Methode mit dem Ausdruck nicht häufiger verwendet wird (…/hinweis/hinweise-zaehlung.json):
 * Parcours, Dokumentarfilm, Hypothese, Werturteil, „diskutieren im Plenum“.
 */
export const METHODENHINWEISE: Readonly<Record<string, readonly string[]>> = {
  'bestimmungsuebung': ['arten bestimm', 'bestimmungsschlussel'],
  'digitale-messwerterfassung': ['*sensor'],
  'experiment': ['*versuch durchfuhr', '*versuch aufbau'],
  'karikatur-bildanalyse': ['karikatur'],
  'klanggeschichte': ['vertonen'],
  'klassendiskussion': ['plenum diskut', 'klass diskut'],
  'kriterienurteil': ['begrundet urteil', 'sachurteil'],
  'lehrfilm-rezeption': ['filmausschnitt'],
  'lernplakat': ['poster', 'plakat'],
  'lernpodcast-hoeren': ['podcast'],
  'messreihe-auswertung': ['messung', 'messwert', 'mess berechn'],
  'modellexperiment': ['modellversuch', 'versuch modell'],
  'planspiel-simulation-computer': ['*simulation'],
  'schnitzeljagd': ['*rallye', 'escape'],
  'serious-game': ['computerspiel', 'browser lernspiel'],
  'standbild': ['eingefroren bild'],
  'vermutungen-sammeln': ['vermutung'],
  'versuchsprotokoll': ['protokollier']
};
/** Wörter zwischen zwei Wortanfängen eines Ausdrucks. */
const HINWEIS_LUECKE = 2;

export interface FmtHintDetector {
  /** Kennung der Methode → gefundener Ausdruck, wie er im Text steht, je Methode der erste. */
  detect(text: string): Map<string, string>;
}

export function createHintDetector(data: FmtData): FmtHintDetector {
  const bekannt = new Set(data.bausteine.filter((b) => !istHilfe(b)).map((b) => b.kennung));
  const eintraege = Object.entries(METHODENHINWEISE)
    .filter(([kennung]) => bekannt.has(kennung))
    .map(([kennung, ausdruecke]) => ({ kennung, folgen: ausdruecke.map((x) => x.split(' ')) }));
  const trifft = (wort: string, anfang: string) => (anfang.startsWith('*') ? wort.includes(anfang.slice(1)) : wort.startsWith(anfang));
  return {
    detect(text) {
      const imText = (text || '').match(/[\p{L}\p{N}]+/gu) ?? [];
      const toks = imText.map((w) => foldDe(w));
      const gefunden = new Map<string, string>();
      const suche = (folge: string[]): string | null => {
        for (let i = 0; i < toks.length; i++) {
          if (!trifft(toks[i], folge[0])) continue;
          const woerter = [imText[i]];
          let at = i;
          for (const teil of folge.slice(1)) {
            const rel = toks.slice(at + 1, at + 2 + HINWEIS_LUECKE).findIndex((w) => trifft(w, teil));
            if (rel < 0) break;
            at += 1 + rel;
            woerter.push(imText[at]);
          }
          if (woerter.length === folge.length) return woerter.join(' ');
        }
        return null;
      };
      for (const { kennung, folgen } of eintraege)
        for (const folge of folgen) {
          const treffer = suche(folge);
          if (!treffer) continue;
          gefunden.set(kennung, treffer);
          break;
        }
      return gefunden;
    }
  };
}
