/**
 * Auszeichnung der Ablaufschritte (Literaturprüfung 11.12.2026, P10): kognitiver Aktivitätsmodus nach ICAP (Chi & Wylie
 * 2014) je Schritt, regelbasiert aus den Lernhandlungen (act.*) abgeleitet, nicht gepflegt. Der Modus eines Schritts ist
 * der höchste seiner Handlungen. Schritte der Organisation tragen keinen Modus. Wirkt nicht auf Suche und Planung.
 */
import type { Profil } from './typen.js';

export const ICAP_STUFEN = ['passiv', 'aktiv', 'konstruktiv', 'interaktiv'] as const;
export type IcapStufe = (typeof ICAP_STUFEN)[number];

/** Lernhandlung → ICAP-Modus. Interaktiv nur, wo die Handlung ein Gegenüber verlangt (aushandeln, Rückmeldung geben). */
export const HANDLUNG_ICAP: Record<string, IcapStufe> = {
  'act.listen_watch': 'passiv',
  'act.read': 'passiv',
  'act.observe': 'passiv',
  'act.recall': 'aktiv',
  'act.execute_procedure': 'aktiv',
  'act.describe': 'aktiv',
  'act.predict': 'konstruktiv',
  'act.present': 'aktiv',
  'act.monitor_adjust': 'aktiv',
  'act.perform_movement': 'aktiv',
  'act.perform_artistic': 'aktiv',
  'act.communicate': 'interaktiv',
  'act.create': 'konstruktiv',
  'act.explain': 'konstruktiv',
  'act.justify': 'konstruktiv',
  'act.analyse': 'konstruktiv',
  'act.judge': 'konstruktiv',
  'act.plan': 'konstruktiv',
  'act.investigate': 'konstruktiv',
  'act.explore': 'konstruktiv',
  'act.compare': 'konstruktiv',
  'act.ask': 'konstruktiv',
  'act.negotiate': 'interaktiv',
  'act.give_feedback': 'interaktiv'
};

/** Höchster ICAP-Modus der Handlungen; null ohne bekannte Handlung. */
export function icapSchritt(handlungen: readonly string[] | undefined): IcapStufe | null {
  let best = -1;
  for (const h of handlungen ?? []) {
    const s = HANDLUNG_ICAP[h];
    if (s) best = Math.max(best, ICAP_STUFEN.indexOf(s));
  }
  return best < 0 ? null : ICAP_STUFEN[best];
}

/**
 * Ein konstruktiver Schritt, in dem Lernende laut Schritttext miteinander arbeiten, ist interaktiv (Chi & Wylie: beide
 * Partner tragen konstruktiv bei). Erkennung über Wörter im Schritttext.
 */
const MITEINANDER = /partner|gruppe|team|tandem|paare?n?\b|austausch|tausch|diskut|gemeinsam|gegenseitig|einander|besprech|aushandel|im kreis|mitschüler|mitlernende/i;

export function icapMitText(handlungen: readonly string[] | undefined, text: string | undefined): IcapStufe | null {
  const s = icapSchritt(handlungen);
  return s === 'konstruktiv' && text && MITEINANDER.test(text) ? 'interaktiv' : s;
}

export const BETEILIGTE_TEXT: Record<string, string> = {
  lernende: 'Lernende arbeiten',
  lehrkraft_leitet: 'Lehrkraft leitet',
  organisation: 'Organisation'
};

export interface SchrittMarke {
  nr: number;
  text: string;
  /** Wer im Schritt handelt (akteur). */
  beteiligte?: string;
  icap: IcapStufe | null;
  quelle: 'regel';
}

interface Schritt {
  nr: number;
  text?: string;
  akteur?: string;
  handlungen?: string[];
}

export function schrittMarken(p: Profil): SchrittMarke[] {
  const schritte = ((p.komposition as { schritte?: Schritt[] } | undefined)?.schritte ?? []);
  return schritte.map((s) => ({
    nr: s.nr,
    text: s.text ?? '',
    ...(s.akteur ? { beteiligte: s.akteur } : {}),
    icap: s.akteur === 'organisation' ? null : s.akteur === 'lernende' ? icapMitText(s.handlungen, s.text) : icapSchritt(s.handlungen),
    quelle: 'regel' as const
  }));
}

