import type { Baustein, FmtData, Funktionskette, KettenSchritt } from './types.js';
import { istMethode } from './eintragsart.js';

/** Old knowledge-type codes accepted in the request field zielart. */
export const ZIELART_ALIAS: Record<string, string> = { psychomotorik: 'bewegung', einstellungen: 'urteilen' };

/** Knowledge types as they stand in facet D1 (aufgabe). */
const WISSENSARTEN = ['fakten', 'konzepte', 'prozeduren', 'einstellungen', 'psychomotorik', 'metakognitiv'];

export function normZielart(code: string | undefined): string | undefined {
  if (code === undefined || code === null || code === '') return undefined;
  return ZIELART_ALIAS[code] ?? code;
}

/** Reading (Lesart) of the learning states per goal kind (FMT 2.0, table "Lesarten"); the vocab carries it as zielart[].lesart. */
export const LESART_JE_ZIELART: Record<string, 'wissen' | 'bewegung' | 'urteilen' | 'gestalten' | 'handlung'> = {
  fakten: 'wissen',
  konzepte: 'wissen',
  prozeduren: 'wissen',
  problemloesen: 'wissen',
  erfahrung: 'wissen',
  simulation: 'wissen',
  rezeption: 'wissen',
  bewegung: 'bewegung',
  kondition: 'bewegung',
  handlung: 'handlung',
  urteilen: 'urteilen',
  gestalten: 'gestalten'
};

/**
 * A learning state in the words of the goal kind (vocab lernzustand[].lesart). Without a goal kind, or where the
 * table has a dash, the state's label applies; an unknown state stays its code. Old knowledge-type codes go via the alias.
 */
export function lesart(data: Pick<FmtData, 'schemes'>, zustand: string, zielart?: string): string {
  const werte = data.schemes.find((s) => s.id === 'lernzustand')?.werte || [];
  const w = werte.find((x) => x.id === zustand);
  if (!w) return zustand;
  const art = normZielart(zielart);
  if (!art) return w.label;
  const ziel = data.schemes.find((s) => s.id === 'zielart')?.werte?.find((x) => x.id === art);
  const schluessel = (typeof ziel?.lesart === 'string' ? ziel.lesart : undefined) ?? LESART_JE_ZIELART[art];
  const texte = typeof w.lesart === 'object' && w.lesart ? w.lesart : {};
  return (schluessel && texte[schluessel]) || w.label;
}

export interface Kettenwahl {
  kette: Funktionskette;
  grund: 'zieltyp' | 'zielart' | 'ansatz' | 'angenommen' | 'modell' | 'werte';
}

/** Chain choice by goal type, goal kind and wished approach; null when none fits (caller assumes konzepte). */
export function waehleKette(
  ketten: Funktionskette[],
  a: { zieltyp?: string; zielart?: string; ansatz?: string[] }
): Kettenwahl | null {
  if (a.zieltyp) {
    const k = ketten.find((x) => x.id === a.zieltyp);
    if (k) return { kette: k, grund: 'zieltyp' };
  }
  const ansatz = a.ansatz || [];
  const art = normZielart(a.zielart);
  if (art) {
    const passend = ketten.filter((k) => (k.zielart || []).includes(art));
    if (passend.length) {
      const mitAnsatz = passend.find((k) => (k.ansatz || []).some((x) => ansatz.includes(x)));
      if (mitAnsatz) return { kette: mitAnsatz, grund: 'ansatz' };
      return { kette: passend.find((k) => !(k.ansatz || []).length) || passend[0], grund: 'zielart' };
    }
    return null;
  }
  const mitAnsatz = ketten.find((k) => (k.ansatz || []).some((x) => ansatz.includes(x)));
  return mitAnsatz ? { kette: mitAnsatz, grund: 'ansatz' } : null;
}

/** Sequence models with a name of their own: a text that names one asks for it. */
const BENANNTE_ABLAEUFE: Record<string, RegExp> = {
  'fuenf-e': /(?<![\p{L}\d])5\s?-?\s?E(?![\p{L}\d])/iu,
  'pbl-siebensprung': /(?<!\p{L})(?:PBL|Siebensprung)(?!\p{L})/iu,
  'direkte-instruktion': /(?<!\p{L})(?:direkte[rn]?\s+Instruktion|Explicit\s+Teaching|Rosenshine)(?!\p{L})/iu,
  'vollstaendige-handlung': /(?<!\p{L})vollständigen?\s+Handlung(?!\p{L})/iu,
  'design-zyklus': /(?<!\p{L})Design-?\s?zyklus(?!\p{L})/iu,
  'flipped-qa': /(?<!\p{L})(?:Flipped|Inverted)\s+Classroom(?!\p{L})/iu,
  aufgabenbasiert: /(?<!\p{L})(?:aufgabenbasierte[srn]?\s+Sprachenlernen|task-?\s?based)(?!\p{L})/iu
};