/** ICAP-Werte der Methode, die kein Schritt erreicht (Methode verspricht mehr, als der Ablauf zeigt). */
export function icapUeberSchritten(p: Profil): IcapStufe[] {
  const marken = schrittMarken(p);
  if (!marken.length) return [];
  const max = Math.max(-1, ...marken.map((m) => (m.icap ? ICAP_STUFEN.indexOf(m.icap) : -1)));
  return (p.aussagen ?? [])
    .filter((a) => a.facette === 'engagement.icap' && (a.stand ?? 'aktiv') === 'aktiv')
    .map((a) => String(a.wert) as IcapStufe)
    .filter((w) => ICAP_STUFEN.indexOf(w) > max);
}

/**
 * Alignment (Literaturprüfung 11.12.2026, P13; Biggs: Constructive Alignment): passen Denkstufe des Ziels (Bloom), Tun im
 * Ablauf (Lernhandlungen) und Nachweisform (evidence.method) zueinander? Hinweis, keine Planungsregel.
 */
export const BLOOM_STUFEN = ['erinnern', 'verstehen', 'anwenden', 'analysieren', 'bewerten', 'erschaffen'] as const;
export const HANDLUNG_BLOOM: Record<string, (typeof BLOOM_STUFEN)[number]> = {
  'act.recall': 'erinnern',
  'act.listen_watch': 'erinnern',
  'act.read': 'verstehen',
  'act.describe': 'verstehen',
  // Anderson & Krathwohl: „predicting“ gehört zum Schlussfolgern, also zum Verstehen.
  'act.predict': 'verstehen',
  'act.explain': 'verstehen',
  'act.observe': 'verstehen',
  'act.ask': 'verstehen',
  'act.present': 'verstehen',
  'act.execute_procedure': 'anwenden',
  'act.perform_movement': 'anwenden',
  'act.perform_artistic': 'anwenden',
  'act.communicate': 'anwenden',
  'act.monitor_adjust': 'anwenden',
  'act.investigate': 'analysieren',
  'act.explore': 'analysieren',
  'act.analyse': 'analysieren',
  'act.compare': 'analysieren',
  'act.judge': 'bewerten',
  'act.justify': 'bewerten',
  'act.give_feedback': 'bewerten',
  'act.negotiate': 'bewerten',
  'act.create': 'erschaffen',
  'act.plan': 'erschaffen'
};
/** Nachweisform → Handlungen, in denen sie entsteht. */
export const NACHWEIS_HANDLUNGEN: Record<string, string[]> = {
  'evidence.work_sample': ['act.create', 'act.plan'],
  'evidence.performance': ['act.execute_procedure', 'act.perform_movement', 'act.perform_artistic', 'act.present', 'act.communicate'],
  'evidence.response': ['act.recall', 'act.predict', 'act.explain', 'act.describe', 'act.justify', 'act.judge', 'act.analyse', 'act.compare', 'act.ask'],
  'evidence.self_report': ['act.monitor_adjust', 'act.judge', 'act.describe', 'act.give_feedback']
};

export interface Alignment {
  /** Höchste Denkstufe, die eine Handlung im Ablauf erreicht; null ohne Handlungen. */
  ablaufStufe: (typeof BLOOM_STUFEN)[number] | null;
  /** Bloom-Stufen der Methode über der höchsten Stufe des Ablaufs. */
  zielUeberAblauf: string[];
  /** Nachweisformen ohne Handlung, in der sie entstehen. */
  nachweisOhneHandlung: string[];
}

export function alignment(p: Profil): Alignment {
  const schritte = ((p.komposition as { schritte?: Schritt[] } | undefined)?.schritte ?? []);
  const handlungen = new Set(schritte.flatMap((s) => s.handlungen ?? []));
  const idx = [...handlungen].map((h) => (HANDLUNG_BLOOM[h] ? BLOOM_STUFEN.indexOf(HANDLUNG_BLOOM[h]) : -1)).filter((i) => i >= 0);
  const max = idx.length ? Math.max(...idx) : -1;
  const aktivWerte = (f: string) => (p.aussagen ?? []).filter((a) => a.facette === f && (a.stand ?? 'aktiv') === 'aktiv').map((a) => String(a.wert));
  return {
    ablaufStufe: max < 0 ? null : BLOOM_STUFEN[max],
    zielUeberAblauf: max < 0 ? [] : aktivWerte('objective.supported_process').filter((b) => BLOOM_STUFEN.indexOf(b as (typeof BLOOM_STUFEN)[number]) > max),
    nachweisOhneHandlung: max < 0 ? [] : aktivWerte('evidence.method').filter((e) => NACHWEIS_HANDLUNGEN[e] && !NACHWEIS_HANDLUNGEN[e].some((h) => handlungen.has(h)))
  };
}