/**
 * Whether the text itself asks for this chain: by the name of its model (5E, Siebensprung …), or by its label next to
 * "Ablauf" or "Kette". A topic or a learning action that merely resembles the chain is no such wish.
 */
export function nenntAblauf(text: string, kette: Pick<Funktionskette, 'id' | 'label'>): boolean {
  if (BENANNTE_ABLAEUFE[kette.id]?.test(text)) return true;
  const name = kette.label.split(/\s*[(/:]/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:ablauf|kette)[\\s:„“"«»‚'-]*${name}(?!\\p{L})|(?<!\\p{L})${name}[\\s“"»'-]*(?:ablauf|kette)(?!\\p{L})`, 'iu').test(text);
}

/** The knowledge types (D1) a method carries. */
export function wissensartenVon(b: Pick<Baustein, 'aufgabe'>): string[] {
  return (b.aufgabe || []).filter((x) => WISSENSARTEN.includes(x));
}

/**
 * Whether the method delivers its learning state for a knowledge type the chain step asks for. A step whose
 * learning function is metacognition also takes methods on metacognitive knowledge: thinking about one's learning is its point,
 * whatever the lesson was about (2027-01-02; `reflexion` false restores the rule before).
 */
export function traegtWissensart(
  b: Pick<Baustein, 'aufgabe'>,
  schritt: Pick<KettenSchritt, 'rolle' | 'wissensart'> & Partial<Pick<KettenSchritt, 'funktion'>>,
  reflexion = true
): boolean {
  if (schritt.rolle === 'rand' || !schritt.wissensart?.length) return true;
  const eigene = wissensartenVon(b);
  if (reflexion && schritt.funktion?.includes('metakognition') && eigene.includes('metakognitiv')) return true;
  return schritt.wissensart.some((w) => eigene.includes(w));
}

export interface KettenEinordnung {
  kette: string;
  label: string;
  schritt: string;
  schrittLabel: string;
}

/**
 * Chain steps a method can fill: the step asks for one of its learning functions and the method carries the knowledge
 * type the step binds (edge steps do not bind). A help fills no step.
 */
export function einordnungInKetten(
  b: Pick<Baustein, 'aufgabe' | 'lernfunktion' | 'eintragsart'>,
  ketten: Funktionskette[]
): KettenEinordnung[] {
  if (!istMethode(b)) return [];
  return ketten.flatMap((k) =>
    k.schritte
      .filter((st) => st.funktion.some((f) => (b.lernfunktion || []).includes(f)) && traegtWissensart(b, st))
      .map((st) => ({ kette: k.id, label: k.label, schritt: st.id, schrittLabel: st.label }))
  );
}

export type Nachweisform = 'schriftlich' | 'muendlich' | 'praktisch' | 'produkt';

/** Forms of proof a method yields (a setting, reported in the rule-hit report). */
export function nachweisformen(b: Baustein): Nachweisform[] {
  const out: Nachweisform[] = [];
  // Enactive counts as practical only when the method trains movement or procedures (Tor D2): voting cards are no practice.
  if ((b.repraesentation || []).includes('enaktiv') && wissensartenVon(b).some((x) => x === 'psychomotorik' || x === 'prozeduren')) out.push('praktisch');
  if ((b.schriftbedarf || []).includes('schreibt')) out.push('schriftlich');
  const reichweite = Number(/\d+/.exec(b.reichweite || '')?.[0] || 0);
  if ((b.engagement || []).includes('konstruktiv') && reichweite >= 2) out.push('produkt');
  if (!out.includes('praktisch') && !out.includes('schriftlich') && !out.includes('produkt')) {
    const inter = b.interaktion || [];
    if (inter.length && !(inter.length === 1 && inter[0] === 'einzel')) out.push('muendlich');
  }
  return out;
}

/** Movement and training chains (a goal kind of the psychomotor knowledge type). */
export function bewegungsKette(k: Pick<Funktionskette, 'zielart'>): boolean {
  return (k.zielart || []).some((z) => z === 'bewegung' || z === 'kondition');
}


/** Interaction forms in which learners use language with others (signal of the accompanying goal sprache). */
const SPRACHHANDLUNG = ['partner', 'kleingruppe-kooperativ', 'plenum-lernendengeleitet'];

/**
 * Whether the method carries an accompanying goal (FMT 2.0, Paket D): sozial by cooperative small groups (C1) or a
 * focus on others (A3), selbstregulation by the metacognitive knowledge type (D1) or function (A1), sprache by reading
 * or writing, or by talking with others (C1). An unknown goal is never carried.
 */
export function traegtBegleitziel(
  b: Pick<Baustein, 'interaktion' | 'weltbezug' | 'aufgabe' | 'lernfunktion' | 'schriftbedarf'>,
  ziel: string
): boolean {
  const inter = b.interaktion || [];
  if (ziel === 'sozial') return inter.includes('kleingruppe-kooperativ') || (b.weltbezug || []).includes('andere');
  if (ziel === 'selbstregulation') return (b.aufgabe || []).includes('metakognitiv') || (b.lernfunktion || []).includes('metakognition');
  if (ziel === 'sprache') return (b.schriftbedarf || []).length > 0 || inter.some((x) => SPRACHHANDLUNG.includes(x));
  return false;
}

/**
 * Goal kind (and approach) a learning action of FMT 3.0 (F03, vocabulary actions) stands for (Szenariotest Runde 2,
 * Vorschlag 1). Used when the request states a learning action but no goal kind: the action then chooses the chain.
 * Explaining, reading and taking in a presentation build understanding (konzepte, named as the reason; Lesetest
 * 2026-12-04). Actions without an entry fit any chain: ask, give_feedback and monitor_adjust accompany other work; justify means a proof in mathematics or an expert opinion in law as much as a
 * judgement in ethics.
 */
export const ZIELART_NACH_HANDLUNG: Record<string, { zielart: string; ansatz?: string[]; label: string }> = {
  'act.execute_procedure': { zielart: 'prozeduren', ansatz: ['uebung'], label: 'Verfahren ausführen' },
  'act.perform_movement': { zielart: 'bewegung', label: 'Bewegung ausführen' },
  'act.communicate': { zielart: 'prozeduren', label: 'Sich sprachlich verständigen' },
  'act.recall': { zielart: 'fakten', label: 'Abrufen' },
  'act.investigate': { zielart: 'konzepte', ansatz: ['forschend'], label: 'Untersuchung durchführen' },
  'act.observe': { zielart: 'konzepte', ansatz: ['forschend'], label: 'Beobachten' },
  'act.explore': { zielart: 'konzepte', ansatz: ['forschend'], label: 'Offen erkunden' },
  'act.describe': { zielart: 'konzepte', label: 'Beschreiben' },
  'act.predict': { zielart: 'konzepte', label: 'Vermuten oder vorhersagen' },
  'act.compare': { zielart: 'konzepte', label: 'Vergleichen' },
  'act.analyse': { zielart: 'konzepte', label: 'Analysieren' },
  'act.explain': { zielart: 'konzepte', label: 'Erklären' },
  'act.read': { zielart: 'konzepte', label: 'Lesend erschließen' },
  'act.listen_watch': { zielart: 'konzepte', label: 'Eine Darbietung aufnehmen' },
  'act.judge': { zielart: 'urteilen', label: 'Beurteilen' },
  'act.negotiate': { zielart: 'urteilen', label: 'Aushandeln' },
  'act.create': { zielart: 'gestalten', label: 'Ergebnis gestalten oder herstellen' },
  'act.perform_artistic': { zielart: 'gestalten', label: 'Künstlerisch ausführen' },
  'act.present': { zielart: 'gestalten', label: 'Präsentieren' },
  'act.plan': { zielart: 'gestalten', ansatz: ['offen'], label: 'Planen' }
};

/** Labels of the actions without a goal kind (data/fmt4/vokabulare/actions.json). */
const HANDLUNG_OHNE_ZIELART: Record<string, string> = {
  'act.justify': 'Begründen',
  'act.monitor_adjust': 'Eigenes Vorgehen prüfen und anpassen',
  'act.give_feedback': 'Rückmeldung geben',
  'act.ask': 'Fragen stellen'
};

/** German name of a learning action. */
export const handlungName = (code: string): string => ZIELART_NACH_HANDLUNG[code]?.label ?? HANDLUNG_OHNE_ZIELART[code] ?? code;
